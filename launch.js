async function unlock(password, bytes) {
  const api = crypto.subtle
  const secret = await api.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await api.deriveKey({
    name: 'PBKDF2', salt: bytes.subarray(0,16), iterations: 600000, hash: 'SHA-256'
  }, secret, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  try {
    return await api.decrypt({name:'AES-GCM',iv:bytes.subarray(16,28)}, key, bytes.subarray(28))
  } catch {
    throw new Error('password')
  }
}

function unpack(buffer) {
  const decoder = new TextDecoder()
  const size = new DataView(buffer).getUint32(0)
  const entries = JSON.parse(decoder.decode(new Uint8Array(buffer,4,size)))
  let offset = 4 + size
  const images = {}, licenses = {}
  let html, js, css
  for (const [file, length] of entries) {
    const bytes = new Uint8Array(buffer,offset,length)
    offset += length
    if (file.endsWith('.html')) html = decoder.decode(bytes)
    else if (file.endsWith('.css')) css = decoder.decode(bytes)
    else if (file.endsWith('.js')) js = decoder.decode(bytes)
    else if (file.endsWith('.txt')) licenses[file] = decoder.decode(bytes)
    else {
      const type = file.endsWith('.png') ? 'image/png' : 'image/webp'
      images[file] = URL.createObjectURL(new Blob([bytes], {type})) + '#/' + file
    }
  }
  if (offset !== buffer.byteLength || !html || !js || !css) throw new Error('format')
  css = css.replace(/url\(\.\/(assets\/[^)]+)\)/g, (_,file) => {
    if (!images[file]) throw new Error('image')
    return 'url("' + images[file] + '")'
  })
  js = js.replace('__STORY_FILES__', () => JSON.stringify(images))
  return { html, js, css, licenses }
}

export async function launch(password, onProgress = () => {}) {
  onProgress('Загружаем игру…')
  const response = await fetch('./game.bin')
  if (!response.ok) throw new Error('download')
  const bytes = new Uint8Array(await response.arrayBuffer())
  onProgress('Проверяем пароль…')
  const data = await unlock(password, bytes)
  onProgress('Открываем игру…')
  const { html, js, css, licenses } = unpack(data)
  const page = new DOMParser().parseFromString(html, 'text/html')
  page.head.querySelectorAll('script,link[rel=stylesheet]').forEach(node => node.remove())
  const style = document.createElement('style')
  style.textContent = css
  const notices = document.createElement('template')
  notices.id = 'licenses'
  notices.content.textContent = Object.values(licenses).join('\n\n')
  document.head.replaceChildren(...page.head.childNodes,style,notices)
  document.body.replaceWith(page.body)
  const url = URL.createObjectURL(new Blob([js], {type:'text/javascript'}))
  try {
    await import(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// The only persisted game resource is the authenticated, encrypted bundle.
// Object URLs point into this document and disappear on navigation.
const version = 'd316bd41c82ad9b3db2f'
const cacheName = 'our-story-private-' + version
const bin = './game.bin?v=' + version
const expected = '47f82b88a6f792970ea2a07907fada2a2f5dd8c9e664dafcb50687397af2036a'
const length = Number('28957981')
const bytesFor = new TextEncoder()
let pending

async function localCache() {
  try {
    return await caches.open(cacheName)
  } catch {
    return null
  }
}

export async function stored() {
  try {
    const cache = await localCache()
    if (!cache) return false
    const keys = (await cache.keys()).map((key) => key.url)
    return [bin, './index.html'].every((path) => keys.includes(new URL(path, location.href).href))
  } catch {
    return false
  }
}

async function verified(bytes) {
  if (bytes.length !== length) return false
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') === expected
}

async function download(update) {
  const cache = await localCache()
  try {
    const saved = await cache?.match(bin)
    if (saved) {
      const bytes = new Uint8Array(await saved.arrayBuffer())
      if (await verified(bytes)) return bytes
      await cache.delete(bin)
    }
  } catch {
    /* A private tab or a full disk must not block online play. */
  }
  update('Загружаем игру…', 0)
  const response = await fetch(bin, { cache: 'no-store', credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw Error('download')
  let bytes
  if (response.body) {
    bytes = new Uint8Array(length)
    const reader = response.body.getReader()
    let pos = 0,
      shown = -1
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      if (pos + chunk.value.length > length) {
        await reader.cancel()
        throw Error('integrity')
      }
      bytes.set(chunk.value, pos)
      pos += chunk.value.length
      const pct = Math.floor((pos * 100) / length)
      if (pct !== shown) update('Загружаем игру… ' + (shown = pct) + '%', pct)
    }
    if (pos !== length) throw Error('integrity')
  } else bytes = new Uint8Array(await response.arrayBuffer())
  if (!(await verified(bytes))) throw Error('integrity')
  try {
    await cache?.put(
      bin,
      new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } }),
    )
  } catch {
    /* Continue without offline support when quota is exhausted. */
  }
  return bytes
}

async function unlock(password, bytes) {
  const api = crypto.subtle
  const secret = await api.importKey('raw', bytesFor.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  const key = await api.deriveKey(
    {
      name: 'PBKDF2',
      salt: bytes.subarray(0, 16),
      iterations: 600000,
      hash: 'SHA-256',
    },
    secret,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  try {
    return await api.decrypt(
      { name: 'AES-GCM', iv: bytes.subarray(16, 28) },
      key,
      bytes.subarray(28),
    )
  } catch {
    throw new Error('password')
  }
}

function unpack(buffer) {
  const decoder = new TextDecoder()
  const size = new DataView(buffer).getUint32(0)
  const entries = JSON.parse(decoder.decode(new Uint8Array(buffer, 4, size)))
  let offset = 4 + size
  const assets = Object.create(null),
    notices = []
  let html, js, css
  for (const [file, count, type] of entries) {
    const bytes = new Uint8Array(buffer, offset, count)
    offset += count
    if (file.endsWith('.html')) html = decoder.decode(bytes)
    else if (file.endsWith('.css')) css = decoder.decode(bytes)
    else if (file.endsWith('.js')) js = decoder.decode(bytes)
    else if (file.endsWith('.txt')) notices.push(decoder.decode(bytes))
    else {
      if (!['image/png', 'image/webp', 'audio/wav', 'audio/mpeg'].includes(type))
        throw Error('format')
      // The renderer recognises anchors and palettes by the original filename.
      assets[file] = URL.createObjectURL(new Blob([bytes], { type })) + '#/' + file
    }
  }
  if (offset !== buffer.byteLength || !html || !js || !css) throw Error('format')
  css = css.replace(/url\(\.\/(assets\/[^)]+)\)/g, (_, file) => {
    if (!assets[file]) throw Error('image')
    return 'url("' + assets[file] + '")'
  })
  const module = new Blob(['const __storyAssets=', JSON.stringify(assets), ';\n', js], {
    type: 'text/javascript',
  })
  return { html, module, css, notices }
}

async function decrypt(password, update) {
  update('Открываем игру…')
  // Reuse a single download even when the first password is mistyped.
  pending ??= download(update).catch((error) => {
    pending = undefined
    throw error
  })
  const bytes = await pending
  update('Проверяем пароль…')
  const data = await unlock(password, bytes)
  pending = undefined
  return unpack(data)
}

export async function launch(password, update) {
  const { html, module, css, notices } = await decrypt(password, update)
  update('Открываем игру…')
  const page = new DOMParser().parseFromString(html, 'text/html')
  // The game enables these controls after decoding its first artwork.
  page.querySelectorAll('#new, #album').forEach((button) => {
    button.disabled = true
  })
  const style = document.createElement('style')
  style.textContent = css
  const credits = document.createElement('template')
  credits.id = 'licenses'
  credits.content.textContent = notices.join('\n\n')
  // Keep the manifest, iOS metadata, icon and security policy after unlock.
  const link = document.getElementById('lock-style')
  const lock = document.body
  const url = URL.createObjectURL(module)
  try {
    link.disabled = true
    document.head.append(style, credits)
    document.body.replaceWith(page.body)
    await import(url)
    link.remove()
  } catch (error) {
    document.body.replaceWith(lock)
    style.remove()
    credits.remove()
    link.disabled = false
    throw error
  } finally {
    URL.revokeObjectURL(url)
  }
}

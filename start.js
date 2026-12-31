import { launch, stored } from './launch.js?v=ceeda66274430a4a4bd3'
import { shore } from './shore.js?v=ceeda66274430a4a4bd3'

const unmount = shore(document.getElementById('shore'))

const form = document.querySelector('form')
const field = document.getElementById('pass')
const unlock = document.getElementById('unlock')
const status = document.getElementById('feedback')
const progress = document.querySelector('progress')
const reveal = document.getElementById('reveal')
const offline = document.getElementById('offline')
const dialog = document.querySelector('dialog')
const install = document.getElementById('install')

install.hidden = !!navigator.standalone || matchMedia('(display-mode:standalone)').matches
install.onclick = () => {
  dialog.showModal()
  document.getElementById('how').focus({ preventScroll: true })
  dialog.scrollTop = 0
}
document.getElementById('dismiss').onclick = () => dialog.close()
dialog.onclick = (event) => {
  if (event.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    dialog.close()
}
function visible(show) {
  field.type = show ? 'text' : 'password'
  reveal.setAttribute('aria-pressed', String(show))
  reveal.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль')
}
reveal.onclick = () => visible(field.type === 'password')

function update(text, percent) {
  status.textContent = text
  progress.hidden = percent == null
  if (percent != null) progress.value = percent
}
async function prepare() {
  const hint = install.hidden ? 'Для первого запуска нужен интернет' : ''
  offline.textContent = hint
  try {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) throw Error()
    await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
    await navigator.serviceWorker.ready
    if (await stored()) {
      offline.textContent = 'Доступно без интернета'
    } else if (!navigator.onLine) offline.textContent = 'Для первой загрузки нужен интернет'
  } catch {
    offline.textContent = 'Доступно только с интернетом'
  }
}

if (crypto.subtle) {
  unlock.disabled = false
  void prepare()
} else update('Откройте игру по защищённой ссылке в Safari.')

field.addEventListener('input', () => {
  if (unlock.disabled) return
  field.removeAttribute('aria-invalid')
  update('')
})
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (unlock.disabled) return
  const password = field.value.trim()
  if (!password) return update('Введите пароль.')
  field.blur()
  visible(false)
  unlock.disabled = true
  field.readOnly = true
  reveal.disabled = true
  try {
    await launch(password, update)
    unmount()
    field.value = ''
  } catch (error) {
    unlock.disabled = false
    reveal.disabled = false
    field.readOnly = false
    if (error.message === 'password') {
      update('Неверный пароль. Попробуйте ещё раз.')
      field.setAttribute('aria-invalid', 'true')
      field.select()
    } else if (error.message === 'integrity') {
      update('Версия обновляется. Перезагрузите страницу.')
    } else if (!navigator.onLine) {
      update('Подключитесь к интернету для первой загрузки.')
    } else {
      update('Не удалось открыть игру. Повторите попытку.')
    }
    if (await stored()) offline.textContent = 'Доступно без интернета'
  }
})

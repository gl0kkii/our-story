import {launch} from './launch.js'
const form = document.querySelector('form')
const field = document.getElementById('pass')
const unlock = document.getElementById('unlock')
const status = document.getElementById('feedback')
const update = text => {status.textContent = text}
unlock.disabled = false
form.addEventListener('submit', async event => {
  event.preventDefault()
  if (unlock.disabled) return
  const password = field.value.trim()
  if (!password) return update('Введите пароль.')
  field.blur()
  unlock.disabled = true
  update('Открываем игру…')
  try {
    await launch(password, update)
    field.value = ''
  } catch (error) {
    unlock.disabled = false
    if (error.message === 'password') {
      update('Неверный пароль. Попробуйте ещё раз.')
      field.select()
    } else {
      update('Не удалось загрузить игру. Обновите страницу.')
    }
  }
})

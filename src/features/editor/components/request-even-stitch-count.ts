import { getEditorLocale } from '../ops/locale-store'
import { getTranslationMapSnapshot, translateUiText } from '../ops/translation-ops'
import './EvenStitchCountDialog.css'

let dismissCurrent: (() => void) | undefined
/** Native modal dialog keeps the canvas inert while a count is entered. This
 * request is shared by toolbar and preferred-pitch actions. */
export function requestEvenStitchCount(initial = 8): Promise<number | null> {
  dismissCurrent?.()
  const t = (key: string) => translateUiText(getEditorLocale(), getTranslationMapSnapshot(), key, key)
  return new Promise(resolve => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = document.createElement('dialog')
    dialog.className = 'window window-s even-stitch-count-dialog'
    dialog.setAttribute('aria-label', t('Evenly spaced stitch holes'))
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('role', 'dialog')
    const form = document.createElement('form')
    form.noValidate = true
    const part = (tag: string, className: string, ...children: (Node | string)[]) => {
      const element = document.createElement(tag)
      element.className = className
      element.append(...children)
      return element
    }
    const heading = document.createElement('h2')
    heading.textContent = t('Evenly spaced stitch holes')
    const close = document.createElement('button')
    close.type = 'button'; close.className = 'window-close'; close.textContent = '×'
    close.setAttribute('aria-label', t('Close'))
    const input = document.createElement('input')
    input.type = 'number'; input.min = '2'; input.max = '10000'; input.step = '1'; input.value = String(initial)
    const label = part('label', 'field-row', part('span', '', t('Number of holes per selected path')), input)
    const hint = part('p', 'hint', t('Holes include both ends of an open path. Existing holes on selected stitch paths are replaced.'))
    const error = part('p', 'window-notice is-problem')
    error.setAttribute('role', 'alert')
    const cancel = document.createElement('button')
    cancel.type = 'button'; cancel.textContent = t('Cancel')
    const apply = document.createElement('button')
    apply.type = 'submit'; apply.className = 'button-primary'; apply.textContent = t('Place holes')
    const valid = () => input.value.trim() !== '' && Number.isInteger(Number(input.value)) && Number(input.value) >= 2 && Number(input.value) <= 10000
    input.addEventListener('input', () => {
      input.setAttribute('aria-invalid', String(!valid()))
      error.textContent = valid() ? '' : t('Enter a whole number from 2 to 10000.')
      apply.disabled = !valid()
    })
    let finished = false
    const finish = (count: number | null) => {
      if (finished) return
      finished = true
      dismissCurrent = undefined
      if (typeof dialog.close === 'function') dialog.close()
      dialog.remove()
      if (previous?.isConnected) previous.focus()
      resolve(count)
    }
    dismissCurrent = () => finish(null)
    cancel.addEventListener('click', () => finish(null))
    close.addEventListener('click', () => finish(null))
    // The dialog has no padding, so a press that lands on it lands beside the window.
    dialog.addEventListener('click', event => { if (event.target === dialog) finish(null) })
    dialog.addEventListener('cancel', event => { event.preventDefault(); finish(null) })
    form.addEventListener('submit', event => {
      event.preventDefault()
      if (valid()) finish(Number(input.value))
    })
    form.append(
      part('header', 'window-header', part('div', 'window-title', heading), close),
      part('div', 'window-body', part('div', 'window-section', label, hint, error)),
      part('footer', 'window-footer', cancel, apply),
    )
    dialog.append(form)
    // The theme's colours and the look of windows belong to the app's own element.
    ;(document.querySelector('.app-shell') ?? document.body).append(dialog)
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
    input.focus(); input.select()
  })
}

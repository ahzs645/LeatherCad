import { getEditorLocale } from './locale-store'
import { getTranslationMapSnapshot, translateUiText } from './translation-ops'

export type Translate = (key: string) => string

/** Puts values into the `{name}` places of a sentence that is already translated. */
export const fillText = (sentence: string, values: Record<string, string | number>) =>
  sentence.replace(/\{(\w+)\}/g, (gap, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : gap))

export const inEnglish: Translate = (text) => text

/** For a message made in an event, outside a component. It keeps the language it was made in. */
export const translateNow: Translate = (text) => translateUiText(getEditorLocale(), getTranslationMapSnapshot(), text, text)
export const sayNow = (text: string, values: Record<string, string | number> = {}) => fillText(translateNow(text), values)

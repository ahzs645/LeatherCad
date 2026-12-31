import { useMemo } from 'react'
import { STATUS_TEMPLATES } from '../ops/locale-ja-status'
import { statusSayer } from '../ops/say-status'
import { useTranslate } from './useTranslate'

/** Messages, warnings and errors are kept in English. This says one in the language of the interface. */
export function useStatusText() {
  const t = useTranslate()
  return useMemo(() => statusSayer(STATUS_TEMPLATES, t), [t])
}

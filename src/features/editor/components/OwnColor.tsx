import { useEffect, useRef } from 'react'

/** A colour of one's own. Taken when the picker is done, so that one choice is one step to undo. */
export function OwnColor({ label, value, onPick }: { label: string; value: string; onPick: (color: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const pick = useRef(onPick)
  useEffect(() => { pick.current = onPick })
  useEffect(() => { if (input.current) input.current.value = value }, [value])
  useEffect(() => {
    const element = input.current!
    const done = () => pick.current(element.value)
    element.addEventListener('change', done)
    return () => element.removeEventListener('change', done)
  }, [])
  return <input ref={input} type="color" aria-label={label} title={label} defaultValue={value} />
}

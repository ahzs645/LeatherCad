import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export type LatestAnswer<Value> = {
  /** The last answer that came, which may be to an earlier question. */
  value: Value | null
  error: string | null
  /** Whether that answer is to the question as it stands. */
  fresh: boolean
}

/**
 * Asks again whenever the question changes, one question at a time: what changed while
 * an answer was on its way is asked once, afterwards, in its latest form. A slider can
 * then be dragged without a queue building up. A null question asks nothing.
 */
export function useLatestAnswer<Value>(question: string | null, ask: () => Promise<Value>): LatestAnswer<Value> {
  const [state, setState] = useState<{ question: string | null; value: Value | null; error: string | null }>({ question: null, value: null, error: null })
  const latest = useRef({ question, ask })
  const running = useRef(false)
  const mounted = useRef(true)
  useLayoutEffect(() => {
    latest.current = { question, ask }
  })
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    if (question === null || running.current) return
    running.current = true
    void (async () => {
      let answered: string | null = null
      while (mounted.current && latest.current.question !== null && latest.current.question !== answered) {
        const asked = latest.current
        answered = asked.question
        try {
          const value = await asked.ask()
          if (mounted.current) setState({ question: answered, value, error: null })
        } catch (error) {
          if (mounted.current) setState({ question: answered, value: null, error: error instanceof Error ? error.message : String(error) })
        }
      }
      running.current = false
    })()
  }, [question])
  return { value: state.value, error: state.error, fresh: question !== null && state.question === question }
}

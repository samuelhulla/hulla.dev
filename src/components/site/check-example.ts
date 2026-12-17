import { createSignal, onCleanup } from 'solid-js'
import type { ApiDiagnostic, ApiSources } from '@/lib/demos/api-project'
import type { OrderQuery } from '@/lib/demos/orders'

type Result = {
  revision: number
  diagnostics: Pick<
    ApiDiagnostic,
    'message' | 'start' | 'length' | 'file' | 'code'
  >[]
  error?: string
  query?: OrderQuery
}

export function createExampleChecker(accept?: (query: OrderQuery) => void) {
  const [result, set] = createSignal<Result>()
  const [checking, wait] = createSignal(false)
  let worker: Worker | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let revision = 0
  function check(input: { project: ApiSources } | { query: string }) {
    clearTimeout(timer)
    revision++
    wait(true)
    set(undefined)
    timer = setTimeout(() => {
      const failed = () => {
        set({
          revision,
          diagnostics: [],
          error: 'The compiler could not load. Edit the example to retry.',
        })
        wait(false)
        worker?.terminate()
        worker = undefined
      }
      try {
        if (!worker) {
          worker = new Worker(
            new URL('../../lib/demos/api-typecheck.worker.ts', import.meta.url),
            { type: 'module' }
          )
          worker.onmessage = ({ data }: MessageEvent<Result>) => {
            if (data.revision !== revision) return
            set(data)
            wait(false)
            if (data.query) accept?.(data.query)
          }
          worker.onerror = failed
        }
        worker.postMessage({ revision, ...input })
      } catch {
        failed()
      }
    }, 220)
  }
  onCleanup(() => {
    clearTimeout(timer)
    worker?.terminate()
  })
  return { check, result, checking }
}

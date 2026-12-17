import { createSignal, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { apiProject, type ApiSources } from '@/lib/demos/api-project'
import { createExampleChecker } from './check-example'
import DemoEditor from './DemoEditor'

const names = ['/contract.ts', '/server.ts', '/profile.ts'] as const
const initial = apiProject('name', 'name')
export default function ApiPlayground() {
  const [project, set] = createSignal<ApiSources>(initial)
  const { check, checking, result } = createExampleChecker()
  const apply = (files: ApiSources) => {
    set(files)
    check({ project: files })
  }
  return (
    <div
      class="demo-workspace lab"
      data-demo="api"
      aria-label="Live TypeScript project">
      <div class="lab-actions">
        <Button
          size="sm"
          onClick={() => apply(apiProject('displayName', 'name'))}>
          Rename in contract
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => apply(apiProject('displayName', 'displayName'))}>
          Update all three files
        </Button>
        <Button size="sm" variant="ghost" onClick={() => apply(initial)}>
          Reset
        </Button>
        <span role="status">
          {checking()
            ? 'Checking…'
            : (result()?.error ??
              (!result()
                ? 'Imports omitted'
                : result()?.diagnostics.length
                  ? result()?.diagnostics.length === 1
                    ? '1 error'
                    : `${result()?.diagnostics.length} errors`
                  : 'No type errors'))}
        </span>
      </div>
      <div class="lab-files">
        <For each={names}>
          {(name) => {
            const prefix = initial[name].split('\n\n')[0] + '\n\n'
            const errors = () =>
              result()
                ?.diagnostics.filter((d) => '/' + d.file === name)
                .map((d) => ({
                  ...d,
                  start: Math.max(0, d.start - prefix.length),
                })) ?? []
            return (
              <div>
                <DemoEditor
                  compact
                  filename={name.slice(1)}
                  label={'Edit ' + name.slice(1)}
                  value={project()[name].slice(prefix.length)}
                  onChange={(value) =>
                    apply({ ...project(), [name]: prefix + value })
                  }
                  diagnostics={errors()}
                />
                <Show when={errors().length}>
                  <div class="lab-error" role="status">
                    <For each={errors().slice(0, 3)}>
                      {(error) => (
                        <div>
                          TS{error.code} · {error.message}
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            )
          }}
        </For>
      </div>
    </div>
  )
}

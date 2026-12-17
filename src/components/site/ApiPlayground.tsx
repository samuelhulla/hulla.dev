import { createSignal, For, Show } from 'solid-js'
import { Button } from '@/components/button'
import { apiProject, type ApiSources } from '@/lib/demos/api-project'
import { createExampleChecker } from './check-example'
import DemoEditor from './DemoEditor'
import { Hint, Presets } from './ExampleControls'

const names = ['/contract.ts', '/server.ts', '/profile.ts'] as const
const original = apiProject('name', 'name')
const renamed = apiProject('displayName', 'name')
const repaired = apiProject('displayName', 'displayName')
const optional = {
  ...original,
  '/contract.ts': original['/contract.ts'].replace(
    'name: string',
    'name?: string'
  ),
}
const samples = {
  Original: original,
  'Rename field': renamed,
  'Optional field': optional,
}
type Sample = keyof typeof samples
const options = Object.keys(samples) as Sample[]
const titles = ['Shared contract', 'Server returns', 'Client reads']
export default function ApiPlayground() {
  const [project, set] = createSignal<ApiSources>(original)
  const { check, checking, result } = createExampleChecker()
  const apply = (files: ApiSources) => {
    set(files)
    check({ project: files })
  }
  const mode = () =>
    options.find(
      (k) => samples[k]['/contract.ts'] === project()['/contract.ts']
    )
  const count = () => result()?.diagnostics.length ?? 0
  return (
    <div
      class="demo-workspace lab contract-lab"
      data-demo="api"
      aria-label="Live TypeScript project">
      <Hint>
        Try <b>Rename field</b> or edit <code>name</code> in the contract. Fix
        either file below and see which error remains.
      </Hint>
      <div class="lab-actions">
        <Presets
          label="Profile response"
          values={options}
          value={mode()}
          choose={(key) => apply(samples[key])}
        />
      </div>
      <div class="lab-files">
        <For each={names}>
          {(name, i) => {
            const prefix = original[name].split('\n\n')[0] + '\n\n'
            const errors = () =>
              result()
                ?.diagnostics.filter((d) => '/' + d.file === name)
                .map((d) => ({
                  ...d,
                  start: Math.max(0, d.start - prefix.length),
                })) ?? []
            const fix = () => {
              if (
                !errors().length ||
                name === '/contract.ts' ||
                project()[name] !== original[name]
              )
                return
              if (mode() === 'Rename field') return repaired[name]
              if (mode() === 'Optional field' && name === '/profile.ts')
                return original[name].replace(
                  'name.toUpperCase()',
                  'name?.toUpperCase()'
                )
              return undefined
            }
            return (
              <div class="lab-file">
                <div class="file-role">
                  <strong>{titles[i()]}</strong>
                  <Show when={result() && !result()?.error}>
                    <span data-failed={!!errors().length}>
                      {errors().length ? 'Needs an edit' : '✓ Valid'}
                    </span>
                  </Show>
                </div>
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
                  <div class="lab-error">
                    <For each={errors().slice(0, 3)}>
                      {(error) => (
                        <div>
                          TS{error.code} · {error.message}
                        </div>
                      )}
                    </For>
                    <Show when={fix()}>
                      {(source) => (
                        <Button
                          size="sm"
                          variant="outline"
                          class="mt-2"
                          onClick={() =>
                            apply({ ...project(), [name]: source() })
                          }>
                          {mode() === 'Optional field'
                            ? 'Use optional chaining'
                            : name === '/server.ts'
                              ? 'Return displayName'
                              : 'Read displayName'}
                        </Button>
                      )}
                    </Show>
                  </div>
                </Show>
              </div>
            )
          }}
        </For>
      </div>
      <div class="compiler-status" role="status">
        {checking()
          ? 'Checking all three files…'
          : (result()?.error ??
            (!result()
              ? 'TypeScript checks all three files as you edit. Imports are hidden.'
              : count()
                ? `${count()} type error${count() === 1 ? '' : 's'}`
                : 'No type errors'))}
      </div>
    </div>
  )
}

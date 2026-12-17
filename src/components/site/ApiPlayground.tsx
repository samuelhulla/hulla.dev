import { createMemo, createSignal, For, Show } from 'solid-js'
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
        Choose <b>Rename field</b> to change <code>name</code> to{' '}
        <code>displayName</code>. Fix one file at a time, then try{' '}
        <b>Optional field</b>.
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
            const [selection, select] = createSignal<{
              start: number
              length: number
            }>()
            const visibleSource = () => project()[name].slice(prefix.length)
            const errors = createMemo(
              () =>
                result()
                  ?.diagnostics.filter((d) => '/' + d.file === name)
                  .map((d) => {
                    const start = Math.max(0, d.start - prefix.length)
                    const line = visibleSource()
                      .slice(0, start)
                      .split('\n').length
                    return { ...d, start, line }
                  }) ?? []
            )
            const fix = () => {
              if (
                errors().length !== 1 ||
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
                  <Show when={i() > 0 && checking()}>
                    <span class="checking-branch" aria-hidden="true" />
                  </Show>
                  <Show when={result() && !result()?.error}>
                    <span class="file-check" data-failed={!!errors().length}>
                      <span aria-hidden="true">
                        {errors().length ? '!' : '✓'}
                      </span>
                      <span class="sr-only">
                        {errors().length ? 'Type error' : 'Valid'}
                      </span>
                    </span>
                  </Show>
                </div>
                <DemoEditor
                  compact
                  filename={name.slice(1)}
                  label={'Edit ' + name.slice(1)}
                  value={visibleSource()}
                  onChange={(value) =>
                    apply({ ...project(), [name]: prefix + value })
                  }
                  selection={selection()}
                  diagnostics={errors()}
                />
                <Show when={errors().length}>
                  <div class="file-problems">
                    <For each={errors().slice(0, 3)}>
                      {(error) => (
                        <div class="file-problem">
                          <div class="problem-actions">
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Select TS${error.code} in ${name.slice(1)} on line ${error.line}`}
                              onClick={() =>
                                select({
                                  start: error.start,
                                  length: error.length,
                                })
                              }>
                              TS{error.code} · Line {error.line} ↗
                            </Button>
                            <Show when={fix()}>
                              {(source) => (
                                <Button
                                  size="sm"
                                  variant="outline"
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
                          <div>{error.message}</div>
                        </div>
                      )}
                    </For>
                    <Show when={errors().length > 3}>
                      <span>
                        Showing the first 3 of {errors().length} errors.
                      </span>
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

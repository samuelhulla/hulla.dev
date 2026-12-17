import { createSignal, For, Show } from 'solid-js'
import { style } from '@hulla/style'
import { Button } from '@/components/button'
import { Choice, Feedback, Route } from './Parts'
import registry from '@/data/generated/registry.json'

const { vn, cn } = style()
const initial = {
  info: 'bg-blue-50 text-blue-950',
  warning: 'bg-amber-50 text-amber-950',
}
const expanded = {
  ...initial,
  success: 'bg-green-50 text-green-950',
}
const tag = vn({
  neutral: 'bg-slate-100 text-slate-900',
  green: 'bg-green-100 text-green-900',
})
const size = vn({ small: 'px-2 py-1 text-xs', large: 'px-3 py-2 text-sm' })
export function Variants() {
  const [active, set] = createSignal<keyof typeof expanded>('warning')
  const [added, extend] = createSignal(false)
  const keys = () =>
    Object.keys(added() ? expanded : initial) as (keyof typeof expanded)[]
  const basic = vn(initial)
  const full = vn(expanded)
  const tone = (k: keyof typeof expanded) =>
    added() || k === 'success' ? full(k) : basic(k)
  const label = {
    info: 'Your draft is private.',
    warning: 'You have unsaved changes.',
    success: 'Changes saved.',
  }
  return (
    <>
      <div class="fig-row">
        <Choice
          label="Notice tone"
          values={keys()}
          value={active()}
          choose={set}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (added() && active() === 'success') set('info')
            if (!added()) set('success')
            extend(!added())
          }}>
          {added() ? 'Remove success' : '+ Add success'}
        </Button>
      </div>
      <div class="fig-split fig-paper">
        <div>
          <span class="fig-label">Notice.tsx</span>
          <pre>
            {'const $tone = vn({\n'}
            <For each={keys()}>
              {(key) => (
                <span classList={{ 'fig-match': key === active() }}>
                  {'  ' + key + ": '" + tone(key) + "',\n"}
                </span>
              )}
            </For>
            {'})'}
          </pre>
        </div>
        <div class="fig-center">
          <aside class={cn('rounded p-4', tone(active()))}>
            {label[active()]}
          </aside>
          <code>{'<Notice tone="' + active() + '" />'}</code>
        </div>
      </div>
      <div class="fig-code">
        <code>
          type Tone = typeof $tone.infer{'  // '}
          <b data-blue>
            {keys()
              .map((k) => JSON.stringify(k))
              .join(' | ')}
          </b>
        </code>
      </div>
      <Feedback>
        {added()
          ? 'A new key adds a choice to the prop type. The classes returned by vn() style the notice above.'
          : 'Only the selected entry supplies the notice colors. Add a third key to see how the allowed prop values change.'}
      </Feedback>
    </>
  )
}
export function Classes() {
  const [color, set] = createSignal<typeof tag.infer>('green')
  const [scale, resize] = createSignal<typeof size.infer>('small')
  const [upper, toggle] = createSignal(false)
  const output = () =>
    cn('inline-flex rounded', tag(color()), size(scale()), {
      uppercase: upper(),
    })
  return (
    <>
      <div class="fig-row">
        <Choice
          values={['neutral', 'green'] as const}
          label="Tag tone"
          value={color()}
          choose={set}
        />
        <Choice
          values={['small', 'large'] as const}
          label="Tag size"
          value={scale()}
          choose={resize}
        />
        <Button
          size="sm"
          variant={upper() ? 'secondary' : 'outline'}
          aria-pressed={upper()}
          onClick={() => toggle(!upper())}>
          {upper() ? '✓ ' : ''}uppercase
        </Button>
      </div>
      <div class="fig-split fig-paper">
        <div>
          <pre>
            {"cn(\n  'inline-flex rounded',\n  "}
            <span data-good>{"$tone('" + color() + "')"}</span>
            {',\n  '}
            <span data-blue>{"$size('" + scale() + "')"}</span>
            {',\n  { uppercase: '}
            <b data-emphasis>{String(upper())}</b>
            {' }\n)'}
          </pre>
        </div>
        <div class="fig-center">
          <div class="fig-tag-art">
            <div class="fig-mountain" aria-hidden="true" />
            <span class={output()}>New</span>
            <strong>Trail atlas</strong>
          </div>
        </div>
      </div>
      <div class="fig-code">
        <code class="class-origins">
          <For each={output().split(/\s+/)}>
            {(token) => (
              <span
                data-origin={
                  tag(color()).split(' ').includes(token)
                    ? 'tone'
                    : size(scale()).split(' ').includes(token)
                      ? 'size'
                      : token === 'uppercase'
                        ? 'flag'
                        : 'base'
                }>
                {token}{' '}
              </span>
            )}
          </For>
        </code>
      </div>
      <Feedback>
        Each variant supplies one group of classes.{' '}
        {upper()
          ? 'The condition adds uppercase at the end.'
          : 'The false condition contributes no class.'}
      </Feedback>
    </>
  )
}
export function Theming() {
  const [theme, paint] = createSignal('Indigo')
  const [layout, wrap] = createSignal('Inline')
  const [variant, change] = createSignal<'primary' | 'outline'>('primary')
  const [action, act] = createSignal('')
  const color = () => (theme() === 'Indigo' ? '#4842ae' : '#126452')
  return (
    <>
      <div class="fig-split">
        <div class="fig-controls">
          <span class="fig-label">Wrapper</span>
          <Choice
            values={['Inline', 'Stacked']}
            label="Layout"
            value={layout()}
            choose={wrap}
          />
          <span class="fig-label">Save button</span>
          <Choice
            label="Save variant"
            values={['primary', 'outline'] as const}
            value={variant()}
            choose={change}
          />
          <span class="fig-label">Theme</span>
          <Choice
            label="Theme color"
            values={['Indigo', 'Pine']}
            value={theme()}
            choose={paint}
          />
        </div>
        <div
          class="fig-center fig-paper"
          style={{
            '--color-primary': color(),
            '--color-primary-text': color(),
            '--color-primary-foreground': '#fff',
          }}>
          <div class="fig-ticket">
            <small>Open studio · 18:00</small>
            <strong>Printmaking</strong>
            <div
              style={{
                display: 'flex',
                gap: '.4rem',
                'flex-direction': layout() === 'Inline' ? 'row' : 'column',
              }}>
              <Button variant={variant()} onClick={() => act('Saved')}>
                Save
              </Button>
              <Button variant="primary" onClick={() => act('Joined')}>
                Join
              </Button>
            </div>
            <Show when={action()}>
              <span role="status">{action()}</span>
            </Show>
          </div>
        </div>
      </div>
      <div class="fig-code">
        <pre>
          {'<div style="--color-primary: ' +
            color() +
            '"\n     class="flex ' +
            (layout() === 'Inline' ? '' : 'flex-col ') +
            'gap-2">\n  <Button variant="' +
            variant() +
            '">Save</Button>\n  <Button>Join</Button>\n</div>'}
        </pre>
      </div>
      <Feedback>
        Change the theme while both buttons are primary. Then switch Save to
        outline. The wrapper still controls where both buttons sit.
      </Feedback>
    </>
  )
}
type Target = 'react' | 'astro' | 'solid'
export function Registry() {
  const [framework, pick] = createSignal<Target>('astro')
  const [phase, set] = createSignal(4)
  const stages = ['Source', 'Generate', 'Install', 'Customize', 'Update']
  const [decision, decide] = createSignal<'local' | 'accepted' | 'merged'>(
    'local'
  )
  const accepted = () => decision() !== 'local'
  const localClass = () =>
    decision() === 'merged'
      ? 'rounded-full px-6'
      : accepted()
        ? 'rounded-md px-6'
        : 'rounded-full px-3'
  const files = () => registry[framework()].button
  const steps = [
    'Generate registry',
    'Copy Button',
    'Edit local copy',
    'Review update',
    'Start over',
  ]
  const notes = [
    'The library author starts with component source. Pick a framework, then generate the registry.',
    'Generation writes framework-specific source and a manifest. Your app hasn’t received any files yet.',
    'The CLI copies this family into your app. You can now edit those files without changing the registry.',
    'Your local Button now has rounder corners. A registry update won’t reach this copy until you request it.',
    'A newer snapshot changes the padding. Review the diff before overwriting your local radius. Keep both changes by reapplying your edit after copying.',
  ]
  return (
    <>
      <Choice
        values={['astro', 'react', 'solid'] as const}
        label="Target framework"
        showLabel
        value={framework()}
        choose={(f) => {
          pick(f)
          decide('local')
        }}
      />
      <div class="mt-3">
        <Choice
          label="Component lifecycle"
          showLabel
          values={stages}
          value={stages[phase()]}
          choose={(name) => {
            decide('local')
            set(stages.indexOf(name))
          }}
        />
      </div>
      <div class="mt-3">
        <Route
          points={[
            {
              title: 'Library',
              detail: phase() === 4 ? 'revision B' : 'revision A',
              icon: 'file',
            },
            {
              title: 'Registry',
              detail: phase() ? framework() : 'not built',
              icon: 'folder',
              muted: phase() < 1,
            },
            {
              title: 'Your app',
              detail:
                phase() < 2
                  ? 'no files'
                  : phase() === 2
                    ? 'copied'
                    : decision() === 'merged'
                      ? 'merged'
                      : accepted()
                        ? 'updated'
                        : 'edited',
              icon: 'screen',
              muted: phase() < 2,
            },
          ]}
          edges={[
            phase() === 1 || phase() === 4 ? 'build' : '',
            phase() === 2 || accepted() ? 'copy' : '',
          ]}
          blocked={phase() === 4 && !accepted() ? 1 : phase()}
          pulse={phase() === 3 ? 0 : phase()}
        />
      </div>
      <div class="fig-row">
        <code>
          {phase() === 0
            ? 'Button → ' + framework()
            : phase() === 1
              ? 'generated/' + framework() + '/button/'
              : phase() === 2
                ? 'hulla ui add --framework ' + framework() + ' button'
                : phase() === 3
                  ? 'src/components/button/'
                  : 'hulla ui add --framework ' + framework() + ' button'}
        </code>
        <Button
          size="sm"
          onClick={() => {
            decide('local')
            set((p) => (p + 1) % 5)
          }}>
          {steps[phase()]}
        </Button>
      </div>
      <Show when={phase() === 1 || phase() === 2}>
        <div class="fig-filelist">
          <For each={files()}>{(f) => <code>↳ {f}</code>}</For>
        </div>
      </Show>
      <Show when={phase() >= 3}>
        <div class="fig-split fig-paper">
          <div class="fig-center">
            <span class="fig-label">Your app</span>
            <span class={'fig-button-sample ' + localClass()}>Save</span>
            <code>{localClass()}</code>
          </div>
          <div class="fig-center">
            <span class="fig-label">Registry {phase() === 4 ? 'B' : 'A'}</span>
            <span
              class={
                'fig-button-sample rounded-md ' +
                (phase() === 4 ? 'px-6' : 'px-3')
              }>
              Save
            </span>
            <code>rounded-md {phase() === 4 ? 'px-6' : 'px-3'}</code>
          </div>
        </div>
      </Show>
      <Show when={phase() === 4}>
        <div class="fig-row">
          <Button
            size="sm"
            variant="outline"
            disabled={!accepted()}
            onClick={() => decide('local')}>
            Undo update
          </Button>
          <Button
            size="sm"
            disabled={decision() === 'merged'}
            onClick={() => decide(accepted() ? 'merged' : 'accepted')}>
            {accepted() ? 'Reapply local edit' : 'Accept update'}
          </Button>
        </div>
      </Show>
      <Feedback>
        {decision() === 'merged'
          ? 'Your copy now has the new padding and your original rounded corners. The registry still contains the unmodified Button.'
          : accepted()
            ? 'The downloaded file replaced your local copy. You got the new padding, but lost your rounded corners. Reapply just that edit.'
            : notes[phase()]}
      </Feedback>
    </>
  )
}

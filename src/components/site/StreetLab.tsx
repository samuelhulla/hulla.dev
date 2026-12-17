import { Presets, Hint } from './ExampleControls'
import DemoEditor from './DemoEditor'
import { createSignal, createMemo, For, Index, Show, onMount } from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { option, parser } from '@hulla/args'
import { tcf, ok, err, type Result } from '@hulla/control'
import { style } from '@hulla/style'
import { twMerge } from 'tailwind-merge'
import { z } from 'zod'
import type { DemoKind } from './PackageDemo'
import { filesFor } from '@/lib/demos/terminal'
import '@/styles/street.css'

function Books() {
  const books = ['The Odyssey', 'The Time Machine', 'Frankenstein']
  const [finished, set] = createSignal<string[]>([])
  const refs: HTMLButtonElement[] = []
  const [focused, track] = createSignal(-1)
  let again!: HTMLButtonElement
  const [status, announce] = createSignal('3 books left')
  const finish = (i: number) => {
    set([...finished(), books[i]!])
    const left = books
      .map((_, n) => n)
      .filter((n) => !finished().includes(books[n]!))
    const next = left.find((n) => n > i) ?? left.at(-1)
    const target = next === undefined ? again : refs[next]
    target?.focus()
    announce('Finished ' + books[i] + '. ' + left.length + ' left.')
  }
  return (
    <>
      <div class="desk">
        <Hint>
          Finish the middle book. Press Enter twice more and watch where focus
          moves after each removal.
        </Hint>
        <strong>Keyboard focus</strong>
        <div class="focus-path">
          <For each={books.concat('Start again')}>
            {(title, i) => (
              <span
                classList={{
                  'focus-current': focused() === i(),
                  'focus-done': finished().includes(title),
                }}>
                {focused() === i()
                  ? '→ '
                  : finished().includes(title)
                    ? '✓ '
                    : ''}
                {title}
              </span>
            )}
          </For>
        </div>
        <DemoEditor
          compact
          readOnly
          label="Choose the next focus target"
          filename="queue.ts"
          value={`const target =
  next ?? left.at(-1) ?? again
target.focus()`}
        />
      </div>
      <div class="desk" onFocusOut={() => track(-1)}>
        <strong>Reading queue</strong>
        <For each={books}>
          {(title, i) => (
            <div class="book-row" hidden={finished().includes(title)}>
              {title}
              <Button
                ref={(el) => {
                  refs[i()] = el
                }}
                size="sm"
                variant="outline"
                aria-label={'Finish ' + title}
                onFocus={() => track(i())}
                onClick={() => finish(i())}>
                Finish
              </Button>
            </div>
          )}
        </For>
        <div>
          <Button
            ref={(el) => {
              again = el
            }}
            variant="secondary"
            onFocus={() => track(books.length)}
            onClick={() => {
              set([])
              refs[0]?.focus()
              announce('Queue restored.')
            }}>
            Start again
          </Button>
        </div>
        <output>{status()}</output>
      </div>
    </>
  )
}
function Library() {
  const [rows, set] = createSignal(['{"title":"Orbit"}', '{', '{}'])
  function read(source: string): Result<string, string> {
    const value = tcf({
      try: (): unknown => JSON.parse(source),
      catch: () => new Error('Broken JSON'),
    })
    if (value.isErr()) return err(value.error.message)
    const row = value.value
    if (
      !row ||
      typeof row !== 'object' ||
      !('title' in row) ||
      typeof row.title !== 'string' ||
      !row.title.trim()
    )
      return err('Add a title')
    return ok(row.title.trim())
  }
  const results = createMemo(() => rows().map(read))
  const ready = () => results().filter((row) => row.isOk()).length
  return (
    <>
      <div class="art">
        <div class="volumes">
          <Index each={results()}>
            {(result) => <span classList={{ rejected: result().isErr() }} />}
          </Index>
        </div>
      </div>
      <div class="desk">
        <DemoEditor
          compact
          readOnly
          filename="read.ts"
          label="Library example"
          value={`const value = tcf({
  try: () => JSON.parse(source),
  catch: () => new Error('Broken JSON'),
})
if (value.isErr()) return err(value.error.message)`}
        />
        <Hint>
          Edit any JSON line. A syntax error comes from <code>tcf</code>. A
          missing title comes from the check after parsing.
        </Hint>
        <strong>Import shelf · {ready()} of 3 ready</strong>
        <Index each={rows()}>
          {(source, i) => (
            <div class="book-row">
              <Input
                controlSize="sm"
                value={source()}
                aria-label={'JSON line ' + (i + 1)}
                onInput={(e) =>
                  set(
                    rows().map((s, j) => (j === i ? e.currentTarget.value : s))
                  )
                }
              />
              <span class="verdict">
                {results()[i]!.match(
                  (title) => 'Ok · ' + title,
                  (error) => 'Err · ' + error
                )}
              </span>
            </div>
          )}
        </Index>
        <div>
          <Button
            variant="outline"
            onClick={() =>
              set(
                ready() === 3
                  ? ['{"title":"Orbit"}', '{', '{}']
                  : [
                      '{"title":"Orbit"}',
                      '{"title":"Dune"}',
                      '{"title":"Emma"}',
                    ]
              )
            }>
            {ready() === 3 ? 'Restore errors' : 'Repair all'}
          </Button>
        </div>
      </div>
    </>
  )
}
function Labels() {
  const cli = parser({
    name: 'labels',
    settings: { caseSensitive: true },
    arguments: [
      option({
        name: 'count',
        schema: z
          .string()
          .regex(/^[1-9]\d*$/)
          .transform(Number)
          .pipe(z.number().max(48)),
      }),
    ],
  })
  const [input, edit] = createSignal('--count 2')
  const counts = {
    Explicit: '--count 2',
    Omitted: '',
    Empty: '--count=',
    Zero: '--count 0',
  }
  const names = Object.keys(counts) as (keyof typeof counts)[]
  const [printer, local] = createSignal(true)
  const plan = createMemo(() => {
    try {
      const arg = cli.parse(input().trim() ? input().trim().split(/\s+/) : [])
        .arguments.count
      if (arg.detected && arg.value === undefined) return undefined
      return arg.detected
        ? { count: arg.value, by: 'flag' }
        : printer()
          ? { count: 3, by: 'printer' }
          : { count: 6, by: 'shop' }
    } catch {
      return undefined
    }
  })
  return (
    <>
      <div class="art">
        <div class="label-roll">
          <For
            each={Array.from(
              { length: Math.min(plan()?.count ?? 0, 6) },
              (_, i) => i
            )}>
            {() => <i />}
          </For>
        </div>
      </div>
      <div class="desk">
        <DemoEditor
          compact
          readOnly
          filename="count.ts"
          label="Labels example"
          value={`option({
  name: 'count',
  schema: z.string().regex(/^[1-9]\\d*$/)
    .transform(Number)
    .pipe(z.number().max(48)),
})`}
        />
        <Presets
          label="Count option"
          values={names}
          value={names.find((name) => counts[name] === input())}
          choose={(key) => edit(counts[key])}
        />
        <Hint>
          Only an omitted option uses the printer setting. Without it, the shop
          default is six copies.
        </Hint>
        <Input
          aria-label="Count flag"
          placeholder="No count supplied"
          value={input()}
          onInput={(e) => edit(e.currentTarget.value)}
        />
        <Presets
          label="LABEL_COUNT"
          showLabel
          values={['Unset', '3']}
          value={printer() ? '3' : 'Unset'}
          choose={(v) => local(v === '3')}
        />
        <output data-invalid={!plan()}>
          {plan()
            ? 'Copies: ' + plan()!.count + ' · from ' + plan()!.by
            : 'Invalid · use --count 1 to 48'}
        </output>
      </div>
    </>
  )
}
function Tram() {
  const { cn, vn } = style({ composer: twMerge })
  const spacing = vn({ day: 'px-6 sm:px-8', weekend: 'px-4 sm:px-6' })
  const [day, change] = createSignal(true)
  const [roll, narrow] = createSignal(false)
  const pass = () => (day() ? 'day' : 'weekend')
  const classes = () => cn(spacing(pass()), roll() && 'px-2')
  return (
    <>
      <div class="art">
        <div
          class={
            'ticket ' +
            classes()
              .split(' ')
              .find((token) => token.startsWith('px-'))
          }>
          <b>Praha</b>
          <span>{day() ? '24 h' : '48 h'}</span>
          <i />
        </div>
      </div>
      <div class="desk">
        <DemoEditor
          compact
          readOnly
          filename="spacing.ts"
          label="Tram example"
          value={`const { cn, vn } = style({ composer: twMerge })
const spacing = vn({
  day: 'px-6 sm:px-8',
  weekend: 'px-4 sm:px-6',
})
cn(spacing('${pass()}'), ${roll()} && 'px-2')
// ${classes()}`}
        />
        <Presets
          label="Pass"
          showLabel
          values={['Day', 'Weekend']}
          value={day() ? 'Day' : 'Weekend'}
          choose={(v) => change(v === 'Day')}
        />
        <Presets
          label="Override"
          showLabel
          values={['None', 'px-2']}
          value={roll() ? 'px-2' : 'None'}
          choose={(v) => narrow(v === 'px-2')}
        />
        <Hint>
          The ticket shows the base padding. A <code>px-2</code> override leaves
          the <code>sm:</code> rule intact.
        </Hint>
        <output>{classes()}</output>
      </div>
    </>
  )
}
function Workshop() {
  const [astro, switchTo] = createSignal(true)
  const [local, custom] = createSignal(true)
  const framework = (): 'astro' | 'react' => (astro() ? 'astro' : 'react')
  const folder = () =>
    filesFor({ target: framework(), installed: ['button'] }).find((file) =>
      file.includes('/button.')
    )
  return (
    <>
      <div class="desk">
        <strong>Keyboard focus</strong>
        <div class="ring-review">
          <For each={['Your app', 'Fresh install']}>
            {(label, i) => (
              <div>
                <span>{label}</span>
                <span
                  class="sample-focus"
                  style={{
                    '--sample-width': i() === 0 && local() ? '4px' : '2px',
                  }}>
                  <Button size="sm" tabIndex={-1} inert>
                    Save
                  </Button>
                </span>
                <code>ring-{i() === 0 && local() ? 4 : 2}</code>
              </div>
            )}
          </For>
        </div>
        <Presets
          label="Local copy"
          values={['Unchanged', 'Focus edit']}
          value={local() ? 'Focus edit' : 'Unchanged'}
          choose={(v) => custom(v === 'Focus edit')}
        />
        <Hint>
          These sample styles show the effect of replacing a local focus ring
          with a narrower one. Git reports a difference even when both files
          compile.
        </Hint>
      </div>
      <div class="desk">
        <Presets
          label="Button target"
          values={['Astro', 'React']}
          value={astro() ? 'Astro' : 'React'}
          choose={(v) => switchTo(v === 'Astro')}
        />
        <DemoEditor
          compact
          readOnly
          language="text"
          label="Compare the Button files"
          filename="Terminal"
          value={`# After preparing the copy below
(cd "$review" && hulla ui add --framework ${framework()} button)
file=${folder()}
git diff --no-index -- "$file" "$review/$file"`}
        />
        <output>
          {local() ? (
            <>
              <span class="block">− focus-visible:ring-4</span>
              <span class="block">+ focus-visible:ring-2</span>
              Exit 1 · review before replacing
            </>
          ) : (
            'Exit 0 · files match'
          )}
        </output>
      </div>
    </>
  )
}
function Post() {
  const [imported, write] = createSignal(false)
  const [note, edit] = createSignal('Starter notes')
  const [failed, fail] = createSignal(false)
  return (
    <>
      <div class="art">
        <div class="parcel" classList={{ sent: imported() }}>
          {imported() ? '✓' : '↓'}
        </div>
      </div>
      <div class="desk">
        <DemoEditor
          compact
          readOnly
          label="Protect the local copy"
          filename="review.ts"
          value={`await gittar({ url: 'hulladev/gittar',
  branch: 'v0.0.7', outDir: stage })
const source = join(stage, 'README.md')
await copyFile(source, 'starter-notes.md',
  constants.COPYFILE_EXCL)`}
        />
        <Hint>
          Edit the imported README and try importing again. The exclusive copy
          protects your file even when the download succeeds. This runs as a
          simulation.
        </Hint>
        <Show when={imported()}>
          <Input
            aria-label="Your copy of starter-notes.md"
            value={note()}
            onInput={(e) => edit(e.currentTarget.value)}
          />
        </Show>
        <div class="actions">
          <Button onClick={() => (imported() ? fail(true) : write(true))}>
            Import README
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              write(false)
              fail(false)
              edit('Starter notes')
            }}>
            Reset
          </Button>
        </div>
        <output>
          {failed()
            ? 'EEXIST · kept your copy'
            : imported()
              ? 'Created starter-notes.md'
              : 'Staged README.md'}
        </output>
      </div>
    </>
  )
}
const demos = {
  style: Tram,
  ui: Books,
  control: Library,
  args: Labels,
  cli: Workshop,
  gittar: Post,
}
export default function StreetLab(props: { kind: DemoKind }) {
  const Demo = () =>
    props.kind === 'api' || props.kind === 'db' ? null : demos[props.kind]()
  const [ready, set] = createSignal(false)
  onMount(() => set(true))
  return (
    <fieldset
      class="street"
      data-scene={props.kind}
      aria-label={props.kind + ' interactive example'}
      disabled={!ready()}
      style={{ '--art': 'url(/scenes/' + props.kind + '.svg)' }}>
      <div class="street-inner">
        <Demo />
      </div>
    </fieldset>
  )
}

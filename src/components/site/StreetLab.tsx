import {
  createSignal,
  createMemo,
  For,
  Index,
  Show,
  onMount,
  onCleanup,
} from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { option, parser } from '@hulla/args'
import { tcf, ok, err, type Result } from '@hulla/control'
import { style } from '@hulla/style'
import { twMerge } from 'tailwind-merge'
import { z } from 'zod'
import type { DemoKind } from './PackageDemo'
import { installPlan } from '@/lib/demos/workflow-models'
import '@/styles/street.css'

function Cinema() {
  const [sold, update] = createSignal<number[]>([2, 5, 8, 11])
  const [seat, pick] = createSignal(7)
  const [busy, setBusy] = createSignal(false)
  const [status, setStatus] = createSignal('POST /seats · choose a seat')
  let session:
    ReturnType<typeof import('@/lib/demos/seats').boxOffice> | undefined
  const reserve = async () => {
    setBusy(true)
    try {
      session ??= (await import('@/lib/demos/seats')).boxOffice(sold())
      const reply = await session.reserve({ body: { seat: seat() } })
      if (reply.status === 201) {
        update([...sold(), seat()])
        setStatus('201 Created · Ticket ' + reply.body.ticket)
      } else setStatus('409 Conflict · Seat ' + reply.body.taken + ' is taken')
    } catch {
      setStatus('Couldn’t load the local API. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div class="art">
        <div class="screen">KINO · A{seat()}</div>
        <div class="seats">
          <For each={Array.from({ length: 12 }, (_, i) => i + 1)}>
            {(i) => (
              <Button
                variant="ghost"
                size="sm"
                class="h-full w-full p-0"
                disabled={busy()}
                aria-pressed={seat() === i}
                aria-label={
                  'Seat A' +
                  i +
                  (sold().includes(i) ? ', taken' : ', available')
                }
                onClick={() => {
                  pick(i)
                  setStatus('POST /seats · A' + i)
                }}>
                <span
                  classList={{
                    booked: sold().includes(i),
                    selected: seat() === i,
                  }}>
                  {i}
                </span>
              </Button>
            )}
          </For>
        </div>
      </div>
      <div class="desk">
        <strong>Row A · {12 - sold().length} seats left</strong>
        <p>
          Pick a red seat or try one that’s already taken. A 201 gives you a
          ticket. A 409 lets you pick again.
        </p>
        <div class="actions">
          <Button disabled={busy()} onClick={reserve}>
            Reserve A{seat()}
          </Button>
          <Button
            disabled={busy()}
            variant="outline"
            onClick={() => {
              pick((seat() % 12) + 1)
              setStatus('POST /seats · A' + seat())
            }}>
            Next seat
          </Button>
          <Button
            disabled={busy()}
            variant="ghost"
            onClick={() => {
              session = undefined
              update([2, 5, 8, 11])
              pick(7)
              setStatus('POST /seats · choose a seat')
            }}>
            Reset
          </Button>
        </div>
        <output>{status()}</output>
      </div>
    </>
  )
}
function Bakery() {
  const [count, order] = createSignal(2)
  const [board, show] = createSignal(2)
  const [watch, toggle] = createSignal(true)
  let timer: ReturnType<typeof setTimeout>
  function sync() {
    clearTimeout(timer)
    if (watch()) timer = setTimeout(() => show(count()), 500)
  }
  onCleanup(() => clearTimeout(timer))
  return (
    <>
      <div class="art">
        <div class="bakery">
          <For each={Array.from({ length: 6 }, (_, i) => i)}>
            {(i) => <i class="loaf" classList={{ waiting: i >= board() }} />}
          </For>
        </div>
      </div>
      <div class="desk">
        <strong>
          Cashier {count()} · Baker {board()}
        </strong>
        <p>
          Pause the baker’s subscription, take an order, then resume. This model
          shows the latest queue on refresh.
        </p>
        <div class="actions">
          <Button
            onClick={() => {
              order(count() === 6 ? 0 : count() + 1)
              sync()
            }}>
            {count() === 6 ? 'Serve all' : 'Add order'}
          </Button>
          <Button
            variant="outline"
            aria-pressed={!watch()}
            onClick={() => {
              toggle(!watch())
              sync()
            }}>
            {watch() ? 'Pause updates' : 'Resume updates'}
          </Button>
        </div>
        <output>
          {!watch()
            ? 'Paused · showing the last result'
            : count() === board()
              ? 'Live · both views agree'
              : 'Committed · waiting for refresh'}
        </output>
      </div>
    </>
  )
}
function Books() {
  const books = ['The Odyssey', 'The Time Machine', 'Frankenstein']
  const [finished, set] = createSignal<string[]>([])
  const refs: HTMLButtonElement[] = []
  let again!: HTMLButtonElement
  const [status, announce] = createSignal('3 books left')
  const finish = (i: number) => {
    set([...finished(), books[i]!])
    const left = books
      .map((_, n) => n)
      .filter((n) => !finished().includes(books[n]!))
    const next = left.find((n) => n > i) ?? left.at(-1)
    ;(next === undefined ? again : refs[next])?.focus()
    announce('Finished ' + books[i] + '. ' + left.length + ' left.')
  }
  return (
    <>
      <div class="art">
        <div class="volumes">
          <For each={books}>
            {(title) => (
              <span classList={{ gone: finished().includes(title) }} />
            )}
          </For>
        </div>
      </div>
      <div class="desk">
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
                  (error) => error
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
        <output>
          {results()
            .map((row, i) => (row.isErr() ? 'Err(' + (i + 1) + ')' : 'Ok'))
            .join(' · ')}
        </output>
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
  const [printer, local] = createSignal(true)
  const plan = createMemo(() => {
    try {
      const arg = cli.parse(input().trim() ? input().trim().split(/\s+/) : [])
        .arguments.count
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
        <strong>Label printer · Ab7</strong>
        <p>
          Clear the flag to use the printer setting. Try zero to stop the job.
        </p>
        <Input
          aria-label="Count flag"
          placeholder="--count 2"
          value={input()}
          onInput={(e) => edit(e.currentTarget.value)}
        />
        <div class="actions">
          <Button
            variant="outline"
            aria-pressed={printer()}
            onClick={() => local(!printer())}>
            {printer() ? 'Unset LABEL_COUNT' : 'Set LABEL_COUNT=3'}
          </Button>
          <Button variant="ghost" onClick={() => edit('')}>
            Clear flag
          </Button>
        </div>
        <output>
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
        <strong>Tram pass · {day() ? 'Day' : 'Weekend'}</strong>
        <p>
          Override the base padding. The wider screen rule stays in the class
          list. The ticket previews the base size.
        </p>
        <div class="actions">
          <Button onClick={() => narrow(!roll())}>
            {roll() ? 'Remove override' : 'Add px-2'}
          </Button>
          <Button variant="outline" onClick={() => change(!day())}>
            {day() ? 'Weekend pass' : 'Day pass'}
          </Button>
        </div>
        <output>{classes()}</output>
      </div>
    </>
  )
}
function Workshop() {
  const [astro, switchTo] = createSignal(true)
  const [local, custom] = createSignal(true)
  const [fresh, refresh] = createSignal(false)
  const folder = () =>
    installPlan(
      'hulla ui add --framework ' + (astro() ? 'astro' : 'react') + ' button'
    ).find((file) => file.includes('/button.'))
  return (
    <>
      <div class="art">
        <div class="monitor">{astro() ? '.astro' : '.tsx'}</div>
      </div>
      <div class="desk">
        <strong>Review a Button refresh</strong>
        <p>
          Compare a clean install with a local edit. This preview leaves your
          files alone.
        </p>
        <code>{folder()}</code>
        <div class="actions">
          <Button onClick={() => refresh(true)}>Compare</Button>
          <Button
            variant="outline"
            onClick={() => {
              switchTo(!astro())
              refresh(false)
            }}>
            {astro() ? 'React' : 'Astro'}
          </Button>
          <Button variant="ghost" onClick={() => custom(!local())}>
            {local() ? 'Undo edit' : 'Edit locally'}
          </Button>
        </div>
        <output>
          {fresh()
            ? local()
              ? 'Diff · local focus style changed'
              : 'No differences'
            : 'hulla ui add button'}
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
        <strong>Template delivery · v0.0.7</strong>
        <p>
          Import a README, edit the local copy, then try importing again. This
          simulates the guide’s exclusive copy step.
        </p>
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
  api: Cinema,
  db: Bakery,
  style: Tram,
  ui: Books,
  control: Library,
  args: Labels,
  cli: Workshop,
  gittar: Post,
}
export default function StreetLab(props: { kind: DemoKind }) {
  const Demo = () => demos[props.kind]()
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

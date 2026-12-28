import {
  createSignal,
  untrack,
  createComponent,
  For,
  Show,
  type Component,
  type JSX,
} from 'solid-js'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from '@/components/card'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { InviteDialog } from './InviteDialog'
import formSource from './InviteDialog.tsx?raw'
import { parseInvite, invitation, type InvitePart } from '@/lib/demos/invite'
import { ExampleError } from '@/lib/demos/source'
import { inviteInspector } from './InviteInspector'
import DemoEditor from './DemoEditor'
import { Hint } from './ExampleControls'

const components = {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
  Badge,
  Button,
}
// Keep layout utilities out of the short editor, but include them on copy.
const layout: Partial<Record<InvitePart['name'], string>> = {
  Card: 'w-full max-w-[22rem] overflow-hidden rounded-[1.15rem] gap-0 p-0 [overflow-wrap:anywhere]',
  CardHeader: 'p-5 justify-items-start',
  CardContent: 'p-5',
  CardFooter: 'justify-between px-5 py-4',
  CardTitle: 'text-[1.35rem]',
  Badge: 'mb-1.5 max-w-full whitespace-normal',
  Button: 'max-w-full whitespace-normal',
  img: 'w-full aspect-[2.35] object-cover object-[center_55%] bg-[#302a49]',
}
export default function UiPlayground() {
  const [open, toggle] = createSignal(false)
  const [booked, save] = createSignal('')
  const [full, setFull] = createSignal(false)
  const [source, write] = createSignal(invitation)
  const [preview, render] = createSignal(parseInvite(invitation))
  const [error, warn] = createSignal<ExampleError>()
  const [selection, select] = createSignal<{ start: number; length: number }>()
  const heading = () =>
    preview()
      .parts.find((p) => p.name === 'CardTitle')
      ?.body.filter((t) => typeof t === 'string')
      .join(' ') || 'RSVP'
  function complete() {
    const names = new Set(preview().parts.map((p) => p.name))
    const cards = [...names].filter((n) => n.startsWith('Card')).join(', ')
    const badge = names.has('Badge')
      ? "import { Badge } from '@/components/badge'\n"
      : ''
    let jsx = source()
    for (const { name, to } of [...preview().parts].reverse()) {
      if (layout[name])
        jsx = jsx.slice(0, to) + ' class="' + layout[name] + '"' + jsx.slice(to)
    }
    const markup = jsx.trim().replace(/;$/, '').replaceAll('\n', '\n      ')
    return `import { Show } from 'solid-js'
import { ${cards} } from '@/components/card'
${badge}${formSource.trim()}

export default function Invitation() {
  const [open, setOpen] = createSignal(false)
  const [reservation, setReservation] = createSignal('')
  const openForm = () => setOpen(true)

  return (
    <>
      ${markup}
      <Show when={open()}>
        <InviteDialog
          title={${JSON.stringify(heading())}}
          save={setReservation}
          close={() => setOpen(false)}
        />
      </Show>
    </>
  )
}`
  }
  function apply(value: string) {
    write(value)
    try {
      render(parseInvite(value))
      warn(undefined)
    } catch (e) {
      warn(e instanceof ExampleError ? e : new ExampleError('Check your JSX.'))
    }
  }
  let poster!: HTMLDivElement
  const inspector = inviteInspector(
    () => untrack(() => (error() ? [] : preview().parts)),
    (id) => {
      poster
        .querySelector('[data-inspecting]')
        ?.removeAttribute('data-inspecting')
      if (id !== undefined)
        poster
          .querySelector('[data-invite-part="' + id + '"]')
          ?.setAttribute('data-inspecting', '')
    }
  )
  function display(part: InvitePart): JSX.Element {
    if (part.name === 'img')
      return (
        <img
          data-invite-part={part.from}
          class={layout.img}
          src={String(part.props.src ?? '') || undefined}
          alt={String(part.props.alt ?? '')}
        />
      )
    const Tag = components[part.name] as Component<Record<string, unknown>>
    return createComponent(Tag, {
      ...part.props,
      'data-invite-part': part.from,
      class: layout[part.name],
      ...(part.props.onClick ? { onClick: () => toggle(true) } : {}),
      get children() {
        return part.body.map((item) =>
          item === null ? (
            <span class="text-sm" role="status">
              {booked()}
            </span>
          ) : typeof item === 'string' ? (
            item
          ) : (
            display(item)
          )
        )
      },
    })
  }
  function locate(part: InvitePart) {
    const node = poster.querySelector<HTMLElement>(
      '[data-invite-part="' + part.from + '"]'
    )
    if (node) {
      node
        .getAnimations()
        .filter((a) => a.id === 'locate-part')
        .forEach((a) => a.cancel())
      node.animate(
        [
          { outline: '2px solid var(--lesson-blue)', outlineOffset: '3px' },
          {
            outline: '2px solid var(--lesson-blue)',
            outlineOffset: '3px',
            offset: 0.65,
          },
          { outline: '2px solid transparent', outlineOffset: '3px' },
        ],
        {
          duration: 1400,
          id: 'locate-part',
          easing: matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'steps(1)'
            : 'ease-out',
        }
      )
    }
    const range = part.tokens.find((t) => t.prop === 'variant')?.value ?? part
    select({ start: range.from, length: range.to - range.from })
  }
  return (
    <div class="bench-shell invite-lab" data-demo="ui">
      <div class="bench-pair">
        <section class="event-stage">
          <div
            ref={(el) => {
              poster = el
            }}
            class="event-poster"
            onMouseOver={(e) => {
              const id = (e.target as Element).closest<HTMLElement>(
                '[data-invite-part]'
              )?.dataset.invitePart
              inspector.point(id ? Number(id) : undefined)
            }}
            onMouseLeave={() => inspector.point(undefined)}>
            {display(preview().root)}
          </div>
        </section>
        <section class="grid min-w-0 content-start gap-3">
          <div class="bench-label">
            <strong>Solid JSX</strong>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                apply(invitation)
                save('')
                toggle(false)
              }}>
              Reset
            </Button>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <span class="mr-1 text-sm">Edit variant</span>
            <For
              each={preview().parts.filter((p) =>
                ['Card', 'Badge', 'Button'].includes(p.name)
              )}>
              {(p) => (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!!error()}
                  onClick={() => locate(p)}>
                  {p.name}
                </Button>
              )}
            </For>
          </div>
          <DemoEditor
            compact
            height={438}
            label="Edit the invitation JSX"
            filename="invite.tsx"
            extensions={inspector.extensions}
            value={source()}
            selection={selection()}
            onChange={apply}
            diagnostics={error() ? [error()!] : []}
          />
          <Show
            when={error()}
            fallback={
              <Hint>
                Hover over a component to find its JSX. Point to{' '}
                <code>variant</code> to try another value, or press{' '}
                <kbd>Ctrl</kbd> + <kbd>I</kbd> with the cursor on a prop.
              </Hint>
            }>
            {(e) => (
              <div role="status" class="lab-error">
                {e().message} Showing the last valid card.
              </div>
            )}
          </Show>
        </section>
      </div>
      <div class="bench-note flex flex-wrap items-center gap-4">
        <span>Component docs</span>
        <For each={['Card', 'Badge', 'Button', 'Dialog', 'Input', 'Checkbox']}>
          {(item) => (
            <a
              href={'/docs/ui/components/' + item.toLowerCase()}
              class="text-primary-text underline underline-offset-4">
              {item}
            </a>
          )}
        </For>
      </div>
      <div class="invite-file">
        <Button
          size="sm"
          variant="outline"
          aria-expanded={full()}
          disabled={!!error()}
          onClick={() => setFull((v) => !v)}>
          {full() ? 'Hide full source' : 'Show full source'}
        </Button>
        <Show when={full() && !error()}>
          <p>
            Copy this Solid component into a project with the six components
            above. Save the{' '}
            <a href="/prague-night.png" download="prague-night.png">
              skyline image
            </a>{' '}
            in <code>public/</code> or replace its path.
          </p>
          <DemoEditor
            label="Complete Solid invitation with form"
            filename="Invitation.tsx"
            value={complete()}
            readOnly
            compact
            height={440}
          />
        </Show>
      </div>
      <Show when={open()}>
        <InviteDialog
          title={heading()}
          close={() => toggle(false)}
          save={save}
        />
      </Show>
    </div>
  )
}

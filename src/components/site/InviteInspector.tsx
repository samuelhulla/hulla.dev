import {
  activateHover,
  closeHoverTooltips,
  Decoration,
  EditorView,
  hoverTooltip,
  keymap,
  ViewPlugin,
} from '@codemirror/view'
import { render } from 'solid-js/web'
import { For, Show } from 'solid-js'
import { Button } from '@/components/button'
import {
  sizes,
  variants,
  type InvitePart,
  type InviteToken,
} from '@/lib/demos/invite'

const notes = {
  Card: 'Wraps the invitation in an article. The variant controls its border and shadow.',
  CardHeader: 'Groups the event title and description in a grid.',
  CardTitle: 'The heading also supplies the title of the RSVP dialog.',
  CardDescription:
    'A muted paragraph for supporting details like the date and location.',
  CardContent: 'A section for the main content between the header and footer.',
  CardFooter: 'Lays out the action and the reservation side by side.',
  Button: 'A native button. Pass onClick={openForm} to open the RSVP dialog.',
  Badge: 'A short label. Change its variant to give it a different tone.',
  img: 'The banner uses a local image cropped to fit the width of the card.',
}
const hints: Record<string, [string, string]> = {
  onClick: [
    'onClick · openForm(): void',
    'Opens the RSVP dialog. Saving the form updates reservation().',
  ],
  reservation: [
    'reservation(): string',
    'Reads the saved guest name. It starts as an empty string.',
  ],
  disabled: [
    'disabled?: boolean',
    'Use disabled or disabled={true} to prevent clicks.',
  ],
  alt: ['alt: string', 'Leave this empty for a decorative image.'],
  src: [
    'src: string',
    'This preview accepts the local file /prague-night.png.',
  ],
}
const defaults = { Card: 'outline', Button: 'primary', Badge: 'neutral' }

function hoverContent({
  part,
  token,
  view,
}: {
  part: InvitePart
  token: InviteToken
  view: EditorView
}) {
  const name = part.name
  const key = token.prop
  const options =
    key === 'size'
      ? sizes
      : key === 'variant'
        ? variants[name as keyof typeof variants]
        : undefined
  const [signature, detail] =
    (key && hints[key]) ||
    (options
      ? [
          name + 'Props.' + key + ' · optional',
          'Default: ' +
            (key === 'size' ? 'md' : defaults[name as keyof typeof defaults]),
        ]
      : [
          name === 'img'
            ? 'HTMLImageElement'
            : name + '(props: ' + name + 'Props)',
          notes[name],
        ])
  return (
    <div class="invite-info">
      <strong>{signature}</strong>
      <Show when={options}>
        <div role="group" aria-label={'Set ' + name + ' ' + key}>
          <For each={options}>
            {(value) => (
              <Button
                size="sm"
                variant={part.props[key!] === value ? 'inverted' : 'outline'}
                aria-pressed={part.props[key!] === value}
                onClick={() => {
                  const range = token.value
                  if (!range) return
                  view.dispatch({
                    changes: { ...range, insert: value },
                    effects: closeHoverTooltips,
                  })
                  view.focus()
                }}>
                {value}
              </Button>
            )}
          </For>
        </div>
      </Show>
      <span>{detail}</span>
    </div>
  )
}

// Use the same parsed offsets for hovers, edits and the rendered tree. Repeated
// instances of a component can have different props and different locations.
export function inviteInspector(
  parts: () => InvitePart[],
  highlight: (id?: number) => void
) {
  let editor: EditorView | undefined
  const find = (pos: number) =>
    parts().find((p) => p.tokens.some((t) => t.from <= pos && pos < t.to))
  const tip = hoverTooltip(
    (_, pos, side) => {
      const at = pos + (side < 0 ? -1 : 0)
      const part = find(at)
      const token = part?.tokens.find((t) => t.from <= at && at < t.to)
      if (!part || !token) return null
      return {
        pos: token.from,
        end: token.to,
        above: true,
        create(view) {
          const dom = document.createElement('div')
          const destroy = render(() => hoverContent({ part, token, view }), dom)
          return { dom, destroy }
        },
      }
    },
    { hideOnChange: true, hoverTime: 160 }
  )
  const active = (state: EditorView['state']) => state.field(tip.active)[0]?.pos
  const extensions = [
    tip,
    EditorView.decorations.compute([tip.active], (state) => {
      const pos = active(state)
      if (pos === undefined) return Decoration.none
      const part = find(pos)
      return Decoration.set(
        (part?.tokens ?? [])
          .filter((t) => !t.prop || t.from === pos)
          .map((t) =>
            Decoration.mark({ class: 'invite-hit' }).range(t.from, t.to)
          ),
        true
      )
    }),
    ViewPlugin.define((view) => {
      editor = view
      return {
        update(update) {
          const pos = active(update.state)
          if (pos !== active(update.startState))
            highlight(pos === undefined ? undefined : find(pos)?.from)
        },
        destroy() {
          editor = undefined
        },
      }
    }),
    keymap.of([
      {
        key: 'Ctrl-i',
        run(view) {
          const pos = view.state.selection.main.head
          activateHover(view, pos, find(pos) ? 1 : -1, {
            tooltip: tip,
            until: (tr) => tr.docChanged || !!tr.selection,
          })
          return true
        },
      },
      {
        key: 'Escape',
        run(view) {
          if (active(view.state) === undefined) return false
          view.dispatch({ effects: closeHoverTooltips })
          return true
        },
      },
    ]),
  ]
  return {
    extensions,
    point(pos?: number) {
      if (!editor || active(editor.state) === pos) return
      if (pos === undefined) editor.dispatch({ effects: closeHoverTooltips })
      else
        activateHover(editor, pos, 1, {
          tooltip: tip,
          until: (tr) => tr.docChanged || !!tr.selection,
        })
    },
  }
}

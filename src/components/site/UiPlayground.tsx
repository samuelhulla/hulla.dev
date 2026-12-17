import DemoEditor from './DemoEditor'
import { createSignal, createUniqueId, For, Show } from 'solid-js'
import { Portal } from 'solid-js/web'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Checkbox } from '@/components/checkbox'
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/dialog'

const variants = ['primary', 'inverted', 'outline', 'secondary'] as const
const sizes = ['sm', 'md', 'lg'] as const
export default function UiPlayground() {
  const [variant, setVariant] =
    createSignal<(typeof variants)[number]>('primary')
  const [size, setSize] = createSignal<(typeof sizes)[number]>('md')
  const [open, toggle] = createSignal(false)
  const [name, type] = createSignal('Ada')
  const [guest, addGuest] = createSignal(false)
  const [booked, save] = createSignal('')
  const title = createUniqueId()
  const [source, write] = createSignal('{ "variant": "primary", "size": "md" }')
  const [error, warn] = createSignal('')
  function apply(value: string) {
    write(value)
    try {
      const props = JSON.parse(value)
      if (
        !props ||
        !variants.includes(props.variant) ||
        !sizes.includes(props.size) ||
        Object.keys(props).length !== 2
      ) {
        warn('Choose one of the variants and sizes above.')
        return
      }
      setVariant(props.variant)
      setSize(props.size)
      warn('')
    } catch {
      warn('Enter valid JSON to update the button.')
    }
  }
  return (
    <div class="bench-shell" data-demo="ui">
      <div class="bench-pair">
        <section class="event-stage">
          <div class="event-poster">
            <div class="event-view" />
            <div class="p-5">
              <div class="text-muted-foreground font-mono text-xs">
                FRI · 20:30 · PETŘÍN
              </div>
              <div class="mt-1 mb-4 text-2xl font-semibold tracking-tight">
                Prague after dark
              </div>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <span class="text-sm" role="status">
                  {booked() || 'Evening photo walk'}
                </span>
                <Button
                  variant={variant()}
                  size={size()}
                  onClick={() => toggle(true)}>
                  {booked() ? 'Edit RSVP' : 'RSVP'}
                </Button>
              </div>
            </div>
          </div>
        </section>
        <section class="grid gap-4">
          <div class="bench-label">
            <strong>Button props</strong>
            <span>Solid</span>
          </div>
          <div
            role="group"
            aria-label="Button variant"
            class="flex flex-wrap gap-1">
            <For each={variants}>
              {(value) => (
                <Button
                  size="sm"
                  variant={variant() === value ? 'inverted' : 'outline'}
                  aria-pressed={variant() === value}
                  onClick={() =>
                    apply(
                      JSON.stringify({ variant: value, size: size() }, null, 2)
                    )
                  }>
                  {value}
                </Button>
              )}
            </For>
          </div>
          <div
            role="group"
            aria-label="Button size"
            class="flex flex-wrap gap-1">
            <For each={sizes}>
              {(value) => (
                <Button
                  size="sm"
                  variant={size() === value ? 'inverted' : 'outline'}
                  aria-pressed={size() === value}
                  onClick={() =>
                    apply(
                      JSON.stringify(
                        { variant: variant(), size: value },
                        null,
                        2
                      )
                    )
                  }>
                  {value}
                </Button>
              )}
            </For>
          </div>
          <DemoEditor
            compact
            filename="props.json"
            language="json"
            label="Edit Button props"
            value={source()}
            onChange={apply}
            diagnostics={
              error() ? [{ message: error(), length: source().length }] : []
            }
          />
          <Show when={error()}>
            <div role="status" class="lab-error">
              {error()}
            </div>
          </Show>
          <DemoEditor
            compact
            readOnly
            filename="invite.tsx"
            label="Button usage"
            value={`<Button {...props}
 onClick={() => toggle(true)}>
 ${booked() ? 'Edit RSVP' : 'RSVP'}
</Button>`}
          />
        </section>
      </div>
      <div class="bench-note flex flex-wrap items-center gap-4">
        <span>Explore the parts</span>
        <For each={['Button', 'Dialog', 'Input', 'Checkbox']}>
          {(item) => (
            <a
              href={'/docs/ui/components/' + item.toLowerCase()}
              class="text-primary-text underline underline-offset-4">
              {item}
            </a>
          )}
        </For>
      </div>
      <Show when={open()}>
        <Portal>
          <Dialog
            aria-labelledby={title}
            hidden={!open()}
            onDismiss={() => toggle(false)}>
            <DialogTitle id={title}>Prague after dark</DialogTitle>
            <DialogDescription>
              Try the form with Tab and Space. Escape closes it. Your RSVP stays
              in this preview.
            </DialogDescription>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!name().trim()) return
                save(name().trim() + (guest() ? ' + 1' : ' · Going'))
                toggle(false)
              }}>
              <label class="mt-5 grid gap-2 text-sm">
                Your name
                <Input
                  autofocus
                  required
                  maxLength={26}
                  value={name()}
                  onInput={(e) => type(e.currentTarget.value)}
                />
              </label>
              <label class="mt-4 flex items-center gap-2 text-sm">
                <Checkbox
                  checked={guest()}
                  onChange={(e) => addGuest(e.currentTarget.checked)}
                />
                Bring a guest
              </label>
              <DialogFooter>
                <Button variant="ghost" onClick={() => toggle(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!name().trim()}
                  variant={variant()}
                  size={size()}>
                  Save RSVP
                </Button>
              </DialogFooter>
            </form>
          </Dialog>
        </Portal>
      </Show>
    </div>
  )
}

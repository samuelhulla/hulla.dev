import { createSignal, createUniqueId } from 'solid-js'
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

export function InviteDialog(props: {
  title: string
  save: (name: string) => void
  close: () => void
}) {
  const [name, type] = createSignal('Ada')
  const [guest, addGuest] = createSignal(false)
  const title = createUniqueId()
  return (
    <Portal>
      <Dialog aria-labelledby={title} onDismiss={() => props.close()}>
        <DialogTitle id={title}>{props.title}</DialogTitle>
        <DialogDescription>
          Add your name to the guest list for this walk.
        </DialogDescription>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!name().trim()) return
            props.save(name().trim() + (guest() ? ' + 1' : ' · Going'))
            props.close()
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
            <Button variant="ghost" onClick={() => props.close()}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name().trim()}>
              Save RSVP
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </Portal>
  )
}

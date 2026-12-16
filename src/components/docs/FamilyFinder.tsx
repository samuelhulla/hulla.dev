import { For, createSignal, Show } from 'solid-js'
import { Input } from '@/components/input'
import { Checkbox } from '@/components/checkbox'
import registry from '@/data/generated/registry.json'
import { componentGroups } from '@/data/component-groups'
export default function FamilyFinder() {
  const [term, search] = createSignal('')
  const [native, setNative] = createSignal(false)
  const filtered = () =>
    componentGroups
      .map((group) => ({
        ...group,
        items: group.entries.filter((item) => {
          const id = item.href.split('/').pop()!
          return (
            (!native() || id in registry['react-native']) &&
            (item.title + ' ' + id)
              .toLowerCase()
              .replace(/[- ]/g, '')
              .includes(term().trim().toLowerCase().replace(/[- ]/g, ''))
          )
        }),
      }))
      .filter((group) => group.items.length)
  return (
    <div data-component-boundary>
      <div class="my-6 flex flex-wrap items-center gap-4">
        <div class="grow">
          <Input
            type="search"
            aria-label="Find a component"
            placeholder="Find a component…"
            value={term()}
            onInput={(e) => search(e.currentTarget.value)}
          />
        </div>
        <label class="inline-flex items-center gap-2 text-sm">
          <Checkbox
            checked={native()}
            onChange={(e) => setNative(e.currentTarget.checked)}
          />
          Supports React Native
        </label>
      </div>
      <Show when={!filtered().length}>
        No match. Clear the filter to browse every family.
      </Show>
      <For each={filtered()}>
        {(group) => (
          <section class="border-border border-t py-5">
            <strong class="font-semibold">{group.title}</strong>
            <div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              <For each={group.items}>
                {(item) => (
                  <a
                    href={item.href}
                    title={item.description}
                    class="text-primary-text text-sm underline-offset-4 hover:underline">
                    {item.title}
                  </a>
                )}
              </For>
            </div>
          </section>
        )}
      </For>
    </div>
  )
}

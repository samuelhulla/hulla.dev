import { For, createSignal, Show } from 'solid-js'
import { Input } from '@/components/input'
import { Presets } from '@/components/site/ExampleControls'
import registry from '@/data/generated/registry.json'
import { componentGroups } from '@/data/component-groups'
export default function FamilyFinder() {
  const [term, search] = createSignal('')
  const targets = {
    All: 'all',
    Astro: 'astro',
    React: 'react',
    Solid: 'solid',
    'React Native': 'react-native',
  } as const
  const [platform, setPlatform] = createSignal<keyof typeof targets>('All')
  const filtered = () =>
    componentGroups
      .map((group) => ({
        ...group,
        items: group.entries.filter((item) => {
          const id = item.href.split('/').pop()!
          return (
            (targets[platform()] === 'all' ||
              id in registry[targets[platform()] as keyof typeof registry]) &&
            (item.title + ' ' + id + ' ' + item.description)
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
            placeholder="Search by name or use, e.g. date…"
            value={term()}
            onInput={(e) => search(e.currentTarget.value)}
          />
        </div>
        <Presets
          label="Framework"
          values={Object.keys(targets) as (keyof typeof targets)[]}
          value={platform()}
          choose={setPlatform}
        />
      </div>
      <Show when={!filtered().length}>
        No components match. Try another term or choose All.
      </Show>
      <For each={filtered()}>
        {(group) => (
          <section class="border-border border-t py-5">
            <strong class="font-semibold">{group.title}</strong>
            <div class="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <For each={group.items}>
                {(item) => (
                  <a
                    href={item.href}

                    class="text-primary-text text-sm underline-offset-4 hover:underline">
                    {item.title}
                    <span class="text-muted-foreground mt-1 block text-[0.82rem] leading-5">
                      {item.description}
                    </span>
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

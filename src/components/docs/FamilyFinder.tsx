import { For, createMemo, createSignal, Show } from 'solid-js'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Tabs, TabsTrigger, TabsList, TabsContent } from '@/components/tabs'
import registry from '@/data/generated/registry.json'

const names = {
  astro: 'Astro',
  react: 'React',
  solid: 'Solid',
  'react-native': 'Native',
}
const targets = Object.keys(names) as (keyof typeof names)[]
export default function FamilyFinder() {
  const [term, search] = createSignal('')
  const [choice, choose] = createSignal('accordion')
  const matches = (target: keyof typeof names) =>
    Object.entries(registry[target]).filter(([name]) =>
      name.includes(term().toLowerCase().trim())
    )
  return (
    <div data-component-boundary class="my-7 min-w-0">
      <Tabs defaultValue="astro">
        <TabsList aria-label="Component framework" class="flex-wrap">
          <For each={targets}>
            {(target) => (
              <TabsTrigger value={target}>{names[target]}</TabsTrigger>
            )}
          </For>
        </TabsList>
        <div class="my-4">
          <Input
            type="search"
            aria-label="Filter component families"
            placeholder="Find a component, e.g. dialog"
            value={term()}
            onInput={(e) => search(e.currentTarget.value)}
          />
        </div>
        <For each={targets}>
          {(target) => {
            const results = createMemo(() => matches(target))
            const selected = createMemo(
              () =>
                results().find(([name]) => name === choice()) ?? results()[0]
            )
            return (
              <TabsContent value={target}>
                <div class="grid gap-5 text-sm sm:grid-cols-[minmax(9rem,2fr)_3fr]">
                  <div>
                    <p class="text-muted-foreground mb-2" aria-live="polite">
                      {results().length}{' '}
                      {results().length === 1 ? 'family' : 'families'}
                    </p>
                    <div
                      class="grid max-h-52 grid-cols-1 gap-1 overflow-y-auto"
                      role="group"
                      aria-label="Choose a family">
                      <For each={results()}>
                        {([name]) => (
                          <Button
                            variant={
                              selected()?.[0] === name ? 'secondary' : 'ghost'
                            }
                            aria-pressed={selected()?.[0] === name}
                            class="justify-start"
                            onClick={() => choose(name)}>
                            {name}
                          </Button>
                        )}
                      </For>
                    </div>
                  </div>
                  <Show
                    when={selected()}
                    fallback={
                      <p>
                        No matching family on this target. Try a different
                        framework or shorten the name.
                      </p>
                    }>
                    {(entry) => (
                      <div class="min-w-0" aria-live="polite">
                        <div class="mb-3 font-mono text-xs leading-6 break-words">
                          hulla ui add --framework {target} {entry()[0]}
                        </div>
                        <p class="text-muted-foreground mb-1">
                          Files in {entry()[0]}/
                        </p>
                        <For each={entry()[1]}>
                          {(file) => (
                            <div class="font-mono text-xs leading-6 break-all">
                              {file}
                            </div>
                          )}
                        </For>
                      </div>
                    )}
                  </Show>
                </div>
              </TabsContent>
            )
          }}
        </For>
      </Tabs>
    </div>
  )
}

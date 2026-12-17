import { createSignal, For, Show } from 'solid-js'
import { Choice, Feedback } from './Parts'
import type { componentImports } from '@/lib/component-imports'
import { Compare, Side } from './Comparison'

type Tree = ReturnType<typeof componentImports>['parts']
export default function InstallGraph(props: {
  plans: Record<string, { astro: Tree; 'react-native': Tree }>
}) {
  const [family, select] = createSignal('date-picker')
  return (
    <>
      <Choice
        label="Component to add"
        values={Object.keys(props.plans)}
        value={family()}
        choose={select}
      />
      <Compare>
        <For each={['astro', 'react-native'] as const}>
          {(target) => {
            const parts = () => props.plans[family()]![target]
            return (
              <Side label={target === 'astro' ? 'Astro' : 'React Native'}>
                <samp>
                  hulla ui add --framework {target} {family()}
                </samp>
                <div class="dependency-graph">
                  <For
                    each={parts()}
                    fallback={
                      <span>This component imports no other families.</span>
                    }>
                    {(p, index) => (
                      <div
                        style={{
                          'animation-delay': Math.min(index(), 6) * 55 + 'ms',
                        }}>
                        <a href={'/docs/ui/components/' + p.name}>{p.name}</a>
                        <small>from {p.via.join(' and ')}</small>
                      </div>
                    )}
                  </For>
                </div>
                <b>
                  {1 + parts().length}{' '}
                  {parts().length === 0 ? 'family' : 'families'} including{' '}
                  {family()}
                </b>
              </Side>
            )
          }}
        </For>
      </Compare>
      <Feedback>
        Each line shows a source folder and the components that import it.{' '}
        <Show
          when={family() === 'date-picker'}
          fallback="Shared helpers and npm dependencies are listed separately on each component page.">
          On Astro, time-picker brings in input. Both pickers use button, so
          there’s only one button folder to maintain.
        </Show>
      </Feedback>
    </>
  )
}

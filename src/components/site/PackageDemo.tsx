import ApiPlayground from './ApiPlayground'
import { createSignal, Match, Switch, lazy, Suspense, onMount } from 'solid-js'
import UiPlayground from './UiPlayground'
import ApiRequest from './ApiRequest'
import DatabasePlayground from './DatabasePlayground'
import StylePlayground from './StylePlayground'
import '@/styles/playgrounds.css'

const PackageWorkflowDemo = lazy(() => import('./PackageWorkflowDemo'))
export type DemoKind =
  'api' | 'ui' | 'db' | 'style' | 'control' | 'args' | 'gittar' | 'cli'
export default function PackageDemo(props: {
  kind: DemoKind
  compact?: boolean
}) {
  const [ready, setReady] = createSignal(false)
  onMount(() => setReady(true))
  return (
    <fieldset
      class="m-0 min-w-0 border-0 p-0"
      disabled={!ready()}
      aria-label={`${props.kind} package playground`}>
      <Switch>
        <Match when={props.kind === 'api'}>
          {props.compact ? <ApiRequest /> : <ApiPlayground />}
        </Match>
        <Match when={props.kind === 'db'}>
          <DatabasePlayground />
        </Match>
        <Match when={props.kind === 'style'}>
          <StylePlayground />
        </Match>
        <Match when={props.kind === 'ui'}>
          <UiPlayground />
        </Match>
        <Match
          when={
            props.kind === 'control' ||
            props.kind === 'args' ||
            props.kind === 'gittar' ||
            props.kind === 'cli'
          }>
          <Suspense
            fallback={
              <p class="text-muted-foreground text-sm">
                Loading working example…
              </p>
            }>
            <PackageWorkflowDemo
              kind={props.kind as 'control' | 'args' | 'gittar' | 'cli'}
            />
          </Suspense>
        </Match>
      </Switch>
    </fieldset>
  )
}

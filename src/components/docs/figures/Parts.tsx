import { For, type JSX } from 'solid-js'
export { Presets as Choice } from '@/components/site/ExampleControls'
export function Feedback(props: { children: JSX.Element }) {
  return (
    <div class="fig-note" role="status">
      {props.children}
    </div>
  )
}

type Point = {
  title: string
  detail: string
  icon:
    | 'screen'
    | 'chip'
    | 'database'
    | 'file'
    | 'phone'
    | 'server'
    | 'check'
    | 'folder'
  muted?: boolean
}
const glyphs = {
  screen:
    'M4 5H36V27H4ZM4 11H36M8 8h1m3 0h1M15 27v6m10-6v6M11 33h18M11 16l4 3-4 3m7 0h8',
  chip: 'M8 8H32V32H8ZM14 14H26V26H14ZM14 4v4m6-4v4m6-4v4M14 32v4m6-4v4m6-4v4M4 14h4m-4 6h4m-4 6h4M32 14h4m-4 6h4m-4 6h4',
  database:
    'M6 10a14 5 0 1 0 28 0a14 5 0 1 0-28 0M6 10v20a14 5 0 0 0 28 0V10M6 20a14 5 0 0 0 28 0M11 18v1m0 9v1',
  file: 'M9 4H24L32 12V36H9ZM24 4v9h8M14 19h13m-13 5h13m-13 5h7',
  phone:
    'M12 3H28Q31 3 31 6V34Q31 37 28 37H12Q9 37 9 34V6Q9 3 12 3ZM17 7h6m-6 26h6M14 16h12m-12 5h12m-12 5h6',
  server:
    'M5 6H35V17H5ZM5 23H35V34H5ZM10 11h1m3 0h1m-5 17h1m3 0h1M25 11h5m-5 17h5M9 17v6m22-6v6',
  check: 'M20 3l14 5v10q0 11-14 18Q6 29 6 18V8ZM13 19l5 5 10-11',
  folder: 'M4 30V8h12l4 5h15v6M4 32l5-13h29l-5 13Z',
}
export function Route(props: {
  points: Point[]
  edges: string[]
  reverse?: boolean
  pulse?: number
  blocked?: number
}) {
  const active = (index: number) =>
    index >= 0 &&
    !!props.edges[index] &&
    (props.blocked === undefined || index < props.blocked)
  const delay = (index: number) => {
    const earlier = props.edges
      .map((_, i) => i)
      .filter((i) => (props.reverse ? i > index : i < index))
    return earlier.filter(active).length * 0.42
  }
  return (
    <div class="fig-route fig-paper" style={{ '--nodes': props.points.length }}>
      <For each={props.points}>
        {(p, i) => (
          <div class="fig-station" data-muted={p.muted || undefined}>
            <For
              each={
                props.pulse && active(props.reverse ? i() : i() - 1)
                  ? [props.pulse]
                  : []
              }>
              {() => (
                <i
                  class="fig-arrival"
                  aria-hidden="true"
                  style={{
                    'animation-delay':
                      delay(props.reverse ? i() : i() - 1) + 0.4 + 's',
                  }}
                />
              )}
            </For>
            <svg
              viewBox="0 0 40 40"
              width="38"
              height="38"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
              stroke-linecap="round"
              aria-hidden="true">
              <path d={glyphs[p.icon]} />
            </svg>
            <strong>{p.title}</strong>
            <samp>{p.detail}</samp>
            {i() < props.points.length - 1 && (
              <div
                class="fig-wire"
                data-reverse={props.reverse || undefined}
                data-blocked={!active(i()) || undefined}>
                <span>{props.edges[i()]}</span>
                <For each={[props.pulse ?? 0]}>
                  {(n) => (
                    <i
                      style={{
                        'animation-delay': delay(i()) + 's',
                      }}
                      data-run={n}
                    />
                  )}
                </For>
              </div>
            )}
          </div>
        )}
      </For>
    </div>
  )
}

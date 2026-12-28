import { For, type JSX } from 'solid-js'
import CodeMirrorSurface from '@/components/site/CodeMirrorSurface'
import { Presets } from '@/components/site/ExampleControls'
import { Input } from '@/components/input'
import '@/styles/comparisons.css'

export function EditInput(props: {
  label: string
  value: string
  edit: (value: string) => void
  samples: Record<string, string>
}) {
  const keys = () => Object.keys(props.samples)
  return (
    <div class="compare-input">
      <label>
        {props.label}
        <Input
          aria-label={props.label}
          class="font-mono"
          value={props.value}
          maxLength={100}
          onInput={(e) => props.edit(e.currentTarget.value)}
        />
      </label>
      <Presets
        label={'Examples for ' + props.label}
        values={keys()}
        value={keys().find((k) => props.samples[k] === props.value)}
        choose={(key) => props.edit(props.samples[key]!)}
      />
    </div>
  )
}

export function SampleCode(props: { label: string; code: string }) {
  return (
    <div class="sample-code">
      <CodeMirrorSurface
        compact
        readOnly
        value={props.code}
        label={props.label}
      />
    </div>
  )
}

// Remount just the changed value, so an unchanged comparison stays still.
export function ResultText(props: { value: string }) {
  return (
    <For each={[props.value]}>
      {(value) => <span class="result-text">{value}</span>}
    </For>
  )
}

export function Compare(props: { children: JSX.Element }) {
  return (
    <div class="lesson-compare" aria-live="polite">
      {props.children}
    </div>
  )
}

export function Side(props: {
  label: string
  code?: string
  result?: string
  children?: JSX.Element
}) {
  return (
    <div class="lesson-side">
      <strong>{props.label}</strong>
      {props.code && <SampleCode code={props.code} label={props.label} />}
      {props.result !== undefined && (
        <samp>
          <ResultText value={props.result} />
        </samp>
      )}
      {props.children}
    </div>
  )
}

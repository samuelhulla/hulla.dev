import { createSignal, createMemo, Show, For } from 'solid-js'
import { option, parser } from '@hulla/args'
import { err, ok, type Result } from '@hulla/control'
import { style } from '@hulla/style'
import { twMerge } from 'tailwind-merge'
import { Compare, EditInput, Side, SampleCode } from './Comparison'
import { Feedback, Choice } from './Parts'

const quote = (v: unknown) => JSON.stringify(v) ?? 'undefined'
const labels = parser({ name: 'send', arguments: [option({ name: 'label' })] })
const exact = parser({
  name: 'send',
  arguments: [option({ name: 'label' })],
  settings: { caseSensitive: true },
})
export function Spelling() {
  const [name, set] = createSignal('Sam')
  const [sensitive, change] = createSignal('Default')
  const record = (argv: string[]) => {
    try {
      const arg = (sensitive() === 'Default' ? labels : exact).parse(argv)
        .arguments.label
      return `raw       ${quote(arg.raw)}\nvalue     ${quote(arg.value)}\ndetected  ${arg.detected}`
    } catch (e) {
      return e instanceof Error ? e.message : 'Invalid input'
    }
  }
  return (
    <>
      <EditInput
        label="Label text"
        samples={{ Name: 'Sam', File: 'README.md', Empty: '' }}
        value={name()}
        edit={set}
      />
      <Choice
        label="Name matching"
        values={['Default', 'Case sensitive']}
        value={sensitive()}
        choose={change}
      />
      <Compare>
        <Side
          label="Separate arguments"
          code={`cli.parse(['--label', ${quote(name())}])`}
          result={record(['--label', name()])}
        />
        <Side
          label="One argument"
          code={`cli.parse([${quote('--label=' + name())}])`}
          result={record(['--label=' + name()])}
        />
      </Compare>
      <Feedback>
        {!name()
          ? 'Both spellings set detected to true with an undefined value. The raw field keeps the original spelling.'
          : sensitive() === 'Default'
            ? 'With caseSensitive: false the parser lowercases the token containing the option name. A value after the equals sign is part of that token.'
            : 'With caseSensitive: true the parser keeps the original case. The option name must now match exactly too.'}
      </Feedback>
    </>
  )
}

const base = 'rounded px-2 md:px-6'
const defaultStyle = style()
const merged = style({ composer: twMerge })
export function Merging() {
  const [extra, set] = createSignal('px-4')
  const joined = () => defaultStyle.cn(base, extra())
  const result = () => merged.cn(base, extra())
  const removed = () =>
    joined()
      .split(/\s+/)
      .filter((c) => !result().split(/\s+/).includes(c))
  return (
    <>
      <EditInput
        label="Caller’s classes"
        value={extra()}
        edit={set}
        samples={{
          Base: 'px-4',
          Breakpoint: 'md:px-8',
          Both: 'px-4 md:px-8',
          Duplicate: 'rounded',
        }}
      />
      <SampleCode
        label="Same arguments"
        code={`cn('${base}', ${quote(extra())})`}
      />
      <Compare>
        <Side label="Default composer" code="const { cn } = style()">
          <samp class="merge-results">
            <For each={joined().split(/\s+/)}>
              {(token) => (
                <span data-dropped={removed().includes(token)}>{token} </span>
              )}
            </For>
          </samp>
        </Side>
        <Side
          label="Tailwind composer"
          code="const { cn } = style({ composer: twMerge })">
          <samp class="merge-results">
            <For each={result().split(/\s+/)}>
              {(token) => (
                <span data-kept={extra().split(/\s+/).includes(token)}>
                  {token}{' '}
                </span>
              )}
            </For>
          </samp>
        </Side>
      </Compare>
      <Feedback>
        <Show
          when={removed().length}
          fallback="Both composers returned the same classes. Exact duplicates already collapse with the default composer.">
          Tailwind’s merger removed <code>{removed().join(' ')}</code>. Classes
          at other breakpoints can still apply.
        </Show>
      </Feedback>
    </>
  )
}

export function Count() {
  const [input, edit] = createSignal('0')
  const parsed = createMemo((): Result<number, string> => {
    const n = Number(input())
    return input().trim() && Number.isInteger(n) && n >= 0
      ? ok(n)
      : err('Enter a non-negative whole number')
  })
  return (
    <>
      <EditInput
        label="Stock count"
        value={input()}
        edit={edit}
        samples={{ Zero: '0', Twelve: '12', Invalid: '-1', Blank: '' }}
      />
      <SampleCode
        label="Result value"
        code={`const result = parseCount(${quote(input())}) // ${parsed().isOk() ? 'Ok' : 'Err'}(${quote(parsed().unwrap())})`}
      />
      <Compare>
        <Side
          label="Test the unwrapped value"
          code={`result.unwrap()\n  ? 'Save'\n  : 'Show error'`}
          result={parsed().unwrap() ? 'Save' : 'Show error'}
        />
        <Side
          label="Match the branch"
          code={`result.match(\n  () => 'Save',\n  () => 'Show error',\n)`}
          result={parsed().match(
            () => 'Save',
            () => 'Show error'
          )}
        />
      </Compare>
      <Feedback>
        {parsed().isErr()
          ? 'The error message is a nonempty string, so the truthiness check would allow a bad count through.'
          : parsed().unwrap() === 0
            ? 'Zero is a valid count. Checking the value as a boolean would prevent you from marking the last item sold.'
            : 'A positive count passes both checks. Zero and invalid input expose the difference.'}
      </Feedback>
    </>
  )
}

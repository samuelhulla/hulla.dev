import { option, parser } from '@hulla/args'
import { err, ok, type Result } from '@hulla/control'
import { style } from '@hulla/style'
import { twMerge } from 'tailwind-merge'

type Example = { label: string; input: string; output: string; note: string }
const cli = parser({ name: 'send', arguments: [option({ name: 'label' })] })
function label(label: string, args: string[], note: string): Example {
  const { value, detected, raw } = cli.parse(args).arguments.label
  const quote = (v: unknown) => JSON.stringify(v) ?? 'undefined'
  return {
    label,
    input: ['send', ...args].join(' '),
    output: `detected   ${detected}\nvalue      ${quote(value)}\nraw        ${quote(raw)}`,
    note,
  }
}
const plain = style()
const tailwind = style({ composer: twMerge })
function combine(label: string, extra: string, note: string): Example {
  const base = 'rounded px-2 md:px-6'
  return {
    label,
    input: `cn('${base}', '${extra}')`,
    output: `Default     ${plain.cn(base, extra)}\nTailwind    ${tailwind.cn(base, extra)}`,
    note,
  }
}
function outcome(label: string, input: string, note: string): Example {
  const count = Number(input)
  const result: Result<number, string> =
    input.trim() && Number.isInteger(count) && count >= 0
      ? ok(count)
      : err('Enter a non-negative whole number')
  const display = result.match(
    (n) => `Count: ${n}`,
    (message) => `Invalid count: ${message}`
  )
  return {
    label,
    input: `parseCount('${input}')`,
    output: `isOk()     ${result.isOk()}\nunwrap()   ${JSON.stringify(result.unwrap())}\nmatch()    ${JSON.stringify(display)}`,
    note,
  }
}
export const examples = {
  spelling: [
    label('Space', ['--label', 'Sam'], 'The second word keeps its spelling.'),
    label(
      'Equals',
      ['--label=Sam'],
      'By default the parser lowercases the whole option token. Set caseSensitive to true to preserve Sam.'
    ),
    label(
      'Empty',
      ['--label='],
      'The option is present but has no value. Check both fields before printing a label.'
    ),
    label(
      'Missing',
      [],
      'No label was supplied. This is a good time to use a saved preference.'
    ),
  ],
  merging: [
    combine(
      'Duplicate',
      'rounded',
      'Both composers remove an exact duplicate.'
    ),
    combine(
      'Padding',
      'px-4',
      'Only the Tailwind composer recognizes two competing horizontal padding utilities. The breakpoint still applies.'
    ),
    combine(
      'Breakpoint',
      'md:px-8',
      'At medium widths the caller wants more room. The small-screen padding stays at px-2.'
    ),
  ],
  count: [
    outcome(
      'Twelve',
      '12',
      'Both methods can read the count. Only match formats it for the screen.'
    ),
    outcome(
      'Zero',
      '0',
      'Zero is a perfectly good count. A truthiness check on the value would lose it.'
    ),
    outcome(
      'Invalid',
      '-1',
      'unwrap returns the error string here. Use isOk before doing arithmetic.'
    ),
  ],
} satisfies Record<string, Example[]>

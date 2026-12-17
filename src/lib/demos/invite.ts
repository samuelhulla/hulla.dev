import type { SyntaxNode } from '@lezer/common'
import { children, expression, problem } from './source'
export const invitation = `<Card variant="elevated">
  <img src="/prague-night.png" alt="" />
  <CardHeader>
    <Badge variant="primary">
      Photo walk
    </Badge>
    <CardTitle>Prague after dark</CardTitle>
    <CardDescription>
      Friday, 20:30 · Petřín
    </CardDescription>
  </CardHeader>
  <CardFooter>
    <Button variant="primary" size="md"
      onClick={openForm}>RSVP</Button>
    {reservation()}
  </CardFooter>
</Card>`

export const variants = {
  Card: ['outline', 'elevated', 'ghost'],
  Button: ['primary', 'secondary', 'outline', 'inverted', 'ghost', 'danger'],
  Badge: ['neutral', 'primary', 'success', 'warning', 'danger'],
} as const
export const sizes = ['sm', 'md', 'lg'] as const
const tags = [
  'Card',
  'CardHeader',
  'CardTitle',
  'CardDescription',
  'CardFooter',
  'CardContent',
  'Badge',
  'Button',
  'img',
] as const
export type InviteToken = {
  from: number
  to: number
  prop?: string
  value?: { from: number; to: number }
}
export type InvitePart = {
  tokens: InviteToken[]
  name: (typeof tags)[number]
  props: Record<string, string | boolean>
  body: (InvitePart | string | null)[]
  from: number
  to: number
}
export function parseInvite(source: string) {
  const text = (node: SyntaxNode) => source.slice(node.from, node.to)
  const parts: InvitePart[] = []
  function element(node: SyntaxNode, depth: number): InvitePart {
    if (node.name !== 'JSXElement') problem(node, 'Start with a Card element.')
    if (depth > 10 || parts.length >= 40)
      problem(node, 'Keep this card to 40 elements and 10 levels.')
    const tag = node.firstChild!
    const label = tag.firstChild?.nextSibling
    if (!label) problem(tag, 'Choose a component.')
    const name = text(label) as InvitePart['name']
    if (!tags.includes(name))
      problem(label, 'Available here: ' + tags.join(', '))
    if (depth === 0 && name !== 'Card')
      problem(label, 'Keep Card as the outer component.')
    const end = node.getChild('JSXCloseTag')
    if (end && text(end).slice(2, -1).trim() !== name)
      problem(end, 'Close this component with </' + name + '>.')
    const tokens: InviteToken[] = [{ from: label.from, to: label.to }]
    const close = end?.getChild('JSXIdentifier')
    if (close) tokens.push({ from: close.from, to: close.to })
    const props: InvitePart['props'] = {}
    for (const attr of children(tag).slice(2, -1)) {
      if (attr.name !== 'JSXAttribute')
        problem(attr, 'Write each prop directly on the component.')
      const key = text(attr.firstChild!)
      const literal = attr.lastChild!
      tokens.push({
        from: attr.from,
        to: attr.to,
        prop: key,
        value:
          literal.name === 'JSXAttributeValue'
            ? { from: literal.from + 1, to: literal.to - 1 }
            : undefined,
      })
      const raw =
        attr.lastChild === attr.firstChild ? '{true}' : text(attr.lastChild!)
      if (Object.hasOwn(props, key))
        problem(attr, 'Remove the duplicate ' + key + ' prop.')
      if (
        key === 'onClick' &&
        name === 'Button' &&
        raw.replace(/\s+/g, '') === '{openForm}'
      ) {
        props.onClick = true
        continue
      }
      if (
        key === 'disabled' &&
        name === 'Button' &&
        ['{true}', '{false}'].includes(raw)
      ) {
        props.disabled = raw === '{true}'
        continue
      }
      const value = raw.slice(1, -1)
      if (attr.lastChild?.name !== 'JSXAttributeValue')
        problem(
          attr,
          'Use quoted prop values. The available click handler is {openForm}.'
        )
      if (
        name === 'img' &&
        (key === 'alt' || (key === 'src' && value === '/prague-night.png'))
      ) {
        props[key] = value
        continue
      }
      const options: readonly string[] | undefined =
        key === 'variant' && Object.hasOwn(variants, name)
          ? variants[name as keyof typeof variants]
          : key === 'size' && ['Badge', 'Button'].includes(name)
            ? sizes
            : undefined
      if (!options)
        problem(
          attr,
          name === 'img'
            ? 'Use the local image /prague-night.png.'
            : key + ' is unavailable on ' + name + ' in this preview.'
        )
      if (!options.includes(value))
        problem(
          attr.lastChild!,
          name + ' ' + key + ' accepts ' + options.join(', ') + '.'
        )
      props[key] = value
    }
    const part: InvitePart = {
      name,
      props,
      body: [],
      tokens,
      from: label.from,
      to: label.to,
    }
    parts.push(part)
    for (const child of children(node).slice(1)) {
      if (child === end || child.name === 'JSXCloseTag') continue
      if (name === 'img') problem(child, 'Use a self-closing image.')
      if (child.name === 'JSXText') {
        const words = text(child).replace(/\s+/g, ' ').trim()
        if (words) part.body.push(words)
      } else if (child.name === 'JSXElement') {
        if (name === 'Button' && text(child).startsWith('<Button'))
          problem(child, 'Place the buttons next to each other.')
        part.body.push(element(child, depth + 1))
      } else if (
        child.name === 'JSXEscape' &&
        text(child).replace(/\s+/g, '') === '{reservation()}'
      ) {
        tokens.push({ from: child.from, to: child.to, prop: 'reservation' })
        part.body.push(null)
      } else
        problem(child, 'Use text, another component or {reservation()} here.')
    }
    return part
  }
  return { root: element(expression(source), 0), parts }
}

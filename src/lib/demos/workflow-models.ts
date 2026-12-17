import { children, expression } from './source'
export function templateCall(options: {
  subpath: string
  update: string
  outDir: string
}) {
  return `import gittar from '@hulla/gittar'

await gittar({
  url: 'acme/starters',
  subpath: ${JSON.stringify(options.subpath)},
  update: ${JSON.stringify(options.update)},
  outDir: ${JSON.stringify(options.outDir)},
})`
}
export const templateSource = templateCall({
  subpath: 'web',
  update: 'never',
  outDir: './project-1',
})
export function templateOptions(source: string): {
  subpath: 'web' | 'api'
  update: 'always' | 'never' | 'commit'
  outDir: string
} {
  const script = source.replace(
    /^\s*import\s+gittar\s+from\s+['"]@hulla\/gittar['"];?/,
    ''
  )
  const root = expression(script)
  const call = root.name === 'AwaitExpression' ? root.lastChild : root
  const args = call?.getChild('ArgList')
  const obj = args?.getChild('ObjectExpression')
  if (
    !obj ||
    !args ||
    script.slice(call?.from, args.from).trim() !== 'gittar' ||
    children(args).length !== 3
  )
    throw Error('Pass one options object to gittar().')
  const value: Record<string, string> = {}
  for (const field of children(obj).slice(1, -1)) {
    if ([',', 'LineComment', 'BlockComment'].includes(field.name)) continue
    const key = field.getChild('PropertyDefinition')
    const literal = field.getChild('String')
    if (!key || !literal)
      throw Error(
        'Use plain property names and quoted strings in this preview.'
      )
    const name = script.slice(key.from, key.to)
    if (
      !['url', 'subpath', 'update', 'outDir'].includes(name) ||
      Object.hasOwn(value, name)
    )
      throw Error('Unexpected or repeated option: ' + name)
    const raw = script.slice(literal.from, literal.to)
    value[name] = raw.startsWith('"') ? JSON.parse(raw) : raw.slice(1, -1)
  }
  if (value.url !== 'acme/starters')
    throw Error(
      'Only the simulated acme/starters repository is available here.'
    )
  if (!value || (value.subpath !== 'web' && value.subpath !== 'api'))
    throw new Error(
      'This local template contains web/ and api/. Choose either subpath.'
    )
  if (!['always', 'never', 'commit'].includes(String(value.update)))
    throw new Error('Set update to always, never, or commit.')
  if (
    typeof value.outDir !== 'string' ||
    !value.outDir.trim() ||
    value.outDir.length > 80
  )
    throw new Error('Set outDir to a destination name of 1–80 characters.')
  return value as ReturnType<typeof templateOptions>
}

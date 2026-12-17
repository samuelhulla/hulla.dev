import registry from '@/data/generated/registry.json'
export const templateSource = `{
  "subpath": "web",
  "update": "never",
  "outDir": "./project-1"
}`

export function templateOptions(source: string): {
  subpath: 'web' | 'api'
  update: 'always' | 'never' | 'commit'
  outDir: string
} {
  const value = JSON.parse(source) as Record<string, unknown> | null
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

export const installSource = 'hulla ui add --framework astro button'
export function installPlan(source: string) {
  const tokens = source.trim().split(/\s+/)
  const index = tokens.indexOf('--framework', 3)
  if (tokens.slice(0, 3).join(' ') !== 'hulla ui add' || index === -1)
    throw new Error('Use hulla ui add --framework <framework> <component>.')
  const [, framework] = tokens.splice(index, 2)
  if (!framework || !Object.hasOwn(registry, framework))
    throw Error('Choose astro, react, solid or react-native.')
  const available: Record<string, string[]> =
    registry[framework as keyof typeof registry]
  const components = [...new Set(tokens.slice(3))]
  if (!components.length)
    throw Error('Supply at least one family, such as button.')
  return components.flatMap((name) => {
    if (!Object.hasOwn(available, name))
      throw Error(
        name +
          ' is unavailable for ' +
          framework +
          '. Check the component catalog.'
      )
    return available[name]!.map((file) => 'src/components/' + name + '/' + file)
  })
}

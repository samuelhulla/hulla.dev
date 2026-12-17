import registry from '@/data/generated/registry.json'
import { componentImports } from '@/lib/component-imports'
import { versions } from '@/data/versions'

type Target = keyof typeof registry
export const targets = Object.keys(registry) as Target[]
export type Project = { target: Target; installed: string[] }
export const emptyProject = (): Project => ({ target: 'astro', installed: [] })
export type Manual = Record<string, string>
export type Reply = {
  output: string
  project: Project
  failed?: boolean
  clear?: boolean
  choices?: { target: Target; names: string[] }
}
export function filesFor(project: Project, members = project.installed) {
  const files: Record<string, string[]> = registry[project.target]
  return members.flatMap((name) =>
    files[name]!.map((file) => 'src/components/' + name + '/' + file)
  )
}
const aliases: Record<string, string> = {
  a: 'add',
  ls: 'list',
  search: 'list',
  r: 'remove',
  i: 'init',
}
function has(target: string): target is Target {
  return Object.hasOwn(registry, target)
}
export function execute(
  source: string,
  project: Project,
  manual: Manual
): Reply {
  const result = (output: string, next = project): Reply => ({
    output,
    project: next,
  })
  const fail = (output: string): Reply => ({ output, project, failed: true })
  const words = source
    .trim()
    .replace(/^(\$ |bunx |npx |bun run )/, '')
    .split(/\s+/)
  if (words[0] === 'clear') return { ...result(''), clear: true }
  if (words[0] === 'tree' || words[0] === 'ls')
    return result(
      filesFor(project).join('\n') ||
        'No components yet. Try hulla ui add date-picker'
    )
  if (words[0] !== 'hulla')
    return fail(
      'Try hulla --help for CLI commands, tree for copied files or clear.'
    )
  if (words[1] === '--version' || words[1] === '-v') return result(versions.cli)
  const help = words.includes('-h') || words.includes('--help')
  const args = words.filter((w) => w !== '-h' && w !== '--help')
  if (['add', 'i'].includes(args[1] ?? '')) args[1] = 'install'
  if (args[1] === 'initialize') args[1] = 'init'
  if (args[1] === 'ui') {
    const action = args.findIndex(
      (w, i) =>
        i >= 2 &&
        (['list', 'add', 'init', 'remove'].includes(w) ||
          Object.hasOwn(aliases, w))
    )
    if (action > 2) args.splice(2, 0, ...args.splice(action, 1))
    if (args[2] && Object.hasOwn(aliases, args[2])) args[2] = aliases[args[2]]!
  }
  const command = args
    .slice(0, args[1] === 'ui' || args[1] === 'api' ? 3 : 2)
    .filter((w) => !w.startsWith('-'))
    .join(' ')
  if (help || ['hulla', 'hulla ui', 'hulla api'].includes(args.join(' '))) {
    const page = manual[command]
    return page
      ? result(page)
      : fail('Unknown command. Run hulla --help to see available commands.')
  }
  if (['hulla doctor', 'hulla ui --check'].includes(args.join(' ')))
    return result(
      `Preview project · ${project.target}\n@hulla/ui ${versions.ui} · ${project.installed.length} component folders\nOnly the in-memory project is visible here.`
    )
  if (
    args[1] !== 'ui' ||
    !['list', 'add', 'init', 'remove'].includes(args[2] ?? '')
  ) {
    return fail(
      'This terminal previews ui init, list, add, remove and doctor. For other commands, append --help.'
    )
  }
  const action = args[2]
  let target = project.target
  const names: string[] = []
  for (let i = 3; i < args.length; i++) {
    const word = args[i]!
    if (
      word === '-f' ||
      word === '--framework' ||
      word.startsWith('--framework=')
    ) {
      const name = word.includes('=') ? word.split('=')[1] : args[++i]
      if (!name || !has(name))
        return fail('Choose a framework: ' + targets.join(', '))
      target = name
    } else if (word === '--yes' || word === '-y') continue
    else if (word.startsWith('-'))
      return fail(
        'This preview supports --framework, --yes and --help. Remove ' +
          word +
          ' to try it here.'
      )
    else if (!names.includes(word)) names.push(word)
  }
  const available: Record<string, string[]> = registry[target]
  const all = Object.keys(available)
  const next = target === project.target ? project : { target, installed: [] }
  if (action === 'init')
    return result(
      `Configured ${target} · src/components\nTry hulla ui list card`,
      next
    )
  if (action === 'list' || (action === 'add' && !names.length)) {
    const compact = (s: string) => s.toLowerCase().replace(/[-_]/g, '')
    const matches = all.filter(
      (name) =>
        !names.length ||
        names.some((q) =>
          [name, ...available[name]!].some((v) =>
            compact(v).includes(compact(q))
          )
        )
    )
    if (!matches.length)
      return fail(
        'No match in ' + target + '. Run hulla ui list to see all families.'
      )
    return {
      ...result(
        `${matches.length} ${target} ${matches.length === 1 ? 'family' : 'families'} · choose one to install` +
          (matches.length <= 5 && action === 'list'
            ? '\n' +
              matches
                .map((name) => name + '  ' + available[name]!.join(', '))
                .join('\n')
            : '')
      ),
      choices: { target, names: matches },
    }
  }
  if (!names.length)
    return fail(
      'Choose a family with hulla ui list, then try hulla ui ' +
        action +
        ' card badge'
    )
  const unknown = names.find((n) => !Object.hasOwn(available, n))
  if (unknown)
    return fail('No ' + unknown + ' in ' + target + '. Try hulla ui list.')
  if (action === 'remove') {
    const absent = names.find((n) => !next.installed.includes(n))
    if (absent) return fail(absent + ' is not installed in this preview.')
    const left = next.installed.filter((n) => !names.includes(n))
    const affected = left.filter((n) =>
      componentImports(n, target).parts.some((p) => names.includes(p.name))
    )
    return result(
      'Removed ' +
        names.join(', ') +
        (affected.length ? '\nCheck imports in ' + affected.join(', ') : ''),
      { target, installed: left }
    )
  }
  const included = [
    ...new Set(
      names.flatMap((name) =>
        componentImports(name, target).parts.map((p) => p.name)
      )
    ),
  ].filter((n) => !names.includes(n))
  const added = names.concat(included)
  const installed = [...new Set([...next.installed, ...added])]
  const repeated = added.filter((n) => next.installed.includes(n))
  const count = filesFor(next, added).length
  return result(
    [
      `${target} · ${count} source ${count === 1 ? 'file' : 'files'}`,
      'Requested  ' + names.join(', '),
      included.length ? 'Imported   ' + included.join(', ') : '',
      repeated.length ? 'Existing   ' + repeated.join(', ') : '',
      'Open a folder in the project to inspect its files.',
    ]
      .filter(Boolean)
      .join('\n'),
    { target, installed }
  )
}
export function complete(line: string, project: Project, manual: Manual) {
  const tokens = line.split(/\s+/)
  const partial = tokens.pop() ?? ''
  const prefix = tokens.join(' ')
  const pool =
    prefix.endsWith('--framework') || prefix.endsWith('-f')
      ? targets
      : /^hulla ui (add|remove|list)\b/.test(prefix)
        ? [...Object.keys(registry[project.target]), '--framework', '--help']
        : [
            ...new Set(
              Object.keys(manual)
                .filter((cmd) => cmd.startsWith(prefix ? prefix + ' ' : ''))
                .map((cmd) => cmd.split(' ')[tokens.length]!)
                .concat('--help')
            ),
          ]
  return pool
    .filter((word) => word.startsWith(partial))
    .map((word) => [...tokens, word].join(' '))
}

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import ts from 'typescript'
import { versions } from '../src/data/docs'
import packages from './reference-lock.json'

type Entry = { name: string; kind: string; declaration: string; doc: string }
type Section = { path: string; entries: Entry[] }
const temp = mkdtempSync(join(tmpdir(), 'hulla-docs-'))
const modules = join(temp, 'node_modules')
const output = 'src/data/generated/reference.json'
const sections: Record<string, Section[]> = {}
const targets = new Map<string, { section: Section; file: string }>()
async function readPackage(name: string, version: string, integrity: string) {
  const slug = name.split('/').pop()
  const response = await fetch(
    'https://registry.npmjs.org/' + name + '/-/' + slug + '-' + version + '.tgz'
  )
  if (!response.ok) throw Error(name + ' ' + response.status)
  const data = Buffer.from(await response.arrayBuffer())
  if (
    'sha512-' + createHash('sha512').update(data).digest('base64') !==
    integrity
  )
    throw Error('Integrity mismatch for ' + name)
  const dir = join(modules, name)
  mkdirSync(dir, { recursive: true })
  execFileSync('tar', ['xz', '--strip-components', '1', '-C', dir], {
    input: data,
  })
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  if (pkg.name !== name || pkg.version !== version)
    throw Error(name + ' version mismatch')
  return pkg
}

function commandHelp(bin: string, command: string[] = []): Entry[] {
  const help = execFileSync('bun', [bin, ...command, '--help'], {
    cwd: temp,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  })
    .replace(/^│  ?/gm, '')
    .replace(/^│$/gm, '')
    .trim()
  const subcommands = help.match(/Commands:\n([\s\S]*?)\n\n/)?.[1] ?? ''
  const children = [...subcommands.matchAll(/^ {2}([\w-]+)/gm)].map(
    (m) => m[1]!
  )
  return [
    {
      name: ['hulla', ...command].join(' '),
      kind: 'command',
      declaration: help.slice(help.indexOf('Usage:')),
      doc: '',
    },
    ...children.flatMap((child) => commandHelp(bin, [...command, child])),
  ]
}
async function collect() {
  for (const [kind, items] of Object.entries(packages)) {
    const version = versions[kind as keyof typeof versions]
    const group: Section[] = (sections[kind] = [])
    const pkgs = await Promise.all(
      Object.entries(items).map(([name, hash]) =>
        readPackage(name, version, hash)
      )
    )
    for (const pkg of pkgs) {
      if (pkg.name === 'hulla') {
        group.push({
          path: 'hulla',
          entries: commandHelp(join(modules, pkg.name, pkg.bin)),
        })
        continue
      }
      const exportsMap = Object.keys(pkg.exports ?? {}).some((p) =>
        p.startsWith('.')
      )
        ? pkg.exports
        : { '.': pkg.exports }
      for (const [subpath, raw] of Object.entries(exportsMap)) {
        const entry = raw as {
          types?: string
          import?: { types?: string }
          browser?: { types?: string }
        }
        const types =
          entry?.types ??
          entry?.import?.types ??
          (subpath === '.' ? pkg.types : null)
        if (!types) {
          if (
            subpath.endsWith('.json') ||
            pkg.name.includes('postgres-') ||
            subpath === './bin/uigen'
          )
            continue
          throw Error(pkg.name + subpath + ' missing declaration')
        }
        const name = pkg.name + subpath.slice(1)
        for (const [path, f] of [
          [name, types],
          ...(entry.browser?.types && entry.browser.types !== types
            ? [[name + ' (browser)', entry.browser.types]]
            : []),
        ]) {
          const section = { path, entries: [] }
          targets.set(path, { file: resolve(modules, pkg.name, f), section })
          group.push(section)
        }
      }
    }
  }
}
function generate() {
  const program = ts.createProgram(
    [...targets.values()].map((t) => t.file),
    {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      skipLibCheck: true,
      types: [],
    }
  )
  const checker = program.getTypeChecker()
  const printer = ts.createPrinter({ removeComments: true })
  const display = ts.displayPartsToString
  for (const [path, { section, file }] of targets) {
    const source = program.getSourceFile(file)
    const mod = source && checker.getSymbolAtLocation(source)
    if (!mod) throw Error(path + ' missing module ' + file)
    for (const exp of checker.getExportsOfModule(mod)) {
      const sym =
        exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp
      const declarations = sym.declarations ?? exp.declarations
      if (!declarations) throw Error(path + ' missing ' + exp.name)
      const doc =
        display(sym.getDocumentationComment(checker)) ||
        display(exp.getDocumentationComment(checker))
      const tags = sym
        .getJsDocTags(checker)
        .filter((t) => t.text)
        .map((t) => '@' + t.name + ' ' + display(t.text))
      const kind =
        sym.flags & ts.SymbolFlags.Class
          ? 'class'
          : sym.flags & ts.SymbolFlags.Function
            ? 'function'
            : sym.flags & ts.SymbolFlags.Value
              ? 'value'
              : 'type'
      const declaration = declarations
        .map((d) => {
          const node = ts.isVariableDeclaration(d) ? d.parent : d
          return printer.printNode(
            ts.EmitHint.Unspecified,
            node,
            node.getSourceFile()
          )
        })
        .join('\n')
      section.entries.push({
        name: exp.name,
        kind,
        doc: [doc, ...tags].join('\n\n').trim(),
        declaration,
      })
    }
    section.entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    if (!section.entries.length) throw Error('Empty ' + path)
  }
}
async function registry() {
  const res = await fetch(
    'https://raw.githubusercontent.com/hulladev/ui/v' +
      versions.ui +
      '/generated/ui.manifest.json'
  )
  if (!res.ok) throw Error('Cannot read the tagged UI registry')
  const bytes = Buffer.from(await res.arrayBuffer())
  if (
    createHash('sha256').update(bytes).digest('hex') !==
    'b9f6279e215d874e7c3008c97bb1c6017bed217ee8d7a52173bb8a6f36b1d98d'
  )
    throw Error('Check the tagged UI manifest before updating its digest')
  const { files, library } = JSON.parse(bytes.toString())
  const index: Record<string, Record<string, string[]>> = {}
  for (const [name, component] of Object.entries(
    library.components as Record<string, { frameworks: string[] }>
  )) {
    for (const framework of component.frameworks) {
      const prefix = framework + '/' + name + '/'
      const family = Object.keys(files)
        .filter(
          (path) =>
            path.startsWith(prefix) && /\.(?:astro|css|tsx?)$/.test(path)
        )
        .map((path) => path.slice(prefix.length))
      if (!family.length) throw Error('Missing component: ' + prefix)
      const target = (index[framework] ??= {})
      target[name] = family
    }
  }
  return index
}
function emit(file: string, data: unknown) {
  const result = JSON.stringify(data) + '\n'
  if (process.argv.includes('--check')) {
    if (result !== readFileSync(file, 'utf8'))
      throw Error('Run bun run reference:generate')
  } else writeFileSync(file, result)
}
try {
  await collect()
  generate()
  const catalog = await registry()
  emit(output, sections)
  emit('src/data/generated/registry.json', catalog)
  for (const [name, group] of Object.entries(sections))
    console.log(name, group.length, group.flatMap((g) => g.entries).length)
} finally {
  rmSync(temp, { recursive: true, force: true })
}

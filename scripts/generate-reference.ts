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
import { versions } from '../src/data/versions'
import packages from './reference-lock.json'

import type {
  ReferenceEntry as Entry,
  ReferenceModule as Section,
  ReferenceField,
  ReferenceCall,
} from '../src/lib/reference-types'
const temp = mkdtempSync(join(tmpdir(), 'hulla-docs-'))
const modules = join(temp, 'node_modules')
const output = 'src/data/generated/reference.json'
const sections: Record<string, Section[]> = {}
const sources = new Map<string, string>()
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
  sources.set(name, version)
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
  // Preserve type spelling from the published declarations. Using typeToString
  // on an unresolved peer would silently replace its type with "any".
  const print = (n: ts.Node) =>
    printer.printNode(ts.EmitHint.Unspecified, n, n.getSourceFile())
  const local = (node: ts.Node) =>
    node.getSourceFile().fileName.includes('/node_modules/@hulla/')
  // TypeScript treats an inline scoped package name as a JSDoc tag.
  // Rejoin it with the sentence on symbols, signatures and properties.
  function description(sym: ts.Signature | ts.Symbol) {
    const tags = 'flags' in sym ? sym.getJsDocTags(checker) : sym.getJsDocTags()
    const text = display(sym.getDocumentationComment(checker))
    const scopes = tags.filter(
      (t) => t.name === 'hulla' && display(t.text).startsWith('/')
    )
    return [text, ...scopes.map((t) => '@hulla' + display(t.text))]
      .join(' ')
      .trim()
  }
  function members(t: ts.Type): ReferenceField[] {
    if (t.isUnion() || t.flags & ts.TypeFlags.TypeParameter) return []
    return checker.getPropertiesOfType(t).flatMap((prop): ReferenceField[] => {
      const d = prop.valueDeclaration ?? prop.declarations?.[0]
      if (!d || !local(d) || prop.name.startsWith('__@')) return []
      const flags = ts.getCombinedModifierFlags(d)
      if (flags & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected))
        return []
      const name = prop.name
      const readonly = Boolean(flags & ts.ModifierFlags.Readonly)
      const optional = Boolean(prop.flags & ts.SymbolFlags.Optional)
      const doc = description(prop)
      let type = ''
      if (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) {
        if (d.name && ts.isPrivateIdentifier(d.name)) return []
        if (d.type) type = print(d.type)
      } else if (ts.isMethodSignature(d) || ts.isMethodDeclaration(d)) {
        type = (prop.declarations ?? [d])
          .map((m) => print(m).replace(/;$/, ''))
          .join('\n')
      } else if (ts.isGetAccessorDeclaration(d) && d.type) type = print(d.type)
      if (!type) return []
      // A reference such as "typeof migration" points to an unexported
      // function. Its call signature is the useful part for the reader.
      if (type.startsWith('typeof ')) {
        const signatures = checker.getSignaturesOfType(
          checker.getTypeOfSymbolAtLocation(prop, d),
          ts.SignatureKind.Call
        )
        if (signatures.length)
          type = signatures
            .map((s) =>
              checker.signatureToString(
                s,
                d,
                ts.TypeFormatFlags.NoTruncation |
                  ts.TypeFormatFlags.WriteArrowStyleSignature
              )
            )
            .join('\n')
      }
      return [{ name, type, doc, readonly, optional }]
    })
  }
  function callInfo(signature: ts.Signature): ReferenceCall[] {
    const s = signature.getDeclaration()
    if (!s || !local(s)) return []
    const parameters = s.parameters.map((p) => {
      const sym = checker.getSymbolAtLocation(p.name)
      return {
        name: print(p.name),
        optional: !!p.questionToken || !!p.initializer,
        rest: !!p.dotDotDotToken,
        type: p.type ? print(p.type) : '',
        doc: sym ? description(sym) : '',
        ...(p.type &&
        ts.isTypeReferenceNode(p.type) &&
        /^(options|config|init|settings)$/.test(print(p.name))
          ? { properties: members(checker.getTypeAtLocation(p.type)) }
          : {}),
      }
    })
    return [
      {
        parameters,
        generics: s.typeParameters?.map(print) ?? [],
        doc: description(signature),
        returns: s.type ? print(s.type) : '',
      },
    ]
  }
  function location(node: ts.Declaration) {
    const fileName = node
      .getSourceFile()
      .fileName.split('/node_modules/')
      .at(-1)!
    const pkg = fileName.split('/').slice(0, 2).join('/')
    const version = sources.get(pkg)
    if (!version) throw Error('Missing source for ' + fileName)
    const source =
      'https://unpkg.com/' + pkg + '@' + version + fileName.slice(pkg.length)
    const line =
      node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line +
      1
    return { source, line }
  }
  // Resolve aliases using symbol identity, not text matches. Two adapters
  // can both export "Options" without referring to the same declaration.
  const exportsBySymbol = new Map<ts.Symbol, Entry[]>()
  const pending = new Map<Entry, Map<string, ts.Symbol>>()
  function references(declarations: readonly ts.Declaration[], sym: ts.Symbol) {
    const refs = new Map<string, ts.Symbol>()
    function visit(n: ts.Node) {
      const name = ts.isTypeReferenceNode(n)
        ? n.typeName
        : ts.isTypeQueryNode(n)
          ? n.exprName
          : ts.isExpressionWithTypeArguments(n)
            ? n.expression
            : undefined
      if (name && ts.isIdentifier(name)) {
        const t = checker.getSymbolAtLocation(name)
        const target =
          t && t.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(t) : t
        if (target && target !== sym && target.declarations?.some(local))
          refs.set(name.text, target)
      }
      ts.forEachChild(n, visit)
    }
    declarations.forEach(visit)
    return refs
  }
  for (const [path, { section, file }] of targets) {
    const source = program.getSourceFile(file)
    const mod = source && checker.getSymbolAtLocation(source)
    if (!mod) throw Error(path + ' missing module ' + file)
    for (const exp of checker.getExportsOfModule(mod)) {
      const sym =
        exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp
      const declarations = sym.declarations ?? exp.declarations
      if (!declarations) throw Error(path + ' missing ' + exp.name)
      const doc = description(sym) || description(exp)
      const tags = sym
        .getJsDocTags(checker)
        .filter(
          (t) =>
            t.text && !(t.name === 'hulla' && display(t.text).startsWith('/'))
        )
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
      const node = declarations[0]!
      const { source, line } = location(node)
      const type =
        kind === 'type' || kind === 'class'
          ? checker.getDeclaredTypeOfSymbol(sym)
          : checker.getTypeOfSymbolAtLocation(sym, node)
      const fields = members(type)
      const calls = (
        kind === 'class'
          ? checker
              .getTypeOfSymbolAtLocation(sym, node)
              .getConstructSignatures()
          : type.getCallSignatures()
      ).flatMap(callInfo)
      const entry: Entry = {
        source,
        line,
        ...(fields.length ? { fields } : {}),
        ...(calls.length ? { calls } : {}),
        name: exp.name,
        kind,
        doc: [doc, ...tags].join('\n\n').trim(),
        declaration,
      }
      section.entries.push(entry)
      const list = exportsBySymbol.get(sym) ?? []
      list.push(entry)
      exportsBySymbol.set(sym, list)
      pending.set(entry, references(declarations, sym))
    }
    section.entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    if (!section.entries.length) throw Error('Empty ' + path)
  }
  for (const [entry, refs] of pending) {
    for (const [name, sym] of refs) {
      const target = exportsBySymbol.get(sym)?.[0]
      if (target) {
        ;(entry.links ??= {})[name] =
          target.source + '#' + target.line + '#' + target.name
      }
    }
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
    '1b49776a3033a7cad21fce792cbfcf6d4f884f61c8a9e022de22c8d4bb0794fd'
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

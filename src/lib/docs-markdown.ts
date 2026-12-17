import { examples } from '../data/worked-examples'
import { componentGroups } from '../data/component-groups'
import registry from '@/data/generated/registry.json'
import { reference, type ReferenceKind } from '@/lib/reference'
import { paths as setupPaths } from '@/data/paths'
import type {
  Code,
  Heading,
  InlineCode,
  List,
  ListItem,
  Paragraph,
  PhrasingContent,
  Root,
  RootContent,
  Strong,
  Text,
} from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { packagePreviews } from '@/data/package-previews'

const DOCS_ORIGIN = 'https://hulla.dev'

type MarkdownNode = RootContent | PhrasingContent

type LooseNode = {
  lang?: string | null
  type: string
  name?: string | null
  value?: string
  url?: string
  ordered?: boolean | null
  spread?: boolean | null
  attributes?: unknown[]
  children?: LooseNode[]
}

type MdxAttribute = {
  type: string
  name?: string
  value?: string | { data?: { estree?: unknown } }
}

export type MarkdownDocument = {
  title: string
  description: string
  usefulFor?: readonly string[]
  tutorial?: {
    outcome: string
    prerequisites: { title: string; href?: string }[]
  }
  body: string
}

export function renderMarkdownDocument({
  title,
  description,
  usefulFor = [],
  tutorial,
  body,
}: MarkdownDocument): string {
  const sections = [
    `# ${title}`,
    `> ${description}`,
    usefulFor.length
      ? `## Useful when\n\n${usefulFor.map((item) => `- ${item}`).join('\n')}`
      : '',
    tutorial
      ? `## What you'll build\n\n${tutorial.outcome}\n\n### Before you start\n\n${tutorial.prerequisites.map((item) => `- ${item.href ? `[${item.title}](${markdownDocsUrl(item.href)})` : item.title}`).join('\n')}`
      : '',
    cleanMdxForAgents(body),
  ]

  return `${sections.filter(Boolean).join('\n\n').trim()}\n`
}

export function cleanMdxForAgents(source: string): string {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkGfm)
    .use(remarkStringify, {
      bullet: '-',
      fences: true,
      listItemIndent: 'one',
    })
  const tree = processor.parse(source) as Root & LooseNode

  tree.children = transformChildren(tree.children ?? []) as RootContent[]

  return processor.stringify(tree).trim()
}

function transformChildren(children: readonly LooseNode[]): LooseNode[] {
  return children.flatMap((node): LooseNode[] => {
    if (node.type === 'mdxjsEsm') return []

    if (node.type === 'blockquote') {
      const first = node.children?.[0]?.children?.[0]
      const marker =
        first?.type === 'text'
          ? first.value?.match(
              /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|SUCCESS)\](?: ([^\n]+))?(?:\n|$)/
            )
          : undefined
      if (marker && first) {
        first.value = first.value!.slice(marker[0].length)
        const kind = marker[1]!.toLowerCase()
        const label = kind[0]!.toUpperCase() + kind.slice(1)
        return [
          {
            type: 'blockquote',
            children: [
              paragraph([
                strong([text(`${label}${marker[2] ? `: ${marker[2]}` : ''}`)]),
              ]),
              ...transformChildren(node.children ?? []),
            ],
          },
        ]
      }
    }

    if (node.type === 'mdxJsxFlowElement') {
      return renderFlowComponent(node)
    }

    if (node.type === 'mdxJsxTextElement') {
      if (node.name === 'code') {
        return [inlineCode(componentText(node))]
      }
      if (node.name === 'StepperIndicator') return []
      if (node.name === 'StepperDescription') {
        return [text(componentText(node))]
      }
      if (node.name === 'DocsStepperHeading') {
        return [strong([text(componentText(node))])]
      }
      if (node.name === 'CollapsibleTrigger') {
        return [strong([text(componentText(node))])]
      }
      if (node.name === 'StepperContent') return stepperContent(node)
      if (node.name && /^[A-Z]/.test(node.name)) {
        throw new Error(
          `Add an AI Markdown fallback for the ${node.name} MDX component.`
        )
      }
      return transformChildren(node.children ?? [])
    }

    if (
      node.type === 'mdxFlowExpression' ||
      node.type === 'mdxTextExpression'
    ) {
      return node.value ? [text(node.value)] : []
    }

    if (node.type === 'link' && node.url) {
      node.url = markdownDocsUrl(node.url)
    }

    if (node.children) {
      node.children = transformChildren(node.children)
      if (
        node.children.length === 0 &&
        ['paragraph', 'blockquote', 'listItem', 'list'].includes(node.type)
      ) {
        return []
      }
    }

    return [node]
  })
}

function renderFlowComponent(node: LooseNode): LooseNode[] {
  const name = node.name ?? ''

  switch (name) {
    case 'Alert':
      return alert(node)
    case 'DocsPackageManagerCommand':
      return packageManagerCommands(node)
    case 'DocsCodeDiff':
      return codeDiff(node)
    case 'DocsLanguageTabs':
      return docsLanguageTabs(node)
    case 'DocsGuideLinks':
      return guideLinks(node)
    case 'DocsConceptFlow':
      return conceptFlow(node)
    case 'DocsContractPath':
      return contractPath()
    case 'DocsProjectBoundary':
      return projectBoundary()
    case 'CatalogExample':
    case 'NativeExample':
      return []
    case 'ComponentFiles': {
      const id = String(componentProp(node, 'family'))
      const extra = componentProp(node, 'extras')
      const native = componentProp(node, 'nativeExtras')
      return Object.entries(registry).flatMap(
        ([target, families]): LooseNode[] =>
          id in families
            ? [
                {
                  type: 'code',
                  lang: 'sh',
                  value: [
                    'hulla ui add --framework',
                    target,
                    id,
                    target === 'astro'
                      ? extra
                      : target === 'react-native'
                        ? native
                        : '',
                  ]
                    .filter(Boolean)
                    .join(' '),
                },
              ]
            : []
      )
    }
    case 'FamilyFinder':
      return componentGroups.flatMap((group) => [
        heading(3, group.title),
        ...group.entries.map((item) =>
          paragraph([
            {
              type: 'link',
              url: markdownDocsUrl(item.href),
              children: [text(item.title)],
            },
            text(' — ' + item.description),
          ])
        ),
      ])
    case 'ExportIndex':
      return reference(
        componentProp(node, 'kind') as ReferenceKind
      ).groups.flatMap(({ group, pages }): LooseNode[] => [
        heading(2, group),
        ...pages.map((page) =>
          paragraph([
            {
              type: 'link',
              url: markdownDocsUrl(page.href),
              children: [text(page.title)],
            },
            text(' — ' + page.description),
          ])
        ),
      ])
    case 'Illustration':
      return [
        paragraph([strong([text(String(componentProp(node, 'title')))])]),
        paragraph([text(String(componentProp(node, 'summary')))]),
      ]
    case 'WorkedExample':
      return examples[
        componentProp(node, 'kind') as keyof typeof examples
      ].flatMap(({ input, output, note }): LooseNode[] => [
        { type: 'code', lang: 'text', value: input + '\n' + output },
        paragraph([text(note)]),
      ])
    case 'PathPicker':
      return setupPaths[String(componentProp(node, 'kind'))]!.flatMap(
        ({ title, reason, steps, links }) => [
          paragraph([strong([text(title)]), text(' · ' + steps.join(' → '))]),
          paragraph([text(reason)]),
          ...links.map(([label, href]) =>
            paragraph([
              {
                type: 'link',
                url: markdownDocsUrl(href),
                children: [text(label)],
              },
            ])
          ),
        ]
      )
    case 'PackageDemoFrame':
      return packageDemo(node)
    case 'TabsContent':
      return [
        heading(3, String(componentProp(node, 'aria-label'))),
        ...transformChildren(node.children ?? []),
      ]
    case 'BindingChoices':
    case 'DatabaseChoices':
    case 'Stepper':
    case 'StepperItem':
    case 'StepperPanel':
    case 'Collapsible':
    case 'CollapsibleContent':
      return transformChildren(node.children ?? [])
    case 'CollapsibleTrigger':
      return [paragraph([strong([text(componentText(node))])])]
    case 'StepperIndicator':
      return []
    case 'StepperContent':
      return stepperContent(node)
    case 'StepperDescription':
      return [paragraph([text(componentText(node))])]
    case 'DocsStepperHeading':
      return [heading(2, componentText(node))]
    case 'p': {
      const children = transformChildren(node.children ?? [])
      return children.length ? [paragraph(children as PhrasingContent[])] : []
    }
    case 'TableOfContentsSection':
      return transformChildren(node.children ?? [])
    case 'ReadingCounter':
      return []
    default:
      if (/^[A-Z]/.test(name)) {
        throw new Error(
          `Add an AI Markdown fallback for the ${name} MDX component.`
        )
      }
      return transformChildren(node.children ?? [])
  }
}

function packageDemo(node: LooseNode): LooseNode[] {
  const kind = componentProp(node, 'kind')
  if (typeof kind !== 'string' || !Object.hasOwn(packagePreviews, kind))
    throw new Error('PackageDemoFrame requires a known package kind.')
  const preview = packagePreviews[kind as keyof typeof packagePreviews]
  if (componentProp(node, 'scene') !== undefined) {
    const scenes: Record<string, string> = {
      ui: 'Remove a book and follow keyboard focus to the next action.',
      cli: 'Compare the local Button file with a clean copy.',
      gittar:
        'Try copying the same file twice without overwriting local edits.',
    }
    return [paragraph([text(scenes[kind] ?? preview.caption)])]
  }
  if (componentProp(node, 'compact') !== undefined) {
    return [
      paragraph([
        strong([text('Interactive example: ')]),
        text(
          kind === 'api'
            ? 'Reserve A7 twice. Status 201 gives the caller a ticket and 409 identifies the taken seat. Seat 13 fails validation before the handler runs.'
            : ((
                {
                  control:
                    'Each JSON line produces a separate result. A broken line leaves the other titles available.',
                  args: 'An explicit count takes precedence over printer settings. Invalid counts stop the print job.',
                  style:
                    'Change the pass and override its padding. Responsive spacing still applies at the breakpoint.',
                } as Record<string, string>
              )[kind] ?? preview.caption)
        ),
      ]),
    ]
  }
  const sample: Code[] = preview.code
    ? [{ type: 'code', lang: preview.language, value: preview.code }]
    : []
  const boundaries: Record<string, string> = {
    api: 'A real TypeScript compiler checks the profile handler and the client against the response contract. It makes no network request to an API. The presets replace all three files.',
    db: 'Each keystroke writes to SQLite in this tab. The example does not connect to PostgreSQL. The app receives the updated list through a subscription. Baking an order runs a mutation that sets baked to true. Reloading clears this in-memory database.',
    style:
      'The editor runs the style module in a worker using @hulla/style and cn. The guides measure the padding on each side of the button. If an edit fails, the preview keeps its last working result.',
    ui: 'The Solid JSX example composes Card, Badge and Button. The button opens a Dialog with Input and Checkbox controls. Saving updates the reservation in CardFooter.',
    control:
      'The editor uses @hulla/control to report invalid JSON and out-of-range replica counts. Nothing is deployed.',
    args: 'The terminal runs @hulla/args and Zod on whitespace-separated tokens. Invalid input and omitted options remain distinct. No shell command or preview server runs.',
    gittar:
      'A local filesystem model shows separate editable project copies and an unchanged cached template. No repository is downloaded or files written.',
    cli: 'The browser terminal shows the CLI help and models UI commands in memory. Run hulla ui list card, then hulla ui add date-picker --framework solid to inspect the component files and their imports.',
  }
  const boundary = boundaries[kind]!
  return [
    paragraph([strong([text('Interactive example: ')]), text(preview.caption)]),
    paragraph([text(boundary)]),
    ...sample,
    paragraph([
      {
        type: 'link',
        url: `${DOCS_ORIGIN}/guides/${kind}/quick-start.md`,
        children: [text('Build the working example')],
      },
    ]),
  ]
}

function alert(node: LooseNode): LooseNode[] {
  const titleNode = findComponent(node, 'AlertTitle')
  const descriptionNode = findComponent(node, 'AlertDescription')
  const titleValue = titleNode ? componentText(titleNode) : ''
  const description = descriptionNode
    ? transformChildren(descriptionNode.children ?? [])
    : []
  const children: LooseNode[] = []

  if (titleValue) children.push(paragraph([strong([text(titleValue)])]))
  if (description.length > 0) {
    if (description.some((child) => child.type === 'paragraph')) {
      children.push(...description)
    } else {
      children.push(paragraph(description as PhrasingContent[]))
    }
  }

  return children.length > 0 ? [{ type: 'blockquote', children }] : []
}

function findComponent(node: LooseNode, name: string): LooseNode | undefined {
  for (const child of node.children ?? []) {
    if (
      (child.type === 'mdxJsxFlowElement' ||
        child.type === 'mdxJsxTextElement') &&
      child.name === name
    ) {
      return child
    }
    const nested = findComponent(child, name)
    if (nested) return nested
  }
  return undefined
}

function componentText(node: LooseNode): string {
  if (node.value) return node.value
  return (node.children ?? []).map(componentText).join('')
}

function packageManagerCommands(node: LooseNode): LooseNode[] {
  const commands = componentProp(node, 'commands')
  if (!isRecord(commands)) return []

  return Object.entries(commands).flatMap(([manager, command]) =>
    typeof command === 'string'
      ? [
          heading(3, `Run with ${manager}`),
          { type: 'code', lang: 'sh', value: command } satisfies Code,
        ]
      : []
  )
}

function docsLanguageTabs(node: LooseNode): LooseNode[] {
  const languages = [
    ['typescript', 'TypeScript'],
    ['rust', 'Rust'],
  ] as const

  return languages.flatMap(([slotName, label]) => {
    const section = (node.children ?? []).find(
      (child) =>
        child.type === 'mdxJsxFlowElement' &&
        child.name === 'section' &&
        (child.attributes ?? []).some(
          (attribute) =>
            isRecord(attribute) &&
            attribute.type === 'mdxJsxAttribute' &&
            attribute.name === 'slot' &&
            attribute.value === slotName
        )
    )
    if (!section || !(section.children ?? []).length) {
      throw new Error(
        `DocsLanguageTabs requires a non-empty ${slotName} slot for AI Markdown.`
      )
    }

    return [
      paragraph([strong([text(label)])]),
      ...transformChildren(section.children ?? []),
    ]
  })
}

function codeDiff(node: LooseNode): LooseNode[] {
  const diff = componentProp(node, 'diff')
  const filename = componentProp(node, 'filename')
  const caption = componentProp(node, 'caption')
  if (typeof diff !== 'string') return []

  const result: MarkdownNode[] = []
  if (typeof filename === 'string') {
    result.push(paragraph([text('Change in '), inlineCode(filename)]))
  }
  if (typeof caption === 'string') result.push(paragraph([text(caption)]))
  result.push({
    type: 'code',
    lang: 'diff',
    meta:
      typeof filename === 'string'
        ? `filename=${JSON.stringify(filename)}`
        : null,
    value: diff,
  } satisfies Code)
  return result
}

function guideLinks(node: LooseNode): LooseNode[] {
  const items = componentProp(node, 'items')
  if (!Array.isArray(items)) return []
  return [
    {
      type: 'list',
      ordered: false,
      spread: false,
      children: items.flatMap((item): ListItem[] => {
        if (
          !isRecord(item) ||
          typeof item.title !== 'string' ||
          typeof item.href !== 'string' ||
          typeof item.description !== 'string'
        )
          return []
        return [
          {
            type: 'listItem',
            children: [
              paragraph([
                {
                  type: 'link',
                  url: markdownDocsUrl(item.href),
                  children: [text(item.title)],
                },
                text(` — ${item.description}`),
              ]),
            ],
          },
        ]
      }),
    } satisfies List,
  ]
}

function conceptFlow(node: LooseNode): LooseNode[] {
  const label = componentProp(node, 'label')
  const steps = componentProp(node, 'steps')
  if (typeof label !== 'string' || !Array.isArray(steps)) return []

  const items = steps.flatMap((step): ListItem[] => {
    if (!isRecord(step)) return []
    const titleValue = step.title
    const description = step.description
    const example = step.example
    if (typeof titleValue !== 'string' || typeof description !== 'string') {
      return []
    }

    const children: Paragraph[] = [
      paragraph([strong([text(titleValue)]), text(` — ${description}`)]),
    ]
    if (typeof example === 'string') {
      children.push(paragraph([inlineCode(example)]))
    }
    return [{ type: 'listItem', children }]
  })

  return [
    heading(3, label),
    {
      type: 'list',
      ordered: true,
      spread: false,
      children: items,
    } satisfies List,
  ]
}

function contractPath(): LooseNode[] {
  return [
    heading(3, 'Contract lifecycle'),
    orderedList([
      [
        'Contract',
        'Shared methods, paths, inputs, statuses, and representations.',
      ],
      [
        'Implementation',
        'Server-only exhaustive handlers, middleware, and request context.',
      ],
      ['Adapter', 'Host routing, native context, and response writing.'],
      [
        'Transport',
        'The client boundary: Fetch, in-process, IPC, or WebSocket.',
      ],
    ]),
  ]
}

function projectBoundary(): LooseNode[] {
  return [
    heading(3, 'Recommended API module boundaries'),
    unorderedList([
      [
        'contract.ts — Shared',
        'Declarations and schemas; safe in every runtime.',
      ],
      [
        'implementation.ts — Server only',
        'Handlers, middleware, services, and server context.',
      ],
      [
        'client.ts — Browser safe',
        'A typed client with a browser-appropriate transport.',
      ],
      [
        'route.ts — Host boundary',
        'Mounts the implementation through the framework adapter.',
      ],
    ]),
  ]
}

function stepperContent(node: LooseNode): LooseNode[] {
  const descriptionNode = findComponent(node, 'StepperDescription')
  const description = descriptionNode
    ? componentText(descriptionNode).trim()
    : ''
  const fullText = componentText(node).trim()
  const titleValue = description
    ? fullText
        .slice(0, Math.max(0, fullText.length - description.length))
        .trim()
    : fullText

  if (!titleValue && !description) return []

  return [
    paragraph([
      ...(titleValue ? [strong([text(titleValue)])] : []),
      ...(titleValue && description ? [text(' — ')] : []),
      ...(description ? [text(description)] : []),
    ]),
  ]
}

function orderedList(items: readonly (readonly [string, string])[]): List {
  return list(items, true)
}

function unorderedList(items: readonly (readonly [string, string])[]): List {
  return list(items, false)
}

function list(
  items: readonly (readonly [string, string])[],
  ordered: boolean
): List {
  return {
    type: 'list',
    ordered,
    spread: false,
    children: items.map(([titleValue, description]) => ({
      type: 'listItem',
      children: [
        paragraph([strong([text(titleValue)]), text(` — ${description}`)]),
      ],
    })),
  }
}

function componentProp(node: LooseNode, name: string): unknown {
  const attribute = (node.attributes ?? []).find(
    (value): value is MdxAttribute =>
      isRecord(value) && value.type === 'mdxJsxAttribute' && value.name === name
  )
  if (!attribute) return undefined
  if (typeof attribute.value === 'string') return attribute.value
  if (!attribute.value || !isRecord(attribute.value)) return true

  const program = attribute.value.data?.estree
  if (!isRecord(program) || !Array.isArray(program.body)) return undefined
  const statement = program.body[0]
  if (!isRecord(statement) || !isRecord(statement.expression)) return undefined
  return staticExpression(statement.expression)
}

function staticExpression(expression: Record<string, unknown>): unknown {
  switch (expression.type) {
    case 'Literal':
      return expression.value
    case 'TemplateLiteral': {
      if (
        !Array.isArray(expression.expressions) ||
        expression.expressions.length
      ) {
        return undefined
      }
      const quasi = Array.isArray(expression.quasis)
        ? expression.quasis[0]
        : undefined
      if (!isRecord(quasi) || !isRecord(quasi.value)) return undefined
      return quasi.value.cooked ?? quasi.value.raw
    }
    case 'ArrayExpression':
      return Array.isArray(expression.elements)
        ? expression.elements.map((item) =>
            isRecord(item) ? staticExpression(item) : undefined
          )
        : []
    case 'ObjectExpression': {
      const result: Record<string, unknown> = {}
      if (!Array.isArray(expression.properties)) return result
      for (const property of expression.properties) {
        if (!isRecord(property) || !isRecord(property.key)) continue
        const key =
          typeof property.key.name === 'string'
            ? property.key.name
            : typeof property.key.value === 'string'
              ? property.key.value
              : undefined
        if (!key || !isRecord(property.value)) continue
        result[key] = staticExpression(property.value)
      }
      return result
    }
    default:
      return undefined
  }
}

function markdownDocsUrl(url: string): string {
  // Symbol IDs distinguish identically named exports from different entrypoints.
  // Markdown headings alone can't reproduce those DOM IDs.
  if (/^\/docs\/[^/]+\/exports#hulla-/.test(url)) return DOCS_ORIGIN + url
  const match = url.match(/^(\/(?:docs|guides))(\/[^#?]*)?([#?].*)?$/)
  if (!match || match[2]?.endsWith('.md')) return url
  return `${DOCS_ORIGIN}${match[1]}${match[2] ?? ''}.md${match[3] ?? ''}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function heading(depth: Heading['depth'], value: string): Heading {
  return { type: 'heading', depth, children: [text(value)] }
}

function paragraph(children: PhrasingContent[]): Paragraph {
  return { type: 'paragraph', children }
}

function text(value: string): Text {
  return { type: 'text', value }
}

function inlineCode(value: string): InlineCode {
  return { type: 'inlineCode', value }
}

function strong(children: PhrasingContent[]): Strong {
  return { type: 'strong', children }
}

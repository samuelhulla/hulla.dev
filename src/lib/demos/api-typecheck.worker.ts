import { checkQuery } from './query-editor'
import { createApiChecker } from './api-checker'
import type { ApiSources } from './api-project'

const raw = import.meta.glob('/node_modules/@typescript/old/lib/lib*.d.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>
const libraries = Object.fromEntries(
  Object.entries(raw).map(([file, text]) => [
    `/lib/${file.split('/').at(-1)}`,
    text,
  ])
)
const schemas = import.meta.glob(
  [
    '/node_modules/zod/index.d.ts',
    '/node_modules/zod/v4/{classic,core,locales}/*.d.ts',
    '/node_modules/zod/LICENSE',
  ],
  { query: '?raw', import: 'default', eager: true }
) as Record<string, string>
const check = createApiChecker({ ...libraries, ...schemas })
self.onmessage = (
  event: MessageEvent<{
    revision: number
    project: ApiSources
    query?: string
  }>
) => {
  const { revision, project } = event.data
  try {
    if (event.data.query !== undefined)
      self.postMessage({ revision, ...checkQuery(event.data.query, check) })
    else self.postMessage({ revision, diagnostics: check(project) })
  } catch (error) {
    self.postMessage({ revision, diagnostics: [], error: String(error) })
  }
}

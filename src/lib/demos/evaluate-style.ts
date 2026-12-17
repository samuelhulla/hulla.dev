import { transform } from 'sucrase'
import * as styleModule from '@hulla/style'
import * as mergeModule from 'cn'
import type { StyleOutput } from './style-project'

// Only imported by a disposable worker and the regression tests, never the UI.
export function evaluateStyle(source: string, benchmark = false): StyleOutput {
  const { code } = transform(source, {
    transforms: ['typescript', 'imports'],
    filePath: 'style.ts',
  })
  const exports: Record<string, unknown> = {}
  const modules: Record<string, unknown> = {
    '@hulla/style': styleModule,
    cn: mergeModule,
  }
  const require = (name: string) => {
    if (!Object.hasOwn(modules, name))
      throw new Error(
        `This playground supports @hulla/style and cn imports. Unknown module: ${name}`
      )
    return modules[name]
  }
  new Function('require', 'exports', code)(require, exports)
  const preview = exports.preview as Record<string, unknown> | undefined
  if (
    !preview ||
    !['variant', 'override', 'classes'].every(
      (key) => typeof preview[key] === 'string'
    )
  )
    throw new Error(
      'Export preview with three strings named variant, override and classes.'
    )
  const result: StyleOutput = {
    preview: {
      variant: String(preview.variant).slice(0, 2000),
      override: String(preview.override).slice(0, 2000),
      classes: String(preview.classes).slice(0, 2000),
    },
  }
  if (benchmark) {
    if (typeof exports.compose !== 'function')
      throw new Error('Export a compose() function to measure compositions.')
    const start = performance.now()
    let characters = 0
    for (let i = 0; i < 10000; i++)
      characters += String(exports.compose(i % 2 ? 'font-semibold' : '')).length
    result.elapsed = performance.now() - start
    result.characters = characters
  }
  return result
}

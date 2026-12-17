export const styleSource = `import { style } from '@hulla/style'
import { cn as mergeClasses } from 'cn'

const { cn, vn } = style({ composer: mergeClasses })

const spacing = vn({
  compact: 'px-4',
  roomy: 'px-6',
})

const variant = spacing('roomy')
const override = 'px-4' // edit me

export const compose = (extra = '') =>
  cn('py-3 font-medium', variant, extra)

export const preview = {
  variant, override,
  classes: compose(override),
}`

export type StyleOutput = {
  preview: Record<'variant' | 'override' | 'classes', string>
  elapsed?: number
  characters?: number
}

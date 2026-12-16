import type { DocPackage } from './docs'

export const versions = {
  api: '2.0.2',
  ui: '0.2.2',
  cli: '0.5.2',
  control: '0.1.1',
  style: '1.1.0',
  db: '0.5.0',
  args: '0.0.6',
  gittar: '0.0.7',
} as const satisfies Record<DocPackage['kind'], string>

export type ReferenceField = {
  name: string
  type: string
  doc: string
  optional?: boolean
  readonly?: boolean
  rest?: boolean
  properties?: ReferenceField[]
}
export type ReferenceCall = {
  parameters: ReferenceField[]
  returns: string
  doc: string
  generics: string[]
}
export type ReferenceEntry = {
  name: string
  kind: string
  declaration: string
  doc: string
  fields?: ReferenceField[]
  calls?: ReferenceCall[]
  source?: string
  line?: number
  links?: Partial<Record<string, string>>
}
export type ReferenceModule = { path: string; entries: ReferenceEntry[] }

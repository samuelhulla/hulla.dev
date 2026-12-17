import { defineSchema, defineTable, v } from '@hulla/db'
import { sqlite, wasmSQLiteDriver } from '@hulla/db-sqlite/browser'
import initialize from '@sqlite.org/sqlite-wasm'
import { z } from 'zod'
const schema = defineSchema({
  orders: defineTable({
    number: v.number(),
    item: v.string(),
    baked: v.boolean(),
  }),
})
const queue = schema.query(({ db }) =>
  db.select('orders').where({ baked: false }).orderBy('number')
)
const criteria = z.object({
  where: z.object({
    baked: z.boolean().optional(),
    number: z.number().optional(),
    item: z.string().optional(),
  }),
  order: z.enum(['number', 'item', 'baked']),
  direction: z.enum(['asc', 'desc']),
  limit: z.number().int().positive().optional(),
})
export type OrderQuery = z.infer<typeof criteria>
const filter = schema.query({
  input: criteria,
  async handler({ db }, input) {
    const base = db.select('orders')
    const filtered = Object.keys(input.where).length
      ? base.where(input.where)
      : base
    const sorted = filtered.orderBy(input.order, input.direction)
    return input.limit === undefined
      ? await sorted
      : await sorted.limit(input.limit)
  },
})
const place = schema.mutation({
  input: z.object({
    item: z.string(),
    number: z.number(),
    cancel: z.boolean(),
  }),
  async handler({ db }, { cancel, ...order }) {
    await db.insert('orders', { ...order, baked: false })
    if (cancel) throw new Error('Cancel order')
    return db.select('orders').orderBy('number')
  },
})
const bake = schema.mutation({
  input: z.string(),
  async handler({ db }, id) {
    await db.update('orders', { baked: true }).where({ id }).expectRows(1)
    return db.select('orders').orderBy('number')
  },
})
let wasm: ReturnType<typeof initialize> | undefined
export async function kitchen() {
  const sqlite3 = await (wasm ??= initialize().catch((e) => {
    wasm = undefined
    throw e
  }))
  const store = sqlite.initialize({
    schema,
    open: () => wasmSQLiteDriver(new sqlite3.oo1.DB(':memory:', 'c')),
    functions: { queue, place, bake, filter },
  })
  try {
    await store.ready()
    await store.functions.place({
      number: 41,
      item: 'Sourdough',
      cancel: false,
    })
    await store.functions.place({ number: 42, item: 'Rye loaf', cancel: false })
    return {
      ...store.functions,
      edit: (id: string, patch: { item?: string; baked?: boolean }) =>
        store.transaction(async (tx) => {
          await tx.update('orders', patch).where({ id }).expectRows(1)
          return await tx.select('orders').orderBy('number')
        }),
      read: async () => await store.select('orders').orderBy('number'),
      close: () => store.close(),
    }
  } catch (error) {
    await store.close()
    throw error
  }
}

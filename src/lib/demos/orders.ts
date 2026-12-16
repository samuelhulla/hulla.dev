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
    functions: { queue, place, bake },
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
      read: async () => await store.select('orders').orderBy('number'),
      close: () => store.close(),
    }
  } catch (error) {
    await store.close()
    throw error
  }
}

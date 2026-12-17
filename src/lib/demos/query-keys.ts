import { defineContract, response, route, router } from '@hulla/api'
import { createClient } from '@hulla/api/client'
import { fetchTransport } from '@hulla/api/fetch'
import { createSWR } from '@hulla/api-swr'
import { createTanStackQuery } from '@hulla/api-tanstack-query'
import { z } from 'zod'

export function profileKeys(library: 'swr' | 'query') {
  const contract = defineContract({
    basePath: '/api',
    routes: {
      users: router('/users', {
        routes: {
          byId: route.get('/:id', {
            params: z.object({ id: z.string() }),
            responses: { 200: response.json<{ id: string; name: string }>() },
          }),
        },
      }),
    },
  })
  const client = createClient(contract, { transport: fetchTransport() })
  const options = { prefix: ['api'] }
  const api =
    library === 'swr'
      ? createSWR(client, options)
      : createTanStackQuery(client, options)
  const { byId } = api.users
  return {
    route: byId.queryKey(),
    first: byId.queryKey({ params: { id: 'user-1' } }),
    second: byId.queryKey({ params: { id: 'user-2' } }),
  }
}

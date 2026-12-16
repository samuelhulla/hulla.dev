import { defineContract, request, response, route } from '@hulla/api'
import { defineServer } from '@hulla/api/server'
import { createClient } from '@hulla/api/client'
import { inProcessTransport } from '@hulla/api/in-process'
import { z } from 'zod'

export function boxOffice(initial: number[]) {
  const seat = z.number().int().min(1).max(12)
  const contract = defineContract({
    routes: {
      reserve: route.post('/seats', {
        body: request.json(z.object({ seat })),
        responses: {
          201: response.json(z.object({ ticket: z.string() })),
          409: response.json(z.object({ taken: seat })),
        },
      }),
    },
  })
  const sold = new Set(initial)
  const server = defineServer(contract).implement({
    reserve({ body, response }) {
      if (sold.has(body.seat)) return response(409, { taken: body.seat })
      sold.add(body.seat)
      return response(201, { ticket: 'A' + body.seat })
    },
  })
  return createClient(contract, { transport: inProcessTransport(server) })
}

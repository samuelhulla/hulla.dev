import { defineContract, request, response, route } from '@hulla/api'
import { defineServer } from '@hulla/api/server'
import { fetchAdapter } from '@hulla/api/fetch'
import { z } from 'zod'

export function boxOffice(min = 1, max = 12, sold = new Set([2, 5, 8, 11])) {
  const seat = z.number().int().min(min).max(max)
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
  let calls = 0
  const server = defineServer(contract).implement({
    reserve({ body, response }) {
      calls++
      if (sold.has(body.seat)) return response(409, { taken: body.seat })
      sold.add(body.seat)
      return response(201, { ticket: 'A' + body.seat })
    },
  })
  const handle = fetchAdapter().mount(server)
  return async (body: string) => {
    const before = calls
    const result = await handle(
      new Request('https://venue.test/seats', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      })
    )
    const text = await result.text()
    const content =
      result.headers.get('content-type')?.includes('json') && text
        ? JSON.parse(text)
        : null
    return {
      status: result.status,
      issue: content?.issues?.[0]?.message as string | undefined,
      body: content ? JSON.stringify(content, null, 2) : text,
      ran: calls !== before,
      calls,
    }
  }
}

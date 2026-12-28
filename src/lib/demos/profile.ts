import { defineContract, request, response, route } from '@hulla/api'
import { defineServer } from '@hulla/api/server'
import { fetchAdapter } from '@hulla/api/fetch'
import { z } from 'zod'

// Capture the argument at the handler, including unexpected input from a
// caller that bypassed the typed client. Never trust a type-only body here.
export async function inspectProfile(
  mode: 'Type only' | 'Validate' | 'Transform',
  input: string
) {
  const schema = z.object({ name: z.string().trim().min(1) })
  const path = '/profile'
  const responses = { 200: response.json<{ updated: boolean }>() }
  const update =
    mode === 'Type only'
      ? route.patch(path, { body: request.json<{ name: string }>(), responses })
      : mode === 'Validate'
        ? route.patch(path, { body: request.json(schema), responses })
        : route.patch(path, {
            body: request.json(
              schema.transform(({ name }) => ({ displayName: name }))
            ),
            responses,
          })
  const contract = defineContract({ routes: { update } })
  let received: string | undefined
  const server = defineServer(contract).implement({
    update({ body, response }) {
      received = JSON.stringify(body)
      return response(200, { updated: true })
    },
  })
  const handle = fetchAdapter().mount(server)
  const result = await handle(
    new Request('https://profile.test/profile', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: input,
    })
  )
  const issue = result.ok
    ? undefined
    : ((await result.json()).issues?.[0]?.message as string | undefined)
  return { status: result.status, received, issue }
}

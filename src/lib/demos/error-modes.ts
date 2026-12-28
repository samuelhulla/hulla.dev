import {
  defineContract,
  defineErrors,
  isDeclaredError,
  response,
  route,
} from '@hulla/api'
import { createClient } from '@hulla/api/client'
import { inProcessTransport } from '@hulla/api/in-process'
import { defineServer } from '@hulla/api/server'
import { z } from 'zod'

const errors = defineErrors({
  PROJECT_NOT_FOUND: {
    message: 'Project not found',
    data: z.object({ id: z.string() }),
  },
})
const contract = defineContract({
  errors: { 404: errors.PROJECT_NOT_FOUND },
  routes: {
    project: route.get('/projects/:id', {
      params: z.object({ id: z.string() }),
      responses: { 200: response.json<{ name: string }>() },
    }),
  },
})
const server = defineServer(contract).implement({
  project: ({ params, response, errors }) =>
    params.id === 'docs'
      ? response(200, { name: 'Documentation' })
      : errors.PROJECT_NOT_FOUND({ data: { id: params.id } }),
})

export async function compareErrors(id: string, disconnected: boolean) {
  // Break the transport before dispatch, independent of the handler's result.
  const transport = disconnected
    ? async () => {
        throw new Error('Connection lost')
      }
    : inProcessTransport(server)
  const params = { id }
  const ordinary = createClient(contract, { transport })
  const throwing = createClient(contract, { transport, errorMode: 'throw' })
  const calls = await Promise.allSettled([
    ordinary.project({ params }),
    throwing.project({ params }),
  ])
  return calls.map((call) => {
    if (call.status === 'fulfilled') {
      const { status, body } = call.value
      return {
        label: 'Resolved · ' + status,
        code:
          status === 200
            ? `result.body.name // ${JSON.stringify(body.name)}`
            : `result.body.code // "${body.code}"\nresult.body.data.id // ${JSON.stringify(body.data.id)}`,
      }
    }
    const error: unknown = call.reason
    return isDeclaredError(error)
      ? {
          label: 'Rejected · declared error',
          code: `error.code // "${error.code}"\nerror.data // ${JSON.stringify(error.data)}`,
        }
      : {
          label: 'Rejected · transport',
          code: '// No response to inspect\nisDeclaredError(error) // false',
        }
  })
}

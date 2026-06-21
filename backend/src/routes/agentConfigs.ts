import { Hono } from 'hono'
import { eq, isNull } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success, badRequest, now } from '../utils/response.js'
import { toSnakeCaseArray, toSnakeCase } from '../utils/transform.js'
import { authMiddleware } from '../middleware/auth.js'
import { logActivity } from '../utils/activity.js'

const app = new Hono()

// Require auth for all agent config operations
app.use('*', authMiddleware)

// GET /agent-configs
app.get('/', async (c) => {
  const rows = db.select().from(schema.agentConfigs)
    .where(isNull(schema.agentConfigs.deletedAt)).all()
  return success(c, toSnakeCaseArray(rows))
})

// GET /agent-configs/:id
app.get('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const [row] = db.select().from(schema.agentConfigs)
    .where(eq(schema.agentConfigs.id, id)).all()
  if (!row) return badRequest(c, 'Not found')
  return success(c, toSnakeCase(row))
})

// POST /agent-configs (upsert by agent_type)
app.post('/', async (c) => {
  const body = await c.req.json()
  if (!body.agent_type) return badRequest(c, 'agent_type required')
  const ts = now()
  const userId = c.get('userId') as number

  const [existing] = db.select().from(schema.agentConfigs)
    .where(eq(schema.agentConfigs.agentType, body.agent_type)).all()

  if (existing) {
    db.update(schema.agentConfigs).set({
      name: body.name || existing.name,
      model: body.model ?? existing.model,
      systemPrompt: body.system_prompt ?? existing.systemPrompt,
      temperature: body.temperature ?? existing.temperature,
      maxTokens: body.max_tokens ?? existing.maxTokens,
      maxIterations: body.max_iterations ?? existing.maxIterations,
      isActive: body.is_active ?? true,
      deletedAt: null,
      updatedAt: ts,
    }).where(eq(schema.agentConfigs.id, existing.id)).run()

    const [row] = db.select().from(schema.agentConfigs).where(eq(schema.agentConfigs.id, existing.id)).all()

    logActivity({
      userId,
      username: '',
      action: 'agent_config.update',
      targetType: 'agent_config',
      targetId: existing.id,
      detail: `agent_type=${body.agent_type}, name=${body.name || existing.name}`,
    })

    return success(c, toSnakeCase(row))
  }

  const res = db.insert(schema.agentConfigs).values({
    agentType: body.agent_type,
    name: body.name || '',
    description: body.description || '',
    model: body.model || '',
    systemPrompt: body.system_prompt || '',
    temperature: body.temperature ?? 0.7,
    maxTokens: body.max_tokens ?? 4096,
    maxIterations: body.max_iterations ?? 10,
    isActive: body.is_active ?? true,
    createdAt: ts,
    updatedAt: ts,
  }).run()

  const [result] = db.select().from(schema.agentConfigs)
    .where(eq(schema.agentConfigs.id, Number(res.lastInsertRowid))).all()

  logActivity({
    userId,
    username: '',
    action: 'agent_config.create',
    targetType: 'agent_config',
    targetId: result.id,
    detail: `agent_type=${body.agent_type}, name=${body.name || body.agent_type}`,
  })

  return success(c, toSnakeCase(result))
})

// PUT /agent-configs/:id
app.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json()
  const userId = c.get('userId') as number

  const [existing] = db.select().from(schema.agentConfigs).where(eq(schema.agentConfigs.id, id)).all()
  if (!existing) return badRequest(c, 'Not found')

  const updates: Record<string, any> = { updatedAt: now() }

  if ('model' in body) updates.model = body.model
  if ('temperature' in body) updates.temperature = body.temperature
  if ('max_tokens' in body) updates.maxTokens = body.max_tokens
  if ('max_iterations' in body) updates.maxIterations = body.max_iterations
  if ('is_active' in body) updates.isActive = body.is_active
  if ('system_prompt' in body) updates.systemPrompt = body.system_prompt
  if ('name' in body) updates.name = body.name
  if ('description' in body) updates.description = body.description

  db.update(schema.agentConfigs).set(updates).where(eq(schema.agentConfigs.id, id)).run()

  const details: string[] = []
  if (body.name) details.push(`name=${body.name}`)
  if (body.model) details.push('model=[...]')
  if (body.system_prompt !== undefined) details.push('system_prompt=[...]')
  if (body.temperature !== undefined) details.push(`temperature=${body.temperature}`)
  if (body.max_tokens !== undefined) details.push(`max_tokens=${body.max_tokens}`)
  if (body.is_active !== undefined) details.push(`is_active=${body.is_active}`)

  logActivity({
    userId,
    username: '',
    action: 'agent_config.update',
    targetType: 'agent_config',
    targetId: id,
    detail: details.join(', ') || 'update',
  })

  const [row] = db.select().from(schema.agentConfigs).where(eq(schema.agentConfigs.id, id)).all()
  return success(c, toSnakeCase(row))
})

// DELETE /agent-configs/:id
app.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const userId = c.get('userId') as number

  const [existing] = db.select().from(schema.agentConfigs).where(eq(schema.agentConfigs.id, id)).all()

  db.update(schema.agentConfigs).set({ deletedAt: now() }).where(eq(schema.agentConfigs.id, id)).run()

  logActivity({
    userId,
    username: '',
    action: 'agent_config.delete',
    targetType: 'agent_config',
    targetId: id,
    detail: existing ? `agent_type=${existing.agentType}, name=${existing.name}` : `id=${id}`,
  })

  return success(c)
})

export default app

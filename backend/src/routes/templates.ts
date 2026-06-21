import { Hono } from 'hono'
import { eq, asc } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success } from '../utils/response.js'
import { toSnakeCaseArray } from '../utils/transform.js'

const app = new Hono()

// GET /drama-templates - List all active templates
app.get('/', async (c) => {
  const rows = db.select().from(schema.dramaTemplates)
    .where(eq(schema.dramaTemplates.isActive, true))
    .orderBy(asc(schema.dramaTemplates.sortOrder))
    .all()
  return success(c, toSnakeCaseArray(rows).map(t => ({
    ...t,
    tags: t.tags ? JSON.parse(t.tags) : [],
  })))
})

// GET /drama-templates/:code
app.get('/:code', async (c) => {
  const code = c.req.param('code')
  const [t] = db.select().from(schema.dramaTemplates)
    .where(eq(schema.dramaTemplates.code, code)).all()
  if (!t) return c.json({ code: 404, message: '模板不存在' }, 404)
  return success(c, {
    ...toSnakeCaseArray([t])[0],
    tags: t.tags ? JSON.parse(t.tags) : [],
  })
})

export default app

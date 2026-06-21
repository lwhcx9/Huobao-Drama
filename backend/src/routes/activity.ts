/**
 * 审计日志查询 API
 */
import { Hono } from 'hono'
import { desc, gte, like, sql } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success } from '../utils/response.js'
import { authMiddleware } from '../middleware/auth.js'

const app = new Hono()
app.use('*', authMiddleware)

// GET /activity - List with filters
app.get('/', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') {
    return c.json({ code: 403, message: '需要管理员权限' }, 403)
  }

  const limit = Math.min(Number(c.req.query('limit') || 100), 500)
  const username = c.req.query('username')
  const action = c.req.query('action')
  const days = Number(c.req.query('days') || 7)

  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceIso = since.toISOString()

  let q = db.select().from(schema.activityLogs)
    .where(gte(schema.activityLogs.createdAt, sinceIso))
    .orderBy(desc(schema.activityLogs.createdAt))
    .limit(limit)

  const rows = q.all()
  let filtered = rows
  if (username) filtered = filtered.filter(r => (r.username || '').includes(username))
  if (action) filtered = filtered.filter(r => (r.action || '').includes(action))

  return success(c, filtered.map(r => ({
    id: r.id,
    user_id: r.userId,
    username: r.username,
    action: r.action,
    target_type: r.targetType,
    target_id: r.targetId,
    detail: r.detail,
    status_code: r.statusCode,
    created_at: r.createdAt,
  })))
})

// GET /activity/export.csv
app.get('/export.csv', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') {
    return c.json({ code: 403, message: '需要管理员权限' }, 403)
  }
  const rows = db.select().from(schema.activityLogs)
    .orderBy(desc(schema.activityLogs.createdAt))
    .limit(2000).all()
  const lines = [
    'id,user_id,username,action,target_type,target_id,status_code,created_at,detail',
    ...rows.map(r => [
      r.id,
      r.userId || '',
      JSON.stringify(r.username || ''),
      JSON.stringify(r.action || ''),
      JSON.stringify(r.targetType || ''),
      r.targetId || '',
      r.statusCode || 200,
      r.createdAt,
      JSON.stringify(r.detail || ''),
    ].join(',')),
  ]
  c.header('Content-Type', 'text/csv; charset=utf-8')
  c.header('Content-Disposition', 'attachment; filename=activity.csv')
  return c.body('\uFEFF' + lines.join('\n'))
})

export default app

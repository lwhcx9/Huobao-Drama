/**
 * 系统设置 / 数据库备份 / 日志查看
 */
import { Hono } from 'hono'
import { eq, sql } from 'drizzle-orm'
import fs from 'fs'
import path from 'path'
import Database from 'better-sqlite3'
import { db, schema, DB_PATH_ } from '../db/index.js'
import { success, badRequest } from '../utils/response.js'
import { authMiddleware } from '../middleware/auth.js'
import { logRingRead, logRingPush } from '../utils/activity.js'
const app = new Hono()
app.use('*', authMiddleware)

const DB_PATH = DB_PATH_
const BACKUP_DIR = path.join(path.dirname(DB_PATH_), 'backups')
fs.mkdirSync(BACKUP_DIR, { recursive: true })

const DEFAULT_SETTINGS: Record<string, string> = {
  'site.name': '火宝短剧',
  'site.api_base_url': 'http://localhost:5679',
  'storage.static_path': path.join(path.dirname(DB_PATH_), 'static'),
  'ai.monthly_budget': '500',
  'ui.default_landing': 'dashboard',
}

// === 系统设置 ===

// GET /system/settings
app.get('/settings', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  const rows = db.select().from(schema.systemSettings).all()
  const merged: Record<string, string> = { ...DEFAULT_SETTINGS }
  for (const r of rows) merged[r.key] = r.value || ''
  return success(c, {
    is_admin: me?.role === 'admin',
    settings: merged,
  })
})

// PUT /system/settings  (admin only)
app.put('/settings', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') {
    return c.json({ code: 403, message: '需要管理员权限' }, 403)
  }
  const body = await c.req.json()
  const settings: Record<string, string> = body.settings || {}
  const ts = new Date().toISOString()
  for (const [k, v] of Object.entries(settings)) {
    const [exists] = db.select().from(schema.systemSettings)
      .where(eq(schema.systemSettings.key, k)).all()
    if (exists) {
      db.update(schema.systemSettings)
        .set({ value: String(v), updatedAt: ts, updatedBy: userId })
        .where(eq(schema.systemSettings.key, k)).run()
    } else {
      db.insert(schema.systemSettings).values({
        key: k, value: String(v), updatedAt: ts, updatedBy: userId,
      }).run()
    }
  }
  logRingPush('INFO', `[settings] updated by ${me.username} (${Object.keys(settings).length} keys)`)
  return success(c, { message: '已保存' })
})

// === 数据库备份 ===

// GET /system/db/info
app.get('/db/info', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') return c.json({ code: 403, message: '需要管理员权限' }, 403)

  let size = 0
  try { size = fs.statSync(DB_PATH).size } catch {}
  const backups = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.endsWith('.db'))
    .map(f => {
      const p = path.join(BACKUP_DIR, f)
      const st = fs.statSync(p)
      return { filename: f, size: st.size, mtime: st.mtime.toISOString() }
    })
    .sort((a, b) => b.mtime.localeCompare(a.mtime))
  return success(c, { db_path: DB_PATH, db_size: size, backups })
})

// POST /system/db/backup
app.post('/db/backup', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') return c.json({ code: 403, message: '需要管理员权限' }, 403)

  const ts = new Date().toISOString().replace(/[:.]/g, '-')
  const dest = path.join(BACKUP_DIR, `huobao_${ts}.db`)
  // 使用 SQLite 的 VACUUM INTO 做一致快照
  try {
    const conn = new Database(DB_PATH, { readonly: true })
    conn.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`)
    conn.close()
  } catch (e: any) {
    return c.json({ code: 500, message: '备份失败: ' + e.message }, 500)
  }
  logRingPush('INFO', `[backup] created ${path.basename(dest)} by ${me.username}`)
  return success(c, { filename: path.basename(dest), path: dest })
})

// GET /system/db/backup/:filename  (下载)
app.get('/db/backup/:filename', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') return c.json({ code: 403, message: '需要管理员权限' }, 403)
  const filename = c.req.param('filename')
  if (filename.includes('..') || filename.includes('/')) return badRequest(c, '非法文件名')
  const file = path.join(BACKUP_DIR, filename)
  if (!fs.existsSync(file)) return c.json({ code: 404, message: '备份不存在' }, 404)
  const buf = fs.readFileSync(file)
  c.header('Content-Type', 'application/octet-stream')
  c.header('Content-Disposition', `attachment; filename="${filename}"`)
  return c.body(buf)
})

// === 日志 ===

// GET /system/logs?level=INFO|WARN|ERROR|all&limit=200
app.get('/logs', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') return c.json({ code: 403, message: '需要管理员权限' }, 403)

  const level = c.req.query('level') || 'all'
  const limit = Math.min(Number(c.req.query('limit') || 200), 1000)
  return success(c, logRingRead(level, limit))
})

// GET /system/logs/stream  SSE
app.get('/logs/stream', async (c) => {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(sql`${schema.users.id} = ${userId}`).all()
  if (!me || me.role !== 'admin') return c.json({ code: 403, message: '需要管理员权限' }, 403)

  const stream = new ReadableStream({
    start(controller) {
      const send = () => {
        const data = logRingRead('all', 50)
        controller.enqueue(`data: ${JSON.stringify(data)}\n\n`)
      }
      send()
      const interval = setInterval(send, 4000)
      const close = () => { clearInterval(interval); try { controller.close() } catch {} }
      c.req.raw.signal.addEventListener('abort', close)
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
})

export default app

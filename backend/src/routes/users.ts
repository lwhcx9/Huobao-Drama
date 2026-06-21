import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success, badRequest, notFound, forbidden, now, created } from '../utils/response.js'
import { authMiddleware } from '../middleware/auth.js'
import { hashPassword, verifyPassword, revokeAllUserTokens, revokeOtherUserTokens } from '../utils/auth.js'
import { logActivity, logRingPush } from '../utils/activity.js'

const app = new Hono()

// All routes require auth
app.use('*', authMiddleware)

// Helper: fetch current user from context
async function getCurrentUser(c: any) {
  const userId = c.get('userId')
  const [me] = db.select().from(schema.users).where(eq(schema.users.id, userId)).all()
  return me ?? null
}

// Helper: format user response
function formatUser(u: any) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  }
}

// GET /users/me - 当前用户信息
app.get('/me', async (c) => {
  const me = await getCurrentUser(c)
  if (!me) return notFound(c)
  return success(c, formatUser(me))
})

// PUT /users/me - 修改自己的资料 / 密码
app.put('/me', async (c) => {
  const me = await getCurrentUser(c)
  if (!me) return notFound(c)

  const body = await c.req.json()
  const updates: Record<string, any> = { updatedAt: now() }

  if (body.display_name !== undefined) {
    const name = String(body.display_name).trim()
    if (!name) return badRequest(c, '显示名不能为空')
    if (name.length > 50) return badRequest(c, '显示名不能超过 50 字符')
    updates.displayName = name
  }

  if (body.new_password) {
    if (!body.current_password) return badRequest(c, '请提供当前密码')
    if (!verifyPassword(body.current_password, me.passwordHash)) {
      return c.json({ code: 400, message: '当前密码错误' }, 400)
    }
    if (body.new_password.length < 3) return badRequest(c, '新密码至少 3 位')
    if (body.new_password === body.current_password) return badRequest(c, '新密码不能与当前密码相同')
    updates.passwordHash = hashPassword(body.new_password)
  }

  if (Object.keys(updates).length > 1) {
    db.update(schema.users).set(updates).where(eq(schema.users.id, me.id)).run()
  }

  // 如改了密码，吊销该用户其他 token（保留当前会话）
  if (updates.passwordHash) {
    const currentToken = c.get('token')
    if (currentToken) {
      revokeOtherUserTokens(me.id, currentToken)
    } else {
      revokeAllUserTokens(me.id)
    }
    logActivity({ userId: me.id, username: me.username, action: 'user.change_password', targetType: 'user', targetId: me.id })
    logRingPush('INFO', `[user] ${me.username} changed own password`)
  }
  if (updates.displayName) {
    logActivity({ userId: me.id, username: me.username, action: 'user.update_profile', targetType: 'user', targetId: me.id, detail: `displayName=${updates.displayName}` })
  }

  const [updated] = db.select().from(schema.users).where(eq(schema.users.id, me.id)).all()
  return success(c, formatUser(updated))
})

// GET /users - List all users (admin only)
app.get('/', async (c) => {
  const me = await getCurrentUser(c)
  if (!me || me.role !== 'admin') {
    return forbidden(c, '需要管理员权限')
  }

  const rows = db.select().from(schema.users).all()
  return success(c, rows.map(formatUser))
})

// GET /users/:id - 查看指定用户（admin 或本人）
app.get('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const me = await getCurrentUser(c)
  if (!me) return notFound(c)

  // 只有 admin 或本人可以查看
  if (me.role !== 'admin' && me.id !== id) {
    return forbidden(c, '需要管理员权限')
  }

  const [user] = db.select().from(schema.users).where(eq(schema.users.id, id)).all()
  if (!user) return notFound(c)

  return success(c, formatUser(user))
})

// POST /users - Create user (admin only)
app.post('/', async (c) => {
  const me = await getCurrentUser(c)
  if (!me || me.role !== 'admin') {
    return forbidden(c, '需要管理员权限')
  }

  const body = await c.req.json()
  if (!body.username || !body.password) {
    return badRequest(c, '用户名和密码不能为空')
  }

  const [existing] = db.select().from(schema.users).where(eq(schema.users.username, body.username)).all()
  if (existing) {
    return badRequest(c, '用户名已存在')
  }

  const ts = now()
  const passwordHash = hashPassword(body.password)

  const result = db.insert(schema.users).values({
    username: body.username,
    passwordHash,
    displayName: body.displayName || body.username,
    role: body.role || 'user',
    isActive: body.isActive !== false,
    createdAt: ts,
    updatedAt: ts,
  }).run()

  const [newUser] = db.select().from(schema.users)
    .where(eq(schema.users.id, Number(result.lastInsertRowid))).all()

  logActivity({
    userId: me.id, username: me.username,
    action: 'user.create', targetType: 'user', targetId: newUser.id,
    detail: `created user=${body.username}, role=${body.role || 'user'}`,
  })

  return created(c, formatUser(newUser))
})

// PUT /users/:id - 更新用户
// 权限规则：
//   - admin：可以修改任何用户的 displayName / role / isActive / password
//   - 普通用户：只能修改自己的 displayName（密码走 /users/me）
app.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json()
  const me = await getCurrentUser(c)
  if (!me) return notFound(c)

  const [user] = db.select().from(schema.users).where(eq(schema.users.id, id)).all()
  if (!user) return notFound(c)

  // 权限判断
  const isAdmin = me.role === 'admin'
  const isSelf = me.id === id

  if (!isAdmin && !isSelf) {
    return forbidden(c, '需要管理员权限')
  }

  const updates: Record<string, any> = { updatedAt: now() }

  // displayName：本人可改，admin 也可以改
  if (body.displayName !== undefined) {
    const name = String(body.displayName).trim()
    if (!name) return badRequest(c, '显示名不能为空')
    if (name.length > 50) return badRequest(c, '显示名不能超过 50 字符')
    updates.displayName = name
  }

  // role / isActive / password：仅 admin 可改
  if (!isAdmin) {
    // 非 admin 尝试改这些字段 → 拒绝（静默忽略，避免泄露字段存在）
    delete body.role
    delete body.isActive
    delete body.password
  }

  if (body.role !== undefined) {
    if (body.role !== 'admin' && body.role !== 'user' && body.role !== 'editor' && body.role !== 'tech_operator') {
      return badRequest(c, '无效的角色')
    }
    // 不能把自己降级
    if (isSelf && body.role !== 'admin' && me.role === 'admin') {
      return badRequest(c, '不能撤销自己的管理员权限')
    }
    updates.role = body.role
  }

  if (body.isActive !== undefined) {
    updates.isActive = body.isActive
  }

  if (body.password !== undefined) {
    if (String(body.password).length < 3) return badRequest(c, '密码至少 3 位')
    updates.passwordHash = hashPassword(body.password)
  }

  // 没有有效更新就返回
  const updateKeys = Object.keys(updates).filter(k => k !== 'updatedAt')
  if (updateKeys.length === 0) {
    return success(c, formatUser(user))
  }

  db.update(schema.users).set(updates).where(eq(schema.users.id, id)).run()

  // 审计日志
  const detail: string[] = []
  if (updates.displayName) detail.push(`displayName=${updates.displayName}`)
  if (updates.role) detail.push(`role=${updates.role}`)
  if (updates.isActive !== undefined) detail.push(`isActive=${updates.isActive}`)
  if (updates.passwordHash) detail.push('password=***')

  logActivity({
    userId: me.id, username: me.username,
    action: 'user.update', targetType: 'user', targetId: id,
    detail: detail.join(', ') || undefined,
  })

  // 停用时吊销所有 token
  if (updates.isActive === false) {
    revokeAllUserTokens(id)
  }
  // 改密码时吊销其他 token（保留当前会话）
  if (updates.passwordHash) {
    revokeAllUserTokens(id)
  }

  const [updated] = db.select().from(schema.users).where(eq(schema.users.id, id)).all()
  return success(c, formatUser(updated))
})

// DELETE /users/:id
app.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const me = await getCurrentUser(c)
  if (!me || me.role !== 'admin') {
    return forbidden(c, '需要管理员权限')
  }

  if (me.id === id) {
    return badRequest(c, '不能删除自己')
  }

  const [user] = db.select().from(schema.users).where(eq(schema.users.id, id)).all()
  if (!user) return notFound(c)

  db.delete(schema.users).where(eq(schema.users.id, id)).run()
  revokeAllUserTokens(id)

  logActivity({
    userId: me.id, username: me.username,
    action: 'user.delete', targetType: 'user', targetId: id,
    detail: `deleted user=${user.username}`,
  })

  return success(c, { message: '用户已删除' })
})

export default app

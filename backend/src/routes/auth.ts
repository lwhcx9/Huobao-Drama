import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success, badRequest, unauthorized, now } from '../utils/response.js'
import { hashPassword, verifyPassword, createToken, revokeToken } from '../utils/auth.js'
import { authMiddleware } from '../middleware/auth.js'
import { logActivity, logRingPush } from '../utils/activity.js'

const app = new Hono()

// Rate limit config
const MAX_ATTEMPTS = 5          // 最多尝试 5 次
const LOCKOUT_MINUTES = 15      // 锁定 15 分钟
const WINDOW_MINUTES = 30       // 30 分钟窗口

function checkLoginThrottle(username: string): { allowed: boolean; lockedUntil?: string } {
  const [record] = db
    .select()
    .from(schema.loginThrottle)
    .where(eq(schema.loginThrottle.username, username))
    .all()

  if (!record) return { allowed: true }

  if (record.lockedUntil) {
    const locked = new Date(record.lockedUntil).getTime()
    if (Date.now() < locked) {
      return { allowed: false, lockedUntil: record.lockedUntil }
    }
    // 锁已过期，重置
    db.delete(schema.loginThrottle)
      .where(eq(schema.loginThrottle.username, username))
      .run()
    return { allowed: true }
  }

  // 检查窗口期
  const updated = new Date(record.updatedAt).getTime()
  const windowMs = WINDOW_MINUTES * 60 * 1000
  if (Date.now() - updated < windowMs && record.attemptCount >= MAX_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
    db.update(schema.loginThrottle)
      .set({ lockedUntil, updatedAt: now() })
      .where(eq(schema.loginThrottle.username, username))
      .run()
    return { allowed: false, lockedUntil }
  }

  return { allowed: true }
}

function recordFailedLogin(username: string): void {
  const [record] = db
    .select()
    .from(schema.loginThrottle)
    .where(eq(schema.loginThrottle.username, username))
    .all()

  if (record) {
    db.update(schema.loginThrottle)
      .set({
        attemptCount: record.attemptCount + 1,
        updatedAt: now(),
      })
      .where(eq(schema.loginThrottle.username, username))
      .run()
  } else {
    db.insert(schema.loginThrottle).values({
      username,
      attemptCount: 1,
      updatedAt: now(),
    }).run()
  }
}

function clearLoginThrottle(username: string): void {
  db.delete(schema.loginThrottle)
    .where(eq(schema.loginThrottle.username, username))
    .run()
}

// POST /auth/login
app.post('/login', async (c) => {
  const { username, password } = await c.req.json()

  if (!username || !password) {
    return badRequest(c, '用户名和密码不能为空')
  }

  // Rate limiting
  const throttle = checkLoginThrottle(username)
  if (!throttle.allowed) {
    const remaining = Math.ceil((new Date(throttle.lockedUntil!).getTime() - Date.now()) / 60000)
    return c.json({
      code: 429,
      message: `登录失败次数过多，账户已锁定，请在 ${remaining} 分钟后重试`,
    }, 429)
  }

  const [user] = db.select().from(schema.users).where(eq(schema.users.username, username)).all()

  // 记录失败（无论用户是否存在，防止用户枚举）
  const failed = !user || !verifyPassword(password, user.passwordHash)
  if (failed) {
    recordFailedLogin(username)
    // 审计：记录失败的登录尝试
    logActivity({
      userId: user?.id ?? null,
      username,
      action: 'auth.login_failed',
      targetType: 'user',
      detail: user ? 'invalid_password' : 'user_not_found',
    })
    logRingPush('WARN', `[auth] failed login attempt for user=${username}`)
    return c.json({ code: 401, message: '用户名或密码错误' }, 401)
  }

  if (!user.isActive) {
    return c.json({ code: 403, message: '账号已被停用' }, 403)
  }

  // 成功登录：清除 throttle，记录登录时间
  clearLoginThrottle(username)
  db.update(schema.users)
    .set({ lastLoginAt: now(), updatedAt: now() })
    .where(eq(schema.users.id, user.id))
    .run()

  const token = createToken(user.id)

  logActivity({
    userId: user.id, username: user.username,
    action: 'auth.login',
    targetType: 'user', targetId: user.id,
  })
  logRingPush('INFO', `[auth] login user=${user.username} role=${user.role}`)

  return success(c, {
    token,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
    },
  })
})

// POST /auth/logout
app.post('/logout', authMiddleware, async (c) => {
  const token = c.get('token')
  const userId = c.get('userId')
  if (token) revokeToken(token)
  logActivity({ userId, action: 'auth.logout', targetType: 'user', targetId: userId })
  logRingPush('INFO', `[auth] logout userId=${userId}`)
  return success(c, { message: '已退出登录' })
})

// GET /auth/me
app.get('/me', authMiddleware, async (c) => {
  const userId = c.get('userId') as number
  const [user] = db.select().from(schema.users).where(eq(schema.users.id, userId)).all()
  if (!user) {
    return c.json({ code: 404, message: '用户不存在' }, 404)
  }
  return success(c, {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  })
})

export default app

/**
 * 认证中间件：从 Authorization: Bearer <token> 解析用户
 * - 验证 token 有效性（数据库持久化 + 过期）
 * - 验证用户 isActive 状态
 * - 在需要鉴权的路由中调用即可
 */
import type { Context, Next } from 'hono'
import { verifyToken } from '../utils/auth.js'
import { db, schema } from '../db/index.js'
import { eq } from 'drizzle-orm'

declare module 'hono' {
  interface ContextVariableMap {
    userId?: number
    token?: string
    userRole?: string
  }
}

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ code: 401, message: '未登录或 token 已过期' }, 401)
  }

  const token = authHeader.slice(7)
  const userId = verifyToken(token)
  if (!userId) {
    return c.json({ code: 401, message: '未登录或 token 已过期' }, 401)
  }

  // 检查用户是否被停用（每次请求都检查）
  const [user] = db.select().from(schema.users).where(eq(schema.users.id, userId)).all()
  if (!user || !user.isActive) {
    return c.json({ code: 403, message: '账号已被停用' }, 403)
  }

  c.set('userId', userId)
  c.set('token', token)
  c.set('userRole', user.role)
  await next()
}

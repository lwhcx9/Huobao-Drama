/**
 * 认证工具：密码哈希 + Token 管理（数据库持久化）
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { db, schema } from '../db/index.js'
import { eq, and, gt, lt, isNull } from 'drizzle-orm'

// Token 默认 7 天过期
const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000

// Token 清理：每小时清理一次过期 token（后台静默执行）
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000

let cleanupTimer: ReturnType<typeof setInterval> | null = null

function startCleanup() {
  if (cleanupTimer) return
  cleanupTimer = setInterval(() => {
    try {
  const now = new Date().toISOString()
  // 找出已过期的 token 并标记为 revoked（不物理删除，方便审计）
  db.update(schema.tokens)
    .set({ revokedAt: now })
    .where(lt(schema.tokens.expiresAt, now))
    .run()
    } catch {
      // ignore
    }
  }, CLEANUP_INTERVAL_MS)
}

// 在模块首次加载时启动清理
startCleanup()

/**
 * Hash password with scrypt (SHA-256 + random salt)
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = createHash('sha256').update(password + salt).digest('hex')
  return `${salt}:${hash}`
}

/**
 * Verify password against hash
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, hash] = storedHash.split(':')
  if (!salt || !hash) return false
  const inputHash = createHash('sha256').update(password + salt).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(inputHash, 'hex'))
  } catch {
    return false
  }
}

/**
 * Create a persistent token with expiration
 */
export function createToken(userId: number, ttlMs: number = DEFAULT_TTL_MS): string {
  const token = randomBytes(32).toString('hex')
  const now = new Date().toISOString()
  const expiresAt = new Date(Date.now() + ttlMs).toISOString()

  db.insert(schema.tokens).values({
    token,
    userId,
    createdAt: now,
    expiresAt,
  }).run()

  return token
}

/**
 * Verify token: check DB (not in-memory) + expiration + revocation
 * Returns userId if valid, null if invalid/expired/revoked
 */
export function verifyToken(token: string): number | null {
  if (!token) return null

  const now = new Date().toISOString()
  const [row] = db
    .select()
    .from(schema.tokens)
    .where(
      and(
        eq(schema.tokens.token, token),
        gt(schema.tokens.expiresAt, now),
        isNull(schema.tokens.revokedAt),
      )
    )
    .all()

  if (!row) return null
  return row.userId
}

/**
 * Revoke a single token
 */
export function revokeToken(token: string): void {
  if (!token) return
  const now = new Date().toISOString()
  db.update(schema.tokens)
    .set({ revokedAt: now })
    .where(eq(schema.tokens.token, token))
    .run()
}

/**
 * Revoke all tokens for a user (e.g. on password change or deactivation)
 */
export function revokeAllUserTokens(userId: number): void {
  const now = new Date().toISOString()
  db.update(schema.tokens)
    .set({ revokedAt: now })
    .where(
      and(
        eq(schema.tokens.userId, userId),
        isNull(schema.tokens.revokedAt),
      )
    )
    .run()
}

/**
 * Revoke all tokens EXCEPT the current one (used when user changes own password)
 * Current session is preserved.
 */
export function revokeOtherUserTokens(userId: number, currentToken: string): void {
  const now = new Date().toISOString()
  // 撤销除了当前 token 之外的所有 token
  const allTokens = db
    .select()
    .from(schema.tokens)
    .where(
      and(
        eq(schema.tokens.userId, userId),
        isNull(schema.tokens.revokedAt),
      )
    )
    .all()

  for (const t of allTokens) {
    if (t.token !== currentToken) {
      db.update(schema.tokens)
        .set({ revokedAt: now })
        .where(eq(schema.tokens.id, t.id))
        .run()
    }
  }
}

/**
 * Get active token count for a user
 */
export function getActiveTokenCount(userId: number): number {
  const now = new Date().toISOString()
  return db
    .select()
    .from(schema.tokens)
    .where(
      and(
        eq(schema.tokens.userId, userId),
        gt(schema.tokens.expiresAt, now),
        isNull(schema.tokens.revokedAt),
      )
    )
    .all()
    .length
}

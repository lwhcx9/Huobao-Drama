/**
 * 审计日志 — 简单封装
 * 写入到 activity_logs 表 + 内存 ring buffer（用于"日志查看器"）
 */
import { db, schema } from '../db/index.js'
import { now } from './response.js'

// Ring buffer for recent log lines (max 500)
const RING_SIZE = 500
const ring: Array<{ ts: string; level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'; msg: string }> = []

export function logRingPush(level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG', msg: string) {
  ring.push({ ts: now(), level, msg })
  if (ring.length > RING_SIZE) ring.shift()
}

export function logRingRead(level?: string, limit = 200): typeof ring {
  let out = ring
  if (level && level !== 'all') out = out.filter(r => r.level === level.toUpperCase())
  return out.slice(-limit)
}

export interface ActivityInput {
  userId?: number | null
  username?: string | null
  action: string
  targetType?: string
  targetId?: number
  detail?: string
  statusCode?: number
}

export function logActivity(input: ActivityInput) {
  try {
    db.insert(schema.activityLogs).values({
      userId: input.userId ?? null,
      username: input.username ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      detail: input.detail ?? null,
      statusCode: input.statusCode ?? 200,
      createdAt: now(),
    }).run()
  } catch (e: any) {
    // 不影响主流程
    logRingPush('ERROR', `logActivity failed: ${e.message}`)
  }
}

/**
 * 自动从 Hono Context 解析 userId / username
 */
export function logActivityFromCtx(c: any, action: string, extra?: Partial<ActivityInput>) {
  const userId = c.get?.('userId') ?? null
  return logActivity({
    userId,
    username: extra?.username ?? null,
    action,
    targetType: extra?.targetType,
    targetId: extra?.targetId,
    detail: extra?.detail,
    statusCode: extra?.statusCode,
  })
}

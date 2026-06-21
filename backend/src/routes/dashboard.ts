/**
 * 仪表盘统计 API
 * - counts: 项目/集数/任务
 * - pipeline: 本月各阶段产出
 * - usage: AI 用量（按服务类型）
 * - activity: 最近活动
 */
import { Hono } from 'hono'
import { isNull, gte, sql, desc, eq } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success } from '../utils/response.js'

const app = new Hono()

app.get('/stats', async (c) => {
  const dramas = db.select().from(schema.dramas).where(isNull(schema.dramas.deletedAt)).all()
  const episodes = db.select().from(schema.episodes).where(isNull(schema.episodes.deletedAt)).all()
  const totalEpisodes = episodes.length
  const totalDuration = episodes.reduce((s, e) => s + (e.duration || 0), 0)

  // 状态分布
  const byStatus = Object.entries(
    dramas.reduce((acc: Record<string, number>, d) => {
      acc[d.status || 'draft'] = (acc[d.status || 'draft'] || 0) + 1
      return acc
    }, {})
  ).map(([status, count]) => ({ status, count }))

  // 任务活跃数（image_generations + video_generations 中 status in pending/processing）
  const activeImages = db.select().from(schema.imageGenerations)
    .where(sql`${schema.imageGenerations.status} IN ('pending', 'processing')`).all()
  const activeVideos = db.select().from(schema.videoGenerations)
    .where(sql`${schema.videoGenerations.status} IN ('pending', 'processing')`).all()

  return success(c, {
    dramas_total: dramas.length,
    episodes_total: totalEpisodes,
    duration_total: totalDuration,
    tasks_active: activeImages.length + activeVideos.length,
    by_status: byStatus,
  })
})

// 本月制作流水线（各阶段已完成数量）
app.get('/pipeline', async (c) => {
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const ms = monthStart.toISOString()

  const episodes = db.select().from(schema.episodes)
    .where(gte(schema.episodes.createdAt, ms))
    .all()
  const storyboards = db.select().from(schema.storyboards)
    .where(gte(schema.storyboards.createdAt, ms))
    .all()
  const characters = db.select().from(schema.characters)
    .where(gte(schema.characters.createdAt, ms))
    .all()
  const scenes = db.select().from(schema.scenes)
    .where(gte(schema.scenes.createdAt, ms))
    .all()
  const imgs = db.select().from(schema.imageGenerations)
    .where(gte(schema.imageGenerations.createdAt, ms)).all()
  const videos = db.select().from(schema.videoGenerations)
    .where(gte(schema.videoGenerations.createdAt, ms)).all()

  return success(c, {
    episodes: episodes.length,
    storyboards: storyboards.length,
    characters: characters.length,
    scenes: scenes.length,
    images: imgs.length,
    videos: videos.length,
  })
})

// AI 用量（按服务类型，按本月）
app.get('/usage', async (c) => {
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const ms = monthStart.toISOString()

  // group by provider
  const imgs = db.select().from(schema.imageGenerations)
    .where(gte(schema.imageGenerations.createdAt, ms)).all()
  const vids = db.select().from(schema.videoGenerations)
    .where(gte(schema.videoGenerations.createdAt, ms)).all()
  const tts = db.select().from(schema.storyboards)
    .where(gte(schema.storyboards.createdAt, ms)).all()

  const acc: Record<string, { provider: string; count: number; tokens: number }> = {}
  const bump = (provider: string, kind: string) => {
    const k = `${provider}::${kind}`
    acc[k] ||= { provider, count: 0, tokens: 0 }
    acc[k].count += 1
  }
  imgs.forEach(i => bump(i.provider || 'unknown', 'image'))
  vids.forEach(v => bump(v.provider || 'unknown', 'video'))
  // TTS 不可直接看到 provider，不计

  return success(c, Object.values(acc).sort((a, b) => b.count - a.count))
})

// 最近活动（来自 activity_logs）
app.get('/activity', async (c) => {
  const limit = Number(c.req.query('limit') || 30)
  const rows = db.select().from(schema.activityLogs)
    .orderBy(desc(schema.activityLogs.createdAt))
    .limit(limit).all()
  return success(c, rows.map(r => ({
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

// 月度趋势（最近 30 天每天创建的剧集数）
app.get('/trend', async (c) => {
  const days = Number(c.req.query('days') || 14)
  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceIso = since.toISOString()

  const dramas = db.select({ createdAt: schema.dramas.createdAt })
    .from(schema.dramas)
    .where(gte(schema.dramas.createdAt, sinceIso))
    .all()

  // 按天分组
  const buckets: Record<string, number> = {}
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    buckets[d.toISOString().slice(0, 10)] = 0
  }
  for (const d of dramas) {
    const k = d.createdAt.slice(0, 10)
    if (k in buckets) buckets[k] += 1
  }
  return success(c, Object.entries(buckets).map(([date, count]) => ({ date, count })))
})

export default app

/**
 * 任务队列 API — 聚合 image_generations + video_generations + video_merges
 */
import { Hono } from 'hono'
import { sql, desc, inArray } from 'drizzle-orm'
import { db, schema } from '../db/index.js'
import { success } from '../utils/response.js'

const app = new Hono()

// 简易进度估算：根据 status 推百分比
function progressOf(status: string | null | undefined, hasResult: boolean): number {
  if (hasResult || status === 'success' || status === 'completed') return 100
  if (status === 'failed' || status === 'error') return 0
  if (status === 'processing') return 60
  if (status === 'pending' || status === 'queued') return 10
  return 0
}

function dramaTitle(dramaId: number | null): string {
  if (!dramaId) return '全局任务'
  const [d] = db.select({ title: schema.dramas.title })
    .from(schema.dramas).where(sql`${schema.dramas.id} = ${dramaId}`).all()
  return d?.title || `项目 #${dramaId}`
}

// GET /tasks/active  - 当前进行中的任务
app.get('/active', async (c) => {
  const activeStatuses = ['pending', 'processing', 'queued']

  const imgs = db.select().from(schema.imageGenerations)
    .where(inArray(schema.imageGenerations.status, activeStatuses))
    .orderBy(desc(schema.imageGenerations.createdAt))
    .limit(30).all()
  const vids = db.select().from(schema.videoGenerations)
    .where(inArray(schema.videoGenerations.status, activeStatuses))
    .orderBy(desc(schema.videoGenerations.createdAt))
    .limit(30).all()
  const merges = db.select().from(schema.videoMerges)
    .where(inArray(schema.videoMerges.status, activeStatuses))
    .orderBy(desc(schema.videoMerges.createdAt))
    .limit(20).all()

  const items = [
    ...imgs.map(i => ({
      id: `img-${i.id}`,
      kind: 'image',
      label: i.imageType || '图片生成',
      drama_id: i.dramaId,
      drama_title: dramaTitle(i.dramaId),
      provider: i.provider,
      status: i.status,
      progress: progressOf(i.status, !!i.imageUrl),
      detail: i.prompt?.slice(0, 60) || '',
      error: i.errorMsg,
      created_at: i.createdAt,
    })),
    ...vids.map(v => ({
      id: `vid-${v.id}`,
      kind: 'video',
      label: '视频生成',
      drama_id: v.dramaId,
      drama_title: dramaTitle(v.dramaId),
      provider: v.provider,
      status: v.status,
      progress: progressOf(v.status, !!v.videoUrl),
      detail: v.prompt?.slice(0, 60) || '',
      error: v.errorMsg,
      created_at: v.createdAt,
    })),
    ...merges.map(m => ({
      id: `mrg-${m.id}`,
      kind: 'merge',
      label: m.title || '视频合成',
      drama_id: m.dramaId,
      drama_title: dramaTitle(m.dramaId),
      provider: m.provider,
      status: m.status,
      progress: progressOf(m.status, !!m.mergedUrl),
      detail: '',
      error: m.errorMsg,
      created_at: m.createdAt,
    })),
  ].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))

  return success(c, items)
})

// GET /tasks/recent - 最近完成/失败的任务
app.get('/recent', async (c) => {
  const limit = Number(c.req.query('limit') || 20)
  const doneStatuses = ['success', 'completed', 'failed', 'error']

  const imgs = db.select().from(schema.imageGenerations)
    .where(inArray(schema.imageGenerations.status, doneStatuses))
    .orderBy(desc(schema.imageGenerations.updatedAt))
    .limit(limit).all()
  const vids = db.select().from(schema.videoGenerations)
    .where(inArray(schema.videoGenerations.status, doneStatuses))
    .orderBy(desc(schema.videoGenerations.updatedAt))
    .limit(limit).all()
  const merges = db.select().from(schema.videoMerges)
    .where(inArray(schema.videoMerges.status, doneStatuses))
    .orderBy(desc(schema.videoMerges.completedAt))
    .limit(limit).all()

  const items = [
    ...imgs.map(i => ({
      id: `img-${i.id}`,
      kind: 'image',
      drama_id: i.dramaId,
      drama_title: dramaTitle(i.dramaId),
      provider: i.provider,
      status: i.status,
      created_at: i.updatedAt,
    })),
    ...vids.map(v => ({
      id: `vid-${v.id}`,
      kind: 'video',
      drama_id: v.dramaId,
      drama_title: dramaTitle(v.dramaId),
      provider: v.provider,
      status: v.status,
      created_at: v.updatedAt,
    })),
    ...merges.map(m => ({
      id: `mrg-${m.id}`,
      kind: 'merge',
      drama_id: m.dramaId,
      drama_title: dramaTitle(m.dramaId),
      provider: m.provider,
      status: m.status,
      created_at: m.completedAt || m.createdAt,
    })),
  ]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, limit)

  return success(c, items)
})

// GET /tasks/stream  - SSE 流式推送 active 任务列表（每 3s 推送一次）
app.get('/stream', async (c) => {
  c.header('Content-Type', 'text/event-stream')
  c.header('Cache-Control', 'no-cache')
  c.header('Connection', 'keep-alive')

  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        try {
          const activeStatuses = ['pending', 'processing', 'queued']
          const imgs = db.select().from(schema.imageGenerations)
            .where(inArray(schema.imageGenerations.status, activeStatuses)).all()
          const vids = db.select().from(schema.videoGenerations)
            .where(inArray(schema.videoGenerations.status, activeStatuses)).all()
          const payload = {
            ts: new Date().toISOString(),
            active_count: imgs.length + vids.length,
            image_count: imgs.length,
            video_count: vids.length,
          }
          controller.enqueue(`data: ${JSON.stringify(payload)}\n\n`)
        } catch (e: any) {
          controller.enqueue(`data: ${JSON.stringify({ error: e.message })}\n\n`)
        }
      }

      send()
      const interval = setInterval(send, 3000)
      // 客户端断开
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

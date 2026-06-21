/**
 * 全局任务队列 — 简单轮询 + 实时事件
 * 拉取 active + recent 任务，轮询 4s 一次（也支持 SSE 流）
 */
export interface TaskItem {
  id: string
  kind: 'image' | 'video' | 'merge'
  label?: string
  drama_id?: number | null
  drama_title?: string
  provider?: string | null
  status: string
  progress?: number
  detail?: string
  error?: string | null
  created_at?: string
}

const POLL_MS = 4000

export const useTasks = () => {
  const active = useState<TaskItem[]>('tasks.active', () => [])
  const recent = useState<TaskItem[]>('tasks.recent', () => [])
  const isOpen = useState<boolean>('tasks.open', () => false)
  const lastUpdated = useState<number>('tasks.lastUpdated', () => 0)
  let timer: any = null

  async function load() {
    try {
      const token = import.meta.client ? localStorage.getItem('hb_token') : null
      const headers: Record<string, string> = {}
      if (token) headers['Authorization'] = `Bearer ${token}`
      const [a, r] = await Promise.all([
        $fetch<{ data: TaskItem[] }>('/api/v1/tasks/active', { headers }),
        $fetch<{ data: TaskItem[] }>('/api/v1/tasks/recent?limit=20', { headers }),
      ])
      active.value = a.data || []
      recent.value = r.data || []
      lastUpdated.value = Date.now()
    } catch {
      // ignore polling errors
    }
  }

  function start() {
    if (import.meta.server) return
    if (timer) return
    load()
    timer = setInterval(load, POLL_MS)
  }

  function stop() {
    if (timer) clearInterval(timer)
    timer = null
  }

  function open() { isOpen.value = true }
  function close() { isOpen.value = false }
  function togglePanel() { isOpen.value = !isOpen.value }

  const activeCount = computed(() => active.value.length)
  const failedRecent = computed(() => recent.value.filter(r => r.status === 'failed' || r.status === 'error').length)

  return { active, recent, isOpen, lastUpdated, load, start, stop, open, close, togglePanel, activeCount, failedRecent }
}

<template>
  <div class="dashboard page">
    <!-- Top stats row -->
    <div class="stat-row">
      <div class="stat-card card" v-for="(s, i) in statsCards" :key="s.key" :style="{ animationDelay: `${i * 0.05}s` }">
        <div class="stat-icon" :style="{ background: s.bg, color: s.fg }">
          <component :is="s.icon" :size="16" />
        </div>
        <div class="stat-body">
          <div class="stat-label">{{ s.label }}</div>
          <div class="stat-value">{{ s.value }}<span v-if="s.unit" class="stat-unit">{{ s.unit }}</span></div>
          <div v-if="s.hint" class="stat-hint">{{ s.hint }}</div>
        </div>
      </div>
    </div>

    <!-- Mid: 流水线 + 用量 + 任务入口 -->
    <div class="mid-row">
      <section class="card panel pipeline">
        <div class="panel-head">
          <div>
            <div class="panel-kicker">本月制作流水线</div>
            <div class="panel-title">各阶段产出</div>
          </div>
          <Sparkles :size="14" class="panel-icon" />
        </div>
        <div class="pipeline-bars">
          <div v-for="(seg, i) in pipelineSegments" :key="seg.key" class="pipe-bar">
            <div class="pipe-bar-label">
              <component :is="seg.icon" :size="11" />
              {{ seg.label }}
            </div>
            <div class="pipe-bar-track">
              <div class="pipe-bar-fill" :style="{ width: seg.width + '%', background: seg.color, animationDelay: `${i * 0.06}s` }"></div>
            </div>
            <div class="pipe-bar-value">{{ pipeline?.[seg.key] ?? 0 }}</div>
          </div>
        </div>
        <div v-if="activeCount > 0" class="pipeline-cta">
          <button class="btn btn-sm" @click="openTasks">
            <Loader :size="12" class="animate-spin-slow" />
            {{ activeCount }} 个任务进行中
          </button>
        </div>
      </section>

      <section class="card panel usage">
        <div class="panel-head">
          <div>
            <div class="panel-kicker">AI 用量</div>
            <div class="panel-title">本月服务调用</div>
          </div>
          <Activity :size="14" class="panel-icon" />
        </div>
        <div v-if="!usage?.length" class="empty-mini">
          <Inbox :size="20" />
          <p>本月暂无 AI 调用</p>
        </div>
        <ul v-else class="usage-list">
          <li v-for="u in usage" :key="`${u.provider}-${u.count}`">
            <div class="usage-name">{{ u.provider }}</div>
            <div class="usage-bar">
              <div class="usage-fill" :style="{ width: pctOfMax(u.count) + '%' }"></div>
            </div>
            <div class="usage-count">{{ u.count }} 次</div>
          </li>
        </ul>
      </section>
    </div>

    <!-- Trend strip + Quick Create -->
    <div class="bottom-row">
      <section class="card panel trend">
        <div class="panel-head">
          <div>
            <div class="panel-kicker">近 14 天</div>
            <div class="panel-title">项目创建趋势</div>
          </div>
          <TrendingUp :size="14" class="panel-icon" />
        </div>
        <div class="trend-chart">
          <div
            v-for="(t, i) in trend"
            :key="t.date"
            class="trend-bar"
            :style="{ height: (t.count > 0 ? Math.max(8, (t.count / trendMax) * 100) : 4) + '%', animationDelay: `${i * 0.02}s` }"
            :title="`${t.date}: ${t.count} 个`"
          ></div>
        </div>
        <div class="trend-axis">
          <span v-for="(t, i) in trend" :key="`l${i}`" v-show="i % 3 === 0" class="trend-tick">{{ shortDate(t.date) }}</span>
        </div>
      </section>

      <section class="card panel quick">
        <div class="panel-head">
          <div>
            <div class="panel-kicker">快捷操作</div>
            <div class="panel-title">开始一个新项目</div>
          </div>
        </div>
        <div class="quick-grid">
          <button v-for="t in templates.slice(0, 6)" :key="t.code" class="quick-card" @click="createFromTemplate(t)">
            <span class="quick-icon">{{ t.icon || '🎬' }}</span>
            <div class="quick-name">{{ t.name }}</div>
            <div class="quick-meta">{{ t.style }} · {{ t.suggested_episodes }} 集</div>
          </button>
        </div>
        <button class="btn btn-primary quick-create" @click="showCreate = true">
          <Plus :size="13" /> 自定义创建
        </button>
      </section>
    </div>

    <!-- Recent activity -->
    <section class="card panel activity">
      <div class="panel-head">
        <div>
          <div class="panel-kicker">最近活动</div>
          <div class="panel-title">团队动态</div>
        </div>
        <Clock :size="14" class="panel-icon" />
      </div>
      <div v-if="!activity?.length" class="empty-mini">
        <Inbox :size="20" />
        <p>暂无活动</p>
      </div>
      <ul v-else class="activity-list">
        <li v-for="(a, i) in activity.slice(0, 10)" :key="a.id" class="activity-item">
          <div class="activity-time">{{ fmtTime(a.created_at) }}</div>
          <div class="activity-dot" :class="`activity-${activityTone(a)}`"></div>
          <div class="activity-content">
            <span class="activity-user">{{ a.username || 'system' }}</span>
            <span class="activity-action">{{ activityLabel(a.action) }}</span>
            <span v-if="a.detail" class="activity-detail">{{ a.detail }}</span>
          </div>
        </li>
      </ul>
    </section>

    <!-- ===== Project list (collapsed) ===== -->
    <section class="card panel projects">
      <div class="panel-head">
        <div>
          <div class="panel-kicker">我的项目</div>
          <div class="panel-title">{{ dramas.length }} 个项目</div>
        </div>
        <div class="panel-actions">
          <button class="btn btn-sm" @click="showCreate = true">
            <Plus :size="12" /> 新建
          </button>
        </div>
      </div>
      <div v-if="loading" class="loading-state">
        <div class="loading-grid">
          <div v-for="i in 3" :key="i" class="skeleton-card card"></div>
        </div>
      </div>
      <div v-else class="grid">
        <ProjectCard
          v-for="(d, i) in dramas"
          :key="d.id"
          :drama="d"
          :style="{ animationDelay: `${i * 0.04}s` }"
          @delete="delDrama(d)"
          @continue="openDrama(d)"
        />
        <div v-if="!dramas.length" class="card empty-card" @click="showCreate = true">
          <div class="empty-icon">
            <Plus :size="22" />
          </div>
          <p class="empty-title">新建第一个短剧项目</p>
          <p class="empty-desc">从模板开始，或自定义创建</p>
        </div>
      </div>
    </section>

    <!-- Create Modal -->
    <CreateDramaDialog
      v-if="showCreate"
      :templates="templates"
      @close="showCreate = false"
      @created="onCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { Plus, Sparkles, Activity, Inbox, Clock, Loader, TrendingUp, FolderOpen, FileText, Users, Map, Image, Mic, Film } from 'lucide-vue-next'
import { dashboardAPI, dramaAPI } from '~/composables/useApi'
import { useTemplates } from '~/composables/useTemplates'
import { useTasks } from '~/composables/useTasks'
import ProjectCard from '~/components/ProjectCard.vue'
import CreateDramaDialog from '~/components/CreateDramaDialog.vue'

const route = useRoute()
const { templates, load: loadTemplates } = useTemplates()
const { activeCount, open: openTasks } = useTasks()

const stats = ref<any>({})
const pipeline = ref<any>({})
const usage = ref<any[]>([])
const activity = ref<any[]>([])
const trend = ref<any[]>([])
const dramas = ref<any[]>([])
const loading = ref(false)
const showCreate = ref(false)

const statsCards = computed(() => [
  { key: 'dramas',  label: '项目总数',   value: stats.value?.dramas_total ?? '—', unit: '', icon: FolderOpen, bg: 'var(--accent-bg)', fg: 'var(--accent-text)' },
  { key: 'eps',     label: '累计剧集',   value: stats.value?.episodes_total ?? '—', unit: ' 集', icon: Film, bg: 'var(--info-bg)', fg: 'var(--info)' },
  { key: 'dur',     label: '总时长',     value: formatDuration(stats.value?.duration_total ?? 0), unit: '', icon: Clock, bg: 'var(--success-bg)', fg: 'var(--success)' },
  { key: 'tasks',   label: '任务处理中', value: stats.value?.tasks_active ?? 0, unit: '', icon: Loader, bg: 'var(--warning-bg)', fg: 'var(--warning)', hint: activeCount.value > 0 ? '点击查看' : '' },
])

const pipelineSegments = [
  { key: 'episodes',    label: '剧本',  icon: FileText, color: 'linear-gradient(90deg, #7aa7ff, #4c7dff)' },
  { key: 'characters',  label: '角色',  icon: Users,    color: 'linear-gradient(90deg, #6ec1ff, #4c7dff)' },
  { key: 'scenes',      label: '场景',  icon: Map,      color: 'linear-gradient(90deg, #5dd4a0, #3f8a63)' },
  { key: 'storyboards', label: '分镜',  icon: Image,    color: 'linear-gradient(90deg, #ffb86c, #d49a3a)' },
  { key: 'images',      label: '图片',  icon: Image,    color: 'linear-gradient(90deg, #c5a4ff, #9773e3)' },
  { key: 'videos',      label: '视频',  icon: Film,     color: 'linear-gradient(90deg, #ff8da1, #d24f66)' },
]

const trendMax = computed(() => {
  const m = Math.max(1, ...trend.value.map((t: any) => t.count))
  return m
})

function formatDuration(seconds: number) {
  if (!seconds) return '0'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h${m}m`
  if (m > 0) return `${m}m${s}s`
  return `${s}s`
}

function shortDate(s: string) {
  const d = new Date(s)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function fmtTime(s: string) {
  if (!s) return ''
  const d = new Date(s)
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

function pctOfMax(n: number) {
  if (!usage.value?.length) return 0
  const max = Math.max(1, ...usage.value.map((u: any) => u.count))
  return Math.round((n / max) * 100)
}

function activityLabel(a: string) {
  const map: Record<string, string> = {
    'drama.create': '创建了项目',
    'drama.delete': '删除了项目',
    'auth.login': '登录了系统',
    'auth.logout': '退出了登录',
  }
  return map[a] || a
}
function activityTone(a: any) {
  if (a.status_code && a.status_code >= 400) return 'error'
  if (a.action?.includes('delete')) return 'warn'
  if (a.action?.includes('login')) return 'info'
  return 'success'
}

async function loadDashboard() {
  try {
    const [s, p, u, a, t] = await Promise.all([
      dashboardAPI.stats(),
      dashboardAPI.pipeline(),
      dashboardAPI.usage(),
      dashboardAPI.activity(20),
      dashboardAPI.trend(14),
    ])
    stats.value = s
    pipeline.value = p
    usage.value = u
    activity.value = a
    trend.value = t
  } catch (e) {
    // ignore
  }
}

async function loadDramas() {
  loading.value = true
  try {
    const res = await dramaAPI.list()
    dramas.value = res.items || []
  } finally {
    loading.value = false
  }
}

async function createFromTemplate(t: any) {
  // Use custom event to open dialog pre-filled
  showCreate.value = true
  // we emit selectedTemplate through route query
  navigateTo({ path: '/', query: { ...route.query, new: '1', tpl: t.code } })
}

function openDrama(d: any) {
  navigateTo(`/drama/${d.id}`)
}

async function delDrama(d: any) {
  if (!confirm(`确定删除「${d.title}」？此操作不可恢复。`)) return
  try {
    await dramaAPI.del(d.id)
    await loadDramas()
  } catch (e: any) {
    alert(e.message)
  }
}

function onCreated() {
  showCreate.value = false
  loadDramas()
}

onMounted(async () => {
  await Promise.all([loadTemplates(), loadDashboard(), loadDramas()])
})

// If dashboardStats comes in, also load real activity count into hint
watch(stats, (s) => {
  if (s?.tasks_active !== undefined) {
    // not necessary
  }
})
</script>

<style scoped>
.dashboard { padding: 28px 48px 40px; overflow-y: auto; height: 100%; }

.stat-row {
  display: grid; grid-template-columns: repeat(4, 1fr);
  gap: 16px; margin-bottom: 18px;
}
.stat-card {
  padding: 16px 18px;
  display: flex; align-items: center; gap: 14px;
  animation: fadeUp 0.4s var(--ease-out) both;
}
.stat-icon {
  width: 38px; height: 38px; border-radius: var(--radius);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.stat-body { flex: 1; min-width: 0; }
.stat-label { font-size: 11.5px; color: var(--text-3); font-weight: 500; }
.stat-value {
  font-family: var(--font-display);
  font-size: 22px; font-weight: 700;
  color: var(--text-0);
  margin-top: 2px;
  line-height: 1.1;
}
.stat-unit { font-size: 12px; color: var(--text-3); font-weight: 400; margin-left: 2px; }
.stat-hint { font-size: 10px; color: var(--accent); margin-top: 2px; font-weight: 500; }

.mid-row { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; margin-bottom: 18px; }
.bottom-row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 16px; margin-bottom: 18px; }

.panel { padding: 18px 20px; animation: fadeUp 0.45s var(--ease-out) both; }
.panel-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 14px; }
.panel-kicker { font-size: 10px; color: var(--text-3); font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; }
.panel-title { font-family: var(--font-display); font-size: 15px; font-weight: 600; color: var(--text-0); margin-top: 2px; }
.panel-icon { color: var(--text-3); }

/* Pipeline */
.pipeline-bars { display: flex; flex-direction: column; gap: 9px; }
.pipe-bar { display: grid; grid-template-columns: 64px 1fr 36px; align-items: center; gap: 10px; }
.pipe-bar-label { display: flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--text-2); font-weight: 500; }
.pipe-bar-track { height: 8px; background: var(--bg-2); border-radius: 99px; overflow: hidden; }
.pipe-bar-fill { height: 100%; border-radius: 99px; transition: width 0.6s var(--ease-out); animation: fadeIn 0.6s var(--ease-out) both; }
.pipe-bar-value { text-align: right; font-family: var(--font-mono); font-size: 11px; color: var(--text-1); font-weight: 600; }
.pipeline-cta { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border); }
.animate-spin-slow { animation: spin 2.4s linear infinite; }

/* Usage */
.usage-list { display: flex; flex-direction: column; gap: 8px; }
.usage-list li { display: grid; grid-template-columns: 80px 1fr 60px; align-items: center; gap: 10px; }
.usage-name { font-size: 11.5px; color: var(--text-2); font-weight: 500; }
.usage-bar { height: 6px; background: var(--bg-2); border-radius: 99px; overflow: hidden; }
.usage-fill { height: 100%; background: var(--accent-gradient); border-radius: 99px; transition: width 0.6s var(--ease-out); }
.usage-count { text-align: right; font-family: var(--font-mono); font-size: 11px; color: var(--text-1); font-weight: 600; }
.empty-mini { text-align: center; padding: 24px 12px; color: var(--text-3); }
.empty-mini p { font-size: 12px; margin-top: 6px; }

/* Trend */
.trend-chart {
  display: flex; align-items: flex-end; justify-content: space-between;
  gap: 3px; height: 80px; padding-top: 8px;
}
.trend-bar {
  flex: 1; background: var(--accent-gradient);
  border-radius: 3px 3px 0 0;
  min-height: 2px;
  transition: height 0.5s var(--ease-out);
  animation: fadeIn 0.4s var(--ease-out) both;
  opacity: 0.7;
}
.trend-bar:hover { opacity: 1; }
.trend-axis { display: flex; justify-content: space-between; margin-top: 4px; font-size: 9px; color: var(--text-3); }

/* Quick create */
.quick-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
.quick-card {
  padding: 10px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  text-align: left; cursor: pointer;
  transition: all 0.18s var(--ease-out);
  font-family: var(--font-body);
}
.quick-card:hover { border-color: var(--accent); transform: translateY(-2px); box-shadow: var(--shadow); }
.quick-icon { font-size: 18px; display: block; margin-bottom: 4px; }
.quick-name { font-size: 12px; font-weight: 600; color: var(--text-0); }
.quick-meta { font-size: 10px; color: var(--text-3); margin-top: 2px; }
.quick-create { width: 100%; }

/* Activity */
.activity-list { display: flex; flex-direction: column; gap: 4px; }
.activity-item {
  display: grid; grid-template-columns: 50px 12px 1fr;
  align-items: center; gap: 8px;
  padding: 6px 4px;
  font-size: 12.5px;
}
.activity-time { font-family: var(--font-mono); font-size: 10.5px; color: var(--text-3); }
.activity-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--text-3); }
.activity-dot.activity-success { background: var(--success); }
.activity-dot.activity-info { background: var(--info); }
.activity-dot.activity-warn { background: var(--warning); }
.activity-dot.activity-error { background: var(--error); }
.activity-content { color: var(--text-1); }
.activity-user { font-weight: 600; color: var(--text-0); margin-right: 4px; }
.activity-action { color: var(--text-2); margin-right: 4px; }
.activity-detail { color: var(--text-3); font-size: 11px; }

/* Projects */
.projects { padding: 20px 24px; }
.panel-actions { display: flex; gap: 6px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-top: 12px; }

.loading-state { padding: 8px 0; }
.loading-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
.skeleton-card { height: 200px; background: linear-gradient(90deg, var(--bg-2) 25%, var(--bg-hover) 50%, var(--bg-2) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border: none; }
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

.empty-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 48px 24px;
  cursor: pointer; border-style: dashed; border-width: 1.5px;
  text-align: center;
  transition: all 0.2s var(--ease-out);
}
.empty-card:hover { border-color: var(--accent); background: var(--accent-bg); }
.empty-icon { width: 50px; height: 50px; border-radius: var(--radius-lg); background: var(--bg-2); display: flex; align-items: center; justify-content: center; color: var(--text-3); }
.empty-title { font-size: 14px; font-weight: 600; color: var(--text-1); }
.empty-desc { font-size: 12px; color: var(--text-3); }
</style>

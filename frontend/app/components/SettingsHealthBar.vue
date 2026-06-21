<template>
  <div class="health-bar" :class="{ loaded }">
    <button
      v-for="item in items"
      :key="item.key"
      class="health-pill"
      :class="`tone-${item.tone}`"
      :title="item.hint || item.label"
      @click="onClick(item)"
    >
      <span class="health-dot" :class="`dot-${item.tone}`"></span>
      <span class="health-label">{{ item.label }}</span>
      <span class="health-value">{{ item.value }}</span>
    </button>
    <div v-if="failedRecent > 0" class="health-pill tone-error health-failed" @click="$emit('openTasks')" :title="`${failedRecent} 个失败任务，点击查看`">
      <AlertCircle :size="12" />
      <span class="health-label">失败</span>
      <span class="health-value">{{ failedRecent }}</span>
    </div>
    <button class="health-refresh" @click="refresh" :disabled="loading" :title="'刷新 (' + lastUpdatedLabel + ')'">
      <RefreshCw :size="11" :class="{ 'animate-spin': loading }" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RefreshCw, AlertCircle } from 'lucide-vue-next'
import { dashboardAPI, tasksAPI, aiConfigAPI } from '~/composables/useApi'

const emit = defineEmits<{
  (e: 'jump', tab: string): void
  (e: 'openTasks'): void
}>()

const items = ref<any[]>([])
const loaded = ref(false)
const loading = ref(false)
const lastUpdated = ref(0)
const failedRecent = ref(0)

const lastUpdatedLabel = computed(() => {
  if (!lastUpdated.value) return '尚未刷新'
  const s = Math.round((Date.now() - lastUpdated.value) / 1000)
  if (s < 5) return '刚刚'
  if (s < 60) return s + '秒前'
  return Math.floor(s / 60) + '分钟前'
})

async function load() {
  loading.value = true
  try {
    const [stats, cfgs, tasks] = await Promise.all([
      dashboardAPI.stats(),
      aiConfigAPI.list(),
      tasksAPI.recent(20).catch(() => []),
    ])
    const activeCfg = cfgs.filter((c: any) => c.is_active && c.api_key).length
    failedRecent.value = (tasks || []).filter((t: any) => t.status === 'failed' || t.status === 'error').length

    items.value = [
      { key: 'ai',     label: 'AI 服务', value: `${activeCfg}/${cfgs.length || 0}`, tone: activeCfg > 0 ? 'success' : 'error', tab: 'ai',     hint: '已配置 / 总配置' },
      { key: 'drama',  label: '项目',   value: stats?.dramas_total ?? '—',         tone: (stats?.dramas_total ?? 0) > 0 ? 'info' : 'neutral', tab: 'ai', hint: '项目总数' },
      { key: 'eps',    label: '剧集',   value: stats?.episodes_total ?? '—',       tone: 'info', tab: 'ai' },
      { key: 'task',   label: '任务',   value: stats?.tasks_active ?? 0,           tone: (stats?.tasks_active ?? 0) > 0 ? 'progress' : 'neutral', tab: 'ai', hint: '正在处理' },
      { key: 'sys',    label: '系统',   value: '健康',                              tone: 'success', tab: 'system' },
    ]
    lastUpdated.value = Date.now()
    loaded.value = true
  } catch (e) {
    items.value = [{ key: 'err', label: '加载失败', value: '!', tone: 'error', tab: 'system' }]
  } finally {
    loading.value = false
  }
}

function refresh() { load() }
function onClick(item: any) {
  if (item.tab) emit('jump', item.tab)
}

let timer: any = null
onMounted(() => {
  load()
  timer = setInterval(load, 15000)  // 15s refresh
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<style scoped>
.health-bar {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  padding: 8px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  margin-bottom: 14px;
  align-items: stretch;
  animation: fadeIn 0.3s var(--ease-out);
}
.health-bar .health-refresh { grid-column: -2; }

.health-pill {
  display: flex; align-items: center; gap: 6px;
  padding: 8px 12px;
  background: var(--bg-0);
  border: 1px solid var(--border);
  border-radius: 10px;
  font-size: 11.5px; color: var(--text-1);
  cursor: pointer;
  transition: all 0.15s var(--ease-out);
  font-family: var(--font-body);
  line-height: 1.3;
  text-align: left;
  border: none;
  font-weight: inherit;
}
.health-pill:hover { border-color: var(--border-strong); transform: translateY(-1px); box-shadow: var(--shadow-xs); background: var(--bg-hover); }
.health-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.dot-success  { background: var(--success); }
.dot-info     { background: var(--info); }
.dot-progress { background: var(--accent); animation: pulseDot 1.5s var(--ease-out) infinite; }
.dot-neutral  { background: var(--text-3); }
.dot-error    { background: var(--error); }
@keyframes pulseDot { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }

.health-label { color: var(--text-2); font-size: 11.5px; flex: 1; }
.health-value { font-weight: 700; color: var(--text-0); font-family: var(--font-mono); font-size: 13px; }
.tone-success .health-value { color: var(--success); }
.tone-error .health-value { color: var(--error); }
.tone-info .health-value { color: var(--info); }
.tone-progress .health-value { color: var(--accent-text); }

.health-spacer { display: none; }
.health-failed { padding: 8px 12px; }

.health-refresh {
  width: auto;
  padding: 0 10px;
  background: transparent; border: 1px solid var(--border);
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  color: var(--text-3);
  cursor: pointer;
  transition: all 0.15s var(--ease-out);
  flex-shrink: 0;
  font-family: var(--font-body);
}
.health-refresh:hover { background: var(--bg-hover); color: var(--text-0); border-color: var(--border); }
.animate-spin { animation: spin 1s linear infinite; }
</style>

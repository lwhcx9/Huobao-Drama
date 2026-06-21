<template>
  <div class="task-widget" :class="{ open: isOpen }">
    <!-- Toggle Button -->
    <button class="task-toggle" @click="togglePanel" :title="activeCount + ' 个任务进行中'">
      <component :is="activeCount > 0 ? Loader : ListChecks" :size="18" :class="{ 'animate-spin-slow': activeCount > 0 }" />
      <span v-if="activeCount > 0" class="task-badge">{{ activeCount }}</span>
      <span v-if="failedRecent > 0" class="task-fail-badge" :title="failedRecent + ' 个失败任务'">!</span>
    </button>

    <!-- Panel -->
    <Transition name="task-panel">
      <div v-if="isOpen" class="task-panel" @click.stop>
        <header class="task-panel-head">
          <div>
            <div class="task-panel-title">AI 任务</div>
            <div class="task-panel-sub">
              {{ activeCount }} 进行中 · {{ recent.length }} 最近
            </div>
          </div>
          <button class="btn-icon" @click="close" title="关闭">
            <X :size="14" />
          </button>
        </header>

        <div class="task-panel-body">
          <!-- Active -->
          <section v-if="active.length">
            <div class="task-section-label">进行中</div>
            <div class="task-list">
              <div v-for="t in active.slice(0, 8)" :key="t.id" class="task-item" :class="`task-${t.kind}`">
                <div class="task-icon">
                  <component :is="iconOf(t.kind)" :size="13" />
                </div>
                <div class="task-content">
                  <div class="task-line1">
                    <span class="task-drama">{{ t.drama_title || '全局任务' }}</span>
                    <span class="task-kind">{{ kindLabel(t.kind) }}</span>
                  </div>
                  <div class="task-bar">
                    <div class="task-bar-fill" :style="{ width: (t.progress || 10) + '%' }"></div>
                  </div>
                  <div class="task-line2">
                    <span>{{ providerLabel(t.provider) }}</span>
                    <span>{{ t.progress || 10 }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div v-if="!active.length" class="task-empty">
            <CheckCircle2 :size="28" />
            <p>当前没有进行中的任务</p>
          </div>

          <!-- Recent -->
          <section v-if="recent.length" class="task-recent-section">
            <div class="task-section-label">最近完成</div>
            <div class="task-recent">
              <div v-for="t in recent.slice(0, 8)" :key="t.id" class="task-recent-row" :class="{ 'task-fail': t.status === 'failed' || t.status === 'error' }">
                <span class="task-recent-time">{{ fmtTime(t.created_at) }}</span>
                <span class="task-recent-title">{{ t.drama_title || '—' }}</span>
                <span class="task-recent-kind">{{ kindLabel(t.kind) }}</span>
                <StatusBadge :status="t.status" :dot="false" />
              </div>
            </div>
          </section>
        </div>

        <footer class="task-panel-foot">
          <span class="task-updated">{{ updatedLabel }}</span>
          <button class="btn btn-sm" @click="load">
            <RefreshCw :size="11" /> 刷新
          </button>
        </footer>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ListChecks, Loader, X, CheckCircle2, RefreshCw, Image, Video, Film } from 'lucide-vue-next'

const { active, recent, isOpen, lastUpdated, activeCount, failedRecent, close, togglePanel, load } = useTasks()

const updatedLabel = computed(() => {
  if (!lastUpdated.value) return '尚未刷新'
  const s = Math.round((Date.now() - lastUpdated.value) / 1000)
  if (s < 5) return '刚刚更新'
  if (s < 60) return s + '秒前更新'
  return Math.floor(s / 60) + '分钟前更新'
})

const iconOf = (k: string) => k === 'image' ? Image : k === 'video' ? Video : Film
const kindLabel = (k: string) => k === 'image' ? '图片' : k === 'video' ? '视频' : '合成'
const providerLabel = (p?: string | null) => p || '默认'

function fmtTime(s?: string) {
  if (!s) return ''
  const d = new Date(s)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  return Math.floor(diff / 86400000) + '天前'
}
</script>

<style scoped>
.task-widget { position: fixed; right: 24px; bottom: 24px; z-index: 80; }
.task-toggle {
  position: relative;
  width: 44px; height: 44px; border-radius: 50%;
  background: var(--bg-0); color: var(--text-1);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-lg);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: all 0.2s var(--ease-out);
}
.task-toggle:hover { transform: translateY(-2px); box-shadow: var(--shadow-xl); border-color: var(--accent); color: var(--accent); }
.task-toggle .animate-spin-slow { animation: spin 2.4s linear infinite; }
.task-badge {
  position: absolute; top: -4px; right: -4px;
  min-width: 18px; height: 18px; padding: 0 5px;
  background: var(--accent); color: #fff;
  font-size: 10px; font-weight: 700;
  border-radius: 99px;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid var(--bg-base);
}
.task-fail-badge {
  position: absolute; bottom: -2px; right: -2px;
  min-width: 16px; height: 16px; padding: 0 4px;
  background: var(--error); color: #fff;
  font-size: 9px; font-weight: 700;
  border-radius: 99px;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid var(--bg-base);
}

.task-panel {
  position: absolute; right: 0; bottom: 56px;
  width: 360px; max-height: 540px;
  background: var(--bg-0);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-elevated);
  display: flex; flex-direction: column;
  overflow: hidden;
}
.task-panel-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}
.task-panel-title { font-weight: 700; font-size: 14px; }
.task-panel-sub { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.btn-icon { background: transparent; border: none; padding: 4px; cursor: pointer; color: var(--text-3); border-radius: var(--radius); }
.btn-icon:hover { color: var(--text-0); background: var(--bg-hover); }
.task-panel-body { flex: 1; overflow-y: auto; padding: 12px 16px; }
.task-section-label {
  font-size: 10px; font-weight: 700; color: var(--text-3);
  letter-spacing: 0.1em; text-transform: uppercase;
  margin: 6px 0 8px;
}
.task-list { display: flex; flex-direction: column; gap: 8px; }
.task-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.task-icon {
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--accent-bg); color: var(--accent-text);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.task-content { flex: 1; min-width: 0; }
.task-line1 { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.task-drama { font-size: 12px; font-weight: 600; color: var(--text-0); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 180px; }
.task-kind { font-size: 10px; color: var(--text-3); }
.task-bar { height: 3px; background: var(--bg-3); border-radius: 99px; overflow: hidden; }
.task-bar-fill { height: 100%; background: var(--accent-gradient); border-radius: 99px; transition: width 0.5s var(--ease-out); }
.task-line2 { display: flex; justify-content: space-between; font-size: 10px; color: var(--text-3); margin-top: 3px; }

.task-empty { text-align: center; padding: 24px 12px; color: var(--text-3); }
.task-empty p { font-size: 12px; margin-top: 6px; }

.task-recent-section { margin-top: 14px; }
.task-recent { display: flex; flex-direction: column; gap: 4px; }
.task-recent-row {
  display: grid; grid-template-columns: 70px 1fr 50px auto;
  gap: 8px; align-items: center;
  padding: 6px 8px;
  font-size: 11px; color: var(--text-2);
  border-radius: var(--radius-sm);
}
.task-recent-row:hover { background: var(--bg-hover); }
.task-recent-row.task-fail { color: var(--error); }
.task-recent-time { color: var(--text-3); font-size: 10px; }
.task-recent-title { font-weight: 500; color: var(--text-1); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.task-recent-kind { font-size: 10px; color: var(--text-3); }

.task-panel-foot {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 16px;
  border-top: 1px solid var(--border);
  background: var(--bg-1);
}
.task-updated { font-size: 10px; color: var(--text-3); }

.task-panel-enter-active, .task-panel-leave-active { transition: all 0.18s var(--ease-out); }
.task-panel-enter-from, .task-panel-leave-to { opacity: 0; transform: translateY(8px) scale(0.97); }
</style>

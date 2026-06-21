<template>
  <span :class="['status-badge', `status-${tone}`]">
    <span v-if="dot" class="status-dot"></span>
    <component :is="icon" v-if="icon" :size="11" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Circle, Loader, CheckCircle2, AlertCircle, PauseCircle, Film } from 'lucide-vue-next'

const props = defineProps({
  status: { type: String, default: 'draft' },
  dot: { type: Boolean, default: true },
})

// 中文标签 + 色调
const map = {
  draft:      { label: '草稿',   tone: 'neutral', icon: Circle },
  planning:   { label: '规划中', tone: 'info',    icon: PauseCircle },
  producing:  { label: '制作中', tone: 'progress',icon: Loader },
  composing:  { label: '合成中', tone: 'progress',icon: Loader },
  completed:  { label: '已完成', tone: 'success', icon: CheckCircle2 },
  published:  { label: '已发布', tone: 'success', icon: Film },
  failed:     { label: '失败',   tone: 'error',   icon: AlertCircle },
  error:      { label: '错误',   tone: 'error',   icon: AlertCircle },
  pending:    { label: '等待',   tone: 'neutral', icon: Circle },
  processing: { label: '进行中', tone: 'progress',icon: Loader },
  success:    { label: '成功',   tone: 'success', icon: CheckCircle2 },
  queued:     { label: '排队',   tone: 'neutral', icon: Circle },
}

const conf = computed(() => map[props.status] || { label: props.status, tone: 'neutral', icon: Circle })
const label = computed(() => conf.value.label)
const tone = computed(() => conf.value.tone)
const icon = computed(() => conf.value.icon)
</script>

<style scoped>
.status-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px;
  font-size: 10.5px; font-weight: 600;
  letter-spacing: 0.04em;
  border-radius: 99px;
  font-family: var(--font-body);
  white-space: nowrap;
  text-transform: uppercase;
}
.status-dot {
  width: 5px; height: 5px; border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}
.status-neutral  { background: var(--bg-2); color: var(--text-2); }
.status-info     { background: var(--info-bg); color: var(--info); }
.status-progress { background: var(--accent-bg); color: var(--accent-text); }
.status-progress .status-dot, .status-progress :deep(svg) { animation: pulseDot 1.6s var(--ease-out) infinite; }
.status-success  { background: var(--success-bg); color: var(--success); }
.status-error    { background: var(--error-bg); color: var(--error); }
.status-warning  { background: var(--warning-bg); color: var(--warning); }
@keyframes pulseDot { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
</style>

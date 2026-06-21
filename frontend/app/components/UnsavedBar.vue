<template>
  <Transition name="unsaved">
    <div v-if="visible" class="unsaved-bar">
      <div class="unsaved-msg">
        <AlertCircle :size="14" />
        <span>{{ message }}</span>
      </div>
      <div class="unsaved-actions">
        <button class="btn btn-sm" @click="$emit('revert')">放弃</button>
        <button class="btn btn-sm btn-primary" @click="$emit('save')">
          <Save :size="11" /> 保存
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AlertCircle, Save } from 'lucide-vue-next'

const props = defineProps<{
  dirty: boolean
  message?: string
}>()
defineEmits<{ (e: 'save'): void; (e: 'revert'): void }>()

const visible = computed(() => props.dirty)
const message = computed(() => props.message || '有未保存的更改')
</script>

<style scoped>
.unsaved-bar {
  position: sticky;
  top: 12px;
  z-index: 10;
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  background: linear-gradient(135deg, var(--warning-bg) 0%, var(--accent-bg) 100%);
  border: 1px solid var(--warning);
  border-radius: var(--radius);
  margin-bottom: 14px;
  box-shadow: var(--shadow);
}
.unsaved-msg { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-0); }
.unsaved-msg :deep(svg) { color: var(--warning); }
.unsaved-actions { display: flex; gap: 6px; }

.unsaved-enter-active, .unsaved-leave-active { transition: all 0.2s var(--ease-out); }
.unsaved-enter-from, .unsaved-leave-to { opacity: 0; transform: translateY(-8px); }
</style>

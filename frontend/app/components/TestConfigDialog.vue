<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('close')">
      <div class="modal card">
        <header class="modal-head">
          <div :class="['modal-icon', result?.ok ? 'ok' : result ? 'fail' : 'pending']">
            <component :is="result?.ok ? CheckCircle2 : result ? XCircle : Loader" :size="18" :class="{ 'animate-spin': !result }" />
          </div>
          <div>
            <h2 class="modal-title">测试 AI 配置</h2>
            <p class="modal-desc">
              <span class="mono">{{ config?.provider }}</span> ·
              <span class="mono">{{ config?.service_type }}</span> ·
              <span class="mono truncate">{{ config?.base_url }}</span>
            </p>
          </div>
        </header>

        <div v-if="!result" class="testing-state">
          <Loader :size="28" class="animate-spin" />
          <p>正在向端点发送探测请求…</p>
          <p class="testing-hint">这可能需要几秒钟</p>
        </div>

        <div v-else class="test-results">
          <div class="result-row">
            <span class="result-label">HTTP 状态</span>
            <span :class="['result-value', result.status >= 200 && result.status < 300 ? 'ok' : result.status >= 400 ? 'fail' : 'warn']">
              {{ result.status || '—' }} {{ result.status_text }}
            </span>
          </div>
          <div class="result-row">
            <span class="result-label">连通性</span>
            <span :class="['result-value', result.reachable ? 'ok' : 'fail']">
              <template v-if="result.reachable"><CheckCircle2 :size="12" /> 可达</template>
              <template v-else><XCircle :size="12" /> 不可达</template>
            </span>
          </div>
          <div class="result-row">
            <span class="result-label">请求方法</span>
            <span class="result-value mono">{{ result.method }}</span>
          </div>
          <div class="result-row">
            <span class="result-label">请求地址</span>
            <span class="result-value mono truncate">{{ result.url }}</span>
          </div>
          <div class="result-message" :class="result.ok ? 'msg-ok' : 'msg-fail'">
            <Info :size="13" />
            <span>{{ result.message }}</span>
          </div>
          <details v-if="result.response_preview" class="result-details">
            <summary>查看响应片段</summary>
            <pre>{{ result.response_preview }}</pre>
          </details>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn" @click="run">重试</button>
          <button type="button" class="btn btn-primary" @click="$emit('close')">关闭</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, XCircle, Loader, Info } from 'lucide-vue-next'
import { aiConfigAPI } from '~/composables/useApi'

const props = defineProps<{ open: boolean; config: any }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const result = ref<any>(null)
const running = ref(false)

watch(() => props.open, (o) => { if (o) run() })

async function run() {
  if (!props.config) return
  result.value = null
  running.value = true
  try {
    // 优先用 config_id（后端从 DB 读真实 key）；保存前的临时测试才传完整 body
    const r = await aiConfigAPI.test({ config_id: props.config.id })
    result.value = r
  } catch (e: any) {
    result.value = {
      ok: false, reachable: false, status: 0, status_text: 'ERR',
      method: '—', url: '—',
      message: e.message || '测试失败',
      response_preview: '',
    }
  } finally {
    running.value = false
  }
}
</script>

<style scoped>
.modal { padding: 24px 26px; width: 540px; max-width: 92vw; box-shadow: var(--shadow-elevated); animation: scaleIn 0.2s var(--ease-out); }
.modal-head { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
.modal-icon { width: 40px; height: 40px; border-radius: var(--radius); display: flex; align-items: center; justify-content: center; }
.modal-icon.ok { background: var(--success-bg); color: var(--success); }
.modal-icon.fail { background: var(--error-bg); color: var(--error); }
.modal-icon.pending { background: var(--accent-bg); color: var(--accent); }
.modal-title { font-family: var(--font-display); font-size: 17px; font-weight: 700; }
.modal-desc { font-size: 11px; color: var(--text-3); margin-top: 2px; word-break: break-all; }

.testing-state { text-align: center; padding: 32px 0; color: var(--text-2); }
.testing-state p { font-size: 13px; margin-top: 8px; }
.testing-hint { font-size: 11px; color: var(--text-3); }
.animate-spin { animation: spin 1s linear infinite; }

.test-results { display: flex; flex-direction: column; gap: 8px; }
.result-row {
  display: grid; grid-template-columns: 100px 1fr;
  align-items: center; gap: 10px;
  padding: 8px 12px;
  background: var(--bg-1); border: 1px solid var(--border);
  border-radius: var(--radius);
}
.result-label { font-size: 11px; color: var(--text-3); font-weight: 600; letter-spacing: 0.04em; }
.result-value { font-size: 12.5px; color: var(--text-0); font-weight: 500; display: flex; align-items: center; gap: 4px; }
.result-value.ok { color: var(--success); }
.result-value.fail { color: var(--error); }
.result-value.warn { color: var(--warning); }
.result-message {
  display: flex; align-items: flex-start; gap: 6px;
  padding: 10px 12px;
  border-radius: var(--radius);
  font-size: 12px; line-height: 1.5;
  margin-top: 4px;
}
.result-message.msg-ok { background: var(--success-bg); color: var(--success); }
.result-message.msg-fail { background: var(--error-bg); color: var(--error); }

.result-details { font-size: 11.5px; color: var(--text-2); }
.result-details summary { cursor: pointer; padding: 4px 0; }
.result-details pre { background: #0d1422; color: #c4cfe1; padding: 10px; border-radius: var(--radius); font-family: var(--font-mono); font-size: 11px; overflow-x: auto; max-height: 200px; white-space: pre-wrap; word-break: break-all; }

.modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 16px; margin-top: 12px; border-top: 1px solid var(--border); }
</style>

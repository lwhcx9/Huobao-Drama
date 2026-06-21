<template>
  <div class="overlay" @click.self="$emit('close')">
    <div class="modal card">
      <div class="modal-header">
        <div class="modal-icon">
          <Plus :size="18" />
        </div>
        <h2 class="modal-title">新建短剧项目</h2>
        <p class="modal-desc">选个模板快速开始，或自定义创建</p>
      </div>

      <!-- Template chooser -->
      <div class="tpl-section">
        <div class="tpl-section-label">推荐模板</div>
        <div v-if="!templates?.length" class="tpl-loading">加载中...</div>
        <div v-else class="tpl-grid">
          <button
            v-for="t in templates"
            :key="t.code"
            type="button"
            :class="['tpl-card', { active: form.template_code === t.code }]"
            @click="applyTemplate(t)"
          >
            <span class="tpl-icon">{{ t.icon || '🎬' }}</span>
            <div class="tpl-name">{{ t.name }}</div>
            <div class="tpl-meta">{{ t.style }} · {{ t.suggested_episodes }} 集</div>
            <div v-if="t.tags?.length" class="tpl-tags">
              <span v-for="tag in t.tags.slice(0, 2)" :key="tag" class="tpl-tag">{{ tag }}</span>
            </div>
          </button>
        </div>
      </div>

      <form @submit.prevent="submit" class="modal-form">
        <label class="field">
          <span class="field-label">项目名称 <span class="required">*</span></span>
          <input v-model="form.title" class="input" placeholder="例如：都市情感短剧《时光邮局》" required autofocus />
        </label>
        <div class="field-row">
          <label class="field">
            <span class="field-label">计划集数</span>
            <input v-model.number="form.total_episodes" class="input" type="number" min="1" max="100" />
          </label>
          <label class="field">
            <span class="field-label">视觉风格</span>
            <select v-model="form.style" class="input">
              <option v-for="s in styles" :key="s" :value="s">{{ s }}</option>
            </select>
          </label>
        </div>
        <div v-if="selectedTemplate?.script_prompt" class="prompt-preview">
          <div class="prompt-label">
            <Sparkles :size="11" /> 剧本 prompt 预览
          </div>
          <div class="prompt-text">{{ selectedTemplate.script_prompt }}</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" @click="$emit('close')">取消</button>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            <Plus :size="13" /> 创建项目
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Sparkles } from 'lucide-vue-next'
import { dramaAPI } from '~/composables/useApi'

const props = defineProps({ templates: { type: Array, default: () => [] } })
const emit = defineEmits(['close', 'created'])

const styles = ['realistic', 'anime', 'ghibli', 'cinematic', 'comic', 'watercolor']
const form = ref({ title: '', total_episodes: 3, style: 'realistic', template_code: '' })
const loading = ref(false)

const selectedTemplate = computed(() =>
  props.templates.find((t: any) => t.code === form.value.template_code)
)

function applyTemplate(t: any) {
  form.value.template_code = t.code
  form.value.style = t.style || 'realistic'
  form.value.total_episodes = t.suggested_episodes || 3
  if (!form.value.title) {
    form.value.title = `${t.name}短剧《${t.name}的故事》`
  }
}

async function submit() {
  if (!form.value.title?.trim()) return
  loading.value = true
  try {
    const payload: any = {
      title: form.value.title,
      total_episodes: form.value.total_episodes,
      style: form.value.style,
      metadata: selectedTemplate.value?.script_prompt
        ? JSON.stringify({ script_prompt: selectedTemplate.value.script_prompt, template: form.value.template_code })
        : null,
    }
    const d = await dramaAPI.create(payload)
    emit('created', d)
    if (d?.id) navigateTo(`/drama/${d.id}`)
  } catch (e: any) {
    alert(e.message)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // 如果 URL 携带 tpl 参数，自动应用模板
  const route = useRoute()
  const tplCode = route.query.tpl
  if (tplCode) {
    const t = props.templates.find((x: any) => x.code === tplCode)
    if (t) applyTemplate(t)
  }
})
</script>

<style scoped>
.modal { padding: 28px; width: 580px; max-width: 92vw; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-elevated); animation: scaleIn 0.2s var(--ease-out); }
.modal-header { margin-bottom: 18px; display: flex; flex-direction: column; gap: 4px; }
.modal-icon {
  width: 40px; height: 40px; border-radius: var(--radius);
  background: var(--accent-bg); color: var(--accent);
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 4px;
}
.modal-title { font-family: var(--font-display); font-size: 18px; font-weight: 700; }
.modal-desc { font-size: 12px; color: var(--text-3); }

.tpl-section { margin-bottom: 18px; }
.tpl-section-label { font-size: 11px; font-weight: 600; color: var(--text-3); margin-bottom: 8px; letter-spacing: 0.04em; }
.tpl-loading { font-size: 12px; color: var(--text-3); padding: 8px 0; }
.tpl-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.tpl-card {
  padding: 12px 10px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  text-align: left; cursor: pointer;
  transition: all 0.15s var(--ease-out);
  font-family: var(--font-body);
}
.tpl-card:hover { border-color: var(--border-strong); transform: translateY(-1px); }
.tpl-card.active { border-color: var(--accent); background: var(--accent-bg); }
.tpl-icon { font-size: 20px; display: block; margin-bottom: 4px; }
.tpl-name { font-size: 12px; font-weight: 600; color: var(--text-0); }
.tpl-meta { font-size: 10px; color: var(--text-3); margin-top: 2px; }
.tpl-tags { display: flex; gap: 3px; margin-top: 4px; }
.tpl-tag { font-size: 9px; background: var(--bg-2); color: var(--text-3); padding: 1px 4px; border-radius: 3px; }

.modal-form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field-label { font-size: 11.5px; font-weight: 600; color: var(--text-1); }
.required { color: var(--error); }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.prompt-preview { padding: 10px 12px; background: var(--bg-1); border: 1px dashed var(--border); border-radius: var(--radius); }
.prompt-label { display: flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--accent); font-weight: 600; margin-bottom: 4px; }
.prompt-text { font-size: 12px; color: var(--text-2); line-height: 1.6; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
</style>

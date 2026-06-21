<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="$emit('close')">
      <div class="modal card">
        <header class="modal-head">
          <div class="modal-icon">
            <Key :size="18" />
          </div>
          <div>
            <h2 class="modal-title">修改密码</h2>
            <p class="modal-desc">修改后其他设备的登录会失效</p>
          </div>
        </header>

        <form @submit.prevent="submit" class="modal-form">
          <label class="field">
            <span class="field-label">当前密码 <span class="required">*</span></span>
            <input v-model="form.current_password" class="input" type="password" required autofocus />
          </label>
          <label class="field">
            <span class="field-label">新密码 <span class="required">*</span></span>
            <input v-model="form.new_password" class="input" type="password" required minlength="3" />
            <span class="field-hint">至少 3 位</span>
          </label>
          <label class="field">
            <span class="field-label">确认新密码 <span class="required">*</span></span>
            <input v-model="form.confirm" class="input" type="password" required />
            <span v-if="form.new_password && form.confirm && form.new_password !== form.confirm" class="field-hint error">
              两次输入不一致
            </span>
          </label>

          <!-- Strength -->
          <div v-if="form.new_password" class="strength">
            <div class="strength-label">密码强度</div>
            <div class="strength-bar">
              <div :class="['strength-fill', `s-${strength.level}`]" :style="{ width: strength.pct + '%' }"></div>
            </div>
            <div class="strength-hint">{{ strength.label }}</div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn" @click="$emit('close')">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="loading || !canSubmit">
              <Save :size="13" /> {{ loading ? '保存中...' : '保存' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Key, Save } from 'lucide-vue-next'
import { userAPI } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'success'): void }>()

const { user, refreshMe, login: doLogin } = useAuth()
const form = ref({ current_password: '', new_password: '', confirm: '' })
const loading = ref(false)
const username = computed(() => user.value?.username || '')

watch(() => props.open, (o) => {
  if (o) form.value = { current_password: '', new_password: '', confirm: '' }
})

const canSubmit = computed(() =>
  form.value.current_password &&
  form.value.new_password.length >= 3 &&
  form.value.new_password === form.value.confirm
)

const strength = computed(() => {
  const p = form.value.new_password
  let score = 0
  if (!p) return { level: 0, pct: 0, label: '' }
  if (p.length >= 4) score++
  if (p.length >= 8) score++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++
  if (/[0-9]/.test(p)) score++
  if (/[^A-Za-z0-9]/.test(p)) score++
  const level = Math.min(4, Math.floor(score / 1.25))
  const labels = ['极弱', '较弱', '一般', '良好', '强']
  return { level, pct: Math.max(15, score * 18), label: labels[level] }
})

async function submit() {
  if (!canSubmit.value) return
  loading.value = true
  try {
    await userAPI.updateMe({
      current_password: form.value.current_password,
      new_password: form.value.new_password,
    })
    // 后端会吊销该用户的所有 token（含当前的）。自动用新密码重新登录。
    try {
      await doLogin(username.value, form.value.new_password)
      await refreshMe()
    } catch {}
    emit('success')
    emit('close')
  } catch (e: any) {
    alert(e.message)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.modal { padding: 26px 28px; width: 460px; max-width: 92vw; box-shadow: var(--shadow-elevated); animation: scaleIn 0.2s var(--ease-out); }
.modal-head { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.modal-icon { width: 40px; height: 40px; border-radius: var(--radius); background: var(--warning-bg); color: var(--warning); display: flex; align-items: center; justify-content: center; }
.modal-title { font-family: var(--font-display); font-size: 18px; font-weight: 700; }
.modal-desc { font-size: 12px; color: var(--text-3); margin-top: 2px; }

.modal-form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 5px; }
.field-label { font-size: 11.5px; font-weight: 600; color: var(--text-1); }
.field-hint { font-size: 11px; color: var(--text-3); }
.field-hint.error { color: var(--error); }
.required { color: var(--error); }

.strength { display: flex; flex-direction: column; gap: 4px; }
.strength-label { font-size: 10px; color: var(--text-3); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; }
.strength-bar { height: 4px; background: var(--bg-2); border-radius: 99px; overflow: hidden; }
.strength-fill { height: 100%; border-radius: 99px; transition: width 0.3s var(--ease-out), background 0.3s; }
.s-0 { background: #d24f66; width: 15% !important; }
.s-1 { background: #e8915a; }
.s-2 { background: #d6a64d; }
.s-3 { background: #6ec1ff; }
.s-4 { background: var(--success); }
.strength-hint { font-size: 10.5px; color: var(--text-2); font-weight: 600; }

.modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
</style>

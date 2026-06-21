<template>
  <div class="settings-scroll">
    <div class="settings-head">
      <h2 class="settings-title">我的账户</h2>
      <p class="settings-desc">个人资料、密码、登录会话</p>
    </div>

    <!-- Profile card -->
    <section class="card profile-card">
      <div class="profile-hero">
        <div class="profile-avatar">
          {{ initial }}
        </div>
        <div class="profile-info">
          <div class="profile-name">{{ me?.display_name || me?.username || '—' }}</div>
          <div class="profile-meta">
            <span class="tag tag-accent">@{{ me?.username }}</span>
            <span v-if="me?.role === 'admin'" class="tag tag-info">管理员</span>
            <span v-else class="tag">普通用户</span>
            <span :class="['tag', me?.is_active ? 'tag-success' : 'tag-error']">
              {{ me?.is_active ? '已激活' : '已停用' }}
            </span>
          </div>
        </div>
        <div class="profile-actions">
          <button class="btn btn-sm" @click="pwDialog = true">
            <Key :size="12" /> 修改密码
          </button>
        </div>
      </div>

      <div class="profile-stats">
        <div class="stat-cell">
          <div class="stat-cell-label">上次登录</div>
          <div class="stat-cell-value">{{ fmtTime(me?.last_login_at) }}</div>
        </div>
        <div class="stat-cell">
          <div class="stat-cell-label">注册时间</div>
          <div class="stat-cell-value">{{ fmtDate(me?.created_at) }}</div>
        </div>
        <div class="stat-cell">
          <div class="stat-cell-label">用户 ID</div>
          <div class="stat-cell-value mono">#{{ me?.id }}</div>
        </div>
      </div>
    </section>

    <!-- Edit profile -->
    <section class="card">
      <h3 class="card-title">显示名称</h3>
      <p class="card-desc">在其他管理员或团队成员那里展示的名字</p>
      <div class="edit-row">
        <input v-model="displayName" class="input" maxlength="50" :placeholder="me?.display_name || '管理员'" />
        <button class="btn btn-primary" @click="saveName" :disabled="savingName || !displayNameDirty">
          <Save :size="12" /> {{ savingName ? '保存中' : '保存' }}
        </button>
      </div>
    </section>

    <!-- Active sessions -->
    <section class="card">
      <h3 class="card-title">登录会话</h3>
      <p class="card-desc">当前设备和最近登录的设备</p>
      <div class="session-list">
        <div class="session-item current">
          <Monitor :size="14" class="session-icon" />
          <div class="session-info">
            <div class="session-line">
              <span class="session-name">{{ currentDevice }}</span>
              <span class="tag tag-success">当前会话</span>
            </div>
            <div class="session-meta">{{ browserInfo }}</div>
          </div>
        </div>
        <p class="session-hint">
          每次登录均会创建新会话。修改密码将自动吊销所有会话。
        </p>
      </div>
    </section>

    <ChangePasswordDialog :open="pwDialog" @close="pwDialog = false" @success="onPwSuccess" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Key, Save, Monitor } from 'lucide-vue-next'
import { userAPI } from '~/composables/useApi'
import { useAuth } from '~/composables/useAuth'
import ChangePasswordDialog from '~/components/ChangePasswordDialog.vue'

const { refreshMe } = useAuth()
const me = ref<any>(null)
const displayName = ref('')
const savingName = ref(false)
const pwDialog = ref(false)

const initial = computed(() => (me.value?.display_name || me.value?.username || '?').slice(0, 1).toUpperCase())
const displayNameDirty = computed(() => displayName.value !== (me.value?.display_name || ''))

const currentDevice = computed(() => {
  if (!import.meta.client) return '未知设备'
  return /iPhone/.test(navigator.userAgent) ? 'iPhone'
       : /iPad/.test(navigator.userAgent) ? 'iPad'
       : /Android/.test(navigator.userAgent) ? 'Android'
       : /Mac/.test(navigator.userAgent) ? 'Mac'
       : /Windows/.test(navigator.userAgent) ? 'Windows'
       : '桌面'
})

const browserInfo = computed(() => {
  if (!import.meta.client) return ''
  const ua = navigator.userAgent
  if (/Edg/.test(ua)) return 'Edge'
  if (/Chrome/.test(ua)) return 'Chrome'
  if (/Firefox/.test(ua)) return 'Firefox'
  if (/Safari/.test(ua)) return 'Safari'
  return '浏览器'
})

function fmtTime(s?: string) {
  if (!s) return '—'
  return new Date(s).toLocaleString('zh-CN', { hour12: false })
}
function fmtDate(s?: string) {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

async function load() {
  try {
    me.value = await userAPI.me()
    displayName.value = me.value?.display_name || ''
  } catch (e) { console.error(e) }
}

async function saveName() {
  if (!displayNameDirty.value) return
  savingName.value = true
  try {
    await userAPI.updateMe({ display_name: displayName.value })
    await load()
    await refreshMe()
  } catch (e: any) {
    alert(e.message)
  } finally {
    savingName.value = false
  }
}

function onPwSuccess() {
  load()
  refreshMe()
}

onMounted(load)
</script>

<style scoped>
.profile-card { padding: 0; }
.profile-hero {
  display: flex; align-items: center; gap: 18px;
  padding: 20px 24px;
}
.profile-avatar {
  width: 64px; height: 64px; border-radius: 50%;
  background: var(--accent-gradient); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-display); font-size: 28px; font-weight: 700;
  flex-shrink: 0;
}
.profile-info { flex: 1; min-width: 0; }
.profile-name {
  font-family: var(--font-display); font-size: 22px; font-weight: 700;
  color: var(--text-0);
}
.profile-meta { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
.profile-actions { display: flex; gap: 6px; }

.profile-stats {
  display: grid; grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--border);
}
.stat-cell { padding: 14px 24px; border-right: 1px solid var(--border); }
.stat-cell:last-child { border-right: none; }
.stat-cell-label { font-size: 10.5px; color: var(--text-3); font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; }
.stat-cell-value { font-size: 14px; color: var(--text-0); font-weight: 600; margin-top: 4px; }

.card { padding: 18px 22px; margin-bottom: 14px; }
.card-title { font-family: var(--font-display); font-size: 15px; font-weight: 600; }
.card-desc { font-size: 12px; color: var(--text-3); margin: 4px 0 14px; }
.edit-row { display: flex; gap: 8px; }
.edit-row .input { flex: 1; max-width: 400px; }

.session-list { display: flex; flex-direction: column; gap: 8px; }
.session-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 14px;
  background: var(--bg-1); border: 1px solid var(--border);
  border-radius: var(--radius);
}
.session-item.current { border-color: var(--accent); background: var(--accent-bg); }
.session-icon { color: var(--text-2); flex-shrink: 0; }
.session-info { flex: 1; }
.session-line { display: flex; align-items: center; gap: 8px; }
.session-name { font-size: 13px; font-weight: 600; color: var(--text-0); }
.session-meta { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.session-hint { font-size: 11px; color: var(--text-3); padding: 4px 4px 0; }
</style>

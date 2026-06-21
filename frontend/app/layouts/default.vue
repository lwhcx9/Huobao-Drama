<template>
  <div class="shell">
    <!-- Header -->
    <header class="header">
      <div class="header-left">
        <button class="brand" @click="navigateTo('/')">
          <div class="brand-mark">
            <img v-if="showBrandImage" :src="brandLogo" alt="火宝短剧" class="brand-logo" @error="showBrandImage = false" />
            <span v-else class="brand-fallback">火</span>
          </div>
          <div class="brand-text">
            <span class="brand-name">火宝短剧</span>
            <span class="brand-sub">Huobao Shorts</span>
          </div>
        </button>
      </div>

      <nav class="header-nav">
        <NuxtLink to="/" class="nav-link" :class="{ active: route.path === '/' }">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          <span>项目</span>
        </NuxtLink>
        <NuxtLink to="/settings" class="nav-link" :class="{ active: route.path === '/settings' }">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span>设置</span>
        </NuxtLink>
      </nav>

      <div class="header-right">
        <!-- Global search trigger -->
        <button class="header-search-trigger" @click="paletteOpen" :title="'命令面板 (' + (isMac ? '⌘' : 'Ctrl') + ' + K)'">
          <Search :size="13" />
          <span>搜索项目、命令...</span>
          <span class="kbd">{{ isMac ? '⌘' : 'Ctrl' }} K</span>
        </button>

        <!-- Theme toggle -->
        <button class="header-icon-btn" @click="toggleTheme" :title="theme === 'light' ? '切换深色' : '切换浅色'">
          <component :is="theme === 'light' ? Moon : Sun" :size="15" />
        </button>

        <!-- Notification bell -->
        <button class="header-icon-btn" @click="openTasks" :title="activeCount + ' 个任务进行中'">
          <Bell :size="15" />
          <span v-if="activeCount > 0" class="icon-badge">{{ activeCount }}</span>
          <span v-if="failedRecent > 0" class="icon-fail">!</span>
        </button>

        <div class="user-area" v-if="user">
          <span class="user-name">{{ user.displayName || user.username }}</span>
          <span v-if="user.role === 'admin'" class="user-role">管理员</span>
          <button class="btn btn-ghost btn-sm logout-btn" @click="handleLogout" title="退出">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>
    </header>

    <main class="content">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import brandLogo from '~/assets/huobao-logo.png'
import { Search, Bell, Moon, Sun } from 'lucide-vue-next'

const route = useRoute()
const { user, logout } = useAuth()
const { theme, toggle: toggleTheme } = useTheme()
const { activeCount, failedRecent, open: openTasks } = useTasks()
const showBrandImage = ref(true)

const isMac = ref(false)
if (import.meta.client) {
  isMac.value = /Mac|iPhone|iPad/.test(navigator.platform || '')
}

function paletteOpen() {
  // Use the useState('palette.open') directly
  const v = useState('palette.open')
  v.value = true
}

async function handleLogout() {
  await logout()
}
</script>

<style scoped>
.shell {
  display: flex; flex-direction: column;
  height: 100vh; overflow: hidden;
  background: var(--bg-base);
}

/* === Header === */
.header {
  display: flex; align-items: center;
  height: 56px; flex-shrink: 0;
  padding: 0 24px;
  background: var(--bg-1);
  border-bottom: 1px solid var(--border);
  gap: 32px;
}

.header-left { display: flex; align-items: center; }

.brand {
  display: flex; align-items: center; gap: 10px;
  background: none; border: none; cursor: pointer; padding: 0;
  text-decoration: none; border-radius: var(--radius);
  transition: opacity 0.15s;
}
.brand:hover { opacity: 0.75; }
.brand-mark {
  width: 32px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg-2); border-radius: var(--radius);
  border: 1px solid var(--border);
  overflow: hidden;
}
.brand-logo {
  width: 22px;
  height: 22px;
  object-fit: contain;
  display: block;
}
.brand-fallback {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  color: var(--accent-text);
  line-height: 1;
}
.brand-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1; }
.brand-name {
  font-family: var(--font-display);
  font-size: 15px; font-weight: 700;
  color: var(--text-0);
  letter-spacing: -0.01em;
}
.brand-sub {
  font-size: 10px; font-weight: 400;
  color: var(--text-3); margin-top: 1px;
  letter-spacing: 0.04em;
}

/* Nav */
.header-nav { display: flex; gap: 4px; flex: 1; }
.nav-link {
  display: flex; align-items: center; gap: 7px;
  padding: 7px 14px; border-radius: var(--radius);
  font-size: 13px; font-weight: 500;
  color: var(--text-2); text-decoration: none;
  transition: all 0.18s var(--ease-out);
  border: 1px solid transparent;
}
.nav-link:hover {
  background: var(--bg-hover); color: var(--text-0);
  border-color: var(--border);
}
.nav-link.active {
  background: var(--accent-bg);
  color: var(--accent-text);
  border-color: rgba(76,125,255,0.18);
  font-weight: 600;
}

.header-right { display: flex; align-items: center; margin-left: auto; gap: 6px; }

.header-search-trigger {
  display: flex; align-items: center; gap: 8px;
  height: 32px; padding: 0 10px 0 12px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-3);
  cursor: pointer;
  font-size: 12px;
  font-family: var(--font-body);
  min-width: 240px;
  transition: all 0.15s var(--ease-out);
}
.header-search-trigger:hover { border-color: var(--border-strong); color: var(--text-1); }
.header-search-trigger span { flex: 1; text-align: left; }
.kbd {
  font-size: 10px; font-family: var(--font-mono);
  background: var(--bg-0); color: var(--text-3);
  border: 1px solid var(--border);
  padding: 1px 5px; border-radius: var(--radius-sm);
}

.header-icon-btn {
  position: relative;
  width: 32px; height: 32px;
  background: transparent; border: 1px solid transparent;
  color: var(--text-2);
  border-radius: var(--radius);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  transition: all 0.15s var(--ease-out);
}
.header-icon-btn:hover { background: var(--bg-hover); color: var(--text-0); border-color: var(--border); }
.icon-badge {
  position: absolute; top: 2px; right: 2px;
  min-width: 14px; height: 14px; padding: 0 3px;
  background: var(--accent); color: #fff;
  font-size: 9px; font-weight: 700;
  border-radius: 99px;
  display: flex; align-items: center; justify-content: center;
}
.icon-fail {
  position: absolute; bottom: 2px; right: 2px;
  min-width: 12px; height: 12px; padding: 0 2px;
  background: var(--error); color: #fff;
  font-size: 8px; font-weight: 700;
  border-radius: 99px;
  display: flex; align-items: center; justify-content: center;
}
.user-role {
  font-size: 10px; color: var(--accent-text);
  background: var(--accent-bg); padding: 1px 6px;
  border-radius: 99px; font-weight: 600;
  letter-spacing: 0.04em;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px 4px 12px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.user-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-1);
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.logout-btn {
  padding: 4px;
  color: var(--text-3);
}
.logout-btn:hover {
  color: var(--error);
  background: rgba(239, 68, 68, 0.08);
}

/* Content */
.content { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
</style>

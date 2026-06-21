<template>
  <Teleport to="body">
    <Transition name="palette">
      <div v-if="isOpen" class="palette-overlay" @click.self="close" @keydown.esc="close">
        <div class="palette">
          <div class="palette-input-wrap">
            <Search :size="16" />
            <input
              ref="inputEl"
              v-model="query"
              type="text"
              class="palette-input"
              placeholder="搜索项目、命令或文档..."
              @keydown.down.prevent="cursor = Math.min(cursor + 1, filtered.length - 1)"
              @keydown.up.prevent="cursor = Math.max(cursor - 1, 0)"
              @keydown.enter.prevent="run(filtered[cursor])"
            />
            <span class="palette-esc">ESC</span>
          </div>
          <div class="palette-results">
            <div v-for="(group, gi) in grouped" :key="group.label" class="palette-group">
              <div class="palette-group-label">{{ group.label }}</div>
              <div
                v-for="(item, ii) in group.items"
                :key="item.id"
                :class="['palette-item', { active: item === currentItem(gi, ii) }]"
                @click="run(item)"
                @mouseenter="cursor = globalIndex(gi, ii)"
              >
                <component :is="item.icon" :size="14" class="palette-item-icon" />
                <div class="palette-item-text">
                  <div class="palette-item-title">{{ item.title }}</div>
                  <div v-if="item.hint" class="palette-item-hint">{{ item.hint }}</div>
                </div>
                <span v-if="item.shortcut" class="palette-item-shortcut">{{ item.shortcut }}</span>
              </div>
            </div>
            <div v-if="!filtered.length" class="palette-empty">
              <SearchX :size="20" />
              <p>没有匹配项</p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Search, SearchX, Home, Settings, Plus, FileText, Image, Layers, Database, Moon, Sun, RefreshCw, LogOut, FilePlus2, Sparkles, BookOpen } from 'lucide-vue-next'

const isOpen = useState<boolean>('palette.open', () => false)
const query = ref('')
const cursor = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const { theme, toggle: toggleTheme } = useTheme()
const { user, logout } = useAuth()

interface Command {
  id: string
  title: string
  hint?: string
  group: string
  icon: any
  shortcut?: string
  run: () => void
}

function buildCommands(): Command[] {
  const nav: Command[] = [
    { id: 'nav.dashboard', title: '仪表盘', hint: '跳转到首页', group: '导航', icon: Home, run: () => navigateTo('/') },
    { id: 'nav.settings', title: '设置', hint: 'AI 配置 / Agent / 系统', group: '导航', icon: Settings, shortcut: 'G S', run: () => navigateTo('/settings') },
    { id: 'nav.new', title: '新建项目', hint: '创建一个新的短剧', group: '导航', icon: FilePlus2, shortcut: 'N', run: () => navigateTo('/?new=1') },
  ]
  const acts: Command[] = [
    { id: 'act.theme', title: theme.value === 'light' ? '切换到深色模式' : '切换到浅色模式', group: '操作', icon: theme.value === 'light' ? Moon : Sun, run: () => toggleTheme() },
    { id: 'act.refresh', title: '刷新当前页数据', group: '操作', icon: RefreshCw, run: () => window.location.reload() },
    { id: 'act.logout', title: '退出登录', group: '操作', icon: LogOut, run: async () => { await logout() } },
  ]
  const docs: Command[] = [
    { id: 'doc.script', title: '剧本 prompt 模板', hint: '6 个内置短剧模板', group: '文档', icon: BookOpen, run: () => navigateTo('/?new=1') },
    { id: 'doc.shortcuts', title: '快捷键速查', hint: 'Ctrl K / Ctrl N / 等等', group: '文档', icon: Sparkles, run: () => navigateTo('/help/shortcuts') },
  ]
  return [...nav, ...acts, ...docs]
}

const commands = ref<Command[]>(buildCommands())
// rebuild when theme changes (label changes)
watch(theme, () => { commands.value = buildCommands() })

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return commands.value
  return commands.value.filter(c =>
    c.title.toLowerCase().includes(q) ||
    c.hint?.toLowerCase().includes(q) ||
    c.group.toLowerCase().includes(q) ||
    c.id.toLowerCase().includes(q)
  )
})

const grouped = computed(() => {
  const out: { label: string; items: Command[] }[] = []
  for (const c of filtered.value) {
    let g = out.find(o => o.label === c.group)
    if (!g) { g = { label: c.group, items: [] }; out.push(g) }
    g.items.push(c)
  }
  return out
})

function globalIndex(gi: number, ii: number) {
  let n = 0
  for (let i = 0; i < gi; i++) n += grouped.value[i].items.length
  return n + ii
}
function currentItem(gi: number, ii: number) {
  return filtered.value[globalIndex(gi, ii)]
}

function open() { isOpen.value = true; query.value = ''; cursor.value = 0; nextTick(() => inputEl.value?.focus()) }
function close() { isOpen.value = false }

function run(item?: Command) {
  if (!item) return
  close()
  setTimeout(() => item.run(), 80)
}

watch(query, () => { cursor.value = 0 })

// Global hotkeys
if (import.meta.client) {
  window.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K — 命令面板
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      open()
      return
    }
    // Ctrl/Cmd + Shift + L — 切换主题
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault()
      toggleTheme()
      return
    }
    // Ctrl/Cmd + N — 新建项目
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') {
      // 不在输入框里
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      navigateTo('/?new=1')
      return
    }
    // ?  — 快捷键速查
    if (e.key === '?' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault()
      navigateTo('/help/shortcuts')
    }
  })
}
</script>

<style scoped>
.palette-overlay {
  position: fixed; inset: 0;
  background: rgba(20, 28, 46, 0.42);
  backdrop-filter: blur(8px);
  z-index: 200;
  display: flex; align-items: flex-start; justify-content: center;
  padding-top: 12vh;
}
.palette {
  width: 580px; max-width: 92vw;
  background: var(--bg-0);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-elevated);
  overflow: hidden;
  display: flex; flex-direction: column;
  max-height: 70vh;
}
.palette-input-wrap {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  color: var(--text-3);
}
.palette-input {
  flex: 1; background: transparent; border: none; outline: none;
  font-size: 15px; color: var(--text-0);
  font-family: var(--font-body);
}
.palette-esc { font-size: 10px; color: var(--text-3); background: var(--bg-2); padding: 2px 6px; border-radius: var(--radius-sm); font-family: var(--font-mono); }
.palette-results { overflow-y: auto; padding: 6px 0; }
.palette-group { padding: 6px 0; }
.palette-group-label {
  font-size: 10px; font-weight: 700; color: var(--text-3);
  letter-spacing: 0.1em; text-transform: uppercase;
  padding: 4px 18px 6px;
}
.palette-item {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 18px; cursor: pointer;
  color: var(--text-1);
  font-size: 13px;
}
.palette-item.active { background: var(--accent-bg); color: var(--accent-text); }
.palette-item-icon { color: var(--text-3); flex-shrink: 0; }
.palette-item.active .palette-item-icon { color: var(--accent); }
.palette-item-text { flex: 1; min-width: 0; }
.palette-item-title { font-weight: 500; }
.palette-item-hint { font-size: 11px; color: var(--text-3); margin-top: 1px; }
.palette-item-shortcut {
  font-size: 10px; color: var(--text-3);
  background: var(--bg-2); padding: 2px 6px; border-radius: var(--radius-sm);
  font-family: var(--font-mono);
}
.palette-empty { text-align: center; padding: 40px 12px; color: var(--text-3); }
.palette-empty p { font-size: 12px; margin-top: 6px; }

.palette-enter-active, .palette-leave-active { transition: opacity 0.15s var(--ease-out); }
.palette-enter-active .palette, .palette-leave-active .palette { transition: transform 0.18s var(--ease-out); }
.palette-enter-from, .palette-leave-to { opacity: 0; }
.palette-enter-from .palette, .palette-leave-to .palette { transform: scale(0.96) translateY(-8px); }
</style>

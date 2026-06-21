<template>
  <div class="page">
    <header class="page-head">
      <h1 class="page-title">⌨️ 快捷键速查</h1>
      <p class="page-desc">按 <kbd>Ctrl</kbd>+<kbd>K</kbd> 随时调出命令面板搜索</p>
    </header>

    <div class="kb-grid">
      <section v-for="cat in categories" :key="cat.title" class="card">
        <h2 class="cat-title">
          <component :is="cat.icon" :size="14" /> {{ cat.title }}
        </h2>
        <div class="kb-list">
          <div v-for="kb in cat.items" :key="kb.label" class="kb-item">
            <div class="kb-info">
              <div class="kb-label">{{ kb.label }}</div>
              <div class="kb-desc">{{ kb.desc }}</div>
            </div>
            <div class="kb-keys">
              <template v-for="(k, i) in kb.keys" :key="i">
                <kbd>{{ k }}</kbd>
                <span v-if="i < kb.keys.length - 1" class="kb-plus">+</span>
              </template>
            </div>
          </div>
        </div>
      </section>
    </div>

    <section class="card tips">
      <h2 class="cat-title">
        <Lightbulb :size="14" /> 使用提示
      </h2>
      <ul>
        <li><strong>命令面板</strong>：<kbd>Ctrl</kbd>+<kbd>K</kbd>，输入项目名 / tab 名 / 动作模糊搜索</li>
        <li><strong>快速跳 Tab</strong>：连续按 <kbd>G</kbd> + 字母（如 <kbd>G</kbd> → <kbd>A</kbd> 跳 AI 配置）</li>
        <li><strong>主题切换</strong>：<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd>（明 / 暗）</li>
        <li><strong>关闭弹窗</strong>：按 <kbd>Esc</kbd> 关闭当前浮层（命令面板、对话框、任务面板）</li>
        <li>所有快捷键在 <code>composables/useShortcuts.ts</code> 注册，未来会支持自定义</li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from '#imports'
import { Compass, Settings, Plus, Bell, Search, Sun, Moon, Keyboard, Lightbulb } from 'lucide-vue-next'

definePageMeta({ layout: 'default' })

const categories = [
  {
    title: '全局',
    icon: Compass,
    items: [
      { label: '命令面板',         desc: '搜索项目、tab、动作',        keys: ['Ctrl', 'K'] },
      { label: '新建项目',         desc: '一键创建短剧项目',           keys: ['Ctrl', 'N'] },
      { label: '搜索项目',         desc: '聚焦项目搜索框',              keys: ['Ctrl', '/'] },
      { label: '切换主题',         desc: '明 / 暗主题',                  keys: ['Ctrl', 'Shift', 'L'] },
      { label: '查看快捷键',       desc: '打开本页',                    keys: ['?'] },
      { label: '关闭弹窗',         desc: '关闭浮层和对话框',            keys: ['Esc'] },
    ],
  },
  {
    title: '导航',
    icon: Keyboard,
    items: [
      { label: '跳到 AI 服务',    desc: '设置 → AI 服务',              keys: ['G', 'A'] },
      { label: '跳到用户管理',    desc: '设置 → 用户',                  keys: ['G', 'U'] },
      { label: '跳到系统运维',    desc: '设置 → 系统',                  keys: ['G', 'S'] },
      { label: '跳到 Agent',      desc: '设置 → Agent',                 keys: ['G', 'G'] },
      { label: '跳到 Skills',     desc: '设置 → Skills',                keys: ['G', 'K'] },
      { label: '跳到我的账户',    desc: '设置 → 我',                    keys: ['G', 'M'] },
    ],
  },
  {
    title: '工作台',
    icon: Plus,
    items: [
      { label: '保存剧本',         desc: '工作台中保存当前剧本',        keys: ['Ctrl', 'S'] },
      { label: '运行 AI Agent',    desc: '触发当前 Agent 流水线',       keys: ['Ctrl', 'Enter'] },
      { label: '下一集',           desc: '工作台中跳到下一集',          keys: ['J'] },
      { label: '上一集',           desc: '工作台中跳到上一集',          keys: ['K'] },
    ],
  },
  {
    title: '任务',
    icon: Bell,
    items: [
      { label: '打开任务队列',    desc: '右下角任务浮窗',              keys: ['Ctrl', 'Shift', 'T'] },
      { label: '刷新任务',        desc: '重新拉取任务列表',            keys: ['R'] },
    ],
  },
]
</script>

<style scoped>
.page { padding: 32px 48px 60px; max-width: 1100px; margin: 0 auto; }
.page-head { margin-bottom: 24px; }
.page-title { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--text-0); }
.page-desc { font-size: 13px; color: var(--text-3); margin-top: 6px; }

.kb-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 14px; margin-bottom: 16px;
}
.card { padding: 18px 22px; }
.cat-title {
  display: flex; align-items: center; gap: 6px;
  font-family: var(--font-display); font-size: 14px; font-weight: 600;
  color: var(--text-1);
  padding-bottom: 10px; margin-bottom: 8px;
  border-bottom: 1px solid var(--border);
}
.cat-title :deep(svg) { color: var(--accent); }
.kb-list { display: flex; flex-direction: column; gap: 4px; }
.kb-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 10px;
  border-radius: var(--radius);
  transition: background 0.15s;
}
.kb-item:hover { background: var(--bg-hover); }
.kb-info { flex: 1; min-width: 0; }
.kb-label { font-size: 12.5px; color: var(--text-0); font-weight: 600; }
.kb-desc { font-size: 11px; color: var(--text-3); margin-top: 1px; }
.kb-keys { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }
kbd {
  display: inline-block;
  min-width: 22px; height: 22px;
  padding: 0 6px;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600;
  color: var(--text-0);
  background: var(--bg-2);
  border: 1px solid var(--border-strong);
  border-bottom-width: 2px;
  border-radius: var(--radius-sm);
  text-align: center; line-height: 20px;
}
.kb-plus { color: var(--text-3); font-size: 11px; font-weight: 400; }

.tips ul { padding-left: 18px; font-size: 12.5px; line-height: 1.9; color: var(--text-2); }
.tips li { margin-bottom: 4px; }
.tips code { background: var(--bg-2); padding: 1px 5px; border-radius: 3px; font-family: var(--font-mono); font-size: 11px; }
.tips kbd { margin: 0 2px; }
</style>

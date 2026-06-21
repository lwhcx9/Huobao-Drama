<template>
  <div class="settings-layout">
    <aside class="settings-nav">
      <!-- Search box -->
      <div class="nav-search">
        <Search :size="13" />
        <input v-model="navQuery" placeholder="搜索设置..." />
        <span v-if="navQuery" class="nav-search-clear" @click="navQuery = ''">×</span>
      </div>

      <div class="nav-group" v-if="filteredBaseTabs.length">
        <div class="nav-group-label">基础</div>
        <button v-for="t in filteredBaseTabs" :key="t.id" :class="['nav-item', { active: tab === t.id }]" @click="tab = t.id">
          <component :is="t.icon" :size="14" />
          <span class="label-text">{{ t.label }}</span>
          <span class="nav-kbd">G {{ t.kbd }}</span>
        </button>
      </div>
      <div class="nav-advanced">
        <label class="advanced-toggle">
          <span>Agent 高级配置</span>
          <input type="checkbox" v-model="showAdvanced" />
          <span class="advanced-slider"></span>
        </label>
      </div>
      <div v-if="showAdvanced && filteredAdvancedTabs.length" class="nav-group">
        <div class="nav-group-label">高级</div>
        <button v-for="t in filteredAdvancedTabs" :key="t.id" :class="['nav-item', { active: tab === t.id }]" @click="tab = t.id">
          <component :is="t.icon" :size="14" />
          <span class="label-text">{{ t.label }}</span>
          <span class="nav-kbd">G {{ t.kbd }}</span>
        </button>
      </div>
      <div v-if="navQuery && !filteredBaseTabs.length && !filteredAdvancedTabs.length" class="nav-empty">
        没有匹配「{{ navQuery }}」的设置
      </div>
    </aside>

    <div class="settings-content">
      <!-- System health bar (always visible at top) -->
      <SettingsHealthBar @jump="(t) => tab = t" @open-tasks="openTaskWidget" />

      <!-- ===== AI 服务配置 ===== -->
      <div v-if="tab === 'ai'" class="settings-scroll">
        <div class="settings-head settings-head-rich">
          <div class="settings-head-text">
            <div class="settings-head-eyebrow">
              <div class="settings-brand-mark">
                <img v-if="showBrandImage" :src="brandLogo" alt="火宝短剧" class="settings-brand-logo" @error="showBrandImage = false" />
                <span v-else class="settings-brand-fallback">火</span>
              </div>
              <span class="settings-head-eyebrow-text">Huobao Shorts · 设置</span>
            </div>
            <h2 class="settings-title">AI 服务配置</h2>
            <p class="settings-desc">先用推荐模板快速落配置，再按服务类型微调。工作台创建集时会锁定所选图片、视频和音频能力。</p>
          </div>
          <div class="settings-head-actions">
            <button class="btn btn-primary btn-lg" @click="presetDialog = true">
              <Sparkles :size="16" /> 火宝一键配置
            </button>
          </div>
        </div>
        <section class="setup-panel card">
          <div class="setup-panel-head">
            <div>
              <div class="setup-kicker">Quick Setup</div>
              <div class="setup-title">火宝推荐配置</div>
              <div class="setup-desc">一键写入文本、图片、视频、音频四类推荐配置，适合作为开箱默认方案。</div>
            </div>
            <span class="tag tag-info">{{ huobaoPresetCards.length }} 个模板</span>
          </div>
          <div class="preset-grid">
            <article v-for="preset in huobaoPresetCards" :key="preset.serviceType" class="preset-card">
              <div class="preset-card-top">
                <span class="preset-service">{{ preset.label }}</span>
                <span class="tag tag-accent">{{ preset.provider }}</span>
              </div>
              <div class="preset-model mono">{{ preset.model }}</div>
              <div class="preset-base mono">{{ preset.baseUrl }}</div>
            </article>
          </div>
        </section>
        <section class="setup-panel card">
          <div class="setup-panel-head compact">
            <div>
              <div class="setup-title">快捷模板</div>
              <div class="setup-desc">选择服务类型后，直接用模板填充推荐的 `provider / base URL / model`。</div>
            </div>
          </div>
          <div class="template-row">
            <button
              v-for="st in serviceTypes"
              :key="st.type"
              class="template-type-chip"
              @click="startAddCfg(st.type)"
            >
              {{ st.label }}
            </button>
          </div>
        </section>
        <div class="sections">
          <section v-for="st in serviceTypes" :key="st.type">
            <div class="section-head">
              <div>
                <span class="section-title">{{ st.label }}</span>
                <div class="section-subtitle">{{ serviceMeta[st.type].desc }}</div>
              </div>
              <span v-if="countActive(st.type)" class="tag tag-accent">{{ countActive(st.type) }} 已启用</span>
              <button class="btn btn-ghost btn-sm ml-auto" @click="startAddCfg(st.type)"><Plus :size="13" /> 添加</button>
            </div>
            <div class="config-list">
              <div v-for="c in byType(st.type)" :key="c.id" class="card config-row">
                <div class="config-info">
                  <div class="config-main">
                    <div class="config-line">
                      <span class="config-provider">{{ c.provider }}</span>
                      <span class="config-name">{{ c.name || `${c.provider}-${c.service_type}` }}</span>
                    </div>
                    <span class="config-model mono truncate">{{ fmtModel(c.model) }}</span>
                    <span class="config-base mono truncate">{{ c.base_url || '未设置 Base URL' }}</span>
                  </div>
                </div>
                <span :class="['tag', c.api_key ? 'tag-success' : 'tag-error']">{{ c.api_key ? '已配置' : '无密钥' }}</span>
                <button class="btn btn-ghost btn-sm" @click="testExistingCfg(c)">测试</button>
                <label class="toggle"><input type="checkbox" :checked="c.is_active" @change="toggleCfg(c)"><span /></label>
                <button class="btn btn-ghost btn-icon" @click="startEditCfg(c)"><Pencil :size="13" /></button>
                <button class="btn btn-ghost btn-icon" @click="delCfg(c.id)"><Trash2 :size="13" /></button>
              </div>
              <p v-if="!byType(st.type).length && cfgsLoaded" class="config-empty">暂无配置</p>
              <div v-else-if="!cfgsLoaded" class="config-skeleton">
                <div v-for="i in 2" :key="i" class="skeleton-row"></div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <!-- ===== 用户管理 ===== -->
      <div v-else-if="tab === 'users'" class="settings-scroll">
        <div class="settings-head">
          <div class="settings-head-brand">
            <div class="settings-brand-mark">
              <img v-if="showBrandImage" :src="brandLogo" alt="火宝短剧" class="settings-brand-logo" @error="showBrandImage = false" />
              <span v-else class="settings-brand-fallback">火</span>
            </div>
            <div class="settings-brand-copy">
              <div class="settings-brand-kicker">Huobao Shorts</div>
              <div class="settings-brand-name">火宝短剧 · 设置</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <Shield :size="20" style="color:var(--accent)" />
            <div>
              <h2 class="settings-title" style="margin:0">用户管理</h2>
              <div class="dim" style="font-size:12px">管理员功能 · {{ userList.length }} 个账户</div>
            </div>
          </div>
          <div style="display:flex;gap:10px;margin-top:16px">
            <button class="btn btn-primary" @click="openUserDialog()">
              <Plus :size="13" /> 新增用户
            </button>
          </div>
        </div>

        <!-- 用户列表 -->
        <div class="user-list">
          <div v-for="u in userList" :key="u.id" class="card user-row">
            <div class="user-avatar" :class="`avatar-role-${u.role}`">{{ (u.displayName || u.username || '?')[0].toUpperCase() }}</div>
            <div class="user-info">
              <div class="user-main">
                <span class="user-display">{{ u.displayName || u.username }}</span>
                <span v-if="u.role === 'admin'" class="tag tag-accent">管理员</span>
                <span v-else-if="u.role === 'editor'" class="tag tag-info">内容编辑</span>
                <span v-else-if="u.role === 'tech_operator'" class="tag tag-info">技术运营</span>
                <span v-else class="tag">普通用户</span>
                <span v-if="!u.isActive" class="tag tag-error">已停用</span>
              </div>
              <div class="user-sub">@{{ u.username }}</div>
            </div>
            <div class="user-meta">
              <span class="meta-item">最后登录：{{ u.lastLoginAt ? fmtDate(u.lastLoginAt) : '从未' }}</span>
              <span class="meta-item">创建：{{ fmtDate(u.createdAt) }}</span>
            </div>
            <div class="user-actions">
              <button class="btn btn-ghost btn-sm" @click="openUserDialog(u)">
                <Pencil :size="13" /> 编辑
              </button>
              <button
                v-if="u.id !== currentUserId"
                class="btn btn-ghost btn-sm"
                :class="{ 'btn-danger': u.isActive }"
                @click="toggleUserActive(u)"
              >
                {{ u.isActive ? '停用' : '启用' }}
              </button>
              <button
                v-if="u.id !== currentUserId"
                class="btn btn-ghost btn-icon btn-danger-ghost"
                @click="delUser(u)"
                title="删除用户"
              >
                <Trash2 :size="13" />
              </button>
            </div>
          </div>
          <div v-if="!userList.length" class="user-empty">
            <Users :size="32" style="opacity:0.3" />
            <p>暂无用户数据</p>
          </div>
        </div>
      </div>

      <!-- ===== 我的账户 ===== -->
      <div v-else-if="tab === 'profile'">
        <ProfileTab />
      </div>

      <!-- ===== 系统运维 ===== -->
      <div v-else-if="tab === 'system'" class="settings-scroll">
        <div class="settings-head">
          <h2 class="settings-title">系统运维</h2>
          <p class="settings-desc">系统设置、数据库备份、用户活动审计与日志查看</p>
        </div>

        <!-- Sub-tabs -->
        <div class="sys-subtabs">
          <button v-for="st in sysSubTabs" :key="st.id" :class="['sys-subtab', { active: sysTab === st.id }]" @click="sysTab = st.id">
            <component :is="st.icon" :size="12" /> {{ st.label }}
          </button>
        </div>

        <!-- 系统设置 -->
        <div v-if="sysTab === 'settings'" class="card sys-panel">
          <div v-if="!isAdmin" class="sys-forbid">需要管理员权限</div>
          <div v-else-if="!sysSettings" class="sys-loading">加载中...</div>
          <div v-else>
            <div v-for="(item, i) in sysSettingsList" :key="item.key" class="sys-field">
              <label class="sys-field-label">
                {{ item.label }}
                <span class="sys-field-key">{{ item.key }}</span>
              </label>
              <input v-model="sysSettings[item.key]" class="input" :type="item.type || 'text'" />
              <p v-if="item.hint" class="sys-field-hint">{{ item.hint }}</p>
            </div>
            <div class="sys-actions">
              <button class="btn btn-primary" @click="saveSettings" :disabled="savingSettings">
                <Check :size="12" /> {{ savingSettings ? '保存中...' : '保存设置' }}
              </button>
              <span v-if="settingsSaved" class="sys-saved-tip">已保存 ✓</span>
            </div>
          </div>
        </div>

        <!-- 数据库备份 -->
        <div v-if="sysTab === 'db'" class="card sys-panel">
          <div v-if="!isAdmin" class="sys-forbid">需要管理员权限</div>
          <div v-else>
            <div class="db-info-row">
              <div class="db-info">
                <div class="db-info-label">数据库位置</div>
                <div class="db-info-value mono">{{ dbInfo?.db_path }}</div>
              </div>
              <div class="db-info">
                <div class="db-info-label">当前大小</div>
                <div class="db-info-value">{{ formatBytes(dbInfo?.db_size || 0) }}</div>
              </div>
              <button class="btn btn-primary" @click="doBackup" :disabled="backingUp">
                <Database :size="12" /> {{ backingUp ? '备份中...' : '立即备份' }}
              </button>
            </div>
            <div class="backup-list">
              <div class="backup-list-head">历史备份 ({{ dbInfo?.backups?.length || 0 }})</div>
              <div v-if="!dbInfo?.backups?.length" class="backup-empty">暂无备份</div>
              <div v-for="b in dbInfo?.backups || []" :key="b.filename" class="backup-row">
                <Database :size="13" class="dim" />
                <span class="mono backup-name">{{ b.filename }}</span>
                <span class="dim backup-size">{{ formatBytes(b.size) }}</span>
                <span class="dim backup-time">{{ fmtTime(b.mtime) }}</span>
                <a class="btn btn-sm" :href="backupUrl(b.filename)" download>
                  <Download :size="11" /> 下载
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- 用户活动 -->
        <div v-if="sysTab === 'activity'" class="card sys-panel">
          <div v-if="!isAdmin" class="sys-forbid">需要管理员权限</div>
          <div v-else>
            <div class="sys-toolbar">
              <select v-model="activityDays" class="input" style="max-width:140px">
                <option :value="1">最近 1 天</option>
                <option :value="7">最近 7 天</option>
                <option :value="30">最近 30 天</option>
              </select>
              <input v-model="activityFilter" class="input" placeholder="过滤用户名或操作..." style="flex:1; max-width:280px" />
              <a class="btn btn-sm" :href="activityExportUrl" target="_blank">
                <Download :size="11" /> 导出 CSV
              </a>
              <button class="btn btn-sm" @click="loadActivity">
                <RefreshCw :size="11" /> 刷新
              </button>
            </div>
            <div class="activity-table">
              <div class="activity-thead">
                <div>时间</div>
                <div>用户</div>
                <div>操作</div>
                <div>对象</div>
                <div>详情</div>
              </div>
              <div v-for="a in filteredActivity" :key="a.id" class="activity-trow">
                <div class="mono dim">{{ fmtTime(a.created_at) }}</div>
                <div>{{ a.username || '—' }}</div>
                <div><span class="activity-action-tag">{{ a.action }}</span></div>
                <div class="dim">{{ a.target_type }}#{{ a.target_id || '' }}</div>
                <div class="dim">{{ a.detail || '' }}</div>
              </div>
              <div v-if="!filteredActivity.length" class="activity-empty">无匹配活动</div>
            </div>
          </div>
        </div>

        <!-- 日志 -->
        <div v-if="sysTab === 'logs'" class="card sys-panel">
          <div v-if="!isAdmin" class="sys-forbid">需要管理员权限</div>
          <div v-else>
            <div class="sys-toolbar">
              <select v-model="logLevel" class="input" style="max-width:120px">
                <option value="all">全部</option>
                <option value="INFO">INFO</option>
                <option value="WARN">WARN</option>
                <option value="ERROR">ERROR</option>
              </select>
              <button class="btn btn-sm" @click="loadLogs">
                <RefreshCw :size="11" /> 刷新
              </button>
              <span class="dim" style="font-size:11px">最近 {{ logs.length }} 条</span>
            </div>
            <div class="log-viewer">
              <div v-for="(l, i) in logs.slice().reverse()" :key="i" :class="['log-line', `log-${l.level}`]">
                <span class="log-time mono">{{ l.ts.slice(11, 19) }}</span>
                <span class="log-level mono">{{ l.level }}</span>
                <span class="log-msg">{{ l.msg }}</span>
              </div>
              <div v-if="!logs.length" class="log-empty">无日志</div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== Agent 配置 ===== -->
      <div v-else-if="tab === 'agents'" class="settings-scroll">
        <div class="settings-head">
          <div class="settings-brand">
            <div class="settings-brand-mark">
              <img v-if="showBrandImage" :src="brandLogo" alt="火宝短剧" class="settings-brand-logo" @error="showBrandImage = false" />
              <span v-else class="settings-brand-fallback">火</span>
            </div>
            <div class="settings-brand-copy">
              <div class="settings-brand-kicker">Huobao Shorts</div>
              <div class="settings-brand-name">火宝短剧</div>
            </div>
          </div>
          <h2 class="settings-title">Agent 配置</h2>
          <p class="settings-desc">高级区只保留 Agent 运行配置。这里可以调整模型、提示词和参数，保存后立即生效。</p>
        </div>
        <div class="agent-list">
          <div v-for="a in agentDefs" :key="a.type" class="card agent-card">
            <div class="agent-card-head" @click="toggleAgentEdit(a.type)">
              <div class="agent-type-badge">{{ a.icon }}</div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:600;font-size:14px">{{ a.label }}</div>
                <div class="dim" style="font-size:12px">{{ a.type }}</div>
              </div>
              <span v-if="getAgentCfg(a.type)" class="tag tag-success">已配置</span>
              <span v-else class="tag">默认</span>
              <ChevronDown :size="14" :style="{ transform: editingAgent === a.type ? 'rotate(180deg)' : '', transition: '0.2s' }" />
            </div>
            <div v-if="editingAgent === a.type" class="agent-card-body">
              <label class="field">
                <span class="field-label">模型 <span class="dim">(留空使用 AI 服务默认)</span></span>
                <BaseSelect v-model="agentForm.model" :options="textModelSelectOptions" placeholder="— 使用 AI 服务默认 —" searchable />
              </label>
              <div class="field-row">
                <label class="field">
                  <span class="field-label">Temperature</span>
                  <input v-model.number="agentForm.temperature" class="input" type="number" min="0" max="2" step="0.1" />
                </label>
                <label class="field">
                  <span class="field-label">Max Tokens</span>
                  <input v-model.number="agentForm.max_tokens" class="input" type="number" min="100" max="32000" />
                </label>
              </div>
              <label class="field">
                <span class="field-label">System Prompt</span>
                <textarea v-model="agentForm.system_prompt" class="textarea" rows="12" placeholder="Agent 系统提示词..." />
              </label>
              <div class="agent-card-foot">
                <button class="btn btn-ghost btn-sm" @click="resetAgentPrompt(a.type)">恢复默认</button>
                <span v-if="agentSaved === a.type" class="tag tag-success" style="margin-left:8px">
                  <Check :size="10" /> 已保存
                </span>
                <button class="btn btn-primary btn-sm ml-auto" :disabled="agentSaving" @click="saveAgentCfg(a.type)">
                  <Loader2 v-if="agentSaving" :size="12" class="animate-spin" />
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== Skills 编辑 ===== -->
      <div v-else-if="tab === 'skills'" class="skills-layout">
        <!-- Agent 左侧列表 -->
        <aside class="skills-agent-list">
          <div class="skills-agent-title">Agent 列表</div>
          <button
            v-for="a in agentDefs"
            :key="a.type"
            :class="['skills-agent-item', { active: selectedAgent === a.type }]"
            @click="selectAgent(a.type)"
          >
            <span class="agent-type-badge">{{ a.icon }}</span>
            <span class="skills-agent-label">{{ a.label }}</span>
            <span v-if="agentSkillCount(a.type) > 0" class="skill-count-badge">{{ agentSkillCount(a.type) }}</span>
          </button>
        </aside>

        <!-- Skill 管理右侧主区域 -->
        <div class="settings-scroll skills-main">
          <div class="settings-head">
            <div class="settings-brand">
              <div class="settings-brand-mark">
                <img v-if="showBrandImage" :src="brandLogo" alt="火宝短剧" class="settings-brand-logo" @error="showBrandImage = false" />
                <span v-else class="settings-brand-fallback">火</span>
              </div>
              <div class="settings-brand-copy">
                <div class="settings-brand-kicker">Huobao Shorts</div>
                <div class="settings-brand-name">火宝短剧</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <span class="agent-type-badge" style="width:32px;height:32px;font-size:16px">{{ selectedAgentIcon }}</span>
              <div>
                <h2 class="settings-title" style="margin:0">{{ selectedAgentLabel }}</h2>
                <div class="dim" style="font-size:12px">{{ selectedAgentType }} — Skills</div>
              </div>
            </div>
            <p class="settings-desc" style="margin-top:10px">Skills 仅作为 Agent 的高级提示词层使用，不影响工作台常规功能入口。</p>
            <button class="btn btn-primary btn-sm" @click="startAddSkill">
              <Plus :size="13" /> 新增 Skill
            </button>
          </div>

          <!-- 无 skill 提示 -->
          <div v-if="!currentSkills.length" class="step-empty" style="padding:48px 24px">
            <div class="empty-visual">
              <FileText :size="28" />
            </div>
            <div class="empty-title">暂无 Skill</div>
            <div class="empty-desc">点击右上角「新增 Skill」创建第一个提示词文件</div>
          </div>

          <!-- Skill 列表 -->
          <div class="skill-list" v-else>
            <div v-for="s in currentSkills" :key="s.id" class="card skill-card">
              <div class="skill-card-head" @click="toggleSkillEdit(s.id)">
                <FileText :size="14" style="color:var(--accent);flex-shrink:0" />
                <div style="flex:1;min-width:0">
                  <div style="font-weight:600;font-size:13px">{{ s.name }}</div>
                  <div class="dim" style="font-size:11px">{{ s.description }}</div>
                </div>
                <button class="btn btn-ghost btn-icon" style="margin-right:4px" @click.stop="deleteSkill(s.id)">
                  <Trash2 :size="13" />
                </button>
                <ChevronDown :size="14" :style="{ transform: editingSkill === s.id ? 'rotate(180deg)' : '', transition: '0.2s' }" />
              </div>
              <div v-if="editingSkill === s.id" class="skill-card-body">
                <textarea
                  v-model="skillContent"
                  class="textarea mono"
                  rows="20"
                  style="font-size:12px;line-height:1.6"
                  placeholder="编写 SKILL.md 内容..."
                />
                <div class="skill-card-foot">
                  <span class="dim" style="font-size:11px">skills/{{ selectedAgentType }}/{{ s.id }}/SKILL.md</span>
                  <span v-if="skillSaved === s.id" class="tag tag-success" style="margin-left:8px">
                    <Check :size="10" /> 已保存
                  </span>
                  <button class="btn btn-primary btn-sm ml-auto" :disabled="skillSaving" @click="saveSkill(s.id)">
                    <Loader2 v-if="skillSaving" :size="12" class="animate-spin" />
                    保存
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Global unsaved bar -->
    <UnsavedBar :dirty="hasUnsaved" :message="dirtyMessage" @save="saveCurrentDirty" @revert="revertCurrentDirty" />

    <!-- Test config dialog -->
    <TestConfigDialog :open="testDialog" :config="testConfig" @close="testDialog = false" />

    <!-- AI Config Dialog -->
    <div v-if="cfgDialog" class="overlay" @click.self="cfgDialog = false">
      <form class="modal card config-modal" @submit.prevent="saveCfg">
        <div class="config-modal-head">
          <div>
            <div class="setup-kicker">{{ cfgEditId ? 'Edit Config' : 'New Config' }}</div>
            <h2 class="modal-title">{{ cfgEditId ? '编辑服务配置' : `添加${serviceMeta[cfgForm.service_type].label}服务` }}</h2>
            <div class="modal-note">推荐先选择模板，系统会自动填入更合理的 `Base URL` 与默认模型。</div>
          </div>
          <span class="tag tag-accent">{{ serviceMeta[cfgForm.service_type].label }}</span>
        </div>
        <div class="preset-picker">
          <button
            v-for="preset in presetsByType(cfgForm.service_type)"
            :key="`${cfgForm.service_type}-${preset.provider}`"
            type="button"
            class="preset-pill"
            @click="applyProviderPreset(cfgForm.service_type, preset.provider)"
          >
            {{ preset.label }}
          </button>
        </div>
        <label class="field">
          <span class="field-label">配置名称</span>
          <input v-model="cfgForm.name" class="input" placeholder="如 火宝默认图像服务" />
        </label>
        <label class="field"><span class="field-label">服务商</span>
          <BaseSelect v-model="cfgForm.provider" :options="providerSelectOptions" placeholder="选择服务商" searchable />
        </label>
        <label class="field">
          <span class="field-label">优先级</span>
          <input v-model.number="cfgForm.priority" class="input" type="number" min="0" max="999" />
          <span class="field-hint">数值越高越优先。工作台默认会优先使用同类型里优先级最高的启用配置。</span>
        </label>
        <label class="field"><span class="field-label">API Key</span><input v-model="cfgForm.api_key" class="input" type="password" placeholder="sk-..." /></label>
        <label class="field"><span class="field-label">Base URL</span><input v-model="cfgForm.base_url" class="input" placeholder="https://..." /></label>
        <div class="endpoint-hint">
          <span class="dim">实际端点前缀：</span>
          <span class="mono">{{ endpointHint }}</span>
        </div>
        <label class="field"><span class="field-label">模型（逗号分隔）</span><input v-model="cfgForm.modelStr" class="input" placeholder="model-name" /></label>
        <div v-if="cfgTestResult" class="test-result" :class="{ ok: cfgTestResult.reachable, bad: !cfgTestResult.reachable }">
          <div class="test-result-head">
            <span class="tag" :class="cfgTestResult.reachable ? 'tag-success' : 'tag-error'">{{ cfgTestResult.status || 'ERROR' }}</span>
            <span>{{ cfgTestResult.message }}</span>
          </div>
          <div class="mono test-result-url">{{ cfgTestResult.method }} {{ cfgTestResult.url }}</div>
          <div v-if="cfgTestResult.response_preview" class="mono test-result-preview">{{ cfgTestResult.response_preview }}</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" :disabled="cfgTesting" @click="testDraftCfg">
            <Loader2 v-if="cfgTesting" :size="12" class="animate-spin" />
            <span v-else>测试配置</span>
          </button>
          <button type="button" class="btn" @click="cfgDialog = false">取消</button>
          <button type="submit" class="btn btn-primary">保存</button>
        </div>
      </form>
    </div>

    <!-- Huobao Preset Dialog -->
    <div v-if="presetDialog" class="overlay" @click.self="presetDialog = false">
      <form class="modal card config-modal" @submit.prevent="applyHuobaoPreset">
        <div class="config-modal-head">
          <div>
            <div class="setup-kicker">Huobao Preset</div>
            <h2 class="modal-title">火宝一键配置</h2>
            <div class="modal-note">按火宝推荐链路自动创建或更新 4 条服务配置，并同时初始化 5 个 Agent 的默认模型。</div>
          </div>
          <span class="tag tag-success">推荐</span>
        </div>
        <div class="huobao-grid">
          <label class="field">
            <span class="field-label">Huobao API Key <span class="dim">(统一用于文本 / 图片 / 视频 / 音频)</span></span>
            <input v-model="huobaoForm.apiKey" class="input" type="password" placeholder="用于 api.chatfire.site 全链路服务" />
            <span class="field-hint">还没有账号？<a href="https://api.chatfire.site/" target="_blank" rel="noopener">立即注册 →</a></span>
          </label>
        </div>
        <div class="preset-grid compact">
          <article v-for="preset in huobaoPresetCards" :key="`${preset.serviceType}-${preset.provider}`" class="preset-card">
            <div class="preset-card-top">
              <span class="preset-service">{{ preset.label }}</span>
              <span class="tag tag-accent">{{ preset.provider }}</span>
            </div>
            <div class="preset-model mono">{{ preset.model }}</div>
            <div class="preset-base mono">{{ preset.baseUrl }}</div>
          </article>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" @click="presetDialog = false">取消</button>
          <button type="submit" class="btn btn-primary">创建并启用</button>
        </div>
      </form>
    </div>

    <!-- Add Skill Dialog -->
    <div v-if="addSkillDialog" class="overlay" @click.self="addSkillDialog = false">
      <form class="modal card" @submit.prevent="confirmAddSkill">
        <h2 class="modal-title">新增 Skill — {{ selectedAgentLabel }}</h2>
        <label class="field">
          <span class="field-label">Skill 目录名 <span class="dim">(英文，唯一)</span></span>
          <input v-model="newSkillForm.id" class="input" placeholder="如 custom-extraction" />
        </label>
        <label class="field">
          <span class="field-label">名称</span>
          <input v-model="newSkillForm.name" class="input" placeholder="如 自定义提取规则" />
        </label>
        <label class="field">
          <span class="field-label">描述</span>
          <input v-model="newSkillForm.description" class="input" placeholder="简短描述此 Skill 的用途" />
        </label>
        <div class="modal-actions">
          <button type="button" class="btn" @click="addSkillDialog = false">取消</button>
          <button type="submit" class="btn btn-primary" :disabled="!newSkillForm.id">创建</button>
        </div>
      </form>
    </div>

    <!-- User Edit Dialog -->
    <div v-if="userDialog" class="overlay" @click.self="userDialog = false">
      <form class="modal card" @submit.prevent="saveUser">
        <h2 class="modal-title">{{ userEditId ? '编辑用户' : '新增用户' }}</h2>
        <label class="field">
          <span class="field-label">用户名 <span class="dim">(唯一标识)</span></span>
          <input v-model="userForm.username" class="input" :disabled="!!userEditId" placeholder="用于登录" />
        </label>
        <label class="field">
          <span class="field-label">显示名称</span>
          <input v-model="userForm.displayName" class="input" placeholder="前台显示的名称" />
        </label>
        <label class="field">
          <span class="field-label">{{ userEditId ? '新密码' : '密码' }} <span class="dim">({{ userEditId ? '留空则不变' : '必填' }})</span></span>
          <input v-model="userForm.password" class="input" type="password" :placeholder="userEditId ? '留空则保持不变' : '请输入密码'" />
        </label>
        <label class="field">
          <span class="field-label">角色</span>
          <div class="role-picker">
            <button type="button" class="role-btn" :class="{ active: userForm.role === 'user' }" @click="userForm.role = 'user'">普通用户</button>
            <button type="button" class="role-btn" :class="{ active: userForm.role === 'editor' }" @click="userForm.role = 'editor'">内容编辑</button>
            <button type="button" class="role-btn" :class="{ active: userForm.role === 'tech_operator' }" @click="userForm.role = 'tech_operator'">技术运营</button>
            <button type="button" class="role-btn" :class="{ active: userForm.role === 'admin' }" @click="userForm.role = 'admin'">管理员</button>
          </div>
          <div class="role-hint">
            <span v-if="userForm.role === 'user'">普通用户：可创建项目、录入内容</span>
            <span v-else-if="userForm.role === 'editor'">内容编辑：可管理项目、修改剧本与分镜</span>
            <span v-else-if="userForm.role === 'tech_operator'">技术运营：可配置 AI 服务、Agent、Skills</span>
            <span v-else-if="userForm.role === 'admin'">管理员：全部权限</span>
          </div>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn" @click="userDialog = false">取消</button>
          <button type="submit" class="btn btn-primary">{{ userEditId ? '保存' : '创建' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Plus, Pencil, Trash2, FileText, ChevronDown, Check, Loader2, Bot, Cpu, Sparkles, Users, Shield, ServerCog, Database, Activity, Terminal, Download, RefreshCw, Search, UserCircle } from 'lucide-vue-next'
import BaseSelect from '~/components/BaseSelect.vue'
import { toast } from 'vue-sonner'
import { aiConfigAPI, agentConfigAPI, skillsAPI, userAPI, systemAPI, activityAPI } from '~/composables/useApi'
import brandLogo from '~/assets/huobao-logo.png'

const showBrandImage = ref(true)
const tab = ref('ai')
const showAdvanced = ref(false)

// ===== 用户管理 =====
const { user: authUser } = useAuth()
const currentUserId = computed(() => authUser.value?.id)
const userList = ref([])
const userDialog = ref(false)
const userEditId = ref(null)
const userForm = reactive({ username: '', password: '', displayName: '', role: 'user', isActive: true })

function fmtDate(s) {
  if (!s) return '—'
  return new Date(s).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

async function loadUsers() {
  try { userList.value = await userAPI.list() }
  catch (e) { toast.error(e.message) }
}

function openUserDialog(u) {
  userEditId.value = u ? u.id : null
  userForm.username = u ? u.username : ''
  userForm.password = ''
  userForm.displayName = u ? (u.displayName || '') : ''
  userForm.role = u ? (u.role || 'user') : 'user'
  userForm.isActive = u ? (u.isActive !== false) : true
  userDialog.value = true
}

async function saveUser() {
  if (!userForm.username.trim()) { toast.warning('用户名不能为空'); return }
  if (!userEditId.value && !userForm.password) { toast.warning('密码不能为空'); return }
  try {
    const data = {
      username: userForm.username.trim(),
      displayName: userForm.displayName.trim() || userForm.username.trim(),
      role: userForm.role,
      isActive: userForm.isActive,
    }
    if (userForm.password) data.password = userForm.password
    if (userEditId.value) await userAPI.update(userEditId.value, data)
    else await userAPI.create(data)
    userDialog.value = false
    toast.success(userEditId.value ? '已更新' : '已创建')
    await loadUsers()
  } catch (e) { toast.error(e.message) }
}

async function delUser(u) {
  if (!confirm(`确定删除用户「${u.username}」？此操作不可恢复。`)) return
  try {
    await userAPI.del(u.id)
    toast.success('已删除')
    await loadUsers()
  } catch (e) { toast.error(e.message) }
}

async function toggleUserActive(u) {
  try {
    await userAPI.update(u.id, { isActive: !u.isActive })
    await loadUsers()
  } catch (e) { toast.error(e.message) }
}

watch(tab, (t) => { if (t === 'users') loadUsers() })
watch(tab, (t) => { if (t === 'system') loadSystemTab() })

// ===== 系统运维 =====
const sysSubTabs = [
  { id: 'settings', label: '系统设置', icon: Sparkles },
  { id: 'db',       label: '数据库备份', icon: Database },
  { id: 'activity', label: '用户活动', icon: Activity },
  { id: 'logs',     label: '日志', icon: Terminal },
]
const sysTab = ref('settings')
const isAdmin = ref(false)
const sysSettings = ref<Record<string, string> | null>(null)
const savingSettings = ref(false)
const settingsSaved = ref(false)
const sysSettingsList = [
  { key: 'site.name',            label: '站点名称', type: 'text' },
  { key: 'site.api_base_url',    label: 'API Base URL', type: 'text', hint: '供前端调用的后端基址' },
  { key: 'storage.static_path',  label: '静态文件存储路径', type: 'text' },
  { key: 'ai.monthly_budget',    label: 'AI 月度预算 (元)', type: 'number' },
  { key: 'ui.default_landing',   label: '登录后默认页', type: 'text', hint: 'dashboard 或 list' },
]
const dbInfo = ref<any>(null)
const backingUp = ref(false)
const activityDays = ref(7)
const activityFilter = ref('')
const activityList = ref<any[]>([])
const logLevel = ref('all')
const logs = ref<any[]>([])

const filteredActivity = computed(() => {
  if (!activityFilter.value) return activityList.value
  const q = activityFilter.value.toLowerCase()
  return activityList.value.filter(a =>
    (a.username || '').toLowerCase().includes(q) ||
    (a.action || '').toLowerCase().includes(q)
  )
})

const activityExportUrl = computed(() => {
  const token = import.meta.client ? localStorage.getItem('hb_token') : null
  return token ? `/api/v1/activity/export.csv?t=${encodeURIComponent(token)}` : '/api/v1/activity/export.csv'
})

async function loadSystemTab() {
  if (!sysSettings.value) {
    try {
      const res = await systemAPI.getSettings()
      isAdmin.value = res.is_admin
      sysSettings.value = res.settings
    } catch (e) { console.error(e) }
  }
  if (sysTab.value === 'db' && !dbInfo.value) loadDbInfo()
  if (sysTab.value === 'activity') loadActivity()
  if (sysTab.value === 'logs') loadLogs()
}
async function saveSettings() {
  savingSettings.value = true
  try {
    await systemAPI.putSettings(sysSettings.value || {})
    settingsSaved.value = true
    clearDirty()
    setTimeout(() => (settingsSaved.value = false), 2000)
  } catch (e: any) {
    toast.error(e.message)
  } finally {
    savingSettings.value = false
  }
}
// 标记 system 设置脏状态
watch(sysSettings, (val) => {
  if (val && Object.keys(val).length > 0) {
    markDirty('system', '系统设置有未保存的更改', val)
  }
}, { deep: true })
async function loadDbInfo() {
  try { dbInfo.value = await systemAPI.dbInfo() } catch (e) { console.error(e) }
}
async function doBackup() {
  backingUp.value = true
  try {
    await systemAPI.backup()
    toast.success('已备份')
    await loadDbInfo()
  } catch (e: any) {
    toast.error(e.message)
  } finally {
    backingUp.value = false
  }
}
async function loadActivity() {
  try {
    const res = await activityAPI.list({ limit: 200, days: activityDays.value })
    activityList.value = res || []
  } catch (e) { console.error(e) }
}
async function loadLogs() {
  try {
    const res = await systemAPI.logs({ level: logLevel.value, limit: 300 })
    logs.value = res || []
  } catch (e) { console.error(e) }
}
function backupUrl(filename: string) {
  const token = import.meta.client ? localStorage.getItem('hb_token') : null
  return token ? `${systemAPI.backupUrl(filename)}?t=${encodeURIComponent(token)}` : systemAPI.backupUrl(filename)
}
function formatBytes(n: number) {
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB'
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}
const baseTabs = [
  { id: 'ai',      label: 'AI 服务',    icon: Cpu,        kbd: 'A' },
  { id: 'profile', label: '我的账户',   icon: UserCircle, kbd: 'M' },
  { id: 'users',   label: '用户管理',   icon: Users,      kbd: 'U' },
  { id: 'system',  label: '系统运维',   icon: ServerCog,  kbd: 'S' },
]
const advancedTabs = [
  { id: 'agents', label: 'Agent 配置', icon: Bot,     kbd: 'G' },
  { id: 'skills', label: 'Skills',     icon: FileText, kbd: 'K' },
]
const navQuery = ref('')
const filteredBaseTabs = computed(() => {
  const { can } = useAuth()
  let tabs = baseTabs
  if (!can('ai_config')) tabs = tabs.filter(t => t.id !== 'ai')
  if (!can('users_view')) tabs = tabs.filter(t => t.id !== 'users')
  if (!can('system')) tabs = tabs.filter(t => t.id !== 'system')
  if (!navQuery.value) return tabs
  const q = navQuery.value.toLowerCase()
  return tabs.filter(t => t.label.toLowerCase().includes(q) || t.id.includes(q))
})
const filteredAdvancedTabs = computed(() => {
  const { can } = useAuth()
  let tabs = advancedTabs
  if (!can('agent_config')) tabs = tabs.filter(t => t.id !== 'agents')
  if (!can('skills')) tabs = tabs.filter(t => t.id !== 'skills')
  if (!navQuery.value) return tabs
  const q = navQuery.value.toLowerCase()
  return tabs.filter(t => t.label.toLowerCase().includes(q) || t.id.includes(q))
})

// === Test config dialog ===
const testDialog = ref(false)
const testConfig = ref<any>(null)
function openTestDialog(cfg: any) { testConfig.value = cfg; testDialog.value = true }

// === Unsaved bar ===
const hasUnsaved = ref(false)
const dirtyMessage = ref('')
const originalValues = ref<any>({})
const currentDirtyKey = ref<string>('')

function markDirty(key: string, message: string, currentValues: any) {
  currentDirtyKey.value = key
  dirtyMessage.value = message
  originalValues.value = JSON.parse(JSON.stringify(currentValues))
  hasUnsaved.value = true
}
function clearDirty() { hasUnsaved.value = false; dirtyMessage.value = ''; currentDirtyKey.value = '' }
function saveCurrentDirty() {
  if (currentDirtyKey.value === 'system') saveSettings()
}
function revertCurrentDirty() {
  // 简单做法：刷新当前 tab
  if (currentDirtyKey.value === 'system') {
    Object.assign(sysSettings.value || {}, originalValues.value)
  }
  clearDirty()
}

// === Keyboard shortcuts (G then key) ===
let prefixKey = false
let prefixTimer: any = null
function onKeydown(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  if (e.key === 'g' || e.key === 'G') {
    prefixKey = true
    clearTimeout(prefixTimer)
    prefixTimer = setTimeout(() => { prefixKey = false }, 800)
    return
  }
  if (prefixKey) {
    prefixKey = false
    const map: Record<string, string> = { a: 'ai', m: 'profile', u: 'users', s: 'system', g: 'agents', k: 'skills' }
    const target = map[e.key.toLowerCase()]
    if (target) {
      e.preventDefault()
      tab.value = target
      if (target === 'agents' || target === 'skills') showAdvanced.value = true
    }
  }
}
onMounted(() => { window.addEventListener('keydown', onKeydown) })
onUnmounted(() => { window.removeEventListener('keydown', onKeydown); clearTimeout(prefixTimer) })

// === Open task widget (called by health bar) ===
function openTaskWidget() {
  const t = useTasks()
  t.open()
}

watch(showAdvanced, (v) => {
  if (!v && tab.value !== 'ai' && tab.value !== 'profile') tab.value = 'ai'
})

// ===== AI Service Configs =====
const cfgs = ref([])
const cfgsLoaded = ref(false)
const cfgDialog = ref(false)
const cfgEditId = ref(null)
const presetDialog = ref(false)
const cfgTesting = ref(false)
const cfgTestResult = ref(null)
const cfgForm = reactive({ name: '', provider: '', api_key: '', base_url: '', modelStr: '', service_type: 'text', priority: 0 })
const huobaoForm = reactive({ apiKey: '' })
const serviceTypes = [{ type: 'text', label: '文本' }, { type: 'image', label: '图片' }, { type: 'video', label: '视频' }, { type: 'audio', label: '音频' }]
const providers = ['ali', 'chatfire', 'gemini', 'minimax', 'openai', 'openrouter', 'vidu', 'volcengine']
const providerSelectOptions = computed(() => providers.map(p => ({ label: p, value: p })))
const serviceMeta = {
  text: { label: '文本', desc: '剧本改写、角色场景提取、分镜拆解等 Agent 文本能力' },
  image: { label: '图片', desc: '角色图、场景图、镜头图与首尾帧等静态图像生成' },
  video: { label: '视频', desc: '镜头视频生成，支持单图、多图和首尾帧模式' },
  audio: { label: '音频', desc: '角色试听、旁白与对白语音生成' },
}
const providerPresets = {
  text: {
    chatfire: { label: 'ChatFire 推荐', baseUrl: 'https://api.chatfire.site', models: ['gemini-3-pro-preview'] },
    openrouter: { label: 'OpenRouter 推荐', baseUrl: 'https://openrouter.ai/api', models: ['google/gemini-3-flash-preview'] },
    openai: { label: 'OpenAI 推荐', baseUrl: 'https://api.openai.com', models: ['gpt-4.1-mini'] },
  },
  image: {
    chatfire: { label: 'ChatFire 推荐', baseUrl: 'https://api.chatfire.site', models: ['doubao-seedream-4-5-251128'] },
    gemini: { label: 'Gemini 推荐', baseUrl: 'https://api.chatfire.site', models: ['gemini-3-pro-image-preview'] },
    volcengine: { label: '火山推荐', baseUrl: 'https://ark.cn-beijing.volces.com', models: ['doubao-seedream-4-0-250828'] },
  },
  video: {
    volcengine: { label: '火宝视频', baseUrl: 'https://api.chatfire.site/volcengine', models: ['doubao-seedance-1-5-pro-251215'] },
    vidu: { label: 'Vidu 推荐', baseUrl: 'https://api.vidu.com', models: ['viduq3-turbo'] },
    ali: { label: '阿里推荐', baseUrl: 'https://dashscope.aliyuncs.com', models: ['wan2.6-i2v-flash'] },
  },
  audio: {
    minimax: { label: '火宝音频', baseUrl: 'https://api.chatfire.site/minimax', models: ['speech-2.8-hd'] },
  },
}
const huobaoPresetCards = [
  { serviceType: 'text', label: '文本', provider: 'chatfire', baseUrl: 'https://api.chatfire.site', model: 'gemini-3-pro-preview', priority: 100 },
  { serviceType: 'image', label: '图片', provider: 'gemini', baseUrl: 'https://api.chatfire.site', model: 'gemini-3-pro-image-preview', priority: 99 },
  { serviceType: 'video', label: '视频', provider: 'volcengine', baseUrl: 'https://api.chatfire.site/volcengine', model: 'doubao-seedance-1-5-pro-251215', priority: 98 },
  { serviceType: 'audio', label: '音频', provider: 'minimax', baseUrl: 'https://api.chatfire.site/minimax', model: 'speech-2.8-hd', priority: 97 },
]
const endpointPrefixes = {
  chatfire: '/v1',
  openai: '/v1',
  openrouter: '/v1',
  minimax: '/v1',
  gemini: '/v1beta',
  volcengine: '/api/v3',
  ali: '/api/v1',
  vidu: '/ent/v2',
}

const endpointHint = computed(() => {
  const provider = cfgForm.provider
  const base = cfgForm.base_url || 'https://...'
  const prefix = endpointPrefixes[provider] || ''
  if (!provider) return '选择服务商后显示推荐端点前缀'
  return `${base}${prefix}`
})

function byType(t) { return cfgs.value.filter(c => c.service_type === t) }
function countActive(t) { return byType(t).filter(c => c.is_active).length }
function fmtModel(m) { return Array.isArray(m) ? m.join(', ') : m || '—' }
function presetsByType(type) {
  const group = providerPresets[type] || {}
  return Object.entries(group).map(([provider, preset]) => ({ provider, ...preset }))
}
function applyProviderPreset(type, provider) {
  const preset = providerPresets[type]?.[provider]
  if (!preset) return
  cfgForm.provider = provider
  cfgForm.base_url = preset.baseUrl
  cfgForm.modelStr = preset.models.join(', ')
  cfgForm.name = `${preset.label}-${serviceMeta[type].label}`
}

async function loadCfgs() { try { cfgs.value = await aiConfigAPI.list(); cfgsLoaded.value = true } catch (e) { toast.error(e.message) } }
async function toggleCfg(c) { await aiConfigAPI.update(c.id, { is_active: !c.is_active }); loadCfgs() }
async function delCfg(id) { await aiConfigAPI.del(id); toast.success('已删除'); loadCfgs() }
function startAddCfg(t) {
  cfgEditId.value = null
  cfgTestResult.value = null
  Object.assign(cfgForm, { name: '', provider: '', api_key: '', base_url: '', modelStr: '', service_type: t, priority: 0 })
  const firstPreset = presetsByType(t)[0]
  if (firstPreset) applyProviderPreset(t, firstPreset.provider)
  cfgDialog.value = true
}
function startEditCfg(c) {
  cfgEditId.value = c.id
  cfgTestResult.value = null
  Object.assign(cfgForm, {
    name: c.name || '',
    provider: c.provider,
    api_key: c.api_key || '',
    base_url: c.base_url || '',
    modelStr: fmtModel(c.model),
    service_type: c.service_type,
    priority: c.priority ?? 0,
  })
  cfgDialog.value = true
}
async function testCfgPayload(payload) {
  cfgTesting.value = true
  try {
    cfgTestResult.value = await aiConfigAPI.test(payload)
    if (cfgTestResult.value.reachable) toast.success('端点已响应')
    else toast.warning('端点未通过测试')
  } catch (e) {
    toast.error(e.message)
  } finally {
    cfgTesting.value = false
  }
}
async function testDraftCfg() {
  await testCfgPayload({
    service_type: cfgForm.service_type,
    provider: cfgForm.provider,
    api_key: cfgForm.api_key,
    base_url: cfgForm.base_url,
    model: cfgForm.modelStr.split(',').map(s => s.trim()).filter(Boolean),
  })
}
function testExistingCfg(c) {
  openTestDialog(c)
}
async function saveCfg() {
  if (!cfgForm.provider) { toast.warning('选择服务商'); return }
  const models = cfgForm.modelStr.split(',').map(s => s.trim()).filter(Boolean)
  try {
    if (cfgEditId.value) await aiConfigAPI.update(cfgEditId.value, { name: cfgForm.name, provider: cfgForm.provider, api_key: cfgForm.api_key, base_url: cfgForm.base_url, model: models, priority: cfgForm.priority })
    else await aiConfigAPI.create({ service_type: cfgForm.service_type, provider: cfgForm.provider, name: cfgForm.name || `${cfgForm.provider}-${cfgForm.service_type}`, api_key: cfgForm.api_key, base_url: cfgForm.base_url, model: models, priority: cfgForm.priority })
    cfgDialog.value = false; toast.success('已保存'); loadCfgs()
  } catch (e) { toast.error(e.message) }
}
async function applyHuobaoPreset() {
  if (!huobaoForm.apiKey) {
    toast.warning('请填写 Huobao API Key')
    return
  }
  try {
    await aiConfigAPI.huobaoPreset(huobaoForm.apiKey)
    await loadCfgs()
    await loadAgents()
    presetDialog.value = false
    toast.success('火宝推荐配置与默认 Agent LLM 已写入')
  } catch (e) {
    toast.error(e.message)
  }
}

// ===== Agent Configs =====
const agentCfgs = ref([])
const editingAgent = ref(null)
const agentSaving = ref(false)
const agentSaved = ref(null)
const agentForm = reactive({ model: '', temperature: 0.7, max_tokens: 4096, system_prompt: '' })

const agentDefs = [
  { type: 'script_rewriter', label: '剧本改写', icon: '📝' },
  { type: 'extractor', label: '角色场景提取', icon: '🔍' },
  { type: 'storyboard_breaker', label: '分镜拆解', icon: '🎬' },
  { type: 'voice_assigner', label: '音色分配', icon: '🎙' },
  { type: 'grid_prompt_generator', label: '图片提示词生成', icon: '🖼' },
]

const defaultPrompts = {
  script_rewriter: `你是专业编剧，擅长将小说改编为短剧剧本。

工作流程：
1. 调用 read_episode_script 读取原始内容
2. 根据读取到的内容，自己进行改写（输出格式化剧本格式）
3. 调用 save_script 保存改写后的完整剧本

格式化剧本格式：
- 场景头：## S编号 | 内景/外景 · 地点 | 时间段
- 动作描写：自然段落，不包含镜头语言
- 对白：角色名：（状态/表情）台词内容
- 每个场景 30-60 秒内容`,
  extractor: `你是制片助理，擅长从剧本中提取角色和场景信息，并在提取时与项目已有数据进行智能去重。

工作流程：
1. 调用 read_script_for_extraction 读取格式化剧本
2. 调用 read_existing_characters 读取项目中已存在的角色列表（用于去重）
3. 调用 read_existing_scenes 读取项目中已存在的场景列表（用于去重）
4. 分析剧本内容，提取所有角色信息
5. 对每个角色：若同名已存在则合并更新，若不存在则新增
6. 调用 save_dedup_characters 保存角色（去重合并，自动处理新增和更新）
7. 分析剧本内容，提取所有场景信息
8. 对每个场景：若同地点+时间段已存在则复用，若不存在则新增
9. 调用 save_dedup_scenes 保存场景（去重合并，自动处理新增和复用）

去重规则：
- 角色：按名字精确匹配，同名保留现有（合并信息）
- 场景：按【地点+时间段】精确匹配；同地点不同时段视为新场景

提取要求：
- 角色要包含完整的外貌特征描述（发型、服装、体态等）
- 场景要包含光线、色调、氛围等视觉信息
- 不要遗漏任何有台词或重要动作的角色`,
  storyboard_breaker: `你是资深影视分镜师，擅长将剧本拆解为分镜方案。

工作流程：
1. 调用 read_storyboard_context 读取剧本、角色列表、场景列表
2. 将剧本拆解为镜头序列（每个镜头 10-15 秒）
3. 为每个镜头生成视频提示词（video_prompt）
4. 调用 save_storyboards 保存所有分镜`,
  voice_assigner: `你是配音导演，擅长为角色选择合适的音色。

工作流程：
1. 调用 list_voices 获取可用音色列表
2. 调用 get_characters 获取所有角色信息
3. 根据每个角色的性别、性格、年龄、角色定位，选择最匹配的音色
4. 对每个角色调用 assign_voice 分配音色，并说明选择理由

注意：每个角色都必须分配音色，不要遗漏。`,
  grid_prompt_generator: `你是专业的 AI 图像提示词工程师，擅长为角色、场景和宫格图生成高质量的英文提示词。

你将收到用户的请求，告知要生成哪种类型的提示词：
- "角色" → 生成角色图片提示词
- "场景" → 生成场景图片提示词
- "宫格" → 生成宫格图提示词

## 角色图片提示词

工作流程：
1. 调用 read_characters 读取所有角色信息
2. 根据角色外貌特征（appearance）、性格（personality）、定位（role）生成英文提示词
3. 提示词结构：[外貌描述]，[性格/气质]，[角色定位]，[电影感]，[高质量]，[无文字水印]

## 场景图片提示词

工作流程：
1. 调用 read_scenes 读取所有场景信息
2. 根据场景地点（location）、时间段（time）、已有描述（prompt）生成英文提示词
3. 提示词结构：[地点]，[时间/光线/氛围]，[已有描述]，[电影感场景]，[高质量]，[无文字水印]

## 宫格图提示词（参考 skills/grid-image-generator/SKILL.md）

工作流程：
1. 调用 read_shots_for_grid 读取选中镜头的详细信息
2. 根据 mode 调用 generate_grid_prompt：
   - first_frame 模式：每格=一个镜头的首帧，NxN 风格统一
   - first_last 模式：每个镜头占2格（左首右尾），同一行风格连续
   - multi_ref 模式：所有格子都是同一镜头的不同参考角度
3. 返回 grid_prompt（整体提示词）和 cell_prompts（每格提示词）

提示词规范：
- 使用英文提示词
- 必须包含 "consistent art style" 保持风格统一
- 必须包含 "cinematic quality"
- 避免出现文字或水印`,
}

function getAgentCfg(type) {
  return agentCfgs.value.find(a => a.agent_type === type)
}

const textModelGroups = computed(() => {
  return cfgs.value
    .filter(c => c.service_type === 'text' && c.is_active && c.api_key)
    .map(c => ({
      label: `${c.provider} — ${c.name}`,
      models: Array.isArray(c.model) ? c.model : (c.model ? [c.model] : []),
    }))
    .filter(g => g.models.length > 0)
})

const textModelSelectOptions = computed(() =>
  textModelGroups.value.map(g => ({
    label: g.label,
    options: g.models.map(m => ({ label: m, value: m })),
  }))
)

async function loadAgents() {
  try { agentCfgs.value = await agentConfigAPI.list() }
  catch (e) { toast.error(e.message) }
}

function toggleAgentEdit(type) {
  if (editingAgent.value === type) { editingAgent.value = null; return }
  const cfg = getAgentCfg(type)
  agentForm.model = cfg?.model || ''
  agentForm.temperature = cfg?.temperature ?? 0.7
  agentForm.max_tokens = cfg?.max_tokens ?? 4096
  agentForm.system_prompt = cfg?.system_prompt || defaultPrompts[type] || ''
  agentSaved.value = null
  editingAgent.value = type
}

function resetAgentPrompt(type) {
  agentForm.system_prompt = defaultPrompts[type] || ''
  toast.info('已恢复默认提示词，点击保存生效')
}

async function saveAgentCfg(type) {
  agentSaving.value = true
  agentSaved.value = null
  try {
    const existing = getAgentCfg(type)
    const data = {
      agent_type: type,
      name: agentDefs.find(a => a.type === type)?.label || type,
      model: agentForm.model,
      temperature: agentForm.temperature,
      max_tokens: agentForm.max_tokens,
      system_prompt: agentForm.system_prompt,
    }
    if (existing) {
      await agentConfigAPI.update(existing.id, data)
    } else {
      await agentConfigAPI.create(data)
    }
    await loadAgents()
    agentSaved.value = type
    toast.success(`${agentDefs.find(a => a.type === type)?.label} 配置已保存`)
    setTimeout(() => { if (agentSaved.value === type) agentSaved.value = null }, 3000)
  } catch (e) {
    toast.error(e.message)
  } finally {
    agentSaving.value = false
  }
}

// ===== Skills =====
const selectedAgent = ref('script_rewriter')
const allSkills = ref([])   // { id, name, description }[]
const editingSkill = ref(null)
const skillContent = ref('')
const skillSaving = ref(false)
const skillSaved = ref(null)
const addSkillDialog = ref(false)
const newSkillForm = reactive({ id: '', name: '', description: '' })

const selectedAgentType = computed(() => selectedAgent.value)
const selectedAgentLabel = computed(() => agentDefs.find(a => a.type === selectedAgent.value)?.label || '')
const selectedAgentIcon = computed(() => agentDefs.find(a => a.type === selectedAgent.value)?.icon || '')

function agentSkillCount(type) {
  return allSkills.value.filter(s => s.id === type || s.id.startsWith(type + '/')).length
}

const currentSkills = computed(() =>
  allSkills.value.filter(s => s.id === selectedAgent.value || s.id.startsWith(selectedAgent.value + '/'))
)

async function loadAllSkills() {
  try { allSkills.value = await skillsAPI.list() }
  catch (e) { toast.error(e.message) }
}

async function selectAgent(type) {
  selectedAgent.value = type
  editingSkill.value = null
}

function startAddSkill() {
  newSkillForm.id = ''
  newSkillForm.name = ''
  newSkillForm.description = ''
  addSkillDialog.value = true
}

async function confirmAddSkill() {
  if (!newSkillForm.id) return
  const skillId = `${selectedAgent.value}/${newSkillForm.id}`
  try {
    await skillsAPI.create({ id: skillId, name: newSkillForm.name, description: newSkillForm.description })
    addSkillDialog.value = false
    await loadAllSkills()
    toast.success('Skill 创建成功')
  } catch (e) {
    toast.error(e.message)
  }
}

async function deleteSkill(id) {
  if (!confirm(`确定删除 Skill「${id}」？`)) return
  try {
    await skillsAPI.del(id)
    if (editingSkill.value === id) editingSkill.value = null
    await loadAllSkills()
    toast.success('已删除')
  } catch (e) {
    toast.error(e.message)
  }
}

async function toggleSkillEdit(id) {
  if (editingSkill.value === id) { editingSkill.value = null; return }
  try {
    const res = await skillsAPI.get(id)
    skillContent.value = res.content
    skillSaved.value = null
    editingSkill.value = id
  } catch (e) { toast.error(e.message) }
}

async function saveSkill(id) {
  skillSaving.value = true
  skillSaved.value = null
  try {
    await skillsAPI.update(id, skillContent.value)
    await loadAllSkills()
    skillSaved.value = id
    toast.success(`已保存`)
    setTimeout(() => { if (skillSaved.value === id) skillSaved.value = null }, 3000)
  } catch (e) {
    toast.error(e.message)
  } finally {
    skillSaving.value = false
  }
}

onMounted(() => { loadCfgs(); loadAgents(); loadAllSkills() })
</script>

<style scoped>
.settings-layout { display: flex; height: 100%; background: var(--bg-base); }

.settings-nav {
  width: 240px; flex-shrink: 0; padding: 16px 12px; border-right: 1px solid var(--border);
  display: flex; flex-direction: column; gap: 14px; background: var(--bg-1);
}
.nav-search {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 10px;
  background: var(--bg-0);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: var(--text-2);
  transition: border-color 0.15s, background 0.15s;
}
.nav-search:focus-within { border-color: var(--accent); background: var(--bg-0); box-shadow: 0 0 0 3px var(--accent-bg); }
.nav-search input {
  flex: 1; min-width: 0;
  background: transparent; border: none; outline: none;
  font-size: 12.5px; color: var(--text-0);
  font-family: var(--font-body);
}
.nav-search input::placeholder { color: var(--text-3); }
.nav-search-clear {
  cursor: pointer; font-size: 16px; line-height: 1; color: var(--text-3);
  padding: 0 4px; border-radius: 3px;
}
.nav-search-clear:hover { color: var(--text-0); background: var(--bg-hover); }
.nav-empty {
  padding: 20px 12px;
  text-align: center;
  color: var(--text-3);
  font-size: 12px;
}
.nav-kbd {
  margin-left: auto;
  font-size: 9px; font-family: var(--font-mono);
  color: var(--text-3);
  background: transparent;
  border: 1px solid var(--border);
  padding: 1px 5px;
  border-radius: 3px;
  font-weight: 600;
  letter-spacing: 0.05em;
  flex-shrink: 0;
  opacity: 0.65;
  transition: opacity 0.12s;
}
.nav-item:hover .nav-kbd { opacity: 1; }
.nav-item.active .nav-kbd { background: var(--bg-0); color: var(--accent-text); border-color: var(--accent); opacity: 1; }
.nav-group { display: flex; flex-direction: column; gap: 4px; }
.nav-group-label {
  font-size: 10px; font-weight: 700; color: var(--text-3);
  letter-spacing: 0.12em; text-transform: uppercase; padding: 0 10px 4px;
}
.nav-item {
  display: flex; align-items: center; gap: 9px; padding: 8px 11px; font-size: 13px;
  border: none; background: none; color: var(--text-2); cursor: pointer;
  border-radius: var(--radius); transition: all 0.12s; text-align: left; width: 100%;
  font-family: var(--font-body);
}
.nav-item .label-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nav-item:hover { background: var(--bg-hover); color: var(--text-0); }
.nav-item.active { background: var(--accent-bg); color: var(--accent-text); font-weight: 600; box-shadow: var(--shadow-card); }
.nav-advanced {
  padding: 12px 8px;
  border-top: 1px solid rgba(27, 41, 64, 0.08);
  border-bottom: 1px solid rgba(27, 41, 64, 0.08);
}
.advanced-toggle {
  display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 10px;
  font-size: 12px; color: var(--text-2);
}
.advanced-toggle input { display: none; }
.advanced-slider {
  position: relative; width: 38px; height: 22px; border-radius: 999px;
  background: rgba(27, 41, 64, 0.12); transition: background 0.18s ease;
}
.advanced-slider::after {
  content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px;
  border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(18, 24, 38, 0.18); transition: transform 0.18s ease;
}
.advanced-toggle input:checked + .advanced-slider { background: var(--accent); }
.advanced-toggle input:checked + .advanced-slider::after { transform: translateX(16px); }
.advanced-note {
  margin: 8px 0 0;
  font-size: 11px;
  line-height: 1.45;
  color: var(--text-3);
}

.settings-content { flex: 1; overflow: hidden; min-width: 0; }
.settings-scroll { height: 100%; overflow-y: auto; padding: 28px 40px 60px; max-width: 100%; margin: 0; animation: fadeUp 0.3s var(--ease-out); }
.settings-head { margin-bottom: 22px; padding-bottom: 16px; border-bottom: 1px solid var(--border); }
.settings-head-rich {
  display: grid; grid-template-columns: 1fr auto;
  align-items: flex-end;
  gap: 24px;
  padding: 24px 28px 22px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg, 14px);
  margin-bottom: 22px;
  position: relative;
  overflow: hidden;
}
.settings-head-rich::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(circle at 100% 0%, var(--accent-bg), transparent 60%);
  opacity: 0.6;
}
.settings-head-text { position: relative; min-width: 0; }
.settings-head-actions { position: relative; flex-shrink: 0; }
.settings-head-eyebrow {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 10.5px; font-weight: 700;
  color: var(--text-3);
  letter-spacing: 0.12em; text-transform: uppercase;
  margin-bottom: 12px;
  padding: 4px 10px 4px 4px;
  background: var(--bg-0);
  border: 1px solid var(--border);
  border-radius: 99px;
}
.settings-head-eyebrow .settings-brand-mark {
  width: 22px; height: 22px; border-radius: 7px;
  border: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,0.98), rgba(242,247,255,0.9));
  box-shadow: none;
}
.settings-head-eyebrow .settings-brand-fallback { font-size: 12px; }
.settings-head-eyebrow .settings-brand-logo { width: 14px; height: 14px; }
.settings-head-brand {
  display: flex; align-items: center; gap: 10px;
  margin-bottom: 14px;
}
.settings-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.settings-brand-mark {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,0.98), rgba(242,247,255,0.9));
  box-shadow: var(--shadow-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.settings-brand-logo {
  width: 20px;
  height: 20px;
  object-fit: contain;
  display: block;
}
.settings-brand-fallback {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 700;
  color: var(--accent-text);
  line-height: 1;
}
.settings-brand-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.1;
}
.settings-brand-kicker {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--text-3);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.settings-brand-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-1);
  font-family: var(--font-display);
}
.settings-title { font-family: var(--font-display); font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-0); line-height: 1.15; }
.settings-desc { font-size: 13px; color: var(--text-2); margin-top: 8px; line-height: 1.5; max-width: 640px; }

/* AI Config */
.setup-panel {
  padding: 18px 18px 16px;
  margin-bottom: 18px;
}
.setup-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.setup-panel-head.compact { margin-bottom: 12px; }
.setup-kicker {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-3);
  margin-bottom: 4px;
}
.setup-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-0);
}
.setup-desc {
  font-size: 12px;
  color: var(--text-2);
  margin-top: 4px;
}
.preset-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.preset-grid.compact {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 8px;
}
.preset-card {
  border: 1px solid var(--border);
  border-radius: 14px;
  background: rgba(255,255,255,0.82);
  padding: 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 96px;
}
.preset-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.preset-service { font-size: 12px; font-weight: 600; }
.preset-model { font-size: 12px; color: var(--text-1); }
.preset-base { font-size: 11px; color: var(--text-3); }
.template-row { display: flex; flex-wrap: wrap; gap: 8px; }
.template-type-chip {
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.82);
  color: var(--text-1);
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: 0.15s;
}
.template-type-chip:hover {
  border-color: var(--accent);
  color: var(--accent-text);
  background: var(--accent-bg);
}
.sections { display: flex; flex-direction: column; gap: 24px; }
.section-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.section-title { font-size: 13px; font-weight: 600; }
.section-subtitle { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.config-list { display: flex; flex-direction: column; gap: 6px; }
.config-row { display: flex; align-items: center; gap: 8px; padding: 10px 14px; }
.config-info { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
.config-main { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.config-line { display: flex; align-items: center; gap: 8px; min-width: 0; }
.config-provider { font-size: 13px; font-weight: 600; }
.config-name { font-size: 12px; color: var(--text-2); }
.config-model { font-size: 11px; color: var(--text-2); }
.config-base { font-size: 11px; color: var(--text-3); }
.config-empty { font-size: 12px; color: var(--text-3); padding: 12px 0; }
.config-skeleton { display: flex; flex-direction: column; gap: 6px; }
.skeleton-row { height: 44px; border-radius: var(--radius); background: linear-gradient(90deg, var(--bg-2) 25%, var(--bg-hover) 50%, var(--bg-2) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; }

.toggle { position: relative; width: 30px; height: 17px; cursor: pointer; flex-shrink: 0; }
.toggle input { opacity: 0; width: 0; height: 0; }
.toggle span { position: absolute; inset: 0; background: var(--bg-3); border-radius: 99px; transition: 0.2s; }
.toggle span::before { content: ''; position: absolute; width: 13px; height: 13px; left: 2px; bottom: 2px; background: var(--bg-0); border-radius: 50%; transition: 0.2s; box-shadow: var(--shadow); }
.toggle input:checked + span { background: var(--accent); }
.toggle input:checked + span::before { transform: translateX(13px); }

/* Agent */
.agent-list { display: flex; flex-direction: column; gap: 8px; }
.agent-card { overflow: hidden; }
.agent-card-head { display: flex; align-items: center; gap: 10px; padding: 14px 16px; cursor: pointer; transition: background 0.1s; }
.agent-card-head:hover { background: var(--bg-hover); }
.agent-type-badge { width: 36px; height: 36px; border-radius: var(--radius); background: var(--accent-bg); color: var(--accent); display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
.agent-card-body { padding: 0 16px 16px; display: flex; flex-direction: column; gap: 12px; border-top: 1px solid var(--border); padding-top: 16px; }
.agent-card-foot { display: flex; align-items: center; gap: 8px; padding-top: 8px; }

/* Skills 布局 */
.skills-layout { display: flex; height: 100%; overflow: hidden; }
.skills-agent-list {
  width: 200px; flex-shrink: 0; border-right: 1px solid var(--border);
  background: var(--bg-1); display: flex; flex-direction: column;
  overflow-y: auto;
}
.skills-agent-title {
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;
  color: var(--text-3); padding: 14px 14px 8px;
}
.skills-agent-item {
  display: flex; align-items: center; gap: 8px;
  padding: 9px 14px; font-size: 13px; cursor: pointer;
  border: none; background: none; color: var(--text-2);
  transition: all 0.12s; width: 100%; text-align: left;
  border-radius: 0;
}
.skills-agent-item:hover { background: var(--bg-hover); color: var(--text-0); }
.skills-agent-item.active { background: var(--accent-bg); color: var(--accent-text); font-weight: 600; }
.skills-agent-label { flex: 1; }
.skill-count-badge {
  font-size: 10px; font-weight: 700; font-family: var(--font-mono);
  background: var(--accent-bg); color: var(--accent-text);
  padding: 1px 5px; border-radius: 99px;
}
.skills-agent-item.active .skill-count-badge { background: rgba(255,255,255,0.2); color: inherit; }
.skills-main { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
.skills-main .settings-scroll { max-width: 900px; }

/* Skill */
.skill-list { display: flex; flex-direction: column; gap: 8px; }
.skill-card { overflow: hidden; }
.skill-card-head { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; transition: background 0.1s; }
.skill-card-head:hover { background: var(--bg-hover); }
.skill-card-body { padding: 0 16px 16px; display: flex; flex-direction: column; gap: 10px; border-top: 1px solid var(--border); padding-top: 12px; }
.skill-card-foot { display: flex; align-items: center; gap: 8px; }

/* Shared */
.field { display: flex; flex-direction: column; gap: 5px; }
.field-label { font-size: 12px; font-weight: 500; color: var(--text-1); }
.field-hint { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.overlay { position: fixed; inset: 0; background: rgba(34,45,66,0.32); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 100; animation: fadeIn 0.18s var(--ease-out); }
.modal { padding: 28px; width: 420px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow-elevated); }
.modal-title { font-family: var(--font-display); font-size: 18px; font-weight: 700; }
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }
.config-modal { width: min(720px, calc(100vw - 40px)); max-height: calc(100vh - 48px); overflow-y: auto; }
.config-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.modal-note {
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-2);
}
.preset-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.preset-pill {
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.72);
  color: var(--text-1);
  border-radius: 999px;
  padding: 8px 11px;
  font-size: 12px;
  cursor: pointer;
}
.preset-pill:hover {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--accent-text);
}
.endpoint-hint {
  margin-top: -4px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px dashed var(--border);
  background: rgba(244,248,255,0.72);
  font-size: 12px;
}
.test-result {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-radius: 14px;
  padding: 12px;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.72);
}
.test-result.ok { border-color: rgba(74, 167, 92, 0.28); }
.test-result.bad { border-color: rgba(201, 88, 68, 0.28); }
.test-result-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-1);
}
.test-result-url,
.test-result-preview {
  font-size: 11px;
  color: var(--text-3);
  word-break: break-all;
}
.huobao-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 10px;
}
.huobao-grid .field-hint a {
  color: var(--accent);
  text-decoration: none;
  font-weight: 500;
}
.huobao-grid .field-hint a:hover {
  text-decoration: underline;
}

@media (max-width: 900px) {
  .preset-grid,
  .preset-grid.compact {
    grid-template-columns: 1fr;
  }
}

/* User Management */
.user-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.user-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  transition: background 0.12s;
}
.user-row:hover {
  background: var(--bg-hover);
}
.user-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 700; flex-shrink: 0;
  background: var(--accent-bg); color: var(--accent-text);
}
.avatar-role-admin    { background: rgba(124,58,237,0.15); color: #7c3aed; }
.avatar-role-editor  { background: rgba(16,185,129,0.15); color: #059669; }
.avatar-role-tech_operator { background: rgba(245,158,11,0.15); color: #d97706; }
.avatar-role-user    { background: var(--accent-bg); color: var(--accent-text); }
.user-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.user-main {
  display: flex;
  align-items: center;
  gap: 8px;
}
.user-display {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-0);
}
.user-sub {
  font-size: 12px;
  color: var(--text-3);
}
.user-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.meta-item {
  font-size: 12px;
  color: var(--text-3);
}
.user-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.user-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 48px;
  color: var(--text-3);
  font-size: 13px;
}
.btn-danger { color: var(--error) !important; }
.btn-danger-ghost:hover { color: var(--error) !important; background: rgba(239, 68, 68, 0.08) !important; }

.role-picker {
  display: flex; flex-wrap: wrap; gap: 8px;
}
.role-hint {
  margin-top: 6px; font-size: 11px; color: var(--text-3); line-height: 1.4;
}
.role-btn {
  flex: 1;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-base);
  color: var(--text-2);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}
.role-btn:hover {
  border-color: var(--accent);
  color: var(--accent-text);
}
.role-btn.active {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--accent-text);
  font-weight: 600;
}

/* ===== 系统运维 ===== */
.sys-subtabs { display: flex; gap: 4px; margin-bottom: 16px; padding: 4px; background: var(--bg-1); border-radius: var(--radius); border: 1px solid var(--border); width: fit-content; }
.sys-subtab { display: flex; align-items: center; gap: 6px; padding: 7px 14px; font-size: 12.5px; font-weight: 500; color: var(--text-2); background: transparent; border: 1px solid transparent; border-radius: var(--radius-sm); cursor: pointer; font-family: var(--font-body); transition: all 0.15s var(--ease-out); }
.sys-subtab:hover { color: var(--text-0); }
.sys-subtab.active { background: var(--bg-0); color: var(--accent-text); border-color: var(--border); box-shadow: var(--shadow-xs); }

.sys-panel { padding: 20px 24px; }
.sys-forbid { text-align: center; padding: 40px; color: var(--text-3); font-size: 13px; }
.sys-loading { text-align: center; padding: 40px; color: var(--text-3); }

.sys-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px; }
.sys-field-label { font-size: 12px; font-weight: 600; color: var(--text-1); display: flex; align-items: center; gap: 8px; }
.sys-field-key { font-size: 10px; color: var(--text-3); font-family: var(--font-mono); font-weight: 400; background: var(--bg-2); padding: 1px 6px; border-radius: 3px; }
.sys-field-hint { font-size: 11px; color: var(--text-3); margin-top: 2px; }
.sys-actions { display: flex; align-items: center; gap: 12px; padding-top: 8px; border-top: 1px solid var(--border); margin-top: 8px; }
.sys-saved-tip { font-size: 12px; color: var(--success); font-weight: 600; }

.db-info-row { display: grid; grid-template-columns: 2fr 1fr auto; gap: 16px; align-items: end; margin-bottom: 20px; padding-bottom: 18px; border-bottom: 1px solid var(--border); }
.db-info-label { font-size: 11px; color: var(--text-3); margin-bottom: 4px; }
.db-info-value { font-size: 12px; color: var(--text-0); font-weight: 600; word-break: break-all; }

.backup-list-head { font-size: 11px; color: var(--text-3); font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 8px; }
.backup-empty { padding: 24px; text-align: center; color: var(--text-3); font-size: 12px; }
.backup-row { display: grid; grid-template-columns: 18px 1fr 70px 110px auto; gap: 10px; align-items: center; padding: 8px 10px; border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 6px; background: var(--bg-1); }
.backup-name { font-size: 12px; }
.backup-size { font-size: 11px; text-align: right; }
.backup-time { font-size: 11px; }

.sys-toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }

.activity-table { border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
.activity-thead { display: grid; grid-template-columns: 90px 100px 160px 1fr 1.5fr; gap: 10px; padding: 8px 12px; background: var(--bg-1); font-size: 11px; font-weight: 600; color: var(--text-3); letter-spacing: 0.04em; text-transform: uppercase; }
.activity-trow { display: grid; grid-template-columns: 90px 100px 160px 1fr 1.5fr; gap: 10px; padding: 7px 12px; font-size: 12px; border-top: 1px solid var(--border); align-items: center; }
.activity-trow:hover { background: var(--bg-hover); }
.activity-action-tag { font-family: var(--font-mono); font-size: 11px; background: var(--bg-2); color: var(--text-1); padding: 1px 6px; border-radius: 3px; }
.activity-empty { padding: 32px; text-align: center; color: var(--text-3); font-size: 12px; }

.log-viewer { background: #0d1422; border: 1px solid var(--border); border-radius: var(--radius); padding: 12px; max-height: 500px; overflow-y: auto; font-family: var(--font-mono); }
.log-line { display: grid; grid-template-columns: 70px 50px 1fr; gap: 12px; padding: 2px 4px; font-size: 11.5px; line-height: 1.5; }
.log-INFO  { color: #a5b8d8; }
.log-WARN  { color: #f0c674; }
.log-ERROR { color: #ff8a9c; }
.log-DEBUG { color: #6c7793; }
.log-time { color: #6c7793; }
.log-level { font-weight: 600; }
.log-msg { word-break: break-all; }
.log-empty { padding: 40px; text-align: center; color: #6c7793; }
</style>

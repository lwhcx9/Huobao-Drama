/**
 * 用户认证状态管理
 * 使用 useState 确保 SSR 友好 + 全局共享
 */
const TOKEN_KEY = 'hb_token'

export type UserRole = 'admin' | 'editor' | 'tech_operator' | 'user'

export interface AuthUser {
  id: number
  username: string
  displayName: string | null
  role: UserRole
  isActive?: boolean
  lastLoginAt?: string
  createdAt?: string
}

// 角色权限矩阵 — 定义每个角色可访问的功能模块
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  // 制片人 / 项目负责人 — 全部权限
  admin: ['*'],
  // 技术运营 — AI 配置、Agent、Skills、系统运维（但不管理用户）
  tech_operator: [
    'ai_config', 'agent_config', 'skills',
    'system', 'profile',
    'users_view',   // 可看用户列表（只读）
  ],
  // 内容编辑 / 编剧 — 制作流程核心功能（不能碰 AI 配置和系统）
  editor: [
    'dramas', 'episodes', 'script', 'storyboard',
    'profile',
  ],
  // 普通用户 — 最基础权限
  user: [
    'dramas', 'episodes', 'profile',
  ],
}

export function hasPermission(role: UserRole, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? []
  return perms.includes('*') || perms.includes(permission)
}

export function isRoleAdmin(role: UserRole | undefined): boolean {
  return role === 'admin'
}

export const useAuth = () => {
  const user = useState<AuthUser | null>('auth.user', () => null)
  const token = useState<string | null>('auth.token', () => null)
  const initialized = useState<boolean>('auth.initialized', () => false)

  const isLoggedIn = computed(() => !!user.value && !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isTechOperator = computed(() => user.value?.role === 'tech_operator')
  const isEditor = computed(() => user.value?.role === 'editor')
  const userRole = computed(() => user.value?.role ?? 'user')

  /** 检查当前用户是否有指定权限 */
  function can(permission: string): boolean {
    if (!user.value) return false
    return hasPermission(user.value.role, permission)
  }

  /** 初始化：从 localStorage 恢复 token 并验证 */
  async function init() {
    if (import.meta.server) return
    if (initialized.value) return

    const savedToken = localStorage.getItem(TOKEN_KEY)
    if (!savedToken) {
      initialized.value = true
      return
    }

    token.value = savedToken
    try {
      const res = await $fetch<{ data: AuthUser }>('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` },
      })
      user.value = res.data
    } catch {
      // token 无效，清除
      localStorage.removeItem(TOKEN_KEY)
      token.value = null
      user.value = null
    } finally {
      initialized.value = true
    }
  }

  /** 登录 */
  async function login(username: string, password: string) {
    const res = await $fetch<{ data: { token: string; user: AuthUser } }>('/api/v1/auth/login', {
      method: 'POST',
      body: { username, password },
    })
    token.value = res.data.token
    user.value = res.data.user
    if (import.meta.client) {
      localStorage.setItem(TOKEN_KEY, res.data.token)
    }
    return res.data
  }

  /** 退出登录 */
  async function logout() {
    try {
      await $fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.value}` },
      })
    } catch {
      // ignore
    }
    token.value = null
    user.value = null
    if (import.meta.client) {
      localStorage.removeItem(TOKEN_KEY)
    }
    await navigateTo('/login')
  }

  /** 获取当前 token（用于 API 请求） */
  function getToken() {
    if (import.meta.server) return null
    return localStorage.getItem(TOKEN_KEY)
  }

  /** 更新当前用户信息（用于改密/改资料后刷新） */
  async function refreshMe() {
    if (!token.value) return
    try {
      const res = await $fetch<{ data: AuthUser }>('/api/v1/auth/me', {
        headers: { Authorization: `Bearer ${token.value}` },
      })
      user.value = res.data
    } catch {}
  }

  return {
    user: readonly(user),
    token: readonly(token),
    isLoggedIn,
    isAdmin,
    isTechOperator,
    isEditor,
    userRole,
    can,
    initialized: readonly(initialized),
    init,
    login,
    logout,
    getToken,
    refreshMe,
  }
}

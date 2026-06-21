/**
 * 全局鉴权守卫
 * - 启动时调用 useAuth.init() 从 localStorage 恢复 token
 * - 未登录访问受保护页面 -> /login
 * - 已登录访问 /login    -> /
 */
const PUBLIC_ROUTES = new Set(['/login'])

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const { isLoggedIn, init, initialized } = useAuth()
  if (!initialized.value) {
    await init()
  }

  const isPublic = PUBLIC_ROUTES.has(to.path)
  if (!isLoggedIn.value && !isPublic) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (isLoggedIn.value && isPublic) {
    return navigateTo('/')
  }
})

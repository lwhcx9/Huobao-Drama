/**
 * 主题切换：light / dark
 * - 通过 data-theme 切换 :root 变量
 * - 持久化到 localStorage
 */
export type Theme = 'light' | 'dark'
const KEY = 'hb_theme'

export const useTheme = () => {
  const theme = useState<Theme>('app.theme', () => 'light')

  function apply(t: Theme) {
    if (import.meta.client) {
      document.documentElement.setAttribute('data-theme', t)
    }
  }

  function init() {
    if (import.meta.server) return
    const saved = (localStorage.getItem(KEY) as Theme | null)
    const t: Theme = saved === 'dark' || saved === 'light' ? saved : 'light'
    theme.value = t
    apply(t)
  }

  function toggle() {
    const next: Theme = theme.value === 'light' ? 'dark' : 'light'
    theme.value = next
    localStorage.setItem(KEY, next)
    apply(next)
  }

  function set(t: Theme) {
    theme.value = t
    localStorage.setItem(KEY, t)
    apply(t)
  }

  return { theme, init, toggle, set }
}

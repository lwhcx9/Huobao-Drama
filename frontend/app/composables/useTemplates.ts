/**
 * 短剧模板列表
 */
export interface DramaTemplate {
  id: number
  code: string
  name: string
  icon?: string
  description?: string
  genre?: string
  style: string
  suggested_episodes: number
  script_prompt?: string
  tags: string[]
}

export const useTemplates = () => {
  const templates = useState<DramaTemplate[]>('templates.list', () => [])
  const loaded = useState<boolean>('templates.loaded', () => false)
  const loading = useState<boolean>('templates.loading', () => false)

  async function load(force = false) {
    if (loaded.value && !force) return
    loading.value = true
    try {
      const res = await $fetch<{ data: DramaTemplate[] }>('/api/v1/drama-templates')
      templates.value = res.data || []
      loaded.value = true
    } catch {
      templates.value = []
    } finally {
      loading.value = false
    }
  }

  return { templates, loaded, loading, load }
}

<template>
  <div class="project-card card" @click="$emit('continue')">
    <!-- Thumbnail -->
    <div class="card-thumb">
      <img v-if="thumb" :src="thumb" :alt="drama.title" @error="thumb = ''" />
      <div v-else class="card-thumb-placeholder">
        <FilmIcon :size="28" />
      </div>
      <span class="card-thumb-badge">
        <span class="film-dot"></span>
        {{ drama.episodes?.length || 0 }} 集
      </span>
      <div class="card-thumb-status">
        <StatusBadge :status="status" />
      </div>
    </div>

    <div class="card-body">
      <h3 class="project-title">{{ drama.title }}</h3>
      <div class="project-meta">
        <span v-if="drama.style" class="style-tag">{{ drama.style }}</span>
        <span class="meta-item">
          <Users :size="11" /> {{ drama.characters?.length || 0 }}
        </span>
        <span class="meta-item">
          <MapPin :size="11" /> {{ drama.scenes?.length || 0 }}
        </span>
        <span class="meta-item">
          <Clock :size="11" /> {{ fmtDate(drama.updated_at || drama.updatedAt) }}
        </span>
      </div>

      <ProgressSegments :drama="drama" class="card-progress" />
    </div>

    <div class="card-foot">
      <button class="btn btn-sm btn-primary" @click.stop="$emit('continue')">
        <Play :size="11" /> 继续制作
      </button>
      <button class="btn btn-ghost btn-sm btn-icon" @click.stop="$emit('delete')" title="删除">
        <Trash2 :size="12" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Film as FilmIcon, Users, MapPin, Clock, Play, Trash2 } from 'lucide-vue-next'

const props = defineProps({ drama: { type: Object, required: true } })
defineEmits(['continue', 'delete'])

const thumb = computed(() => {
  // 优先取 drama.thumbnail；其次从 scenes/characters/storyboards 中找
  if (props.drama.thumbnail) return props.drama.thumbnail
  // 取首张角色图
  const ch = props.drama.characters?.find((c: any) => c.image_url || c.imageUrl)
  if (ch) return ch.image_url || ch.imageUrl
  // 取首张场景图
  const sc = props.drama.scenes?.find((s: any) => s.image_url || s.imageUrl)
  if (sc) return sc.image_url || sc.imageUrl
  return ''
})

const status = computed(() => {
  // 简单状态推导：有 merged/合成完成 → completed；有任何进行中 → producing；否则 draft
  const sbs = props.drama.storyboards || []
  if (sbs.length && sbs.every((s: any) => s.composed_video_url || s.composedVideoUrl)) return 'completed'
  const scriptDone = (props.drama.episodes || []).some((e: any) => e.script_content || e.scriptContent)
  const hasAsset = (props.drama.characters || []).some((c: any) => c.image_url || c.imageUrl)
    || (props.drama.scenes || []).some((s: any) => s.image_url || s.imageUrl)
  if (scriptDone || hasAsset) return 'producing'
  return props.drama.status || 'draft'
})

function fmtDate(s: string) {
  if (!s) return ''
  const d = new Date(s)
  const diff = Date.now() - d.getTime()
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.project-card {
  padding: 0;
  cursor: pointer;
  display: flex; flex-direction: column;
  overflow: hidden;
  transition: all 0.22s var(--ease-out);
  animation: fadeUp 0.4s var(--ease-out) both;
}
.project-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: var(--accent); }

.card-thumb {
  position: relative;
  aspect-ratio: 16 / 10;
  background: linear-gradient(135deg, var(--bg-2) 0%, var(--bg-3) 100%);
  display: flex; align-items: center; justify-content: center;
  overflow: hidden;
}
.card-thumb img { width: 100%; height: 100%; object-fit: cover; }
.card-thumb-placeholder { color: var(--text-3); opacity: 0.4; }
.card-thumb-badge {
  position: absolute; top: 8px; left: 8px;
  display: flex; align-items: center; gap: 4px;
  padding: 3px 8px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 10.5px; font-weight: 600;
  border-radius: 99px;
}
.film-dot { width: 5px; height: 5px; background: var(--accent); border-radius: 50%; }
.card-thumb-status { position: absolute; top: 8px; right: 8px; }

.card-body { padding: 14px 16px 12px; flex: 1; display: flex; flex-direction: column; gap: 8px; }
.project-title {
  font-family: var(--font-display);
  font-size: 15px; font-weight: 600;
  color: var(--text-0);
  line-height: 1.3;
  overflow: hidden; text-overflow: ellipsis;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.project-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.style-tag {
  font-size: 10.5px; font-weight: 500;
  padding: 1px 7px;
  background: var(--accent-bg);
  color: var(--accent-text);
  border-radius: 99px;
}
.meta-item { display: flex; align-items: center; gap: 3px; font-size: 11px; color: var(--text-3); }
.card-progress { margin-top: 4px; }

.card-foot {
  display: flex; align-items: center; gap: 6px;
  padding: 10px 16px 12px;
  border-top: 1px solid var(--border);
}
.card-foot .btn-primary { flex: 1; }
</style>

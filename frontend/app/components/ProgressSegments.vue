<template>
  <div class="progress-segments">
    <div v-for="seg in segments" :key="seg.key" class="seg" :title="`${seg.label}: ${seg.value}%`">
      <div class="seg-icon" :class="{ done: seg.value >= 100, active: seg.value > 0 && seg.value < 100 }">
        <component :is="seg.icon" :size="10" />
      </div>
      <div class="seg-bar">
        <div class="seg-fill" :style="{ width: seg.value + '%' }"></div>
      </div>
      <span class="seg-label">{{ seg.label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { FileText, Users, Map, Image, Mic, Film } from 'lucide-vue-next'

const props = defineProps({
  drama: { type: Object, required: true },
})

const segments = computed(() => {
  const eps = props.drama?.episodes || []
  const totalEps = Math.max(eps.length, 1)

  // 1. 剧本: 有 episodes 含 script_content
  const scriptDone = eps.filter((e: any) => e.script_content || e.scriptContent).length
  const scriptPct = Math.round((scriptDone / totalEps) * 100)

  // 2. 角色
  const chars = props.drama?.characters || []
  const charsWithImg = chars.filter((c: any) => c.image_url || c.imageUrl).length
  const charsPct = chars.length ? Math.round((charsWithImg / chars.length) * 100) : 0

  // 3. 场景
  const scns = props.drama?.scenes || []
  const scnsWithImg = scns.filter((s: any) => s.image_url || s.imageUrl).length
  const scnsPct = scns.length ? Math.round((scnsWithImg / scns.length) * 100) : 0

  // 4. 分镜: 算上 props.episodes[*].storyboards（不在 drama 直接挂）
  // 这里使用 drama.storyboards_count 如果后端返回，否则用 eps 里任意 storyboard 数据
  const storyboards = props.drama?.storyboards || []
  // 简化：如果没有任何 storyboard 数据但脚本完成 100%，也按 50% 给分镜
  let sbsPct = 0
  if (storyboards.length) {
    const done = storyboards.filter((s: any) => s.composed_image || s.composedImage).length
    sbsPct = Math.round((done / storyboards.length) * 100)
  } else if (scriptPct > 0) {
    sbsPct = Math.min(scriptPct, 50)
  }

  // 5. 配音 - storyboards 中有 tts_audio_url 的
  let ttsPct = 0
  if (storyboards.length) {
    const ttsDone = storyboards.filter((s: any) => s.tts_audio_url || s.ttsAudioUrl).length
    ttsPct = Math.round((ttsDone / storyboards.length) * 100)
  } else if (scriptPct > 0) {
    ttsPct = Math.min(scriptPct, 30)
  }

  // 6. 合成 - 视频 URL
  let mergePct = 0
  if (storyboards.length) {
    const m = storyboards.filter((s: any) => s.composed_video_url || s.composedVideoUrl).length
    mergePct = Math.round((m / storyboards.length) * 100)
  } else if (scriptPct > 0) {
    mergePct = Math.min(scriptPct, 20)
  }

  return [
    { key: 'script', label: '剧本', value: scriptPct, icon: FileText },
    { key: 'char',   label: '角色', value: charsPct,  icon: Users },
    { key: 'scene',  label: '场景', value: scnsPct,  icon: Map },
    { key: 'sb',     label: '分镜', value: sbsPct,   icon: Image },
    { key: 'tts',    label: '配音', value: ttsPct,   icon: Mic },
    { key: 'merge',  label: '合成', value: mergePct, icon: Film },
  ]
})
</script>

<style scoped>
.progress-segments {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}
.seg { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; }
.seg-icon {
  width: 16px; height: 16px; border-radius: 50%;
  background: var(--bg-2); color: var(--text-3);
  display: flex; align-items: center; justify-content: center;
  border: 1px solid var(--border);
  flex-shrink: 0;
  transition: all 0.2s;
}
.seg-icon.done { background: var(--success); color: #fff; border-color: var(--success); }
.seg-icon.active { background: var(--accent-bg); color: var(--accent-text); border-color: var(--accent); }
.seg-bar { width: 100%; height: 2px; background: var(--bg-3); border-radius: 99px; overflow: hidden; }
.seg-fill { height: 100%; background: var(--accent-gradient); border-radius: 99px; transition: width 0.4s var(--ease-out); }
.seg-label { font-size: 9px; color: var(--text-3); font-weight: 500; }
</style>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster position="top-right" :duration="3000" />
  <TaskQueueWidget />
  <CommandPalette />
</template>

<script setup lang="ts">
import { Toaster } from 'vue-sonner'

if (import.meta.client) {
  const { init } = useAuth()
  const { init: initTheme } = useTheme()
  const { start: startTasks } = useTasks()
  initTheme()
  init()
  startTasks()
}
</script>

<style>
@import url('./assets/studio.css');
</style>

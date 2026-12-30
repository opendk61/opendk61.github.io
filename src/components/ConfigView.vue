<script lang="ts" setup>
import type {Settings} from '../lib/settings'
import type {KeyPress} from '../lib/velocity'
import LightSettings from './LightSettings.vue'
import VelocityEditor from './VelocityEditor.vue'

defineProps<{ settings: Settings | null; lastKey: KeyPress | null }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()
</script>

<template>
  <main>
    <VelocityEditor :last-key="lastKey" :settings="settings" @change="emit('change', $event)"/>
    <LightSettings :settings="settings" @change="emit('change', $event)"/>
  </main>
</template>

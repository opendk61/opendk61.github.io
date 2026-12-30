<script lang="ts" setup>
import {PRESETS} from '../lib/presets'

defineProps<{ preset: number | null }>()
const emit = defineEmits<{ select: [preset: number]; export: []; import: [] }>()
</script>

<template>
  <div class="preset-bar">
    <div aria-label="Preset" class="presets" role="group"
         title="On the DK61: hold SHIFT and press one of the four percussion buttons">
      <span aria-hidden="true">Preset</span>
      <button v-for="n in PRESETS" :key="n" :class="`preset-${n}`" :aria-label="`Preset ${n}`" :aria-pressed="preset === n"
              :disabled="preset === null" type="button" @click="preset !== n && emit('select', n)">{{ n }}</button>
    </div>
    <button :disabled="preset === null" aria-haspopup="dialog" title="Saves one or all presets as a file" type="button"
            @click="emit('export')">Export</button>
    <button :disabled="preset === null" aria-haspopup="dialog" title="Overwrites one or all presets with a file"
            type="button" @click="emit('import')">Import</button>
  </div>
</template>

<script lang="ts" setup>
import {computed, ref, watch} from 'vue'
import type {Assignment} from '../lib/assignments'
import {type Preset, PRESETS, readPreset, writePreset} from '../lib/presets'
import type {Settings} from '../lib/settings'

const props = defineProps<{ preset: number | null; settings: Settings | null; assignments: Assignment[] | null }>()
const emit = defineEmits<{ select: [preset: number]; load: [preset: Preset] }>()

const ready = computed(() => props.preset !== null && props.settings !== null && props.assignments !== null)
const picker = ref<HTMLInputElement | null>(null)
const result = ref<{ text: string; failed: boolean } | null>(null)
watch(() => props.preset, () => (result.value = null))

function save() {
  const url = URL.createObjectURL(new Blob([writePreset(props.settings!, props.assignments!)], {type: 'application/json'}))
  const link = document.createElement('a')
  link.href = url
  link.download = `dk61-preset-${props.preset}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function open(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const preset = readPreset(await file.text())
  input.value = '' // so that the same file can be chosen again
  if (preset && ready.value) emit('load', preset)
  result.value = preset
      ? {text: `Imported into Preset ${props.preset}.`, failed: false}
      : {text: 'This file is not a DK61 preset.', failed: true}
}
</script>

<template>
  <div class="preset-bar">
    <span v-if="result" :class="{ failed: result.failed }" class="result" role="status">{{ result.text }}</span>
    <div aria-label="Preset" class="presets" role="group"
         title="On the DK61: hold SHIFT and press one of the four percussion buttons">
      <span aria-hidden="true">Preset</span>
      <button v-for="n in PRESETS" :key="n" :class="`preset-${n}`" :aria-label="`Preset ${n}`" :aria-pressed="preset === n"
              :disabled="preset === null" type="button" @click="preset !== n && emit('select', n)">{{ n }}</button>
    </div>
    <button :disabled="!ready" title="Saves this preset as a file" type="button" @click="save">Export</button>
    <button :disabled="!ready" title="Replaces this preset with a file" type="button" @click="picker?.click()">Import</button>
    <input ref="picker" accept=".json,application/json" hidden type="file" @change="open"/>
  </div>
</template>

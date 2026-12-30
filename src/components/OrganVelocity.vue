<script lang="ts" setup>
import type {Settings} from '../lib/settings'
import {usePending} from '../lib/usePending'

const props = defineProps<{ name: 'organVelocity' | 'lowerOrganVelocity'; settings: Settings | null; disabled?: boolean }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()

const {values, change} = usePending(
    () => props.settings,
    {organVelocity: 127, lowerOrganVelocity: 127},
    (changes) => emit('change', changes),
)
</script>

<template>
  <label class="organ-velocity">
    <span class="slider"><span :class="{ changed: values[name] !== 127 }">Velocity</span><span class="num">{{ values[name] }}</span></span>
    <input :disabled="disabled || !settings" :value="values[name]" max="127" min="1" type="range"
           @input="change({[name]: Number(($event.target as HTMLInputElement).value)})"/>
  </label>
</template>

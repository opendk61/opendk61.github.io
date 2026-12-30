<script lang="ts" setup>
// Control change and channel of one control
import {type Assignment, AUTO, CC_OFF, crumarAssignment, LAST_CC} from '../lib/assignments'

const props = defineProps<{ id: number; label: string; assignment?: Assignment; autoChannel?: number }>()
const emit = defineEmits<{ assign: [changes: Partial<Assignment>] }>()

const differs = (name: 'cc' | 'channel') => !!props.assignment && props.assignment[name] !== crumarAssignment(props.id)[name]
const ccText = (a?: Assignment) => (a && a.cc !== CC_OFF ? String(a.cc) : '')

function setCc(event: Event) {
  const input = event.target as HTMLInputElement
  const cc = input.value === '' ? CC_OFF : Number(input.value)
  const valid = !input.validity.badInput && Number.isInteger(cc) && (cc === CC_OFF ? input.value === '' : cc >= 0 && cc <= LAST_CC)
  if (valid) emit('assign', {cc})
  else input.value = ccText(props.assignment)
}
</script>

<template>
  <input :aria-label="`${label}, CC`" :class="{ changed: differs('cc') }" :disabled="!assignment" :max="LAST_CC"
         placeholder="off" :value="ccText(assignment)" class="cc-input" min="0"
         type="number" @change="setCc"/>
  <select :aria-label="`${label}, channel`" :class="{ changed: differs('channel') }" :disabled="!assignment"
          :value="assignment?.channel ?? AUTO" @change="emit('assign', {channel: Number(($event.target as HTMLSelectElement).value)})">
    <option :value="AUTO">Auto{{ autoChannel ? ` (${autoChannel})` : '' }}</option>
    <option v-for="n in 16" :key="n" :value="n">{{ n }}</option>
  </select>
</template>

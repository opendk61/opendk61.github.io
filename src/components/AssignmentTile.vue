<script lang="ts" setup>
// A tile with one row per button or knob
import {computed} from 'vue'
import {type Assignment, type Control, crumarAssignment, MODES} from '../lib/assignments'
import AssignmentFields from './AssignmentFields.vue'
import PanelSection from './PanelSection.vue'
import RevertAssignments from './RevertAssignments.vue'

const props = defineProps<{
  title: string
  controls: Control[]
  assignments: Assignment[] | null
  autoChannel?: number
}>()
const emit = defineEmits<{ assign: [changes: Record<number, Assignment>] }>()

const hasModes = computed(() => props.controls.some((c) => c.modes.length))
const change = (id: number, changes: Partial<Assignment>) =>
    props.assignments && emit('assign', {[id]: {...props.assignments[id]!, ...changes}})
</script>

<template>
  <PanelSection :title="title">
    <template v-if="$slots.default" #hint><slot/></template>
    <template #revert>
      <RevertAssignments :assignments="assignments" :ids="controls.map((c) => c.id)" @assign="emit('assign', $event)"/>
    </template>
    <div :class="{ 'with-mode': hasModes, single: controls.length === 1 }" class="assignments">
      <!-- One head for each of the two columns -->
      <div v-for="n in Math.min(controls.length, 2)" :key="`head-${n}`" aria-hidden="true" class="assignment head">
        <span/><span v-if="hasModes">Mode</span><span>CC</span><span>Channel</span>
      </div>
      <div v-for="c in controls" :key="c.id" class="assignment">
        <span>{{ c.label }}</span>
        <select v-if="c.modes.length" :aria-label="`${c.label}, mode`"
                :class="{ changed: assignments && assignments[c.id]!.mode !== crumarAssignment(c.id).mode }" :disabled="!assignments"
                :value="assignments?.[c.id]?.mode ?? c.modes[0]"
                @change="change(c.id, {mode: Number(($event.target as HTMLSelectElement).value)})">
          <option v-for="m in c.modes" :key="m" :value="m">{{ MODES[m] }}</option>
        </select>
        <AssignmentFields :assignment="assignments?.[c.id]" :auto-channel="autoChannel"
                          :id="c.id" :label="c.label" @assign="change(c.id, $event)"/>
      </div>
    </div>
  </PanelSection>
</template>

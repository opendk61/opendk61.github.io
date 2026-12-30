<script lang="ts" setup>
import {ref} from 'vue'
import {type Assignment, crumarAssignment, DRAWBARS, drawbarId, isSame, SETS} from '../lib/assignments'
import AssignmentFields from './AssignmentFields.vue'
import PanelSection from './PanelSection.vue'
import RevertAssignments from './RevertAssignments.vue'

const props = defineProps<{ assignments: Assignment[] | null; autoChannel?: number }>()
const emit = defineEmits<{ assign: [changes: Record<number, Assignment>] }>()

const set = ref(0)
const ALL = SETS.flatMap((_, s) => DRAWBARS.map((_, i) => drawbarId(s, i)))
const change = (id: number, changes: Partial<Assignment>) =>
    props.assignments && emit('assign', {[id]: {...props.assignments[id]!, ...changes}})
const isChanged = (set: number) => DRAWBARS.some((_, i) => {
  const id = drawbarId(set, i)
  return props.assignments && !isSame(props.assignments[id]!, crumarAssignment(id))
})
// Like on a Hammond
const COLORS = ['brown', 'brown', 'white', 'white', 'black', 'white', 'black', 'black', 'white']
</script>

<template>
  <PanelSection title="Drawbars">
    <template #hint>An empty CC sends nothing. Revert is for all three sets.</template>
    <template #revert>
      <RevertAssignments :assignments="assignments" :ids="ALL" @assign="emit('assign', $event)"/>
    </template>
    <div class="drawbars">
      <div aria-label="Drawbar set" class="tabs" role="group">
        <button v-for="(name, i) in SETS" :key="name" :aria-pressed="set === i" :class="{ changed: isChanged(i) }"
                @click="set = i">{{ name }}</button>
      </div>
      <div aria-hidden="true" class="drawbar labels"><span/><span>CC</span><span>Channel</span></div>
      <div v-for="(name, i) in DRAWBARS" :key="drawbarId(set, i)" :class="COLORS[i]" class="drawbar">
        <span class="cap">{{ name }}</span>
        <AssignmentFields :assignment="assignments?.[drawbarId(set, i)]" :auto-channel="autoChannel"
                          :id="drawbarId(set, i)" :label="`${SETS[set]} ${name}`"
                          @assign="change(drawbarId(set, i), $event)"/>
      </div>
    </div>
  </PanelSection>
</template>

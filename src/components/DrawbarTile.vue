<script lang="ts" setup>
import {type Assignment, DRAWBARS, drawbarId, SETS} from '../lib/assignments'
import AssignmentFields from './AssignmentFields.vue'
import PanelSection from './PanelSection.vue'
import RevertAssignments from './RevertAssignments.vue'

const props = defineProps<{ assignments: Assignment[] | null }>()
const emit = defineEmits<{ assign: [changes: Record<number, Assignment>] }>()

const ALL = SETS.flatMap((_, s) => DRAWBARS.map((_, i) => drawbarId(s, i)))
const change = (id: number, changes: Partial<Assignment>) =>
    props.assignments && emit('assign', {[id]: {...props.assignments[id]!, ...changes}})
// Like on a Hammond
const COLORS = ['brown', 'brown', 'white', 'white', 'black', 'white', 'black', 'black', 'white']
</script>

<template>
  <PanelSection title="Drawbars">
    <template #hint>An empty CC sends nothing.</template>
    <template #revert>
      <RevertAssignments :assignments="assignments" :ids="ALL" @assign="emit('assign', $event)"/>
    </template>
    <div class="drawbars">
      <span v-for="(name, i) in DRAWBARS" :key="name" :class="COLORS[i]" class="cap">{{ name }}</span>
      <template v-for="(name, set) in SETS" :key="name">
        <strong>{{ name }}</strong>
        <div aria-hidden="true" class="drawbar labels"><span>CC</span><span>Channel</span></div>
        <div v-for="(drawbar, i) in DRAWBARS" :key="drawbar" class="drawbar">
          <AssignmentFields :id="drawbarId(set, i)" :assignment="assignments?.[drawbarId(set, i)]"
                            :label="`${name} ${drawbar}`" @assign="change(drawbarId(set, i), $event)"/>
        </div>
      </template>
    </div>
  </PanelSection>
</template>

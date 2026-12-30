<script lang="ts" setup>
import {computed} from 'vue'
import {type Assignment, crumarAssignment, isSame} from '../lib/assignments'
import RevertButton from './RevertButton.vue'

const props = defineProps<{ ids: number[]; assignments: Assignment[] | null }>()
const emit = defineEmits<{ assign: [changes: Record<number, Assignment>] }>()

const changed = computed(() => props.ids.filter((id) => props.assignments && !isSame(props.assignments[id]!, crumarAssignment(id))))
const revert = () => emit('assign', Object.fromEntries(changed.value.map((id) => [id, crumarAssignment(id)])))
</script>

<template>
  <RevertButton :disabled="!changed.length" @click="revert"/>
</template>

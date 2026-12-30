<script lang="ts" setup>
import {computed} from 'vue'
import type {Settings} from '../lib/settings'
import RevertButton from './RevertButton.vue'

const props = defineProps<{ settings: Settings | null; crumar: Partial<Settings> }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()

const isCrumar = computed(() =>
    !props.settings || (Object.keys(props.crumar) as (keyof Settings)[]).every((name) => props.settings![name] === props.crumar[name]))
</script>

<template>
  <RevertButton :disabled="isCrumar" @click="emit('change', crumar)"/>
</template>

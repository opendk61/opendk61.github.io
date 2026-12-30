<script lang="ts" setup>
import RevertIcon from './RevertIcon.vue'

defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ click: [] }>()
</script>

<template>
  <button :disabled="disabled" aria-label="Revert to default" class="revert" title="Revert to default" type="button"
          @click="emit('click')">
    <RevertIcon/>
  </button>
</template>

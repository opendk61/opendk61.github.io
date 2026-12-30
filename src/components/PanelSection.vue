<script lang="ts" setup>
// One topic of a view. Above: title on the left, revert and switch on the right. Below: explanation and controls.
import {useId} from 'vue'

defineProps<{ title: string }>()
const id = useId()
</script>

<template>
  <section :aria-labelledby="id">
    <h2 :id="id">{{ title }}</h2>
    <div class="tools">
      <slot name="revert"/>
      <slot name="switch"/>
    </div>
    <p v-if="$slots.hint" class="hint"><slot name="hint"/></p>
    <div class="content"><slot/></div>
  </section>
</template>

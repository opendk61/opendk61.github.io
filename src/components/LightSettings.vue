<script lang="ts" setup>
import type {Settings} from '../lib/settings'
import {usePending} from '../lib/usePending'
import PanelSection from './PanelSection.vue'
import RevertSettings from './RevertSettings.vue'

const props = defineProps<{ settings: Settings | null }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()

const SLIDERS = [
  {name: 'bareLeds', label: 'LEDs'},
  {name: 'buttonLeds', label: 'Buttons'},
] as const

const CRUMAR = {rotaryAnimation: 1, bareLeds: 1, buttonLeds: 1}
const {values, change} = usePending(
    () => props.settings,
    CRUMAR,
    (changes) => emit('change', changes),
)
const valueOf = (event: Event) => Number((event.target as HTMLInputElement).value)
</script>

<template>
  <PanelSection title="Lights">
    <template #revert>
      <RevertSettings :crumar="CRUMAR" :settings="settings" @change="change(CRUMAR)"/>
    </template>
    <label class="toggle">
      <input :checked="values.rotaryAnimation === 1" :disabled="!settings" class="switch" type="checkbox"
             @change="change({rotaryAnimation: values.rotaryAnimation ? 0 : 1})"/>
      <span>
        <span :class="{ changed: values.rotaryAnimation !== CRUMAR.rotaryAnimation }">Rotary switch animation</span>
        {{ ' ' }}<span class="hint">{{ values.rotaryAnimation ? 'The light turns along with the speaker.' : 'Dark = stopped, half bright = slow, bright = fast.' }}</span>
      </span>
    </label>
    <div class="dimmers sliders">
      <div v-for="s in SLIDERS" :key="s.name">
        <div class="slider">
          <label :class="{ changed: values[s.name] !== CRUMAR[s.name] }" :for="`l-${s.name}`">{{ s.label }}</label>
          <span class="num">{{ Math.round(values[s.name] * 100) }} %</span>
        </div>
        <input :id="`l-${s.name}`" :disabled="!settings" :value="values[s.name]" max="1" min="0" step="0.01" type="range"
               @input="change({[s.name]: valueOf($event)})"/>
      </div>
    </div>
  </PanelSection>
</template>

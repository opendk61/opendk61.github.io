<script lang="ts" setup>
import {computed} from 'vue'
import {isBlack, keyName, KEYS, MODES, ORGAN, type Settings} from '../lib/settings'
import OrganVelocity from './OrganVelocity.vue'
import PanelSection from './PanelSection.vue'
import RevertSettings from './RevertSettings.vue'

const props = defineProps<{ settings: Settings | null }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()

// Shown until the DK61 is connected, the same as in the firmware
const CRUMAR = {split: 0, splitKey: 24, lowerChannel: 2, lowerOctave: 0, lowerMode: 0, lowerOrganVelocity: 127}

const values = computed(() => ({...CRUMAR, ...props.settings}))
const on = computed(() => values.value.split === 1)

// ---- The keyboard. A white key is 20 wide, the black ones sit between two of them. ----
const WHITE = 20, BLACK = 12, HEIGHT = 90, BLACK_HEIGHT = 56
let whites = 0
const keys = Array.from({length: KEYS}, (_, key) => {
  const black = isBlack(key)
  return {key, black, x: black ? whites * WHITE - BLACK / 2 : whites++ * WHITE}
})
const drawn = [...keys.filter((k) => !k.black), ...keys.filter((k) => k.black)] // the black ones on top
const width = whites * WHITE

function choose(key: number) {
  if (on.value && props.settings && key > 0) emit('change', {splitKey: key}) // the lowest key cannot start the upper part
}

const differs = (name: keyof typeof CRUMAR) => values.value[name] !== CRUMAR[name]
const value = (e: Event) => Number((e.target as HTMLSelectElement).value)
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
</script>

<template>
  <PanelSection title="Lower split">
    <template #switch>
      <input :checked="on" :disabled="!settings" aria-label="Lower split" class="switch" type="checkbox"
             @change="emit('change', {split: on ? 0 : 1})"/>
    </template>
    <template #hint>
      <template v-if="on">The keys below {{ keyName(values.splitKey) }}, in color, use the settings of this section. From
        {{ keyName(values.splitKey) }} up, Key mode and Keyboard apply. Click a key to move the split.</template>
      <template v-else>Gives the lower keys a channel, octave and key mode of their own.</template>
      Transpose and Custom velocity are the same for both.
    </template>
    <template #revert>
      <RevertSettings :crumar="CRUMAR" :settings="settings" @change="emit('change', $event)"/>
    </template>

    <svg :viewBox="`-1 -1 ${width + 2} ${HEIGHT + 20}`" :class="{ on }" aria-hidden="true" class="split-keys">
      <g v-for="k in drawn" :key="k.key" :class="{ black: k.black, lower: k.key < values.splitKey }" @click="choose(k.key)">
        <rect :height="k.black ? BLACK_HEIGHT : HEIGHT" :width="k.black ? BLACK : WHITE" :x="k.x" y="0"/>
        <title>{{ keyName(k.key) }}</title>
      </g>
      <text v-for="k in keys.filter((k) => k.key % 12 === 0)" :key="k.key" :x="k.x + WHITE / 2" :y="HEIGHT + 14">
        {{ keyName(k.key) }}
      </text>
    </svg>

    <div class="fields">
      <label>
        <span>Split point</span>
        <select :class="{ changed: differs('splitKey') }" :disabled="!settings || !on" :value="values.splitKey" @change="emit('change', {splitKey: value($event)})">
          <option v-for="key in KEYS - 1" :key="key" :value="key">{{ keyName(key) }}</option>
        </select>
      </label>
      <label>
        <span>MIDI channel</span>
        <select :class="{ changed: differs('lowerChannel') }" :disabled="!settings || !on" :value="values.lowerChannel" @change="emit('change', {lowerChannel: value($event)})">
          <option v-for="n in 16" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
      <label>
        <span>Octave</span>
        <select :class="{ changed: differs('lowerOctave') }" :disabled="!settings || !on" :value="values.lowerOctave" @change="emit('change', {lowerOctave: value($event)})">
          <option v-for="n in 7" :key="n" :value="n - 4">{{ signed(n - 4) }}</option>
        </select>
      </label>
      <label>
        <span>Key mode</span>
        <select :class="{ changed: differs('lowerMode') }" :disabled="!settings || !on" :value="values.lowerMode" @change="emit('change', {lowerMode: value($event)})">
          <option v-for="(mode, i) in MODES" :key="mode.name" :value="i">{{ mode.name }}</option>
        </select>
      </label>
      <OrganVelocity v-if="values.lowerMode === ORGAN" :disabled="!on" :settings="settings" name="lowerOrganVelocity"
                     @change="emit('change', $event)"/>
    </div>
  </PanelSection>
</template>

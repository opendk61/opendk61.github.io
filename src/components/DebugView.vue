<script lang="ts" setup>
import {computed, onScopeDispose, ref, watch} from 'vue'
import {BUTTONS, KNOB_ORDER, KNOBS, lampData, PINS, type Raw} from '../lib/debug'
import {CMD, LAMPS} from '../lib/protocol'
import PanelSection from './PanelSection.vue'

const props = defineProps<{
  raw: Raw | null
  connected: boolean
  send: (command: number, data?: number[]) => void
}>()

// ---- Debug mode of the device. Without a sign of life it takes the lamps back after 5 s. ----
const alive = window.setInterval(() => props.connected && props.send(CMD.debug, [1]), 1000)
onScopeDispose(() => {
  clearInterval(alive)
  stopShow()
  props.send(CMD.debug, [0])
})

// ---- Lamps ----
const levels = ref<number[]>(Array(17).fill(0)) // 0..127, index = lamp number
const fadeMs = ref(0)
const all = LAMPS.map((l) => l.bit)
const show = ref<'' | 'breathe' | 'chase'>('')
let showTimer = 0

function start() {
  props.send(CMD.debug, [1])
  levels.value.forEach((v, lamp) => v && props.send(CMD.lamp, lampData([lamp], v)))
}

watch(() => props.connected, (on) => on && start(), {immediate: true})

function setLamps(lamps: number[], brightness: number, ms = fadeMs.value) {
  lamps.forEach((l) => (levels.value[l] = brightness))
  props.send(CMD.lamp, lampData(lamps, brightness, ms))
}

function byHand(lamps: number[], brightness: number) {
  stopShow()
  setLamps(lamps, brightness)
}

function stopShow() {
  clearInterval(showTimer)
  show.value = ''
}

function toggleShow(kind: 'breathe' | 'chase') {
  const again = show.value === kind
  stopShow()
  if (again) return
  show.value = kind
  let n = 0
  const step =
      kind === 'breathe'
          ? () => setLamps(all, n++ % 2 ? 0 : 127, 1500)
          : () => {
            setLamps([all[(n + all.length - 1) % all.length]!], 0, 0)
            setLamps([all[n++ % all.length]!], 127, 0)
          }
  setLamps(all, 0, 0)
  step()
  showTimer = window.setInterval(step, kind === 'breathe' ? 1600 : 900)
}

const percent = (v: number) => Math.round((v / 127) * 100)
const value = (e: Event) => Number((e.target as HTMLInputElement).value)

// ---- Inputs ----
const presses = ref<number[]>(Array(16).fill(0))
const changes = ref<number[]>(Array(13).fill(0)) // how often the MIDI value of a control has changed
watch(
    () => props.raw,
    (now, before) => {
      if (!now || !before) return
      now.buttons.forEach((on, i) => on && !before.buttons[i] && presses.value[i]!++)
      now.filtered?.forEach(({midi}, i) => before.filtered && midi !== before.filtered[i]!.midi && changes.value[i]!++)
    },
)
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const noteName = (n: number) => `${NOTES[n % 12]}${Math.floor(n / 12) - 1}`
const isBlack = (n: number) => NOTES[n % 12]!.includes('#')
const keys = computed(() => props.raw?.keys ?? Array.from({length: 61}, (_, i) => ({
  note: i + 36,
  upper: false,
  lower: false
})))
const active = computed(() => keys.value.filter((k) => k.upper || k.lower))
const PIN_TEXT = {high: 'on', low: 'off', both: 'changing'}
</script>

<template>
  <p v-if="!connected" class="notice">Connect the DK61 to watch all inputs live and to set the lamps.</p>
  <p v-else-if="!raw" class="notice">The device does not send raw data yet. It needs a firmware with debug mode.</p>

  <main :class="{ idle: !connected || !raw }" class="debug">
    <PanelSection title="Lamps">
      <div class="lamp-tools">
        <button :disabled="!connected" @click="byHand(all, 127)">All on</button>
        <button :disabled="!connected" @click="byHand(all, 0)">All off</button>
        <button :aria-pressed="show === 'breathe'" :disabled="!connected" @click="toggleShow('breathe')">Fade all
        </button>
        <button :aria-pressed="show === 'chase'" :disabled="!connected" @click="toggleShow('chase')">One by
          one
        </button>
        <label>
          All
          <input :disabled="!connected" :value="Math.max(...levels)" max="127" min="0" type="range"
                 @input="byHand(all, value($event))"/>
        </label>
        <label>
          Fade time
          <select v-model.number="fadeMs">
            <option :value="0">none</option>
            <option :value="300">0.3 s</option>
            <option :value="1000">1 s</option>
            <option :value="2500">2.5 s</option>
          </select>
        </label>
      </div>
      <div class="lamp-grid">
        <label v-for="lamp in LAMPS" :key="lamp.bit" :class="{ lit: levels[lamp.bit] }" class="lamp-row">
          <span :style="{ '--level': levels[lamp.bit]! / 127 }" aria-hidden="true" class="glow"/>
          <span class="name">{{ lamp.label }} <small>{{ lamp.bit }}</small></span>
          <input :disabled="!connected" :value="levels[lamp.bit]" max="127" min="0" type="range"
                 @input="byHand([lamp.bit], value($event))"/>
          <span class="num">{{ percent(levels[lamp.bit]!) }} %</span>
        </label>
      </div>
    </PanelSection>

    <PanelSection title="Buttons and foot switches">
      <ul class="signals">
        <li v-for="(name, i) in BUTTONS" :key="i" :class="{ on: raw?.buttons[i] }">
          <small>Bit {{ i }}</small> {{ name }} <span class="num">{{ presses[i] }}×</span>
        </li>
      </ul>
    </PanelSection>

    <PanelSection title="Controls">
      <template #hint>
        Raw: measured from 0 to 4095, not smoothed.
        <template v-if="raw && !raw.filtered">The DK61 needs a newer firmware for the filtered values.</template>
        <template v-else>Filtered: MIDI value from 0 to 127, and how often it has changed. The counter should stand still
          while nobody touches anything.</template>
      </template>
      <div class="meters">
        <div aria-hidden="true" class="meter head">
          <span class="raw">Raw</span>
          <span class="filtered">Filtered</span>
        </div>
        <div v-for="i in KNOB_ORDER" :key="i" class="meter">
          <span>{{ KNOBS[i] }}</span>
          <span class="track raw"><span :style="{ width: `${((raw?.knobs[i] ?? 0) / 4095) * 100}%` }"/></span>
          <span class="num">{{ raw?.knobs[i] ?? '–' }}</span>
          <span class="track filtered"><span :style="{ width: `${((raw?.filtered?.[i]?.position ?? 0) / 4095) * 100}%` }"/></span>
          <strong class="num">{{ raw?.filtered?.[i]?.midi ?? '–' }}</strong>
          <span class="num">{{ changes[i] }}×</span>
        </div>
      </div>
    </PanelSection>

    <PanelSection title="Key contacts">
      <template #hint>Upper contact on top, lower contact below. Closed: {{ active.map((k) => noteName(k.note)).join(', ') || 'none' }}</template>
      <div aria-label="Contacts of the 61 keys" class="contacts" role="img">
        <span v-for="k in keys" :key="k.note" :class="{ dark: isBlack(k.note) }" :title="noteName(k.note)"
              class="contact">
          <i :class="{ on: k.upper }"/><i :class="{ on: k.lower }"/>
        </span>
      </div>
    </PanelSection>

    <PanelSection title="Pins of the chip">
      <template #hint>Filled: on all the time. Bar on the left: goes on and off. Read once per millisecond. Clock and latch pulses are shorter, so they only show up now and then.</template>
      <ul class="signals">
        <li v-for="(name, i) in PINS" :key="i" :class="raw?.pins[i]">
          <small>GP{{ i }}</small> {{ name || 'not used' }}
          <span class="num">{{ raw ? PIN_TEXT[raw.pins[i]!] : '–' }}</span>
        </li>
      </ul>
    </PanelSection>
  </main>
</template>

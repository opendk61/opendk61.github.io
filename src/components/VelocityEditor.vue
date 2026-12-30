<script lang="ts" setup>
import {computed, ref, watch} from 'vue'
import {ORGAN, type Settings} from '../lib/settings'
import {usePending} from '../lib/usePending'
import {centerOf, type Curve, formatTime, inputFor, type KeyPress, outputFor, timeFor} from '../lib/velocity'
import PanelSection from './PanelSection.vue'
import RevertIcon from './RevertIcon.vue'
import RevertSettings from './RevertSettings.vue'

const props = defineProps<{
  settings: Settings | null
  lastKey: KeyPress | null
  measures: boolean | undefined // the firmware measures the velocity here in every key mode. undefined = not known yet
}>()
const emit = defineEmits<{ change: [changes: Partial<Settings>] }>()

type Name = keyof Curve
interface Slider {
  name: Name
  label: string
  info: string
  min?: number // 0 if missing
  max: number
  step: number
  format: (value: number) => string
  reverse?: boolean // to the right means more time, which is a smaller value
}
const inputTime = (input: number) => formatTime(timeFor(input))
const twoDigits = (value: number) => value.toFixed(2)
const SLIDERS: Slider[] = [
  {
    name: 'inMin', label: 'Contact max time', max: 1, step: 0.01, format: inputTime, reverse: true,
    info: 'This time stands for the lowest velocity. Every keystroke that takes this long or longer is played at the lowest velocity.',
  },
  {
    name: 'inMax', label: 'Contact min time', max: 1, step: 0.01, format: inputTime, reverse: true,
    info: 'This time stands for the highest velocity. Every keystroke that is this fast or faster is played at velocity 127, or at Out max if you have lowered it.',
  },
  {
    name: 'centerIn', label: 'Center time', min: 0.05, max: 0.95, step: 0.01, reverse: true,
    format: (value) => inputTime(centerOf({...curve.value, centerIn: value}).input),
    info: 'Where the curve is split, the dashed red line in the graph. Put it where the bars below the graph are darkest: there are most of your notes. It moves along with the contact times.',
  },
  {
    name: 'centerOut', label: 'Center velocity', max: 1, step: 0.01,
    format: (value) => String(Math.round(centerOf({...curve.value, centerOut: value}).output)),
    info: 'This is the output. Move it until the bars on the right are centered, so that you mostly play around velocity 64. It moves along with Out min and Out max.',
  },
  {
    name: 'lowerBias', label: 'Lower bias', min: 0.05, max: 0.95, step: 0.01, format: twoDigits,
    info: 'Bends the part below the center, for soft strokes. 0.50 is straight. More makes them louder and more even, less makes them quieter.',
  },
  {
    name: 'upperBias', label: 'Upper bias', min: 0.05, max: 0.95, step: 0.01, format: twoDigits,
    info: 'Bends the part above the center, for hard strokes. 0.50 is straight. With more, accents come sooner. With less, you have to hit harder for them.',
  },
  {
    name: 'outMin', label: 'Out min', max: 127, step: 1, format: String,
    info: 'The velocity of the softest strokes. Raise it if soft notes get lost. 0 is sent as 1, because 0 would end the note.',
  },
  {
    name: 'outMax', label: 'Out max', max: 127, step: 1, format: String,
    info: 'The velocity of the hardest strokes. Lower it if loud notes stick out.',
  },
]
const explained = ref<{ label: string; info: string } | null>(null) // what is under the mouse or has the focus

// The same as DEFAULT_CONFIG in firmware/src/device/keyboard/config.h
const DEFAULTS: Curve = {
  inMin: 0.23, inMax: 0.74, centerIn: 0.66, centerOut: 0.47, lowerBias: 0.64, upperBias: 0.61, outMin: 0, outMax: 127,
}
const LINEAR: Curve = {...DEFAULTS, centerIn: 0.5, centerOut: 0.5, lowerBias: 0.5, upperBias: 0.5}
// In soft and hard, the biases are chosen so that there is no bend at the center
const PRESETS: { name: string; curve: Curve }[] = [
  {name: 'Default', curve: DEFAULTS},
  {name: 'Linear', curve: LINEAR},
  {name: 'Soft', curve: {...LINEAR, centerOut: 0.65, lowerBias: 0.59, upperBias: 0.57}},
  {name: 'Hard', curve: {...LINEAR, centerOut: 0.35, lowerBias: 0.43, upperBias: 0.41}},
]
const PRESET_HELP = {
  label: 'Curve',
  info: 'A starting point, it sets all sliders. Soft gets loud with light strokes, for Hard you have to hit harder. Linear is in between. Default was found by playing.',
}

const on = computed(() => props.settings?.customVelocity === 1)
const isOrgan = computed(() => {
  const s = props.settings
  return !!s && (s.mode === ORGAN || (s.split === 1 && s.lowerMode === ORGAN))
})
const {values: curve, change} = usePending(() => props.settings, DEFAULTS, (changes) => emit('change', changes))

const preset = computed(() =>
    PRESETS.findIndex((p) => SLIDERS.every(({name}) => p.curve[name] === curve.value[name]))) // -1 = none of them

/** Sets one value, but keeps in min below in max. Returns what it has become. */
function set(name: Name, value: number) {
  if (name === 'inMin') value = Math.min(value, curve.value.inMax - 0.05)
  if (name === 'inMax') value = Math.max(value, curve.value.inMin + 0.05)
  value = Number(value.toFixed(2))
  change({[name]: value})
  return value
}

// Slider position to value and back
const flip = (s: Slider, x: number) => (s.reverse ? Number((s.max + (s.min ?? 0) - x).toFixed(2)) : x)

function move(s: Slider, event: Event) {
  const slider = event.target as HTMLInputElement
  slider.value = String(flip(s, set(s.name, flip(s, Number(slider.value)))))
}

// ---- The last notes, only while the curve is on. They follow the sliders, without playing them again. ----
const MAX_NOTES = 200, MAX_LINES = 6
const notes = ref<number[]>([]) // inputs, oldest first
watch(() => props.lastKey, (key) => {
  if (!key) notes.value = []
  else if (key.ms && on.value) notes.value = [...notes.value.slice(1 - MAX_NOTES), inputFor(key.ms)]
})
const points = computed(() =>
    on.value ? notes.value.map((input) => ({input, output: outputFor(input, curve.value)})) : [])
const last = computed(() => points.value.at(-1))

// ---- Graph: in goes to the right, out goes up ----
const SIZE = 240
const x = (input: number) => input * SIZE
const y = (output: number) => (1 - output / 127) * SIZE
const path = computed(() =>
    Array.from({length: 201}, (_, i) => i / 200)
        .map((input) => `${x(input).toFixed(1)},${y(outputFor(input, curve.value)).toFixed(1)}`)
        .join(' '))

const center = computed(() => centerOf(curve.value))

/** From the bottom up to the curve, and from there to the right. Older notes fade. */
const lines = computed(() =>
    points.value.slice(-MAX_LINES).map((p, i, all) => ({
      path: `M${x(p.input)} ${SIZE}V${y(p.output)}H${SIZE}`,
      opacity: 0.6 * (i + 1) / all.length,
    })))

const percent = (part: number) => `${(part * 100).toFixed(1)}%`
</script>

<template>
  <PanelSection title="Custom velocity">
    <template v-if="isOrgan && measures !== undefined" #hint>
      <template v-if="measures">Organ mode pauses while this tab is open, so that you can play with velocity.</template>
      <template v-else>Organ mode always plays at the same velocity. To try the curve, choose Piano in the Mode tab.</template>
    </template>
    <template #switch>
      <input :checked="on" :disabled="!settings" aria-label="Custom velocity" class="switch" type="checkbox"
             @change="emit('change', {customVelocity: on ? 0 : 1})"/>
    </template>
    <template #revert>
      <RevertSettings :crumar="{customVelocity: 0}" :settings="settings" @change="emit('change', $event)"/>
    </template>

    <div class="velocity">
      <div>
        <figure :class="{ off: !on }">
          <svg :viewBox="`0 0 ${SIZE} ${SIZE}`" aria-label="Velocity curve with the last notes" role="img">
            <path v-for="(line, i) in lines" :key="i" :d="line.path" :opacity="line.opacity" class="note"/>
            <g>
              <line v-for="input in [curve.inMin, curve.inMax]" :key="input" :x1="x(input)" :x2="x(input)" :y2="SIZE"
                    class="limit" y1="0"/>
              <polyline :points="path"/>
              <path :d="`M${x(center.input)} ${SIZE}V${y(center.output)}H${SIZE}`" class="center-line"/>
              <circle :cx="x(center.input)" :cy="y(center.output)" class="center" r="5"/>
            </g>
            <circle v-if="last" :cx="x(last.input)" :cy="y(last.output)" r="6"/>
          </svg>
          <!-- One bar for each note. Where they overlap, it gets darker. -->
          <svg aria-hidden="true" class="bars">
            <line v-for="(p, i) in points" :key="i" :y1="percent(1 - p.output / 127)" :y2="percent(1 - p.output / 127)"
                  x2="100%"/>
          </svg>
          <svg aria-hidden="true" class="bars flat">
            <line v-for="(p, i) in points" :key="i" :x1="percent(p.input)" :x2="percent(p.input)" y2="100%"/>
          </svg>
          <figcaption>
            <span>Contact time <strong>{{ last ? inputTime(last.input) : '–' }}</strong></span>
            <span>Velocity <strong>{{ last ? Math.max(1, Math.round(last.output)) : '–' }}</strong></span>
          </figcaption>
          <button :disabled="!points.length" class="clear" @click="notes = []">Clear notes</button>
        </figure>
        <aside class="info">
          <template v-if="explained">
            <h3>{{ explained.label }}</h3>
            <p>{{ explained.info }}</p>
          </template>
          <p v-else-if="!on">Off: the DK61 uses the Crumar curve.</p>
          <p v-else>Each key has two contacts that close one after the other on the way down. The DK61 measures the time
            between them and calculates the velocity from it: the shorter, the louder. Below the graph you see your real
            input, on the right the velocity it is mapped to.</p>
        </aside>
      </div>
      <div :class="{ off: !on }" class="sliders">
        <label class="slider" @focusin="explained = PRESET_HELP" @focusout="explained = null"
               @mouseenter="explained = PRESET_HELP" @mouseleave="explained = null">
          <span>Curve</span>
          <select :class="{ changed: preset !== 0 }" :disabled="!on" :value="preset"
                  @change="change(PRESETS[Number(($event.target as HTMLSelectElement).value)]!.curve)">
            <option v-if="preset < 0" :value="-1" disabled>Custom</option>
            <option v-for="(p, i) in PRESETS" :key="p.name" :value="i">{{ p.name }}</option>
          </select>
        </label>
        <div v-for="s in SLIDERS" :key="s.name" @focusin="explained = s" @focusout="explained = null"
             @mouseenter="explained = s" @mouseleave="explained = null">
          <div class="slider">
            <label :class="{ changed: curve[s.name] !== DEFAULTS[s.name] }" :for="`v-${s.name}`">{{ s.label }}</label>
            <span class="num">{{ s.format(curve[s.name]) }}</span>
            <button :aria-label="`Reset ${s.label}`" :disabled="!on || curve[s.name] === DEFAULTS[s.name]"
                    :title="`Reset to ${s.format(DEFAULTS[s.name])}`" class="reset"
                    @click="set(s.name, DEFAULTS[s.name])"><RevertIcon/></button>
          </div>
          <input :id="`v-${s.name}`" :aria-valuetext="s.format(curve[s.name])" :disabled="!on" :max="s.max"
                 :step="s.step" :min="s.min ?? 0" :value="flip(s, curve[s.name])" type="range" @input="move(s, $event)"/>
        </div>
      </div>
    </div>
  </PanelSection>
</template>

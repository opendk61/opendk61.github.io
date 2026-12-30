<script lang="ts" setup>
import {computed} from 'vue'
import {type Assignment, CRUMAR, KNOBS, ROTARY, SWITCHES, TYPE} from '../lib/assignments'
import {MODES, ORGAN, type Settings} from '../lib/settings'
import AssignmentTile from './AssignmentTile.vue'
import DrawbarTile from './DrawbarTile.vue'
import OrganVelocity from './OrganVelocity.vue'
import PanelSection from './PanelSection.vue'
import RevertSettings from './RevertSettings.vue'
import SplitTile from './SplitTile.vue'

const props = defineProps<{ settings: Settings | null; assignments: Assignment[] | null }>()
const emit = defineEmits<{ change: [changes: Partial<Settings>]; assign: [changes: Record<number, Assignment>] }>()

const shared = computed(() => ({
  assignments: props.assignments,
  autoChannel: props.settings?.autoChannel,
}))
const assign = (changes: Record<number, Assignment>) => emit('assign', changes)
const isCrumar = (id: number) => (props.assignments?.[id]?.mode ?? CRUMAR) === CRUMAR

const KEYBOARD = {channel: 1, autoChannel: 1, octave: 0, transpose: 0} // like Crumar's
const differs = (name: keyof typeof KEYBOARD) => !!props.settings && props.settings[name] !== KEYBOARD[name]

const value = (e: Event) => Number((e.target as HTMLSelectElement).value)
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
const range = (limit: number) => Array.from({length: 2 * limit + 1}, (_, i) => i - limit)
</script>

<template>
  <main>
    <PanelSection title="Key mode">
      <template #revert>
        <RevertSettings :crumar="{mode: 0, organVelocity: 127}" :settings="settings" @change="emit('change', $event)"/>
      </template>
      <div aria-label="Key mode" class="choices" role="radiogroup">
        <label v-for="(mode, i) in MODES" :key="mode.name" class="choice">
          <input :checked="settings?.mode === i" :disabled="!settings" name="mode" type="radio"
                 @change="emit('change', {mode: i})"/>
          <strong>{{ mode.name }}</strong>
          <small>{{ mode.text }}</small>
        </label>
      </div>
      <OrganVelocity v-if="settings?.mode === ORGAN" :settings="settings" name="organVelocity" @change="emit('change', $event)"/>
    </PanelSection>

    <PanelSection title="Keyboard">
      <template #hint>MIDI channel is for the keys. Auto channel is for all drawbars, knobs and buttons that are set to
        Auto below.</template>
      <template #revert>
        <RevertSettings :crumar="KEYBOARD" :settings="settings" @change="emit('change', $event)"/>
      </template>
      <div class="fields">
        <label>
          <span>MIDI channel</span>
          <select :class="{ changed: differs('channel') }" :disabled="!settings" :value="settings?.channel" @change="emit('change', {channel: value($event)})">
            <option v-for="n in 16" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <label>
          <span>Octave</span>
          <select :class="{ changed: differs('octave') }" :disabled="!settings" :value="settings?.octave" @change="emit('change', {octave: value($event)})">
            <option v-for="n in range(3)" :key="n" :value="n">{{ signed(n) }}</option>
          </select>
        </label>
        <label>
          <span>Transpose</span>
          <select :class="{ changed: differs('transpose') }" :disabled="!settings" :value="settings?.transpose" @change="emit('change', {transpose: value($event)})">
            <option v-for="n in range(7)" :key="n" :value="n">{{ signed(n) }}</option>
          </select>
        </label>
        <label>
          <span>Auto channel</span>
          <select :class="{ changed: differs('autoChannel') }" :disabled="!settings" :value="settings?.autoChannel" @change="emit('change', {autoChannel: value($event)})">
            <option v-for="n in 16" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
      </div>
    </PanelSection>

    <SplitTile :settings="settings" @change="emit('change', $event)"/>

    <DrawbarTile v-bind="shared" @assign="assign"/>

    <AssignmentTile :controls="SWITCHES" title="Percussion and Vib&Cho" v-bind="shared" @assign="assign">
      Toggle: on, and off the next time. Press: on while it is held. Click: on for a moment, however
      long it is held. On is 127, off is 0.
    </AssignmentTile>
    <AssignmentTile :controls="KNOBS" title="Volume, Reverb, Drive" v-bind="shared" @assign="assign"/>
    <AssignmentTile :controls="[ROTARY]" title="Rotary" v-bind="shared" @assign="assign">
      {{ isCrumar(ROTARY.id) ? 'Slow (0) or fast (127). Hold it for a second to stop (63).' : 'The light shows on and off.' }}
    </AssignmentTile>
    <AssignmentTile :controls="[TYPE]" title="Type" v-bind="shared" @assign="assign">
      {{ isCrumar(TYPE.id) ? 'Steps through V1, C1, V2, C2, V3 and C3.' : 'The light shows on and off, the ring stays dark.' }}
    </AssignmentTile>
  </main>
</template>

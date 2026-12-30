<script lang="ts" setup>
import {computed, nextTick, ref, shallowRef, watch} from 'vue'
import type {Assignment} from '../lib/assignments'
import {InvalidPreset, type Preset, PRESETS, readPresets, writeAllPresets, writePreset} from '../lib/presets'
import {TransferFailed} from '../lib/presetTransfer'
import type {Settings} from '../lib/settings'
import type {usePresetTransfer} from '../lib/usePresetTransfer'

const props = defineProps<{
  preset: number | null // the active one
  settings: Settings | null
  assignments: Assignment[] | null
  transfer: ReturnType<typeof usePresetTransfer>
}>()

const exportDialog = ref<HTMLDialogElement | null>(null)
const importDialog = ref<HTMLDialogElement | null>(null)
const busy = computed(() => props.transfer.busy.value)
const ready = computed(() => !busy.value && props.preset !== null && props.settings !== null && props.assignments !== null)
const presetName = (n: number) => `Preset ${n}${n === props.preset ? ' (active)' : ''}`

defineExpose({
  openExport() {
    exportAll.value = false
    result.value = null
    exportDialog.value?.showModal()
  },
  openImport() {
    file.value = null
    problem.value = ''
    result.value = null
    importDialog.value?.showModal()
  },
})

function close() {
  exportDialog.value?.close()
  importDialog.value?.close()
}

// Escape does not close it during a transfer
function keepOpen(event: Event) {
  if (busy.value) event.preventDefault()
}

// ---- Result, in a bar at the bottom of the window. Good news leaves by itself, an error stays until it is closed. ----
const result = ref<{ title: string; text: string; failed: boolean } | null>(null)
watch(result, (shown, _, onCleanup) => {
  if (!shown || shown.failed) return
  const timer = setTimeout(() => (result.value = null), 6000)
  onCleanup(() => clearTimeout(timer))
})

function finish(title: string, text: string, failed = false) {
  close()
  result.value = {title, text, failed}
}

// ---- Export ----
const exportAll = ref(false)

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], {type: 'application/json'}))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function save() {
  if (!exportAll.value) {
    download(`dk61-preset-${props.preset}.json`, writePreset({settings: props.settings!, assignments: props.assignments!}))
    close()
    return
  }
  try {
    download('dk61-presets.json', writeAllPresets(await props.transfer.readAll()))
    close()
  } catch (error) {
    if (!(error instanceof TransferFailed)) throw error
    finish('Export failed.', error.message, true)
  }
}

// ---- Import ----
const picker = ref<HTMLInputElement | null>(null)
const file = shallowRef<{ name: string; presets: Preset[] } | null>(null)
const problem = ref('')
const importAll = ref(true) // only if the file has all presets
const source = ref(1)
const target = ref(1)
const overwriteButton = ref<HTMLButtonElement | null>(null)

const hasAll = computed(() => (file.value?.presets.length ?? 0) > 1)
const overwritten = computed(() => (hasAll.value && importAll.value ? `all ${PRESETS} presets` : `Preset ${target.value}`))

async function open(event: Event) {
  const input = event.target as HTMLInputElement
  const chosen = input.files?.[0]
  if (!chosen) return
  input.value = '' // so that the same file can be chosen again
  file.value = null
  problem.value = ''
  try {
    const text = await chosen.text().catch(() => {
      throw new InvalidPreset('The file cannot be read.')
    })
    file.value = {name: chosen.name, presets: readPresets(text)}
    importAll.value = true
    source.value = target.value = props.preset ?? 1
    await nextTick()
    overwriteButton.value?.scrollIntoView({block: 'nearest'})
  } catch (error) {
    if (!(error instanceof InvalidPreset)) throw error
    problem.value = `${chosen.name}: ${error.message} Nothing was changed.`
  }
}

async function overwrite() {
  const {name, presets} = file.value!
  const all = hasAll.value && importAll.value
  const chosen = hasAll.value ? presets[source.value - 1]! : presets[0]!
  const what = all ? `All ${PRESETS} presets now come from ${name}.` : `${name} is now in Preset ${target.value}.`
  problem.value = ''
  try {
    await props.transfer.write(all ? presets.map((preset, i) => ({target: i + 1, preset})) : [{target: target.value, preset: chosen}])
    finish('Imported.', !all && hasAll.value ? `Preset ${source.value} of ${what}` : what)
  } catch (error) {
    if (error instanceof InvalidPreset) problem.value = `${error.message} Nothing was changed.`
    else if (error instanceof TransferFailed) finish('Import failed.', error.message, true)
    else throw error
  }
}
</script>

<template>
  <dialog ref="exportDialog" aria-labelledby="export-title" class="dialog" @cancel="keepOpen">
    <div class="dialog-title">
      <h2 id="export-title">Export presets</h2>
      <button :disabled="busy" type="button" @click="close">Close</button>
    </div>

    <div class="dialog-part">
      <div aria-label="What to export" class="choices" role="radiogroup">
        <label class="choice">
          <input v-model="exportAll" :disabled="busy" :value="false" name="export" type="radio">
          <strong>Active preset</strong>
          <small>{{ preset === null ? 'Not connected' : `Preset ${preset}` }}</small>
        </label>
        <label class="choice">
          <input v-model="exportAll" :disabled="busy" :value="true" name="export" type="radio">
          <strong>All presets</strong>
          <small>Presets 1 to {{ PRESETS }} in one file</small>
        </label>
      </div>
      <button :disabled="!ready" class="primary" type="button" @click="save">Export</button>
    </div>
  </dialog>

  <dialog ref="importDialog" aria-labelledby="import-title" class="dialog" @cancel="keepOpen">
    <div class="dialog-title">
      <h2 id="import-title">Import presets</h2>
      <button :disabled="busy" type="button" @click="close">Close</button>
    </div>

    <div class="dialog-part">
      <div class="chosen-file">
        <button :disabled="busy" type="button" @click="picker?.click()">Choose file</button>
        <p v-if="file">{{ file.name }}</p>
      </div>
      <input ref="picker" accept=".json,application/json" hidden type="file" @change="open">
      <template v-if="file">
        <div v-if="hasAll" aria-label="What to import" class="choices" role="radiogroup">
          <label class="choice">
            <input v-model="importAll" :disabled="busy" :value="true" name="import" type="radio">
            <strong>All presets</strong>
            <small>Each one to its own place</small>
          </label>
          <label class="choice">
            <input v-model="importAll" :disabled="busy" :value="false" name="import" type="radio">
            <strong>One preset</strong>
            <small>Choose which one, and where it goes</small>
          </label>
        </div>
        <div v-if="!hasAll || !importAll" class="source-target">
          <label v-if="hasAll">
            Import from the file
            <select v-model="source" :disabled="busy">
              <option v-for="n in PRESETS" :key="n" :value="n">Preset {{ n }}</option>
            </select>
          </label>
          <label>
            Overwrite on the DK61
            <select v-model="target" :disabled="busy">
              <option v-for="n in PRESETS" :key="n" :value="n">{{ presetName(n) }}</option>
            </select>
          </label>
        </div>
        <p>This overwrites <strong>{{ overwritten }}</strong> on the DK61 and cannot be undone.</p>
        <button ref="overwriteButton" :disabled="!ready" class="primary" type="button" @click="overwrite">
          Overwrite {{ overwritten }}
        </button>
      </template>
      <p v-if="problem" class="problem" role="alert"><strong>Import failed.</strong> {{ problem }}</p>
    </div>
  </dialog>

  <div v-if="result" :class="{ failed: result.failed }" :role="result.failed ? 'alert' : 'status'" class="file-result">
    <p><strong>{{ result.title }}</strong> {{ result.text }}</p>
    <button type="button" @click="result = null">Close</button>
  </div>
</template>

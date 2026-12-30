<script lang="ts" setup>
import {computed, onMounted, ref, shallowRef} from 'vue'
import {CMD} from '../lib/protocol'
import {compareVersions, type Version, versionOfFile, versionText} from '../lib/version'
import PanelSection from './PanelSection.vue'

const props = defineProps<{
  connected: boolean
  send: (command: number, data?: number[]) => void
  version: Version | null | undefined // of the DK61, see useVersion.ts
}>()

// ---- Version of the file, read from the file itself, so that it is always right ----
const FILE = 'dk61-custom.uf2'
const offered = shallowRef<Version | null>(null)
onMounted(async () => {
  try {
    offered.value = versionOfFile(new Uint8Array(await (await fetch(FILE)).arrayBuffer()))
  } catch {
    // The download still works without the number
  }
})

const comparison = computed(() => {
  if (!props.connected || !offered.value || props.version === undefined) return ''
  if (props.version === null) return 'Your DK61 has an older one.'
  const difference = compareVersions(props.version, offered.value)
  if (difference === 0) return 'Your DK61 already has this one.'
  return `Your DK61 has ${difference < 0 ? 'the older' : 'the newer'} ${versionText(props.version)}.`
})

const BOOT = [0x42, 0x4f, 0x4f, 0x54] // "BOOT"
const restarted = ref(false)

function restart() {
  props.send(CMD.bootloader, BOOT)
  restarted.value = true
}
</script>

<template>
  <main class="text">
    <PanelSection title="Before you install">
      <p>You can go back to Crumar's current firmware at any time, see the end of this page.</p>
      <p>Crumar does not give a version number for the firmware, though. If you want to keep exactly the one that is on your
        DK61 now, back it up first. <a href="https://github.com/opendk61/firmware#before-you-install" rel="noopener"
                                       target="_blank">Here is how to do that on a Mac</a>.</p>
    </PanelSection>
    <PanelSection title="Install">
      <p>The firmware is a single file that you copy to the DK61. It works the same on Mac, Windows and Linux.</p>
      <ol class="steps">
        <li>
          <h3>Download the firmware</h3>
          <a class="button primary" :href="FILE" download>Download {{ FILE }}</a>
          <p v-if="offered" class="hint">Version {{ versionText(offered) }}. {{ comparison }}</p>
        </li>
        <li>
          <h3>Start the update mode</h3>
          <p>Connect the DK61 by USB, hold SHIFT and press MANUAL. A drive named RPI-RP2 appears.</p>
          <p>If the custom firmware is already running, you can do it from here:</p>
          <button :disabled="!connected" @click="restart">Restart in update mode</button>
          <p v-if="restarted && !connected" class="hint" role="status">
            The DK61 left the editor. Look for the drive RPI-RP2.
          </p>
          <p v-else-if="!connected" class="hint">Click Connect at the top first, then come back to this tab.</p>
        </li>
        <li>
          <h3>Copy the file to the drive</h3>
          <p>Drag dk61-custom.uf2 onto RPI-RP2. The drive disappears and the DK61 restarts with the new firmware. Your
            computer may complain that the drive was not ejected. That is fine.</p>
        </li>
        <li>
          <h3>Test the connection</h3>
          <p>Wait a moment, then click Connect at the top right. If the update was successful, the editor opens the Mode tab.</p>
        </li>
      </ol>
    </PanelSection>
    <PanelSection title="If something does not work">
      <ul class="steps">
        <li>No drive: unplug the DK61, hold SHIFT and plug it in again. Use a USB cable that carries data.</li>
        <li>Linux without a desktop: the drive may have to be mounted by hand.</li>
        <li>macOS 13.0: Finder cannot copy the file. Update to 13.1 or newer.</li>
      </ul>
    </PanelSection>
    <PanelSection title="Back to the original firmware">
      <p>You can go back at any time. Crumar offers its own firmware as an updater for Mac and Windows.</p>
      <ol class="steps">
        <li>Download the firmware updater from
          <a href="https://www.crumar.it/?a=support&amp;b=46" rel="noopener" target="_blank">Crumar's support page for the
            DK61</a>.</li>
        <li><strong>Before you open the updater, start the update mode:</strong> connect the DK61 by USB, hold SHIFT and
          press MANUAL. The drive RPI-RP2 appears.</li>
        <li>Run the updater, click START and wait until it is done. After that, this editor no longer finds the DK61.</li>
      </ol>
      <p>If the updater says “device not found”, the DK61 is not in update mode. Hold SHIFT and press MANUAL, wait for the
        drive RPI-RP2, then click RETRY.</p>
      <p class="hint">More about the device: <a href="https://www.crumar.it/?a=showproduct&amp;b=46" rel="noopener"
                                               target="_blank">Crumar's product page for the DK61</a>.</p>
    </PanelSection>
  </main>
</template>

<style scoped>
.steps {
    display: grid;
    gap: 24px;
    margin: 24px 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
}

.steps li {
    counter-increment: step;
    position: relative;
    min-height: 32px;
    padding: 4px 0 0 48px;
}

ul.steps {
    gap: 16px;
}

ul.steps li {
    min-height: 0;
    padding-left: 24px;
}

.steps li::before {
    content: counter(step);
    position: absolute;
    inset: 0 auto auto 0;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--fill);
    color: hsl(0 0% 100%);
    font-weight: 700;
    line-height: 32px;
    text-align: center;
}

ul.steps li::before {
    content: '';
    top: 12px;
    width: 8px;
    height: 8px;
}

.steps p, .steps button, .steps .button {
    margin: 8px 0 0;
}
</style>

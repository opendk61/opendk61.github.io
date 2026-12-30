<script lang="ts" setup>
import {computed, onScopeDispose, ref, shallowRef, watch} from 'vue'
import AboutView from './components/AboutView.vue'
import ConfigView from './components/ConfigView.vue'
import DebugView from './components/DebugView.vue'
import InstallView from './components/InstallView.vue'
import ModeView from './components/ModeView.vue'
import PresetBar from './components/PresetBar.vue'
import {decodeRaw, type Raw} from './lib/debug'
import type {Preset} from './lib/presets'
import {useAssignments} from './lib/useAssignments'
import {useDevice} from './lib/useDevice'
import {useSettings} from './lib/useSettings'
import {useVersion} from './lib/useVersion'
import {decodeKey, type KeyPress} from './lib/velocity'
import {versionText} from './lib/version'

// ---- Tabs. The active one is part of the address, so that it survives a reload. ----
const TABS = {mode: 'Mode', config: 'Config', debug: 'Debug', install: 'Install', about: 'About'}
type Tab = keyof typeof TABS

function tabFromAddress(): Tab {
  const name = location.hash.slice(1)
  return name in TABS ? (name as Tab) : 'mode'
}

const tab = ref(tabFromAddress())
const readAddress = () => (tab.value = tabFromAddress())
window.addEventListener('hashchange', readAddress)
onScopeDispose(() => window.removeEventListener('hashchange', readAddress))

// ---- Device ----
const raw = shallowRef<Raw | null>(null)
const lastKey = shallowRef<KeyPress | null>(null)
const {supported, connected, error, connect, send} = useDevice({
  onRaw: (bytes) => (raw.value = decodeRaw(bytes)),
  onSettings: (bytes) => receive(bytes),
  onKey: (bytes) => (lastKey.value = decodeKey(bytes)),
  onAssignments: (bytes) => receiveAssignments(bytes),
  onVersion: (bytes) => receiveVersion(bytes),
})
const {version, receive: receiveVersion} = useVersion(connected, send)
watch(connected, () => (raw.value = lastKey.value = null))

// Install and About have nothing to set, so go on to the settings. Only after a click, not when it reconnects by itself.
async function connectByHand() {
  await connect()
  if (connected.value && (tab.value === 'install' || tab.value === 'about')) location.hash = 'mode'
}

const showsSettings = computed(() => tab.value === 'mode' || tab.value === 'config')
const {settings, preset, outdated, receive, change, select} = useSettings(showsSettings, connected, send)
const {assignments, reload, receive: receiveAssignments, assign} = useAssignments(showsSettings, connected, send)

watch(preset, reload)
// Each preset has its own tone, see style.css. The other tabs are the same for all presets, so they are grey.
const tone = computed(() => (showsSettings.value ? String(preset.value ?? 1) : 'none'))
watch(tone, (name) => (document.documentElement.dataset.preset = name), {immediate: true})

function load(file: Preset) {
  change(file.settings)
  assign(file.assignments)
}

const status = computed(() => {
  if (connected.value) return version.value ? `Connected, firmware ${versionText(version.value)}` : 'Connected'
  return error.value || 'Not connected'
})
</script>

<template>
  <header class="top">
    <div class="brand">
      <h1>OpenDK61 <span>Editor</span></h1>
      <div class="status">
        <span role="status">{{ status }}</span>
        <button v-if="!connected" :disabled="!supported" class="primary" @click="connectByHand">Connect</button>
      </div>
    </div>
    <div class="bar">
      <nav aria-label="View" class="nav">
        <a v-for="(title, name) in TABS" :key="name" :aria-current="tab === name ? 'page' : undefined" :href="`#${name}`">
          {{ title }}
        </a>
      </nav>
      <PresetBar v-if="showsSettings" :assignments="assignments" :preset="preset" :settings="settings" @load="load" @select="select"/>
    </div>
  </header>

  <p v-if="!supported" class="warning" role="alert">
    <strong>This browser cannot talk to the DK61.</strong> It does not support Web MIDI. Please open this page in Chrome,
    Edge, Opera or Firefox on a computer. Safari does not work, and neither does any browser on an iPhone or iPad.
  </p>
  <template v-else-if="showsSettings">
    <p v-if="!connected" class="notice">Connect the DK61 to change its settings here.</p>
    <p v-else-if="!settings && outdated" class="notice">The DK61 does not report its settings. It needs a newer
      firmware for this.</p>
  </template>

  <!-- The key: another preset starts afresh, without values that are still on their way -->
  <ModeView v-if="tab === 'mode'" :key="`mode-${preset}`" :assignments="assignments" :settings="settings" @assign="assign" @change="change"/>
  <ConfigView v-else-if="tab === 'config'" :key="`config-${preset}`" :last-key="lastKey" :settings="settings" @change="change"/>
  <DebugView v-else-if="tab === 'debug'" :connected="connected" :raw="raw" :send="send"/>
  <InstallView v-else-if="tab === 'install'" :connected="connected" :send="send" :version="version"/>
  <AboutView v-else/>
</template>

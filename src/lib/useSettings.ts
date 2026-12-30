import {onScopeDispose, type Ref, ref, shallowRef, watch} from 'vue'
import {CMD} from './protocol'
import {decodePreset, decodeSettings, encodeSettings, type Settings} from './settings'

const ASK_EVERY_MS = 500

/** The settings live on the device. They can also be changed there, so keep asking for them while they are visible. */
export function useSettings(visible: Ref<boolean>, connected: Ref<boolean>, send: (command: number, data?: number[]) => void) {
    const settings = shallowRef<Settings | null>(null) // null = not known
    const preset = ref<number | null>(null) // the active one, null = not known
    const outdated = ref(false) // the firmware does not answer
    let unanswered = 0

    function ask() {
        if (!connected.value || !visible.value) return
        outdated.value = !settings.value && unanswered >= 2
        unanswered++
        send(CMD.getSettings)
    }

    watch([connected, visible], ([isConnected]) => {
        if (!isConnected) settings.value = preset.value = null
        unanswered = 0
        outdated.value = false
        ask()
    }, {immediate: true})
    const timer = window.setInterval(ask, ASK_EVERY_MS)
    onScopeDispose(() => clearInterval(timer))

    return {
        settings,
        preset,
        outdated,
        receive(bytes: number[]) {
            settings.value = decodeSettings(bytes)
            preset.value = decodePreset(bytes)
        },
        select: (preset: number) => send(CMD.selectPreset, [preset]),
        change: (changes: Partial<Settings>) => send(CMD.changeSettings, encodeSettings(changes)),
    }
}

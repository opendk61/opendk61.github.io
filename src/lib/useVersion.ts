import {onScopeDispose, type Ref, shallowRef, watch} from 'vue'
import {CMD} from './protocol'
import {decodeVersion, type Version} from './version'

const ASK_EVERY_MS = 500, TRIES = 4

/** The version of the firmware on the device. undefined = not known yet, null = too old to tell. */
export function useVersion(connected: Ref<boolean>, send: (command: number, data?: number[]) => void) {
    const version = shallowRef<Version | null | undefined>()
    let timer = 0

    function ask(triesLeft: number) {
        if (version.value) return
        if (!triesLeft) {
            version.value = null
            return
        }
        send(CMD.getVersion)
        timer = window.setTimeout(ask, ASK_EVERY_MS, triesLeft - 1)
    }

    watch(connected, (isConnected) => {
        clearTimeout(timer)
        version.value = undefined
        if (isConnected) ask(TRIES)
    }, {immediate: true})
    onScopeDispose(() => clearTimeout(timer))

    return {version, receive: (bytes: number[]) => (version.value = decodeVersion(bytes))}
}

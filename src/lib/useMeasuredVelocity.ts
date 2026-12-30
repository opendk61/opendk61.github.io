import {onScopeDispose, type Ref, ref, watch} from 'vue'
import {CMD} from './protocol'
import type {Version} from './version'

export const MEASURES_SINCE: Version = [0, 1, 4] // older firmware ignores the command
const REPEAT_EVERY_MS = 1000

/**
 * While it is wanted, all keys play with their measured velocity, also in the key mode organ. The device stops by itself
 * 5 s after the last message. A hidden page counts as not wanted: browsers slow down its timers, so it could not keep
 * its word.
 */
export function useMeasuredVelocity(wanted: Ref<boolean>, connected: Ref<boolean>, send: (command: number, data?: number[]) => void) {
    const visible = ref(!document.hidden)
    const look = () => (visible.value = !document.hidden)
    document.addEventListener('visibilitychange', look)

    let timer = 0
    const start = () => send(CMD.measure, [1])
    const stop = () => {
        if (!timer) return
        clearInterval(timer)
        timer = 0
        send(CMD.measure, [0])
    }

    // At once, because a page that is being closed does not get to do anything later
    watch(() => wanted.value && connected.value && visible.value, (on) => {
        stop()
        if (!on) return
        start()
        timer = window.setInterval(start, REPEAT_EVERY_MS)
    }, {immediate: true, flush: 'sync'})

    onScopeDispose(() => {
        document.removeEventListener('visibilitychange', look)
        stop()
    })
}

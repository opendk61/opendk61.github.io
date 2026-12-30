import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {effectScope, ref} from 'vue'
import {CMD} from './protocol'
import {useMeasuredVelocity} from './useMeasuredVelocity'

const page = Object.assign(new EventTarget(), {hidden: false})
const show = (visible: boolean) => {
    page.hidden = !visible
    page.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('document', page)
    vi.stubGlobal('window', globalThis)
})
afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

it('repeats itself while the curve is on the screen, and stops at once when it is not', () => {
    const wanted = ref(false), connected = ref(true), scope = effectScope()
    let sent: number[] = []
    const during = (action: () => void) => {
        sent = []
        action()
        return sent
    }
    scope.run(() => useMeasuredVelocity(wanted, connected, (command, [on] = []) => {
        expect(command).toBe(CMD.measure)
        sent.push(on!)
    }))
    const wait = () => vi.advanceTimersByTime(3000)

    expect(during(wait)).toEqual([])
    expect(during(() => (wanted.value = true))).toEqual([1])
    expect(during(wait)).toEqual([1, 1, 1])
    expect(during(() => show(false))).toEqual([0])
    expect(during(wait)).toEqual([])
    expect(during(() => show(true))).toEqual([1])
    expect(during(() => (wanted.value = false))).toEqual([0])
    wanted.value = true
    connected.value = false
    expect(during(wait)).toEqual([])
    expect(during(() => (connected.value = true))).toEqual([1])
    expect(during(() => scope.stop())).toEqual([0])
    expect(during(wait)).toEqual([])
})

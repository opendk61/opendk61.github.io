// The same formulas as in firmware/src/device/keyboard/velocity.cpp, to draw the curve.
import type {Settings} from './settings'

export type Curve = Pick<Settings, 'inMin' | 'inMax' | 'centerIn' | 'centerOut' | 'lowerBias' | 'upperBias' | 'outMin' | 'outMax'>

export interface KeyPress {
    ms: number // time between the two contacts, 0 = not measured
    velocity: number // MIDI value, 0..127
}

const SLOWEST = 1000 // ms, counts as in = 0
const FASTEST = 1 // ms, counts as in = 1

const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))

/** The report of the device about one key */
export const decodeKey = (data: number[]): KeyPress => ({
    ms: (data[1]! | (data[2]! << 7) | (data[3]! << 14)) / 1000,
    velocity: data[4]!,
})

/** Travel time in ms to in: 0 = slow, 1 = fast. Logarithmic. */
export const inputFor = (ms: number) => clamp(Math.log(SLOWEST / ms) / Math.log(SLOWEST / FASTEST))
export const timeFor = (input: number) => SLOWEST * (FASTEST / SLOWEST) ** input

export const formatTime = (ms: number) => `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`

const bend = (x: number, bias: number) => x / ((1 / bias - 2) * (1 - x) + 1)

/** From 0 up to the center, and from there up to 1 */
const twoParts = (x: number, c: Curve) => x < c.centerIn
    ? c.centerOut * bend(x / c.centerIn, c.lowerBias)
    : c.centerOut + (1 - c.centerOut) * bend((x - c.centerIn) / (1 - c.centerIn), c.upperBias)

/** The center as in and out */
export const centerOf = (c: Curve) => ({
    input: c.inMin + (c.inMax - c.inMin) * c.centerIn,
    output: c.outMin + (c.outMax - c.outMin) * c.centerOut,
})

/** In (0..1) to out (0..127) */
export function outputFor(input: number, c: Curve) {
    const x = clamp((input - c.inMin) / (c.inMax - c.inMin))
    return c.outMin + (c.outMax - c.outMin) * twoParts(x, c)
}

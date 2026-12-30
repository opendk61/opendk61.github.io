// These bytes come from the firmware in the simulator: SHIFT and bit 15 pressed,
// control i at 100 + i * 300, C4 pressed halfway and C7 all the way.
import {expect, it} from 'vitest'
import {BUTTONS, decodeRaw, KNOB_ORDER, KNOBS, lampData, PINS} from './debug'

const bytes = [127, 63, 1, 100, 0, 16, 3, 60, 5, 104, 7, 20, 10, 64, 12, 108, 14, 24, 17, 68, 19, 112, 21, 28, 24, 72, 26, 116, 28, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 64, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0, 1, 0, 4, 0, 0, 0, 127, 123, 127, 127, 15]

it('reads the raw data of the firmware', () => {
    const raw = decodeRaw(bytes)
    expect(raw.buttons.flatMap((on, i) => (on ? [i] : []))).toEqual([13, 15])
    expect(raw.knobs).toEqual(raw.knobs.map((_, i) => 100 + i * 300))
    expect(raw.keys.filter((k) => k.upper || k.lower)).toEqual([
        {note: 60, upper: true, lower: false},
        {note: 96, upper: true, lower: true},
    ])
})
it('reads the filtered controls if the firmware sends them', () => {
    expect(decodeRaw(bytes).filtered).toBeNull()
    const filtered = Array.from({length: 13}, (_, i) => [i, 1, i * 10]).flat()
    expect(decodeRaw([...bytes, ...filtered]).filtered).toEqual(
        Array.from({length: 13}, (_, i) => ({position: 128 + i, midi: i * 10})),
    )
})
it('has a name for everything', () => {
    expect([BUTTONS.length, KNOBS.length, PINS.length]).toEqual([16, 13, 30])
    expect([...KNOB_ORDER].sort((a, b) => a - b)).toEqual(KNOBS.map((_, i) => i))
})
it('packs lamp commands into 7 bits', () => expect(lampData([0, 16], 127, 9999)).toEqual([0, 127, 127, 16, 127, 127]))

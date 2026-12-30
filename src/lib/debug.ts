// Raw data of the device. Counterpart of firmware/src/app/editor/editor.cpp.

export interface Raw {
    buttons: boolean[] // 16, true = pressed
    knobs: number[] // 13, 0..4095
    keys: { note: number; upper: boolean; lower: boolean }[] // 61
    pins: ('high' | 'low' | 'both')[] // GP0..GP29, both = has changed
    filtered: { position: number; midi: number }[] | null // 13, 0..4095 and 0..127, null = older firmware
}

export function decodeRaw(data: number[]): Raw {
    let i = 0
    // 7 bits per byte, lowest first. No <<, because JS cuts it off after 32 bits.
    const get = (bytes: number) => {
        let v = 0
        for (let k = 0; k < bytes; k++) v += (data[i++] ?? 0) * 2 ** (7 * k)
        return v
    }
    const bit = (v: number, n: number) => Math.floor(v / 2 ** n) % 2 === 1

    const pressed = get(3)
    const knobs = Array.from({length: 13}, () => get(2))
    const columns = Array.from({length: 8}, () => get(4))
    const high = get(5)
    const low = get(5)
    const filtered = i < data.length ? Array.from({length: 13}, () => ({position: get(2), midi: get(1)})) : null
    return {
        buttons: Array.from({length: 16}, (_, b) => !bit(pressed, b)),
        knobs,
        keys: Array.from({length: 61}, (_, n) => {
            const key = n + 27
            const column = columns[key % 8]!
            const group = Math.floor(key / 8)
            return {note: n + 36, upper: bit(column, group), lower: bit(column, group + 11)}
        }),
        pins: Array.from({length: 30}, (_, p) => (bit(high, p) ? (bit(low, p) ? 'both' : 'high') : 'low')),
        filtered,
    }
}

/** Data for the lamp command: brightness 0..127, fade time in ms (steps of 20 ms) */
export const lampData = (lamps: number[], brightness: number, fadeMs = 0) =>
    lamps.flatMap((lamp) => [lamp, Math.round(brightness), Math.min(127, Math.round(fadeMs / 20))])

export const BUTTONS = [
    'HM-FS contact A', 'HM-FS contact B', 'Sustain pedal', 'Perc. Third', 'Perc. Fast', 'Perc. Soft', 'Manual', 'Perc. On',
    'Type', 'Vib&Cho', 'Rotary', 'Prog –', 'Prog +', 'Shift', 'unknown', 'unknown',
]

export const KNOBS = [
    'Drawbar 3', 'Drawbar 2', 'Drawbar 1', 'Drawbar 4', 'Drawbar 8', 'Drawbar 5', 'Drawbar 7', 'Drawbar 6',
    'Drawbar 9', 'Swell pedal', 'Reverb', 'Volume', 'Drive',
]
/** From left to right, as on the device */
export const KNOB_ORDER = [2, 1, 0, 3, 5, 7, 6, 4, 8, 11, 10, 12, 9]

export const PINS = [
    'MIDI OUT', '', 'Keys clock', 'Keys latch', 'Keys data in', 'Keys data out', 'Panel clock', 'Panel latch',
    'Panel data out', 'Panel data in', 'Controls select 0', 'Controls select 1', 'Controls select 2', 'Controls 0–7 (off = active)',
    'Controls 8–12 (off = active)', 'Rotary lamp', '', '', 'Keys column 0', 'Keys column 1', 'Keys column 2', 'Keys column 3',
    'Keys column 4', 'Keys column 5', 'Keys column 6', 'Keys column 7', 'Controls analog', '', '', '',
]

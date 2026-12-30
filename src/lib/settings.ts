// Settings of the device. Counterpart of firmware/src/app/editor/editor.cpp, described in firmware/docs/protocol.md.
//
// To add a setting, extend Settings and FIELDS here and give it the same number in the firmware.

export interface Settings {
    channel: number // 1..16, of the notes
    controlChannel: number // 1..16, of all controls without a channel of their own
    organVelocity: number // 1..127, of all notes in the mode ORGAN
    mode: number // index in MODES
    transpose: number // -7..7 semitones
    octave: number // -3..3
    customVelocity: number // 0 = Crumar's curve, 1 = the values below
    inMin: number // 0..1, slower is as quiet as it gets
    inMax: number // 0..1, faster is as loud as it gets, more than inMin
    centerIn: number // 0.05..0.95, where the two parts of the curve meet, relative to inMin and inMax
    centerOut: number // 0..1, relative to outMin and outMax
    lowerBias: number // 0.05..0.95, output halfway through the lower part, 0.5 = straight
    upperBias: number // 0.05..0.95
    outMin: number // MIDI value, 0..127
    outMax: number // MIDI value, 0..127
    rotaryAnimation: number // 0 = the light shows the speed as brightness, 1 = it turns along
    bareLeds: number // 0..1, brightness
    buttonLeds: number // 0..1, brightness
    split: number // 1 = the lower keys use the values below instead of channel, octave, mode and organVelocity
    splitKey: number // 1..60, the lowest key of the upper part
    lowerChannel: number // 1..16
    lowerOctave: number // -3..3
    lowerMode: number // index in MODES
    lowerOrganVelocity: number // 1..127
}

interface Field {
    number: number // in the protocol, never used again for something else
    zero: number // is added, so that negative values fit into 7 bits
    min: number // the device ignores everything outside of min and max
    max: number
    step?: number // the smallest change, 1 if missing
}

const FIELDS: Record<keyof Settings, Field> = {
    channel: {number: 1, zero: 0, min: 1, max: 16},
    mode: {number: 2, zero: 0, min: 0, max: 1},
    transpose: {number: 3, zero: 64, min: -7, max: 7},
    octave: {number: 4, zero: 64, min: -3, max: 3},
    customVelocity: {number: 5, zero: 0, min: 0, max: 1},
    inMin: {number: 6, zero: 0, min: 0, max: 1, step: 0.01},
    inMax: {number: 7, zero: 0, min: 0, max: 1, step: 0.01},
    outMin: {number: 9, zero: 0, min: 0, max: 127},
    outMax: {number: 10, zero: 0, min: 0, max: 127},
    centerIn: {number: 13, zero: 0, min: 0.05, max: 0.95, step: 0.01},
    centerOut: {number: 14, zero: 0, min: 0, max: 1, step: 0.01},
    lowerBias: {number: 15, zero: 0, min: 0.05, max: 0.95, step: 0.01},
    upperBias: {number: 16, zero: 0, min: 0.05, max: 0.95, step: 0.01},
    rotaryAnimation: {number: 17, zero: 0, min: 0, max: 1},
    bareLeds: {number: 18, zero: 0, min: 0, max: 1, step: 0.01},
    buttonLeds: {number: 19, zero: 0, min: 0, max: 1, step: 0.01},
    controlChannel: {number: 20, zero: 0, min: 1, max: 16},
    split: {number: 22, zero: 0, min: 0, max: 1},
    splitKey: {number: 23, zero: 0, min: 1, max: 60},
    lowerChannel: {number: 24, zero: 0, min: 1, max: 16},
    lowerOctave: {number: 25, zero: 64, min: -3, max: 3},
    lowerMode: {number: 26, zero: 0, min: 0, max: 1},
    organVelocity: {number: 28, zero: 0, min: 1, max: 127},
    lowerOrganVelocity: {number: 29, zero: 0, min: 1, max: 127},
}
export const SETTING_NAMES = Object.keys(FIELDS) as (keyof Settings)[]

export const MODES = [
    {name: 'Piano', text: 'Velocity sensitive. The note ends when the key is all the way up.'},
    {name: 'Organ', text: 'Triggers early, at the upper contact, and always with the same velocity.'},
]
export const ORGAN = 1 // index in MODES

// ---- Keys, counted from 0 = C2, the lowest one ----
export const KEYS = 61
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const keyName = (key: number) => `${NOTES[key % 12]}${Math.floor(key / 12) + 2}`
export const isBlack = (key: number) => NOTES[key % 12]!.length > 1

export const encodeSettings = (changes: Partial<Settings>): number[] =>
    SETTING_NAMES.flatMap((name) => {
        const value = changes[name]
        const {number, zero, step = 1} = FIELDS[name]
        return value === undefined ? [] : [number, Math.round(value / step) + zero]
    })

/** What is wrong with a value, null if nothing is */
export function settingProblem(name: keyof Settings, value: unknown): string | null {
    const {min, max, step = 1} = FIELDS[name]
    const fits = typeof value === 'number' && value >= min && value <= max && (step < 1 || Number.isInteger(value))
    return fits ? null : `must be a ${step < 1 ? '' : 'whole '}number from ${min} to ${max}`
}

const PRESET = 30 // is reported with the settings, but changed with a command of its own

/** The active preset, 1 to 4. null if the firmware does not have any yet. */
export function decodePreset(data: number[]): number | null {
    for (let i = 0; i + 1 < data.length; i += 2) if (data[i] === PRESET) return data[i + 1]!
    return null
}

/** null if a setting is missing. Unknown numbers of a newer firmware are skipped. */
export function decodeSettings(data: number[]): Settings | null {
    const values = new Map<number, number>()
    for (let i = 0; i + 1 < data.length; i += 2) values.set(data[i]!, data[i + 1]!)
    const settings: Partial<Settings> = {}
    for (const name of SETTING_NAMES) {
        const {number, zero, step = 1} = FIELDS[name]
        const value = values.get(number)
        if (value === undefined) return null
        settings[name] = Number(((value - zero) * step).toFixed(2)) // without rounding errors like 0.29000000000000004
    }
    return settings as Settings
}

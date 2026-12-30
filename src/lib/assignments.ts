// What each control sends. Counterpart of firmware/src/app/assignments, described in firmware/docs/protocol.md.

export const CC_OFF = 127 // sends nothing
export const LAST_CC = 119
export const AUTO = 0 // the channel all controls share, see Settings.controlChannel

export const MODES = ['Crumar', 'Toggle', 'Momentary'] as const
export const CRUMAR = 0, TOGGLE = 1, MOMENTARY = 2
const CLICK = 3 // a short pulse. Gone, but still in older firmware and preset files

/** What has become of a mode of older versions */
export const currentMode = (mode: number) => (mode === CLICK ? MOMENTARY : mode)

export interface Assignment {
    cc: number // 0..119 or CC_OFF
    channel: number // 1..16 or AUTO
    mode: number // index in MODES
}

export interface Control {
    id: number // in the protocol
    label: string
    modes: number[] // empty = a slider or knob
}

export const SETS = ['Upper', 'Lower', 'Pedals']
export const DRAWBARS = ['16′', '5⅓′', '8′', '4′', '2⅔′', '2′', '1⅗′', '1⅓′', '1′']
export const drawbarId = (set: number, drawbar: number) => set * DRAWBARS.length + drawbar

const knob = (id: number, label: string): Control => ({id, label, modes: []})
const button = (id: number, label: string, ...modes: number[]): Control => ({id, label, modes})

export const KNOBS = [knob(27, 'Volume'), knob(28, 'Reverb'), knob(29, 'Drive')]
export const SWITCHES = [
    button(30, 'Percussion On', TOGGLE, MOMENTARY),
    button(31, 'Percussion Soft', TOGGLE, MOMENTARY),
    button(32, 'Percussion Fast', TOGGLE, MOMENTARY),
    button(33, 'Percussion Third', TOGGLE, MOMENTARY),
    button(34, 'Vib&Cho Upper', TOGGLE, MOMENTARY),
    button(35, 'Vib&Cho Lower', TOGGLE, MOMENTARY),
]
export const ROTARY = button(36, 'Rotary', CRUMAR, TOGGLE, MOMENTARY)
export const TYPE = button(37, 'Type', CRUMAR, TOGGLE, MOMENTARY)

export const CONTROL_COUNT = 42 // 38 to 40 are free, 41 is the swell pedal, it cannot be changed here yet

/** The device never changes these */
export const isFree = (id: number) => id >= 38 && id <= 40

/** The name of a control, and the modes it can have */
export function describeControl(id: number): { name: string; modes: number[] } {
    const control = [...KNOBS, ...SWITCHES, ROTARY, TYPE].find((c) => c.id === id)
    const set = SETS[Math.floor(id / DRAWBARS.length)]
    const name = control?.label ?? (set ? `${set} drawbar ${DRAWBARS[id % DRAWBARS.length]}` : 'not in the editor')
    return {name, modes: control?.modes.length ? control.modes : [CRUMAR]}
}

/** What is printed on the panel. The same as in firmware/src/app/assignments/assignments.cpp. */
export function crumarAssignment(id: number): Assignment {
    const CCS: Record<number, number> = {
        18: 33, 19: 35, 27: 7, 28: 91, 29: 76, 30: 66, 31: 70, 32: 71, 33: 72, 34: 31, 35: 30, 36: 1, 37: 73,
    }
    const cc = id < 18 ? 12 + id : CCS[id] ?? CC_OFF
    return {cc, channel: AUTO, mode: SWITCHES.some((c) => c.id === id) ? TOGGLE : CRUMAR}
}

export const isSame = (a: Assignment, b: Assignment) => a.cc === b.cc && a.channel === b.channel && a.mode === b.mode

export const encodeAssignment = (id: number, a: Assignment): number[] => [id, a.cc, a.channel, a.mode]

/** By id. null if one is missing. Unknown ones of a newer firmware are skipped. */
export function decodeAssignments(data: number[]): Assignment[] | null {
    const all: Assignment[] = []
    for (let i = 0; i + 3 < data.length; i += 4)
        if (data[i]! < CONTROL_COUNT) all[data[i]!] = {cc: data[i + 1]!, channel: data[i + 2]!, mode: currentMode(data[i + 3]!)}
    for (let id = 0; id < CONTROL_COUNT; id++) if (!all[id]) return null
    return all
}

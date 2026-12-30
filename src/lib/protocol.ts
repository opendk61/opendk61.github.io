// Messages of the device, described in firmware/docs/protocol.md.

/** bit = the number of the lamp in the protocol */
export const LAMPS: { bit: number; label: string }[] = [
    {bit: 2, label: 'Upper'},
    {bit: 3, label: 'Lower'},
    {bit: 4, label: 'Pedals'},
    {bit: 9, label: 'Vibrato on'},
    {bit: 15, label: 'Vibrato 1'},
    {bit: 0, label: 'Vibrato 2'},
    {bit: 10, label: 'Vibrato 3'},
    {bit: 11, label: 'Vibrato 4'},
    {bit: 12, label: 'Vibrato 5'},
    {bit: 13, label: 'Vibrato 6'},
    {bit: 1, label: 'Percussion'},
    {bit: 5, label: 'Perc. Soft'},
    {bit: 7, label: 'Perc. Fast'},
    {bit: 6, label: 'Perc. Harmonic'},
    {bit: 16, label: 'Rotary'},
    {bit: 8, label: 'Transpose/octave'},
    {bit: 14, label: 'TYPE button (assumed)'},
]

const HEADER = [0xf0, 0x7d, 0x44, 0x4b]
export const CMD = {bootloader: 5, debug: 7, lamp: 8, getSettings: 0x10, changeSettings: 0x11, getAssignments: 0x12, changeAssignments: 0x13, selectPreset: 0x14, getVersion: 0x15, measure: 0x16} as const
export const REPLY = {raw: 0x47, settings: 0x50, keyPress: 0x51, assignments: 0x52, version: 0x53} as const

export const message = (command: number, data: number[] = []) => [...HEADER, command, ...data, 0xf7]

export function parseMessage(raw: ArrayLike<number>): { command: number; data: number[] } | null {
    const a = Array.from(raw)
    if (a.length < 6 || HEADER.some((h, i) => a[i] !== h) || a[a.length - 1] !== 0xf7) return null
    return {command: a[4]!, data: a.slice(5, -1)}
}

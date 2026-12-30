// A preset as a file: everything the tabs Mode and Config show. The four presets themselves live on the device.
import {type Assignment, CONTROL_COUNT, encodeAssignment} from './assignments'
import {encodeSettings, type Settings, SETTING_NAMES} from './settings'

export const PRESETS = 4
const FORMAT = 'dk61-preset', VERSION = 1

export interface Preset {
    settings: Partial<Settings>
    assignments: Record<number, Assignment> // by id
}

export const writePreset = (settings: Settings, assignments: Assignment[]): string =>
    JSON.stringify({format: FORMAT, version: VERSION, settings, assignments}, null, 2)

const isByte = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 127
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/**
 * null if the file is not a preset or has a value that cannot be sent. What it does not contain is left out, and what
 * is not known here is skipped, so that files of older and newer editors work too.
 */
export function readPreset(text: string): Preset | null {
    let file: unknown
    try {
        file = JSON.parse(text)
    } catch {
        return null
    }
    if (!isObject(file) || file.format !== FORMAT || file.version !== VERSION) return null
    if (!isObject(file.settings) || !Array.isArray(file.assignments)) return null

    const settings: Partial<Settings> = {}
    for (const name of SETTING_NAMES) {
        const value = file.settings[name]
        if (value === undefined) continue
        if (typeof value !== 'number' || !encodeSettings({[name]: value}).every(isByte)) return null
        settings[name] = value
    }
    const assignments: Record<number, Assignment> = {}
    for (const [id, a] of file.assignments.slice(0, CONTROL_COUNT).entries()) {
        if (!isObject(a)) return null
        const {cc, channel, mode} = a as unknown as Assignment
        assignments[id] = {cc, channel, mode}
        if (!encodeAssignment(id, assignments[id]).every(isByte)) return null
    }
    return {settings, assignments}
}

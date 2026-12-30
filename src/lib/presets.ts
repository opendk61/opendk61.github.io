// Presets as a file: everything the tabs Mode and Config show, of one preset or of all four. The presets themselves live
// on the device, see presetTransfer.ts.
import {type Assignment, AUTO, CC_OFF, CONTROL_COUNT, currentMode, describeControl, LAST_CC} from './assignments'
import {type Settings, SETTING_NAMES, settingProblem} from './settings'

export const PRESETS = 4
const ONE = 'dk61-preset', ALL = 'dk61-presets', VERSION = 1

export interface Preset {
    settings: Partial<Settings>
    assignments: Record<number, Assignment> // by id
}

/** A preset as the device reports it, so nothing is missing */
export interface FullPreset {
    settings: Settings
    assignments: Assignment[]
}

export const writePreset = ({settings, assignments}: FullPreset): string =>
    JSON.stringify({format: ONE, version: VERSION, settings, assignments}, null, 2)

export const writeAllPresets = (presets: FullPreset[]): string =>
    JSON.stringify({format: ALL, version: VERSION, presets}, null, 2)

/** The message tells the user what is wrong with the file. */
export class InvalidPreset extends Error {}

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

/** What the file says, shortened */
function quote(value: unknown): string {
    if (value === undefined) return 'missing'
    const text = JSON.stringify(value)
    return text.length > 20 ? `${text.slice(0, 20)}…` : text
}

function parse(text: string): unknown {
    try {
        return JSON.parse(text)
    } catch (error) {
        // Every browser words this differently, and some do not say where it is
        const reason = String(error)
        const line = /line (\d+) column/.exec(reason)?.[1]
        const position = /at position (\d+)/.exec(reason)?.[1]
        const where = line ?? (position && text.slice(0, Number(position)).split('\n').length)
        throw new InvalidPreset(where ? `The file is not valid JSON, see line ${where}.` : 'The file is not valid JSON.')
    }
}

function readSettings(values: Record<string, unknown>): Partial<Settings> {
    if ('autoChannel' in values) values.controlChannel ??= values.autoChannel // its former name

    const settings: Partial<Settings> = {}
    for (const name of SETTING_NAMES) {
        const value = values[name]
        if (value === undefined) continue
        const problem = settingProblem(name, value)
        if (problem) throw new InvalidPreset(`"${name}" ${problem}, but it is ${quote(value)}.`)
        settings[name] = value as number
    }
    return settings
}

function readAssignment(id: number, value: unknown): Assignment {
    const {name, modes} = describeControl(id)
    const place = `assignments[${id}] (${name})`
    if (!isObject(value)) throw new InvalidPreset(`${place} must have "cc", "channel" and "mode".`)

    const {cc, channel} = value
    const mode = currentMode(value.mode as number)
    const isWhole = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max
    if (!isWhole(cc, LAST_CC) && cc !== CC_OFF)
        throw new InvalidPreset(`${place}: "cc" must be 0 to ${LAST_CC}, or ${CC_OFF} for off, but it is ${quote(cc)}.`)
    if (!isWhole(channel, 16))
        throw new InvalidPreset(`${place}: "channel" must be 1 to 16, or ${AUTO} for auto, but it is ${quote(channel)}.`)
    if (!modes.includes(mode))
        throw new InvalidPreset(`${place}: "mode" must be ${modes.join(' or ')}, but it is ${quote(value.mode)}.`)
    return {cc, channel, mode}
}

function readContent(values: Record<string, unknown>): Preset {
    if (!isObject(values.settings)) throw new InvalidPreset('The file has no "settings".')
    if (!Array.isArray(values.assignments)) throw new InvalidPreset('The file has no "assignments".')

    const preset: Preset = {
        settings: readSettings(values.settings),
        assignments: Object.fromEntries(
            values.assignments.slice(0, CONTROL_COUNT).map((value, id) => [id, readAssignment(id, value)])),
    }
    checkRange(preset)
    return preset
}

/** @param current applies to the settings that are not in the file */
export function checkRange({settings}: Preset, current: Partial<Settings> = {}) {
    const {inMin, inMax} = {...current, ...settings}
    if (inMin !== undefined && inMax !== undefined && Math.round(inMin * 100) >= Math.round(inMax * 100))
        throw new InvalidPreset(`"inMin" must be less than "inMax", but they are ${inMin} and ${inMax}.`)
}

/** Only one end of the range is in the file, so whether it is valid depends on the preset it goes to */
export const needsCurrent = ({settings}: Preset) => (settings.inMin === undefined) !== (settings.inMax === undefined)

/**
 * One preset, or all of them in their order. Throws InvalidPreset if the file is something else or has a value the
 * device would ignore. What a preset does not contain is left out, and what is not known here is skipped, so that files
 * of older and newer editors work too.
 */
export function readPresets(text: string): Preset[] {
    const file = parse(text)
    if (!isObject(file) || (file.format !== ONE && file.format !== ALL))
        throw new InvalidPreset('The file is not a DK61 preset.')
    if (file.version !== VERSION)
        throw new InvalidPreset(`"version" must be ${VERSION}, but it is ${quote(file.version)}.`)
    if (file.format === ONE) return [readContent(file)]

    const {presets} = file
    if (!Array.isArray(presets) || presets.length !== PRESETS)
        throw new InvalidPreset(`"presets" must be a list of ${PRESETS} presets.`)
    return presets.map((preset, i) => {
        try {
            return readContent(isObject(preset) ? preset : {})
        } catch (error) {
            throw error instanceof InvalidPreset ? new InvalidPreset(`Preset ${i + 1}: ${error.message}`) : error
        }
    })
}

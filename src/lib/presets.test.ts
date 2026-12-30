import {expect, it} from 'vitest'
import {type Assignment, crumarAssignment} from './assignments'
import {checkRange, needsCurrent, readPresets, writeAllPresets, writePreset} from './presets'
import {decodeSettings} from './settings'

const settings = decodeSettings([1, 3, 2, 1, 3, 62, 4, 65, 5, 1, 6, 29, 7, 80, 9, 0, 10, 127, 13, 57, 14, 58, 15, 5, 16, 95, 17, 0,
    18, 100, 19, 7, 20, 16, 22, 1, 23, 24, 24, 2, 25, 63, 26, 0, 28, 100, 29, 1])!
const assignments: Assignment[] = Array.from({length: 42}, (_, id) => crumarAssignment(id))
const readPreset = (text: string) => readPresets(text)[0]!
const change = (changes: object) => JSON.stringify({...JSON.parse(writePreset({settings, assignments})), ...changes})

it('reads what it has written', () => {
    expect(readPreset(writePreset({settings, assignments}))).toEqual({settings, assignments: {...assignments}})
})
it('copes with files of older and newer editors', () => {
    expect(readPreset(change({settings: {channel: 4, unknown: 'x'}, assignments: [...assignments, {}]})))
        .toEqual({settings: {channel: 4}, assignments: {...assignments}})
})
it('understands what older editors called differently', () => {
    const click = assignments.map((a, id) => (id === 30 ? {...a, mode: 3} : a))
    const preset = readPreset(change({settings: {autoChannel: 5}, assignments: click}))
    expect(preset.settings).toEqual({controlChannel: 5})
    expect(preset.assignments[30]).toEqual({...assignments[30], mode: 2})
})
it('says what is wrong with a file', () => {
    const cases: [string, string][] = [
        ['', 'not valid JSON'],
        ['{\n  "format": "dk61-preset",\n  oops\n}', 'line 3'],
        ['null', 'not a DK61 preset'],
        ['[]', 'not a DK61 preset'],
        [change({format: 'x'}), 'not a DK61 preset'],
        [change({version: 2}), '"version" must be 1, but it is 2'],
        [change({settings: null}), 'no "settings"'],
        [change({assignments: {}}), 'no "assignments"'],
        [change({settings: {channel: '4'}}), '"channel" must be a whole number from 1 to 16, but it is "4"'],
        [change({settings: {channel: 17}}), 'but it is 17'],
        [change({settings: {channel: 1.5}}), 'but it is 1.5'],
        [change({settings: {octave: 4}}), '"octave" must be a whole number from -3 to 3, but it is 4'],
        [change({settings: {lowerBias: 0}}), '"lowerBias" must be a number from 0.05 to 0.95'],
        [change({settings: {inMin: 0.5, inMax: 0.5}}), '"inMin" must be less than "inMax"'],
        [change({assignments: [null]}), 'assignments[0] (Upper drawbar 16′) must have'],
        [change({assignments: [{cc: 1, channel: 0}]}), '"mode" must be 0, but it is missing'],
        [change({assignments: [{cc: 120, channel: 0, mode: 0}]}), '"cc" must be 0 to 119, or 127 for off, but it is 120'],
        [change({assignments: [{cc: 1, channel: 17, mode: 0}]}), '"channel" must be 1 to 16, or 0 for auto, but it is 17'],
        [change({assignments: assignments.map((a, id) => (id === 30 ? {...a, mode: 0} : a))}),
            'assignments[30] (Percussion On): "mode" must be 1 or 2, but it is 0'],
    ]
    for (const [text, message] of cases) expect(() => readPreset(text), text.slice(0, 80)).toThrow(message)
})
it('compares with the current settings what the file does not contain', () => {
    const preset = readPreset(change({settings: {inMin: 0.8}}))
    expect(preset.settings).toEqual({inMin: 0.8})
    expect(needsCurrent(preset)).toBe(true)
    expect(needsCurrent(readPreset(change({})))).toBe(false)
    expect(() => checkRange(preset, {inMin: 0.2, inMax: 0.7})).toThrow('"inMin" must be less than "inMax"')
    checkRange(preset, {inMin: 0.2, inMax: 0.9})
})
it('reads all presets from one file, in their order', () => {
    const all = [1, 2, 3, 4].map((channel) => ({settings: {...settings, channel}, assignments}))
    expect(readPresets(writeAllPresets(all))).toEqual(all.map((p) => ({...p, assignments: {...assignments}})))
})
it('refuses a file with all presets as a whole, and says which one is wrong', () => {
    const file = (presets: unknown) => JSON.stringify({format: 'dk61-presets', version: 1, presets})
    const good = {settings, assignments}
    for (const presets of [undefined, {}, [], [good, good, good], [good, good, good, good, good]])
        expect(() => readPresets(file(presets))).toThrow('"presets" must be a list of 4 presets')
    expect(() => readPresets(file([good, good, {...good, settings: {channel: 17}}, good])))
        .toThrow('Preset 3: "channel" must be a whole number from 1 to 16, but it is 17.')
    expect(() => readPresets(file([good, null, good, good]))).toThrow('Preset 2: The file has no "settings".')
})

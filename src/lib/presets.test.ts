import {expect, it} from 'vitest'
import {type Assignment, crumarAssignment} from './assignments'
import {readPreset, writePreset} from './presets'
import {decodeSettings} from './settings'

const settings = decodeSettings([1, 3, 2, 1, 3, 62, 4, 65, 5, 1, 6, 29, 7, 80, 9, 0, 10, 127, 13, 57, 14, 58, 15, 5, 16, 95, 17, 0,
    18, 100, 19, 7, 20, 16, 22, 1, 23, 24, 24, 2, 25, 63, 26, 0, 28, 100, 29, 1])!
const assignments: Assignment[] = Array.from({length: 42}, (_, id) => crumarAssignment(id))
const change = (changes: object) => JSON.stringify({...JSON.parse(writePreset(settings, assignments)), ...changes})

it('reads what it has written', () => {
    expect(readPreset(writePreset(settings, assignments))).toEqual({settings, assignments: {...assignments}})
})
it('copes with files of older and newer editors', () => {
    expect(readPreset(change({settings: {channel: 4, unknown: 'x'}, assignments: [...assignments, {}]})))
        .toEqual({settings: {channel: 4}, assignments: {...assignments}})
})
it('refuses everything else', () => {
    for (const text of ['', 'null', '[]', '{"a": 1}', change({format: 'x'}), change({version: 2}), change({settings: null}),
        change({settings: {channel: '4'}}), change({settings: {channel: 200}}), change({settings: {octave: -100}}),
        change({assignments: [null]}), change({assignments: [{cc: 1, channel: 0}]}), change({assignments: [{cc: 128, channel: 0, mode: 0}]})])
        expect(readPreset(text), text.slice(0, 80)).toBeNull()
})

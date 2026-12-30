import {expect, it} from 'vitest'
import {type Assignment, CC_OFF, CRUMAR, crumarAssignment, decodeAssignments, encodeAssignment, MOMENTARY, TOGGLE} from './assignments'

const all: Assignment[] = Array.from({length: 42}, (_, id) => ({cc: id, channel: 0, mode: CRUMAR}))
const bytes = all.flatMap((a, id) => encodeAssignment(id, a))

it('understands the assignments of the firmware', () => {
    expect(decodeAssignments(bytes)).toEqual(all)
    expect(encodeAssignment(36, {cc: 1, channel: 16, mode: MOMENTARY})).toEqual([36, 1, 16, 2])
})
it('copes with newer and older firmware', () => {
    expect(decodeAssignments([...bytes, 42, 1, 2, 3])).toEqual(all)
    expect(decodeAssignments(bytes.slice(4))).toBeNull()
})
it('turns the former click into momentary', () => {
    expect(decodeAssignments([...bytes, 36, 1, 0, 3])![36]).toEqual({cc: 1, channel: 0, mode: MOMENTARY})
})
it('knows what the panel says', () => {
    const {cc, mode} = crumarAssignment(35)
    expect([cc, mode]).toEqual([30, TOGGLE])
    expect([0, 17, 18, 19, 20, 26].map((id) => crumarAssignment(id).cc)).toEqual([12, 29, 33, 35, CC_OFF, CC_OFF])
})

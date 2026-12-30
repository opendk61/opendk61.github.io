import {expect, it} from 'vitest'
import {compareVersions, decodeVersion} from './version'

it('compares by number, not by text', () => {
    expect(compareVersions([0, 10, 0], [0, 9, 5])).toBeGreaterThan(0)
    expect(compareVersions([0, 1, 0], [1, 0, 0])).toBeLessThan(0)
    expect(compareVersions([0, 1, 0], [0, 1, 0])).toBe(0)
})

it('ignores a broken answer', () => expect(decodeVersion([1, 2])).toBeNull())

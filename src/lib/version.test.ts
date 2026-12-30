// @ts-expect-error The types of Node are not installed, only this test needs it
import {readFileSync} from 'node:fs'
import {expect, it} from 'vitest'
import {compareVersions, decodeVersion, versionOfFile} from './version'

function uf2(program: number[], blockSize: number) {
    const blocks = []
    for (let i = 0; i < program.length; i += blockSize) {
        const block = new Uint8Array(512), part = program.slice(i, i + blockSize)
        new DataView(block.buffer).setUint32(16, part.length, true)
        block.set(part, 32)
        blocks.push(...block)
    }
    return new Uint8Array(blocks)
}

it('finds the version in a file, also across two blocks', () => {
    const tag = [...'DK61 firmware\0'].map((c) => c.charCodeAt(0))
    expect(versionOfFile(uf2([...Array(250).fill(7), ...tag, 1, 20, 3, 9], 256))).toEqual([1, 20, 3])
    expect(versionOfFile(uf2(Array(600).fill(7), 256))).toBeNull()
    expect(versionOfFile(uf2(tag, 256))).toBeNull() // the end is missing
})

it('finds the version of the firmware that the editor offers', () =>
    expect(versionOfFile(readFileSync('public/dk61-custom.uf2'))).not.toBeNull())

it('compares by number, not by text', () => {
    expect(compareVersions([0, 10, 0], [0, 9, 5])).toBeGreaterThan(0)
    expect(compareVersions([0, 1, 0], [1, 0, 0])).toBeLessThan(0)
    expect(compareVersions([0, 1, 0], [0, 1, 0])).toBe(0)
})

it('ignores a broken answer', () => expect(decodeVersion([1, 2])).toBeNull())

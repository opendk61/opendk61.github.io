import {expect, it} from 'vitest'
import {CMD, message, parseMessage} from './protocol'

it('reads the messages it writes', () =>
    expect(parseMessage(message(CMD.lamp, [2, 127, 0]))).toEqual({command: CMD.lamp, data: [2, 127, 0]}))
it('ignores messages of other devices and incomplete ones', () => {
    expect(parseMessage([0xf0, 0x43, 0x44, 0x4b, 8, 0xf7])).toBeNull()
    expect(parseMessage(message(CMD.lamp).slice(0, -1))).toBeNull()
})

import {expect, it} from 'vitest'
import {decodeKey, inputFor, outputFor, timeFor} from './velocity'

// The same numbers as in firmware/test/test.cpp
it.each([
    [{inMin: 0.33, inMax: 0.9, centerIn: 0.5, centerOut: 0.5, lowerBias: 0.5, upperBias: 0.5, outMin: 0, outMax: 127}, {2: 127, 10: 75, 100: 1, 500: 0}],
    [{inMin: 0.2, inMax: 0.8, centerIn: 0.6, centerOut: 0.4, lowerBias: 0.8, upperBias: 0.25, outMin: 25.4, outMax: 101.6}, {2: 102, 10: 66, 50: 52, 400: 25}],
])('draws the curve that the firmware plays', (curve, expected) => {
    for (const [ms, midi] of Object.entries(expected)) {
        const input = inputFor(Number(ms))
        expect(timeFor(input)).toBeCloseTo(Number(ms))
        expect(Math.round(outputFor(input, curve))).toBe(midi)
    }
})

it('reads the report of a key', () => expect(decodeKey([24, 48, 106, 1, 59])).toEqual({ms: 30, velocity: 59}))

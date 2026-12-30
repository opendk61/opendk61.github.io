import {expect, it} from 'vitest'
import {decodePreset, decodeSettings, encodeSettings, keyName} from './settings'

const settings = {
    channel: 3, mode: 1, transpose: -2, octave: 1,
    customVelocity: 1, inMin: 0.29, inMax: 0.8, outMin: 0, outMax: 127, centerIn: 0.57, centerOut: 0.58, lowerBias: 0.05, upperBias: 0.95,
    rotaryAnimation: 0, bareLeds: 1, buttonLeds: 0.07, controlChannel: 16,
    split: 1, splitKey: 24, lowerChannel: 2, lowerOctave: -1, lowerMode: 0, organVelocity: 100, lowerOrganVelocity: 1,
}
const bytes = [1, 3, 2, 1, 3, 62, 4, 65, 5, 1, 6, 29, 7, 80, 9, 0, 10, 127, 13, 57, 14, 58, 15, 5, 16, 95, 17, 0, 18, 100, 19, 7, 20, 16,
    22, 1, 23, 24, 24, 2, 25, 63, 26, 0, 28, 100, 29, 1] // as the firmware sends it, see firmware/test/simulator

it('understands the settings of the firmware', () => {
    expect(decodeSettings(bytes)).toEqual(settings)
    expect(encodeSettings(settings)).toEqual(bytes)
})
it('only sends what changes', () => expect(encodeSettings({octave: -3})).toEqual([4, 61]))
it('copes with newer and older firmware', () => {
    expect(decodeSettings([99, 5, ...bytes])).toEqual(settings)
    expect(decodeSettings(bytes.slice(0, 6))).toBeNull()
})
it('knows the active preset', () => {
    expect(decodePreset([...bytes, 30, 3])).toBe(3)
    expect(decodePreset(bytes)).toBeNull()
})
it('names the keys', () => expect([0, 1, 24, 60].map(keyName)).toEqual(['C2', 'C♯2', 'C4', 'C7']))

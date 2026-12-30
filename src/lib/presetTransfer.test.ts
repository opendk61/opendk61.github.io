import {beforeEach, expect, it, vi} from 'vitest'
import {type Assignment, crumarAssignment, decodeAssignments, encodeAssignment} from './assignments'
import type {Preset} from './presets'
import {PresetTransfer} from './presetTransfer'
import {CMD, REPLY} from './protocol'
import {decodeSettings, encodeSettings, type Settings} from './settings'

const base = decodeSettings([1, 1, 2, 1, 3, 62, 4, 65, 5, 1, 6, 29, 7, 80, 9, 0, 10, 127, 13, 57, 14, 58, 15, 5, 16, 95, 17, 0,
    18, 100, 19, 7, 20, 16, 22, 1, 23, 24, 24, 2, 25, 63, 26, 0, 28, 100, 29, 1])!
const crumar: Assignment[] = Array.from({length: 42}, (_, id) => crumarAssignment(id))

/** Behaves like the firmware: only the active preset can be read and changed, one command after the other. */
class Device {
    presets = [11, 12, 13, 14].map((channel) => ({settings: {...base, channel}, assignments: [...crumar]}))
    active = 2
    commands: number[] = []
    onCommand = (_count: number) => {}
    unplugged = false
    readonly transfer = new PresetTransfer((command, data = []) => queueMicrotask(() => this.handle(command, data)))

    private handle(command: number, data: number[]) {
        this.commands.push(command)
        this.onCommand(this.commands.length)
        if (this.unplugged) return
        if (command === CMD.selectPreset) this.active = data[0]!
        const preset = this.presets[this.active - 1]!
        if (command === CMD.changeSettings) preset.settings = decodeSettings([...encodeSettings(preset.settings), ...data])!
        if (command === CMD.changeAssignments) {
            const [f38, f39, f40] = preset.assignments.slice(38, 41)
            preset.assignments = decodeAssignments([...preset.assignments.flatMap((a, id) => encodeAssignment(id, a)), ...data])!
            preset.assignments.splice(38, 3, f38!, f39!, f40!) // the free ones never change
        }
        if (command !== CMD.getAssignments && command !== CMD.changeAssignments)
            this.transfer.receive(REPLY.settings, [...encodeSettings(preset.settings), 30, this.active])
        if (command !== CMD.getSettings && command !== CMD.changeSettings)
            this.transfer.receive(REPLY.assignments, preset.assignments.flatMap((a, id) => encodeAssignment(id, a)))
    }

    unplug() {
        this.unplugged = true
        this.transfer.interrupt()
    }

    get channels() {
        return this.presets.map((p) => p.settings.channel)
    }
}

const file = (channel: number, settings: Partial<Settings> = {}): Preset =>
    ({settings: {...base, channel, ...settings}, assignments: {...crumar, 0: {cc: channel, channel: 0, mode: 0}}})
const all = [1, 2, 3, 4].map((n) => ({target: n, preset: file(n)}))
let device: Device
beforeEach(() => {
    vi.useRealTimers()
    device = new Device()
})

it('reads all presets, and the same one is active afterwards', async () => {
    const presets = await device.transfer.readAll()
    expect(presets.map((p) => p.settings.channel)).toEqual([11, 12, 13, 14])
    expect(presets[0]!.assignments).toEqual(crumar)
    expect(device.active).toBe(2)
    expect(device.commands).not.toContain(CMD.changeSettings)
})
it('writes all presets, or a single one that is not active', async () => {
    await device.transfer.write(all)
    expect(device.channels).toEqual([1, 2, 3, 4])
    expect(device.presets.map((p) => p.assignments[0]!.cc)).toEqual([1, 2, 3, 4])
    expect(device.active).toBe(2)

    device = new Device()
    await device.transfer.write([{target: 4, preset: file(7)}])
    expect(device.channels).toEqual([11, 12, 13, 7])
    expect(device.active).toBe(2)
})
it('does not wait for the free controls, which the device never changes', async () => {
    const preset = file(7)
    preset.assignments[38] = {cc: 5, channel: 0, mode: 0}
    await device.transfer.write([{target: 2, preset}])
    expect(device.channels[1]).toBe(7)
    expect(device.presets[1]!.assignments[38]).toEqual(crumar[38])
})
it('changes nothing if one of the presets does not fit to what is on the device', async () => {
    device.presets[2]!.settings.inMax = 0.5
    const partial: Preset = {settings: {inMin: 0.6}, assignments: {}}
    await expect(device.transfer.write([all[0]!, {target: 3, preset: partial}])).rejects.toThrow('"inMin" must be less')
    expect(device.channels).toEqual([11, 12, 13, 14])
    expect(device.active).toBe(2)
})
it('says what has been written when the connection breaks', async () => {
    let changes = 0
    device.onCommand = () => {
        if (device.commands.at(-1) === CMD.changeSettings && ++changes === 3) device.unplug()
    }
    await expect(device.transfer.write(all)).rejects.toThrow('The connection to the DK61 was lost. Before that, Preset 2 ' +
        'was active. Presets 1 and 2 were overwritten. Preset 3 may be incomplete. Preset 4 is unchanged.')
})
it('says that nothing was changed when the connection breaks early', async () => {
    device.onCommand = () => device.commands.at(-1) === CMD.selectPreset && device.unplug()
    await expect(device.transfer.write(all)).rejects.toThrow('Nothing was changed.')
})
it('stops when another preset is selected on the DK61 meanwhile', async () => {
    device.onCommand = () => {
        if (device.commands.at(-1) === CMD.changeSettings) device.active = 1
    }
    await expect(device.transfer.write([{target: 3, preset: file(7)}])).rejects
        .toThrow('Preset 1 was selected on the DK61 during the import, so it may have changed too. Preset 3 may be incomplete.')
    expect(device.active).toBe(2)
})
it('gives up when the device does not take a value, and selects the preset from before', async () => {
    vi.useFakeTimers()
    const preset = file(7)
    preset.assignments[41] = {cc: 5, channel: 0, mode: 0}
    const receive = device.transfer.receive.bind(device.transfer)
    device.transfer.receive = (reply, data) =>
        receive(reply, reply === REPLY.assignments ? [...data, ...encodeAssignment(41, crumar[41]!)] : data)
    const failed = expect(device.transfer.write([{target: 3, preset}])).rejects
        .toThrow('The DK61 did not confirm the values in time. Preset 3 may be incomplete.')
    await vi.advanceTimersByTimeAsync(10000)
    await failed
    expect(device.active).toBe(2)
})

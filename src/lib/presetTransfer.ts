// Reads and writes presets that are not active. The device only talks about the active one, so this selects one after
// the other, and in the end the one that was active before.
import {type Assignment, decodeAssignments, encodeAssignment, isFree, isSame} from './assignments'
import {checkRange, type FullPreset, InvalidPreset, needsCurrent, type Preset, PRESETS} from './presets'
import {CMD, REPLY} from './protocol'
import {decodePreset, decodeSettings, encodeSettings, type Settings, SETTING_NAMES} from './settings'

const TIMEOUT_MS = 3000

/** The message tells the user what happened, and what has become of the presets. */
export class TransferFailed extends Error {}

const LOST = 'The connection to the DK61 was lost.'
const SILENT = 'The DK61 did not confirm the values in time.'

const list = (presets: number[]) =>
    `Preset${presets.length > 1 ? 's' : ''} ${presets.join(', ').replace(/, (\d)$/, ' and $1')}`

/** What the device reports has everything that was sent */
const hasSettings = (reported: Settings, sent: Partial<Settings>) => SETTING_NAMES.every((name) =>
    sent[name] === undefined || `${encodeSettings({[name]: reported[name]})}` === `${encodeSettings({[name]: sent[name]})}`)
const hasAssignments = (reported: Assignment[], sent: Record<number, Assignment>) =>
    Object.entries(sent).every(([id, a]) => isFree(Number(id)) || isSame(reported[Number(id)]!, a))

/** One export or import. Create a new one for the next. */
export class PresetTransfer {
    private lost = false
    private check: ((reply: number, data: number[]) => void) | null = null
    private fail: ((reason: string) => void) | null = null
    private selected = 0

    constructor(private readonly send: (command: number, data?: number[]) => void) {}

    receive(reply: number, data: number[]) {
        this.check?.(reply, data)
    }

    /** The device is gone */
    interrupt() {
        this.lost = true
        this.fail?.(LOST)
    }

    async readAll(): Promise<FullPreset[]> {
        const active = await this.getActive()
        const presets: FullPreset[] = []
        try {
            for (let n = 1; n <= PRESETS; n++) presets.push(await this.select(n))
            await this.select(active)
        } catch (error) {
            throw new TransferFailed(`${await this.goBack(error, active)}`)
        }
        return presets
    }

    /** Throws InvalidPreset before anything is changed, or TransferFailed. */
    async write(presets: { target: number; preset: Preset }[]) {
        const active = await this.getActive()
        const done: number[] = []
        let current: number | null = null // only surely saved when the next one is selected
        try {
            for (const {target, preset} of presets)
                if (needsCurrent(preset)) checkRange(preset, (await this.select(target)).settings)

            for (const {target, preset} of presets) {
                await this.select(target)
                if (current !== null) done.push(current)
                current = target
                await this.change(target, preset)
            }
            await this.select(active)
        } catch (error) {
            const reason = await this.goBack(error, active)
            if (error instanceof InvalidPreset) throw error
            const untouched = presets.map((p) => p.target).filter((n) => n !== current && !done.includes(n))
            const state = current === null ? ['Nothing was changed.'] : [
                done.length ? `${list(done)} ${done.length > 1 ? 'were' : 'was'} overwritten.` : '',
                `Preset ${current} may be incomplete.`,
                untouched.length ? `${list(untouched)} ${untouched.length > 1 ? 'are' : 'is'} unchanged.` : '',
            ]
            throw new TransferFailed([reason, ...state].filter(Boolean).join(' '))
        }
    }

    /** What went wrong. Tries to select the preset that was active, and says so if that is not possible. */
    private async goBack(error: unknown, active: number): Promise<string> {
        const reason = error instanceof Error ? error.message : String(error)
        if (this.selected === active) return reason
        try {
            await this.select(active)
            return reason
        } catch {
            return `${reason} Before that, Preset ${active} was active.`
        }
    }

    private async getActive(): Promise<number> {
        this.selected = await this.request(CMD.getSettings, [], REPLY.settings, decodePreset)
        return this.selected
    }

    private async select(n: number): Promise<FullPreset> {
        this.selected = 0 // unknown until the device answers
        const settings = await this.request(CMD.selectPreset, [n], REPLY.settings,
            (data) => (decodePreset(data) === n ? decodeSettings(data) : null))
        this.selected = n
        const assignments = await this.request(CMD.getAssignments, [], REPLY.assignments, decodeAssignments)
        return {settings, assignments}
    }

    private async change(n: number, {settings, assignments}: Preset) {
        const isWritten = (data: number[]) => {
            const active = decodePreset(data)
            if (active !== null && active !== n)
                this.fail?.(`Preset ${active} was selected on the DK61 during the import, so it may have changed too.`)
            const reported = active === n && decodeSettings(data)
            return reported && hasSettings(reported, settings) ? true : null
        }
        const sent = Object.entries(assignments).flatMap(([id, a]) => encodeAssignment(Number(id), a))
        await this.request(CMD.changeSettings, encodeSettings(settings), REPLY.settings, isWritten)
        await this.request(CMD.changeAssignments, sent, REPLY.assignments, (data) => {
            const reported = decodeAssignments(data)
            return reported && hasAssignments(reported, assignments) ? true : null
        })
        // Again, because the assignments do not say which preset they belong to
        await this.request(CMD.getSettings, [], REPLY.settings, isWritten)
    }

    /** Waits for the reply that read() accepts. It returns null for others, like answers to earlier questions. */
    private request<T>(command: number, data: number[], reply: number, read: (data: number[]) => T | null): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            if (this.lost) return reject(new TransferFailed(LOST))
            const end = () => {
                clearTimeout(timer)
                this.check = this.fail = null
            }
            this.fail = (reason) => {
                end()
                reject(new TransferFailed(reason))
            }
            const timer = setTimeout(() => this.fail?.(SILENT), TIMEOUT_MS)
            this.check = (received, bytes) => {
                const value = received === reply ? read(bytes) : null
                if (value === null) return
                end()
                resolve(value)
            }
            try {
                this.send(command, data)
            } catch {
                this.fail(LOST) // the port is closed
            }
        })
    }
}

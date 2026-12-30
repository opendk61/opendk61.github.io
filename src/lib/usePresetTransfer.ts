import {type Ref, ref, watch} from 'vue'
import type {Preset} from './presets'
import {PresetTransfer} from './presetTransfer'

/** Exports and imports presets, one transfer at a time. */
export function usePresetTransfer(connected: Ref<boolean>, send: (command: number, data?: number[]) => void) {
    const busy = ref(false)
    let transfer: PresetTransfer | null = null

    // Sync, because the device may be back before the next update
    watch(connected, (isConnected) => {
        if (!isConnected) transfer?.interrupt()
    }, {flush: 'sync'})

    async function run<T>(work: (transfer: PresetTransfer) => Promise<T>): Promise<T> {
        transfer = new PresetTransfer(send)
        busy.value = true
        try {
            return await work(transfer)
        } finally {
            transfer = null
            busy.value = false
        }
    }

    return {
        busy,
        /** true = belongs to the transfer, and nobody else should see it */
        receive(reply: number, data: number[]): boolean {
            transfer?.receive(reply, data)
            return transfer !== null
        },
        readAll: () => run((t) => t.readAll()),
        write: (presets: { target: number; preset: Preset }[]) => run((t) => t.write(presets)),
    }
}

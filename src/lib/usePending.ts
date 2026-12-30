import {computed, ref, watch} from 'vue'
import type {Settings} from './settings'

/**
 * Some settings for sliders. While one moves, the DK61 still reports older values. They are ignored until it has
 * caught up. The defaults are shown until it is connected.
 */
export function usePending<Name extends keyof Settings>(
    settings: () => Settings | null,
    defaults: Pick<Settings, Name>,
    send: (changes: Partial<Settings>) => void,
) {
    type Values = Pick<Settings, Name>
    const names = Object.keys(defaults) as Name[]
    const pending = ref<Partial<Settings>>({})

    watch(settings, (reported) => {
        for (const name of names) if (!reported || reported[name] === pending.value[name]) delete pending.value[name]
    })

    return {
        values: computed<Values>(() => ({...defaults, ...settings(), ...pending.value})),
        change(changes: Partial<Values>) {
            Object.assign(pending.value, changes)
            send(changes as Partial<Settings>)
        },
    }
}

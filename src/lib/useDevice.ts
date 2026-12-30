import {onScopeDispose, ref} from 'vue'
import {message, parseMessage, REPLY} from './protocol'

const NAME = /OpenDK61|DK61 Custom/i // the second one is the name up to firmware 0.1.1

/** Connection to the DK61 over Web MIDI: finds the device, sends and receives SysEx. */
export function useDevice(handlers: {
    onRaw: (bytes: number[]) => void
    onSettings: (bytes: number[]) => void
    onKey: (bytes: number[]) => void
    onAssignments: (bytes: number[]) => void
    onVersion: (bytes: number[]) => void
}) {
    const supported = 'requestMIDIAccess' in navigator
    const connected = ref(false)
    const error = ref('')

    let access: MIDIAccess | null = null
    let input: MIDIInput | null = null
    let output: MIDIOutput | null = null

    function send(command: number, data: number[] = []) {
        output?.send(message(command, data))
    }

    function receive(event: MIDIMessageEvent) {
        const m = event.data && parseMessage(event.data)
        if (!m) return
        if (m.command === REPLY.raw) handlers.onRaw(m.data)
        else if (m.command === REPLY.settings) handlers.onSettings(m.data)
        else if (m.command === REPLY.keyPress) handlers.onKey(m.data)
        else if (m.command === REPLY.assignments) handlers.onAssignments(m.data)
        else if (m.command === REPLY.version) handlers.onVersion(m.data)
    }

    function scan() {
        if (!access) return
        const nextIn = [...access.inputs.values()].find((p) => p.state === 'connected' && NAME.test(p.name ?? '')) ?? null
        const nextOut = [...access.outputs.values()].find((p) => p.state === 'connected' && NAME.test(p.name ?? '')) ?? null
        if (nextIn === input && nextOut === output) return
        if (input) input.onmidimessage = null
        input = nextIn
        output = nextOut
        connected.value = !!(input && output)
        if (!input || !output) return
        input.onmidimessage = receive
    }

    async function connect() {
        error.value = ''
        try {
            access = await navigator.requestMIDIAccess({sysex: true})
            access.onstatechange = scan
            scan()
            if (!connected.value) error.value = 'No DK61 with the custom firmware found. Is it connected by USB?'
        } catch {
            error.value = 'The browser denied access to MIDI. Allow it in the settings of this site.'
        }
    }

    onScopeDispose(() => {
        if (input) input.onmidimessage = null
        if (access) access.onstatechange = null
    })

    return {supported, connected, error, connect, send}
}

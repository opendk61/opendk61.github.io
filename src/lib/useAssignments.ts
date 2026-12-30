import {onScopeDispose, type Ref, shallowRef, watch} from 'vue'
import {type Assignment, decodeAssignments, encodeAssignment} from './assignments'
import {CMD} from './protocol'

const ASK_EVERY_MS = 1000

/** The assignments live on the device, like the settings. */
export function useAssignments(visible: Ref<boolean>, connected: Ref<boolean>, send: (command: number, data?: number[]) => void) {
    const assignments = shallowRef<Assignment[] | null>(null) // null = not known

    function ask() {
        if (connected.value && visible.value) send(CMD.getAssignments)
    }

    watch([connected, visible], ([isConnected]) => {
        if (!isConnected) assignments.value = null
        ask()
    }, {immediate: true})
    const timer = window.setInterval(ask, ASK_EVERY_MS)
    onScopeDispose(() => clearInterval(timer))

    return {
        assignments,
        /** Another preset is active, so they are not known until the device has answered. */
        reload() {
            assignments.value = null
            ask()
        },
        receive(bytes: number[]) {
            const next = decodeAssignments(bytes)
            // Drawing the same again would throw away a number that is just being typed
            if (JSON.stringify(next) !== JSON.stringify(assignments.value)) assignments.value = next
        },
        assign(changes: Record<number, Assignment>) {
            if (!assignments.value) return
            assignments.value = assignments.value.map((a, id) => changes[id] ?? a)
            send(CMD.changeAssignments, Object.entries(changes).flatMap(([id, a]) => encodeAssignment(Number(id), a)))
        },
    }
}

export type Version = [number, number, number]

const TAG = 'DK61 firmware\0' // in front of the three numbers, see src/global/version.h of the firmware

export const versionText = (version: Version) => version.join('.')

/** Below 0: a is older than b */
export const compareVersions = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

export const decodeVersion = (data: number[]): Version | null =>
    data.length === 3 ? (data as Version) : null

/** The version of the firmware in a .uf2 file: blocks of 512 bytes, each with a part of the program from byte 32 on. */
export function versionOfFile(file: Uint8Array): Version | null {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
    let program = ''
    for (let block = 0; block + 512 <= file.length; block += 512) {
        const size = Math.min(view.getUint32(block + 16, true), 476)
        program += String.fromCharCode(...file.subarray(block + 32, block + 32 + size))
    }
    const at = program.indexOf(TAG)
    if (at < 0) return null
    const start = at + TAG.length
    return decodeVersion([...program.slice(start, start + 3)].map((c) => c.charCodeAt(0)))
}

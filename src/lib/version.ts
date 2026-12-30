export type Version = [number, number, number]

export const versionText = (version: Version) => version.join('.')

/** Below 0: a is older than b */
export const compareVersions = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

export const decodeVersion = (data: number[]): Version | null =>
    data.length === 3 ? (data as Version) : null

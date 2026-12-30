import {compareVersions, type Version} from './version'

const REPOSITORY = 'opendk61/firmware'
const TIMEOUT_MS = 10000

export const RELEASES_PAGE = `https://github.com/${REPOSITORY}/releases`

export interface Release {
    name: string // the tag without the v
    version: Version
    preRelease: boolean
    file: string
    url: string
}

/** The part of GitHub's answer that is used here */
interface GitHubRelease {
    tag_name: string
    draft: boolean
    prerelease: boolean
    assets: { name: string; browser_download_url: string }[]
}

/** All releases that can be installed, the newest first. The version is the tag: v0.1.4 or v0.2.0-beta. */
export function readReleases(answer: GitHubRelease[]): Release[] {
    return answer.flatMap(({tag_name, draft, prerelease, assets}) => {
        const numbers = /^v?(\d+)\.(\d+)\.(\d+)(?![\d.])/.exec(tag_name)
        const firmware = assets.find(({name}) => name.toLowerCase().endsWith('.uf2'))
        if (draft || !numbers || !firmware) return []
        return [{
            name: tag_name.replace(/^v/, ''),
            version: numbers.slice(1).map(Number) as Version,
            preRelease: prerelease,
            file: firmware.name,
            url: firmware.browser_download_url,
        }]
    }).sort((a, b) => compareVersions(b.version, a.version) || Number(a.preRelease) - Number(b.preRelease))
}

/** The newest finished one. A pre-release only if there is nothing else. */
export const recommended = (releases: Release[]): Release | undefined =>
    releases.find(({preRelease}) => !preRelease) ?? releases[0]

/** Works without an account. GitHub allows 60 requests per hour from one internet connection. */
export async function loadReleases(): Promise<Release[]> {
    const answer = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`,
        {signal: AbortSignal.timeout(TIMEOUT_MS)})
    if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`)
    return readReleases(await answer.json())
}

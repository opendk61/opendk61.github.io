import {afterEach, expect, it, vi} from 'vitest'
import {loadReleases, readReleases, recommended} from './releases'

const release = (tag: string, {prerelease = false, draft = false, files = [`open_dk61-${tag}.uf2`]} = {}) => ({
    tag_name: tag, prerelease, draft,
    assets: files.map((name) => ({name, browser_download_url: `https://example.com/${tag}/${name}`})),
})
const names = (answer: ReturnType<typeof release>[]) => readReleases(answer).map(({name}) => name)

afterEach(() => vi.unstubAllGlobals())

it('takes the version from the tag and the file from the release', () =>
    expect(readReleases([release('v0.1.4', {files: ['notes.txt', 'open_dk61-0.1.4.uf2']})])).toEqual([{
        name: '0.1.4', version: [0, 1, 4], preRelease: false,
        file: 'open_dk61-0.1.4.uf2', url: 'https://example.com/v0.1.4/open_dk61-0.1.4.uf2',
    }]))

it('sorts by number, a finished one before its pre-release', () =>
    expect(names([release('v0.9.0'), release('v0.10.0-beta', {prerelease: true}), release('v0.10.0'), release('v0.2.0')]))
        .toEqual(['0.10.0', '0.10.0-beta', '0.9.0', '0.2.0']))

it('leaves out what cannot be installed', () =>
    expect(names([release('v1.0.0', {files: ['source.zip']}), release('v1.1.0', {draft: true}), release('latest'),
        release('v1.2'), release('v1.2.3.4')])).toEqual([]))

it('recommends a pre-release only if there is nothing else', () => {
    const beta = release('v0.3.0-beta', {prerelease: true})
    expect(recommended(readReleases([beta, release('v0.2.0')]))?.name).toBe('0.2.0')
    expect(recommended(readReleases([beta]))?.name).toBe('0.3.0-beta')
    expect(recommended([])).toBeUndefined()
})

it('fails if GitHub refuses, for example after too many requests', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', {status: 403}))
    await expect(loadReleases()).rejects.toThrow('403')
})

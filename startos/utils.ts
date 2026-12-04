// Here we define any constants or functions that are shared by multiple components
// throughout the package codebase. This file will be unnecessary for many packages.

import { manifest as filebrowserManifest } from 'filebrowser-quantum-startos/startos/manifest'
import { manifest as nextexplorerManifest } from 'nextexplorer-startos/startos/manifest'
import { i18n } from './i18n'
import { sdk } from './sdk'

export const uiPort = 8000
export const redisPort = 6379

export const dataMountpoint = '/usr/src/paperless/data'
export const consumeMountpoint = '/usr/src/paperless/consume'
export const filebrowserMountpoint = '/mnt/filebrowser'
export const defaultConsumeSubfolder = 'paperless'
export const nextexplorerMountpoint = '/mnt/nextexplorer'
export const defaultConsumeLocation = 'Paperless'
// Defaults for a fresh selection; the stored fallbacks above stay for saved choices.
export const newConsumeSubfolder = 'paperless/consume'
export const newConsumeLocation = 'Files/paperless/consume'
export const defaultStorageSubfolder = 'paperless/documents'
// Offered instead when the default sits inside the saved consume folder.
export const fallbackStorageSubfolder = 'paperless-documents'
export const defaultStorageLocation = 'Files/paperless/documents'
export const mediaMountpoint = '/usr/src/paperless/media'
export const exportMountpoint = '/usr/src/paperless/export'
export const srcDir = '/usr/src/paperless/src'

// Every subcontainer that runs manage.py mounts the same set of
// state dirs — Django's startup checks verify all of these paths exist and are
// writable, so manage.py refuses to run in a container missing any of them.
export const paperlessMounts = sdk.Mounts.of()
  .mountVolume({
    volumeId: 'main',
    subpath: 'data',
    mountpoint: dataMountpoint,
    readonly: false,
  })
  .mountVolume({
    volumeId: 'main',
    subpath: 'media',
    mountpoint: mediaMountpoint,
    readonly: false,
  })
  .mountVolume({
    volumeId: 'main',
    subpath: 'consume',
    mountpoint: consumeMountpoint,
    readonly: false,
  })
  .mountVolume({
    volumeId: 'main',
    subpath: 'export',
    mountpoint: exportMountpoint,
    readonly: false,
  })

// null is Paperless-ngx's own volume.
export type HubFolder =
  | { source: 'filebrowser'; subfolder: string }
  | { source: 'nextexplorer'; location: string }
  | null

type HubChoice = {
  source: 'local' | 'filebrowser' | 'nextexplorer'
  filebrowserSubfolder: string
  nextexplorerLocation: string
}

const hubFolder = (c: HubChoice): HubFolder =>
  c.source === 'filebrowser'
    ? { source: 'filebrowser', subfolder: c.filebrowserSubfolder }
    : c.source === 'nextexplorer'
      ? { source: 'nextexplorer', location: c.nextexplorerLocation }
      : null

export const consumeFolderOf = (s: {
  consumeSource: HubChoice['source']
  filebrowserSubfolder: string
  nextexplorerLocation: string
}): HubFolder =>
  hubFolder({
    source: s.consumeSource,
    filebrowserSubfolder: s.filebrowserSubfolder,
    nextexplorerLocation: s.nextexplorerLocation,
  })

export const mediaFolderOf = (s: {
  storageSource: HubChoice['source']
  storageFilebrowserSubfolder: string
  storageNextexplorerLocation: string
}): HubFolder =>
  hubFolder({
    source: s.storageSource,
    filebrowserSubfolder: s.storageFilebrowserSubfolder,
    nextexplorerLocation: s.storageNextexplorerLocation,
  })

export const hubPath = (folder: NonNullable<HubFolder>) =>
  folder.source === 'filebrowser'
    ? `${filebrowserMountpoint}/${folder.subfolder}`
    : `${nextexplorerMountpoint}/${folder.location}`

const addHubMount = (mounts: typeof paperlessMounts, folder: HubFolder) => {
  if (folder?.source === 'filebrowser') {
    return mounts.mountDependency<typeof filebrowserManifest>({
      dependencyId: 'filebrowser',
      volumeId: 'data',
      subpath: folder.subfolder,
      mountpoint: hubPath(folder),
      readonly: false,
    })
  }
  if (folder?.source === 'nextexplorer') {
    return mounts.mountDependency<typeof nextexplorerManifest>({
      dependencyId: 'nextexplorer',
      volumeId: 'data',
      subpath: folder.location,
      mountpoint: hubPath(folder),
      readonly: false,
    })
  }
  return mounts
}

export const hubFolderMounts = (folder: NonNullable<HubFolder>) =>
  addHubMount(sdk.Mounts.of(), folder)

export const hubMounts = (...folders: HubFolder[]) => {
  for (const [index, folder] of folders.entries()) {
    for (const other of folders.slice(index + 1)) {
      assertSeparateHubFolders(folder, other)
    }
  }
  return folders.reduce(addHubMount, paperlessMounts)
}

export const mediaRoot = (media: HubFolder) =>
  media ? hubPath(media) : mediaMountpoint

export const mediaEnv = (media: HubFolder): Record<string, string> =>
  media ? { PAPERLESS_MEDIA_ROOT: hubPath(media) } : {}

// A folder path typed into an action: no leading slash, no parent references.
export const cleanFolder = (raw: string) => {
  const parts = raw
    .trim()
    .split('/')
    .filter((part) => part && part !== '.')
  if (!parts.length || parts.includes('..')) {
    throw new Error(
      i18n('Folder paths must name a subfolder and cannot contain "..".'),
    )
  }
  return parts.join('/')
}

export const foldersOverlap = (first: HubFolder, second: HubFolder) => {
  if (!first || !second || first.source !== second.source) return false
  const a = cleanFolder(hubPath(first))
  const b = cleanFolder(hubPath(second))
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`)
}

export const assertSeparateHubFolders = (
  first: HubFolder,
  second: HubFolder,
) => {
  if (foldersOverlap(first, second)) {
    throw new Error(
      i18n(
        'Consume and document folders must be separate and not nested on the same service.',
      ),
    )
  }
}

// The NextExplorer location a path lives in: its first folder.
export const locationOf = (path: string) => path.split('/')[0]

// The Tesseract language packs the Paperless-ngx image ships.
export const ocrLanguageCodes = ['eng', 'deu', 'fra', 'ita', 'spa'] as const
export type OcrLanguage = (typeof ocrLanguageCodes)[number]

// Paperless splits a cron value on single spaces into exactly five fields.
export const normalizeCron = (raw: string) => raw.trim().split(/\s+/).join(' ')

// Celery's crontab ranges for minute, hour, day of month, month and day of
// week. A field Celery rejects stops Paperless from starting.
const cronRanges = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6],
] as const

// Celery also accepts month and weekday names.
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const weekdays = 'sun mon tue wed thu fri sat'.split(' ')

const cronValue = (v: string, field: number) => {
  if (/^\d+$/.test(v)) return Number(v)
  const name = v.toLowerCase()
  if (field === 3 && months.includes(name)) return months.indexOf(name) + 1
  if (field === 4 && weekdays.includes(name)) return weekdays.indexOf(name)
  return null
}

// Each comma-separated part is *, a value, or a range, optionally with /step.
const validCronPart = (part: string, field: number) => {
  const [min, max] = cronRanges[field]
  const inRange = (v: string) => {
    const n = cronValue(v, field)
    return n !== null && n >= min && n <= max
  }
  const [range, step, ...rest] = part.split('/')
  if (rest.length || (step !== undefined && !/^[1-9]\d*$/.test(step))) {
    return false
  }
  if (range === '*') return true
  const [from, to, ...more] = range.split('-')
  return !more.length && inRange(from) && (to === undefined || inRange(to))
}

export const isValidCron = (cron: string) => {
  const fields = cron.split(' ')
  return (
    fields.length === 5 &&
    fields.every((field, i) =>
      field.split(',').every((part) => validCronPart(part, i)),
    )
  )
}

// Settings passed straight through as environment. The polling interval and
// task schedules are left unset at Paperless's default.
export const settingsEnvOf = (s: {
  ocrLanguages: OcrLanguage[]
  timeZone: string
  dateOrder: string
  consumePollingInterval: number
  emailTaskCron: string
  llmIndexTaskCron: string
}): Record<string, string> => ({
  PAPERLESS_OCR_LANGUAGE: s.ocrLanguages.join('+'),
  PAPERLESS_TIME_ZONE: s.timeZone,
  PAPERLESS_DATE_ORDER: s.dateOrder,
  ...(s.consumePollingInterval > 0
    ? { PAPERLESS_CONSUMER_POLLING_INTERVAL: `${s.consumePollingInterval}` }
    : {}),
  ...(s.emailTaskCron ? { PAPERLESS_EMAIL_TASK_CRON: s.emailTaskCron } : {}),
  ...(s.llmIndexTaskCron
    ? { PAPERLESS_LLM_INDEX_TASK_CRON: s.llmIndexTaskCron }
    : {}),
})

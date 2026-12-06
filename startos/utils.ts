// Here we define any constants or functions that are shared by multiple components
// throughout the package codebase. This file will be unnecessary for many packages.

import { manifest as filebrowserManifest } from 'filebrowser-quantum-startos/startos/manifest'
import { manifest as nextexplorerManifest } from 'nextexplorer-startos/startos/manifest'
import { T } from '@start9labs/start-sdk'
import type { StoreShape } from './fileModels/store.json'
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
export const newExportSubfolder = 'paperless/export'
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

type VolumeFolder = { source: 'volume'; volumeId: string; subfolder: string }

// null is Paperless-ngx's own volume.
export type SavedFolder =
  | { source: 'filebrowser'; subfolder: string }
  | { source: 'nextexplorer'; location: string }
  | VolumeFolder
  | null

export type HubFolder =
  | Exclude<SavedFolder, VolumeFolder>
  | (VolumeFolder & { name: string })

type FolderChoice = {
  source: 'local' | 'filebrowser' | 'nextexplorer' | 'volume'
  filebrowserSubfolder: string
  nextexplorerLocation: string
  volumeId: string
  volumeSubfolder: string
}

const savedFolder = (c: FolderChoice): SavedFolder =>
  c.source === 'filebrowser'
    ? { source: 'filebrowser', subfolder: c.filebrowserSubfolder }
    : c.source === 'nextexplorer'
      ? { source: 'nextexplorer', location: c.nextexplorerLocation }
      : c.source === 'volume'
        ? {
            source: 'volume',
            volumeId: c.volumeId,
            subfolder: c.volumeSubfolder,
          }
        : null

export const consumeFolderOf = (s: StoreShape): SavedFolder =>
  savedFolder({
    source: s.consumeSource,
    filebrowserSubfolder: s.filebrowserSubfolder,
    nextexplorerLocation: s.nextexplorerLocation,
    volumeId: s.consumeVolumeId,
    volumeSubfolder: s.consumeVolumeSubfolder,
  })

export const mediaFolderOf = (s: StoreShape): SavedFolder =>
  savedFolder({
    source: s.storageSource,
    filebrowserSubfolder: s.storageFilebrowserSubfolder,
    nextexplorerLocation: s.storageNextexplorerLocation,
    volumeId: s.storageVolumeId,
    volumeSubfolder: s.storageVolumeSubfolder,
  })

export const exportFolderOf = (s: StoreShape): VolumeFolder | null =>
  s.exportSource === 'volume'
    ? {
        source: 'volume',
        volumeId: s.exportVolumeId,
        subfolder: s.exportVolumeSubfolder,
      }
    : null

// Every granted shared volume appears here under its current name.
export const sharedVolumesMountpoint = '/mnt/volumes'
export const sharedVolumePath = (name: string) =>
  `${sharedVolumesMountpoint}/${name}`

export type MountedVolume = T.GrantedSharedVolume & { mounted: boolean }

// Why a saved folder cannot be used, or null when it can. A grant without
// `mounted` has not been mounted yet.
export function folderProblem(
  folder: SavedFolder,
  grants: (T.GrantedSharedVolume & { mounted?: boolean })[],
): string | null {
  if (folder?.source !== 'volume') return null
  const grant = grants.find((g) => g.id === folder.volumeId)
  if (!grant) {
    return i18n(
      'Paperless-ngx no longer has access to the shared volume this folder is on. Grant it again under Shared Volumes in StartOS, or choose another folder.',
    )
  }
  if (grant.readonly) {
    return i18n(
      'Paperless-ngx has read-only access to ${name}. Change its access to read/write under Shared Volumes in StartOS.',
      { name: grant.name },
    )
  }
  if (grant.mounted === false) {
    return i18n('${name} is not available.', { name: grant.name })
  }
  return null
}

// Throws when the folder's shared volume is not granted read/write.
export function resolveFolder(
  folder: SavedFolder,
  grants: T.GrantedSharedVolume[],
): HubFolder {
  const problem = folderProblem(folder, grants)
  if (problem) throw new Error(problem)
  if (folder?.source !== 'volume') return folder
  const { name } = grants.find((g) => g.id === folder.volumeId)!
  return { ...folder, name }
}

export const hubPath = (folder: NonNullable<HubFolder>) =>
  folder.source === 'filebrowser'
    ? `${filebrowserMountpoint}/${folder.subfolder}`
    : folder.source === 'nextexplorer'
      ? `${nextexplorerMountpoint}/${folder.location}`
      : `${sharedVolumePath(folder.name)}/${folder.subfolder}`

// A shared volume is mounted whole, once, however many folders are on it.
const addHubMount = (
  mounts: typeof paperlessMounts,
  folder: HubFolder,
  index: number,
  folders: HubFolder[],
) => {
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
  if (
    folder?.source === 'volume' &&
    !folders
      .slice(0, index)
      .some((f) => f?.source === 'volume' && f.volumeId === folder.volumeId)
  ) {
    return mounts.mountSharedVolume({
      id: folder.volumeId,
      mountpoint: sharedVolumePath(folder.name),
      readonly: false,
    })
  }
  return mounts
}

export const hubFolderMounts = (folder: NonNullable<HubFolder>) =>
  addHubMount(sdk.Mounts.of(), folder, 0, [folder])

export const hubMounts = (...folders: HubFolder[]) => {
  for (const [index, folder] of folders.entries()) {
    assertSeparateHubFolders(folder, ...folders.slice(index + 1))
  }
  return folders.reduce(addHubMount, paperlessMounts)
}

type PaperlessSub = Pick<ReturnType<typeof sdk.SubContainer.of>, 'exec'>

const checkVolumePath = `
set -e
[ "$(realpath -m -- "$1")" = "$1" ]
if [ -d "$1" ]; then
  links=$(find "$1" -type l -print -quit)
  [ -z "$links" ]
else
  [ ! -e "$1" ]
fi
`

const createVolumeFolder = `${checkVolumePath}
if [ ! -d "$1" ]; then
  mkdir -p -- "$1"
  chown --no-dereference 1000:1000 "$1" 2>/dev/null || true
fi
`

export async function directoryProblem(
  sub: PaperlessSub,
  path: string,
): Promise<string | null> {
  const result = await sub.exec([
    'sh',
    '-c',
    `${checkVolumePath}[ -d "$1" ]`,
    'sh',
    path,
  ])
  return result.exitCode === 0
    ? null
    : i18n('The folder ${path} must exist and contain no symbolic links.', {
        path,
      })
}

export const volumeFolderProblem = (sub: PaperlessSub, folder: HubFolder) =>
  folder?.source === 'volume' ? directoryProblem(sub, hubPath(folder)) : null

export async function prepareVolumeFolder(
  sub: PaperlessSub,
  folder: HubFolder,
): Promise<string | null> {
  if (folder?.source !== 'volume') return null
  const path = hubPath(folder)
  const result = await sub.exec(['sh', '-c', createVolumeFolder, 'sh', path])
  return result.exitCode === 0
    ? null
    : i18n('Cannot use ${path}. Choose a directory without symbolic links.', {
        path,
      })
}

export async function requirePaperlessDatabase(sub: PaperlessSub) {
  const result = await sub.exec(['test', '-f', `${dataMountpoint}/db.sqlite3`])
  if (result.exitCode !== 0) {
    throw new Error(
      i18n(
        "Paperless-ngx hasn't initialized its database yet. Start the service, wait for the Web Interface health check to pass, then run this action again.",
      ),
    )
  }
}

export const mediaRoot = (media: HubFolder) =>
  media ? hubPath(media) : mediaMountpoint

export const mediaEnv = (media: HubFolder): Record<string, string> =>
  media ? { PAPERLESS_MEDIA_ROOT: hubPath(media) } : {}

export function inspectMediaFolder(
  effects: T.Effects,
  mediaFolder: HubFolder,
  secretKey: string,
  script: string,
) {
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'paperless' },
    hubMounts(mediaFolder),
    'inspect-document-storage',
    async (sub) => {
      await requirePaperlessDatabase(sub)
      const problem = await volumeFolderProblem(sub, mediaFolder)
      if (problem) throw new Error(problem)
      return sub.exec(
        ['python3', 'manage.py', 'shell', '-v', '0', '-c', script],
        {
          cwd: srcDir,
          user: 'paperless',
          timeout: null,
          env: {
            PAPERLESS_SECRET_KEY: secretKey,
            PAPERLESS_CACHE_BACKEND:
              'django.core.cache.backends.locmem.LocMemCache',
            ...mediaEnv(mediaFolder),
          },
        },
      )
    },
  )
}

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

export const volumeFolder = (
  volumeId: string,
  subfolder: string,
): VolumeFolder => ({
  source: 'volume',
  volumeId,
  subfolder: cleanFolder(subfolder),
})

// Shared-volume paths compare case-insensitively on behalf of SMB shares.
const folderKey = (folder: NonNullable<SavedFolder>) =>
  folder.source === 'filebrowser'
    ? { scope: 'filebrowser', path: cleanFolder(folder.subfolder) }
    : folder.source === 'nextexplorer'
      ? { scope: 'nextexplorer', path: cleanFolder(folder.location) }
      : {
          scope: `volume:${folder.volumeId}`,
          path: cleanFolder(folder.subfolder).toLowerCase(),
        }

export const foldersOverlap = (first: SavedFolder, second: SavedFolder) => {
  if (!first || !second) return false
  const a = folderKey(first)
  const b = folderKey(second)
  if (a.scope !== b.scope) return false
  return (
    a.path === b.path ||
    a.path.startsWith(`${b.path}/`) ||
    b.path.startsWith(`${a.path}/`)
  )
}

export const assertSeparateHubFolders = (
  first: SavedFolder,
  ...others: SavedFolder[]
) => {
  if (others.some((folder) => foldersOverlap(first, folder))) {
    throw new Error(
      i18n(
        'The consume, document and export folders must be separate and not nested on the same service or shared volume.',
      ),
    )
  }
}

// The NextExplorer location a path lives in: its first folder.
export const locationOf = (path: string) => path.split('/')[0]

// Read-only volumes are listed but cannot be chosen.
export const volumeSelect = (
  description: string,
  savedId: () => Promise<string | null | undefined>,
) =>
  sdk.Value.dynamicSelect(async ({ effects }) => {
    const grants = await sdk.getSharedVolumes(effects).once()
    const saved = await savedId()
    const writable = grants.filter((g) => !g.readonly)
    return {
      name: i18n('Shared Volume'),
      description,
      default:
        (writable.find((g) => g.id === saved) ?? writable[0])?.id ?? null,
      values: Object.fromEntries(
        grants.map((g) => [
          g.id,
          g.readonly ? i18n('${name} (read-only)', { name: g.name }) : g.name,
        ]),
      ),
      disabled: grants.length
        ? grants.filter((g) => g.readonly).map((g) => g.id)
        : i18n(
            'Paperless-ngx has no access to a shared volume yet. Grant it one under Shared Volumes in StartOS, then run this action again.',
          ),
    }
  })

export const volumeSubfolder = (description: string, fallback: string) =>
  sdk.Value.text({
    name: i18n('Folder'),
    description,
    default: fallback,
    required: true,
    placeholder: fallback,
    patterns: [
      {
        regex: '^(?!(.*/)?\\.\\.(/|$))(?=.*[^./\\s]).*$',
        description: i18n('Must name a folder on the volume, without ".."'),
      },
    ],
  })
// The Tesseract language packs the Paperless-ngx image ships.
export const ocrLanguageCodes = ['eng', 'deu', 'fra', 'ita', 'spa'] as const
export type OcrLanguage = (typeof ocrLanguageCodes)[number]

export const timeZoneEnv = (timeZone: string) => ({
  PAPERLESS_TIME_ZONE: timeZone,
})

// Unset polling and cron variables preserve Paperless's defaults.
export const settingsEnvOf = (s: {
  ocrLanguages: OcrLanguage[]
  timeZone: string
  dateOrder: string
  consumePollingInterval: number
  emailTaskCron: string
  llmIndexTaskCron: string
}): Record<string, string> => ({
  PAPERLESS_OCR_LANGUAGE: s.ocrLanguages.join('+'),
  ...timeZoneEnv(s.timeZone),
  PAPERLESS_DATE_ORDER: s.dateOrder,
  ...(s.consumePollingInterval > 0
    ? { PAPERLESS_CONSUMER_POLLING_INTERVAL: `${s.consumePollingInterval}` }
    : {}),
  ...(s.emailTaskCron ? { PAPERLESS_EMAIL_TASK_CRON: s.emailTaskCron } : {}),
  ...(s.llmIndexTaskCron
    ? { PAPERLESS_LLM_INDEX_TASK_CRON: s.llmIndexTaskCron }
    : {}),
})

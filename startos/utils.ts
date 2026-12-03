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

// A folder chosen for Paperless-ngx. null is Paperless-ngx's own volume.
export type SavedFolder =
  | { source: 'filebrowser'; subfolder: string }
  | { source: 'nextexplorer'; location: string }
  | { source: 'volume'; volumeId: string; subfolder: string }
  | null

// A saved folder whose shared volume is granted, with its current name.
export type HubFolder =
  | Exclude<SavedFolder, { source: 'volume' }>
  | { source: 'volume'; volumeId: string; subfolder: string; name: string }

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
    for (const other of folders.slice(index + 1)) {
      assertSeparateHubFolders(folder, other)
    }
  }
  return folders.reduce(addHubMount, paperlessMounts)
}

// Creates a folder on a shared volume, owned by Paperless-ngx, unless it exists.
// A CIFS share refuses the chown and is writable by everyone anyway.
export const ensureFolderScript = `
[ -d "$1" ] && exit 0
mkdir -p "$1" || exit 1
chown 1000:1000 "$1" 2>/dev/null || true
`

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

// Where a saved folder lives, independent of a shared volume's current name.
const folderKey = (folder: NonNullable<SavedFolder>) =>
  folder.source === 'filebrowser'
    ? { scope: 'filebrowser', path: cleanFolder(folder.subfolder) }
    : folder.source === 'nextexplorer'
      ? { scope: 'nextexplorer', path: cleanFolder(folder.location) }
      : {
          scope: `volume:${folder.volumeId}`,
          path: cleanFolder(folder.subfolder),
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
  second: SavedFolder,
) => {
  if (foldersOverlap(first, second)) {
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

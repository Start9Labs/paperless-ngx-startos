import { T } from '@start9labs/start-sdk'
import {
  requireFilebrowserCopyTarget,
  withNextexplorerLocation,
} from '../dependencies'
import {
  storeJson,
  type StoreShape,
  writeMediaFolder,
} from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  cleanFolder,
  consumeFolderOf,
  defaultStorageLocation,
  defaultStorageSubfolder,
  directoryProblem,
  exportFolderOf,
  fallbackStorageSubfolder,
  foldersOverlap,
  HubFolder,
  hubFolderMounts,
  hubMounts,
  locationOf,
  mediaFolderOf,
  mediaRoot,
  prepareVolumeFolder,
  resolveFolder,
  SavedFolder,
  volumeFolder,
  volumeSelect,
  volumeSubfolder,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

// Unselected variants use spec defaults, not the action prefill.
function inputSpec(
  source: StoreShape['storageSource'],
  subfolder: string | null,
  location: string,
  volumeFolder: string,
) {
  return InputSpec.of({
    source: Value.union({
      name: i18n('Document Storage'),
      description: i18n(
        'Where Paperless-ngx keeps its documents: originals, archive copies and thumbnails. The database always stays local.\n- Local (default): on the Paperless-ngx volume, included in its backup.\n- FileBrowser Quantum: a folder in FileBrowser Quantum, so you can browse the documents there. Install FileBrowser Quantum before moving existing documents to it.\n- NextExplorer: a location in NextExplorer, so you can browse the documents there. NextExplorer must be installed.\n- Shared volume: a folder on a StartOS shared volume that Paperless-ngx has read/write access to, such as an external drive. Not included in the Paperless-ngx backup.',
      ),
      default: source,
      variants: Variants.of({
        local: {
          name: i18n('Local (default)'),
          spec: InputSpec.of({}),
        },
        filebrowser: {
          name: i18n('FileBrowser Quantum'),
          spec: InputSpec.of({
            subfolder: Value.text({
              name: i18n('FileBrowser Quantum Subfolder'),
              description: i18n(
                'Folder inside FileBrowser Quantum that holds the documents. Created automatically. Use a folder no one else writes to.',
              ),
              default: subfolder,
              required: true,
              placeholder: subfolder,
              patterns: [
                {
                  regex: '^(?!(.*/)?\\.\\.(/|$))(?=.*[^./\\s]).*$',
                  description: i18n(
                    'Must name a folder inside FileBrowser Quantum, without ".."',
                  ),
                },
              ],
            }),
          }),
        },
        nextexplorer: {
          name: i18n('NextExplorer'),
          spec: InputSpec.of({
            location: Value.text({
              name: i18n('NextExplorer Location'),
              description: i18n(
                'Path in NextExplorer that holds the documents. Its first folder is the NextExplorer location, such as Files, and is added to NextExplorer if it does not exist; NextExplorer must be installed. Use a folder no one else writes to.',
              ),
              default: location,
              required: true,
              placeholder: defaultStorageLocation,
            }),
          }),
        },
        volume: {
          name: i18n('Shared volume'),
          spec: InputSpec.of({
            volume: volumeSelect(
              i18n(
                'The shared volume to keep the documents on. Only volumes Paperless-ngx has read/write access to can be chosen.',
              ),
              () => storeJson.read((s) => s.storageVolumeId).once(),
            ),
            subfolder: volumeSubfolder(
              i18n(
                'Folder on the shared volume that holds the documents. Created automatically. Use a folder no one else writes to.',
              ),
              volumeFolder,
            ),
          }),
        },
      }),
    }),
  })
}

export const setDocumentStorage = sdk.Action.withInput(
  'set-document-storage',

  async () => ({
    name: i18n('Set Document Storage'),
    description: i18n(
      'Choose where Paperless-ngx keeps its documents: on its own volume, in a folder in FileBrowser Quantum or NextExplorer where you can browse them, or on a shared volume.',
    ),
    warning: i18n(
      'Existing documents are moved to the new folder. This needs room for a second copy while it runs and can take a while on a large library. Documents kept outside Paperless-ngx are not in its backup: they are backed up with FileBrowser Quantum, NextExplorer or the shared volume, and a restore needs both from around the same time. Uninstalling or wiping that service, or deleting the shared volume, deletes your documents.',
    ),
    allowedStatuses: 'only-stopped',
    group: i18n('Configuration'),
    visibility: 'enabled',
  }),

  async () => {
    const store = await storeJson.read().once()
    const source = store?.storageSource ?? 'local'
    const consume = store ? consumeFolderOf(store) : null
    const savedSubfolder = store?.storageFilebrowserSubfolder
    const candidates = [
      savedSubfolder,
      defaultStorageSubfolder,
      fallbackStorageSubfolder,
    ]
    const subfolder =
      source === 'filebrowser'
        ? (savedSubfolder ?? defaultStorageSubfolder)
        : (candidates.find(
            (subfolder) =>
              subfolder &&
              !foldersOverlap(consume, { source: 'filebrowser', subfolder }),
          ) ?? null)
    const location =
      store?.storageSource === 'nextexplorer'
        ? store.storageNextexplorerLocation
        : defaultStorageLocation
    const sharedSubfolder =
      store?.storageVolumeSubfolder ?? defaultStorageSubfolder
    return inputSpec(source, subfolder, location, sharedSubfolder)
  },

  async () => null,

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const grants = await sdk.getSharedVolumes(effects).once()
    const consumeFolder = store ? consumeFolderOf(store) : null
    const from = resolveFolder(store ? mediaFolderOf(store) : null, grants)
    const chosen: SavedFolder =
      input.source.selection === 'volume'
        ? volumeFolder(input.source.value.volume, input.source.value.subfolder)
        : input.source.selection === 'nextexplorer'
          ? {
              source: 'nextexplorer',
              location: cleanFolder(input.source.value.location),
            }
          : input.source.selection === 'filebrowser'
            ? {
                source: 'filebrowser',
                subfolder: cleanFolder(input.source.value.subfolder),
              }
            : null
    const to = resolveFolder(chosen, grants)
    assertSeparateHubFolders(
      to,
      consumeFolder,
      store ? exportFolderOf(store) : null,
    )
    const unchanged = mediaRoot(from) === mediaRoot(to)
    if (!unchanged && foldersOverlap(from, to)) {
      throw new Error(
        i18n(
          'The new document folder cannot be inside the current one, or contain it.',
        ),
      )
    }

    const writeStore = () => writeMediaFolder(effects, chosen)

    const move = async (): Promise<Moved> => {
      if (!unchanged) {
        const moved = await moveMediaRoot(effects, from, to, writeStore)
        if (moved !== 'none') return moved
      }
      await writeStore()
      return 'none'
    }
    const moved =
      to?.source === 'nextexplorer'
        ? await withNextexplorerLocation(effects, locationOf(to.location), move)
        : await move()

    return {
      version: '1',
      title: i18n('Document Storage Set'),
      message:
        moved === 'moved'
          ? i18n('Document storage updated and existing documents moved.')
          : moved === 'leftover'
            ? from === null
              ? i18n(
                  'Document storage updated and existing documents moved, but the previous Local folder could not be emptied. Contact support before switching back to Local.',
                )
              : i18n(
                  'Document storage updated and existing documents moved, but the previous folder could not be emptied. Anyone with access to that folder can still read the copies. Empty only that folder before choosing it again.',
                )
            : i18n('Document storage updated.'),
      result: null,
    }
  },
)

const mediaEntriesFn = `
media_entries() (
  cd "$1" || exit 1
  find . -mindepth 1 ! -type d ! '(' -path './media.lock' -type f ')' -print -quit
)
`

const checkDestinationScript = `${mediaEntriesFn}
dst=$1
dst_entries=$(media_entries "$dst") || exit 1
[ -z "$dst_entries" ] || { echo occupied; exit 0; }
`

// Writable CIFS shares can reject explicit timestamps.
const copyScript = `${checkDestinationScript}
src=$2
probe=$(mktemp -- "$dst/.paperless-copy.XXXXXXXXXX") || exit 1
set --
if touch -h -r "$src" -- "$probe" 2>/dev/null; then
  set -- --preserve=timestamps
fi
rm -- "$probe" || exit 1
cp -R "$@" -- "$src"/. "$dst"/ || { find "$dst" -mindepth 1 -delete; exit 1; }
chown -hR 1000:1000 "$dst" 2>/dev/null || true
`

// Copies the media root, records the new location, then empties the old root,
// so a failure at any step leaves the store pointing at a complete copy.
async function moveMediaRoot(
  effects: T.Effects,
  from: HubFolder,
  to: HubFolder,
  writeStore: () => Promise<unknown>,
) {
  const src = mediaRoot(from)
  const dst = mediaRoot(to)
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'paperless' },
    hubMounts(from),
    'set-document-storage',
    async (sub) => {
      if (from?.source === 'volume' || to?.source === 'volume') {
        const sourceProblem = await directoryProblem(sub, src)
        if (sourceProblem) throw new Error(sourceProblem)
      }
      const { stdout: entries } = await sub.execFail(
        ['sh', '-c', `${mediaEntriesFn}media_entries "$1"`, 'sh', src],
        { timeout: null },
      )
      const hasMedia = entries.length > 0
      // Quantum inherits classic File Browser's data volume on a flavor switch.
      if (to?.source === 'filebrowser') {
        if (hasMedia) {
          await requireFilebrowserCopyTarget(effects)
        } else if (
          !(await sdk.getInstalledPackages(effects)).includes('filebrowser')
        ) {
          return 'none'
        }
      }
      const mounted =
        to?.source === 'volume' &&
        from?.source === 'volume' &&
        from.volumeId === to.volumeId
      if (to && !mounted) await sub.mount(hubFolderMounts(to))
      const targetProblem = await prepareVolumeFolder(sub, to)
      if (targetProblem) throw new Error(targetProblem)
      const command = hasMedia
        ? ['sh', '-c', copyScript, 'sh', dst, src]
        : ['sh', '-c', checkDestinationScript, 'sh', dst]
      const { stdout } = await sub.execFail(command, { timeout: null })
      if (stdout.toString().trim() === 'occupied') {
        throw new Error(
          i18n(
            'The new document folder already holds files. Choose an empty folder.',
          ),
        )
      }
      if (!hasMedia) return 'none'
      await writeStore()
      try {
        await sub.execFail(['find', src, '-mindepth', '1', '-delete'], {
          timeout: null,
        })
      } catch (error) {
        console.warn('Could not empty the previous media root:', error)
        return 'leftover'
      }
      return 'moved'
    },
  )
}

type Moved = 'none' | 'moved' | 'leftover'

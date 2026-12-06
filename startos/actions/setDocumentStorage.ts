import { T } from '@start9labs/start-sdk'
import {
  requireFilebrowserCopyTarget,
  withNextexplorerLocation,
} from '../dependencies'
import { storeJson, type StoreShape } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  cleanFolder,
  consumeFolderOf,
  defaultStorageLocation,
  defaultStorageSubfolder,
  fallbackStorageSubfolder,
  foldersOverlap,
  HubFolder,
  hubFolderMounts,
  hubMounts,
  locationOf,
  mediaFolderOf,
  mediaRoot,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

// Unselected variants use spec defaults, not the action prefill.
function inputSpec(
  source: StoreShape['storageSource'],
  subfolder: string | null,
  location: string,
) {
  return InputSpec.of({
    source: Value.union({
      name: i18n('Document Storage'),
      description: i18n(
        'Where Paperless-ngx keeps its documents: originals, archive copies and thumbnails. The database always stays local.\n- Local (default): on the Paperless-ngx volume, included in its backup.\n- FileBrowser Quantum: a folder in FileBrowser Quantum, so you can browse the documents there. Install FileBrowser Quantum before moving existing documents to it.\n- NextExplorer: a location in NextExplorer, so you can browse the documents there. NextExplorer must be installed.',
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
      }),
    }),
  })
}

export const setDocumentStorage = sdk.Action.withInput(
  'set-document-storage',

  async () => ({
    name: i18n('Set Document Storage'),
    description: i18n(
      'Choose where Paperless-ngx keeps its documents: on its own volume, or in a folder in FileBrowser Quantum or NextExplorer where you can browse them.',
    ),
    warning: i18n(
      'Existing documents are moved to the new folder. This needs room for a second copy while it runs and can take a while on a large library. Documents kept outside Paperless-ngx are not in its backup: they are backed up with FileBrowser Quantum or NextExplorer, and a restore needs both from around the same time. Uninstalling or wiping that service deletes your documents, so review its dependents before you uninstall.',
    ),
    allowedStatuses: 'only-stopped',
    group: null,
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
    return inputSpec(source, subfolder, location)
  },

  async () => null,

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const consumeFolder = store ? consumeFolderOf(store) : null
    const from = store ? mediaFolderOf(store) : null
    const to: HubFolder =
      input.source.selection === 'nextexplorer'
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
    assertSeparateHubFolders(consumeFolder, to)
    const unchanged = mediaRoot(from) === mediaRoot(to)
    if (!unchanged && foldersOverlap(from, to)) {
      throw new Error(
        i18n(
          'The new document folder cannot be inside the current one, or contain it.',
        ),
      )
    }

    const writeStore = () =>
      storeJson.merge(effects, {
        storageSource: to?.source ?? 'local',
        ...(to?.source === 'filebrowser'
          ? { storageFilebrowserSubfolder: to.subfolder }
          : {}),
        ...(to?.source === 'nextexplorer'
          ? { storageNextexplorerLocation: to.location }
          : {}),
      })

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
                  'Document storage updated and existing documents moved, but the previous folder could not be emptied. Anyone with access to it in FileBrowser Quantum or NextExplorer can still read the copies there, so empty it, and do so before choosing it again.',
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

const copyScript = `${mediaEntriesFn}
src=$1 dst=$2
dst_entries=$(media_entries "$dst") || exit 1
[ -z "$dst_entries" ] || { echo occupied; exit 0; }
cp -a "$src"/. "$dst"/ || { find "$dst" -mindepth 1 -delete; exit 1; }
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
      const hasEntries = async (root: string) =>
        (
          await sub.execFail(
            ['sh', '-c', `${mediaEntriesFn}media_entries "$1"`, 'sh', root],
            { timeout: null },
          )
        ).stdout.length > 0
      if (!(await hasEntries(src))) {
        // A FileBrowser choice without a copy may declare a missing dependency.
        if (
          to?.source === 'filebrowser' &&
          !(await sdk.getInstalledPackages(effects)).includes('filebrowser')
        ) {
          return 'none'
        }
        if (to) await sub.mount(hubFolderMounts(to))
        if (await hasEntries(dst)) {
          throw new Error(
            i18n(
              'The new document folder already holds files. Choose an empty folder.',
            ),
          )
        }
        return 'none'
      }
      if (to?.source === 'filebrowser') {
        await requireFilebrowserCopyTarget(effects)
      }
      if (to) await sub.mount(hubFolderMounts(to))
      const copy = await sub.execFail(
        ['sh', '-c', copyScript, 'sh', src, dst],
        { timeout: null },
      )
      if (copy.stdout.toString().trim() === 'occupied') {
        throw new Error(
          i18n(
            'The new document folder already holds documents, and so does the current one. Choose an empty folder.',
          ),
        )
      }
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

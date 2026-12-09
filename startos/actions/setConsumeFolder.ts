import { withNextexplorerLocation } from '../dependencies'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  cleanFolder,
  defaultSharedConsumePollingInterval,
  exportFolderOf,
  locationOf,
  mediaFolderOf,
  newConsumeLocation,
  newConsumeSubfolder,
  resolveFolder,
  volumeFolder,
  volumeSelect,
  volumeSubfolder,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

export const inputSpec = InputSpec.of({
  source: Value.union({
    name: i18n('Consume Folder'),
    description: i18n(
      'Where Paperless-ngx watches for new documents. Anything placed there is imported and then deleted.\n- Private (web upload only): a folder no other service can reach; add documents through the web interface, email or the API.\n- FileBrowser Quantum: a folder in FileBrowser Quantum that you can drop documents into. Install FileBrowser Quantum before starting Paperless-ngx.\n- NextExplorer: a location in NextExplorer that you can drop documents into. NextExplorer must be installed.\n- Shared volume: a folder on a StartOS shared volume that Paperless-ngx has read/write access to, such as a network share your scanner saves to.',
    ),
    default: 'local',
    variants: Variants.of({
      local: {
        name: i18n('Private (web upload only)'),
        spec: InputSpec.of({}),
      },
      filebrowser: {
        name: i18n('FileBrowser Quantum'),
        spec: InputSpec.of({
          subfolder: Value.text({
            name: i18n('FileBrowser Quantum Subfolder'),
            description: i18n(
              'Folder inside FileBrowser Quantum that Paperless-ngx watches. Created automatically.',
            ),
            default: newConsumeSubfolder,
            required: true,
            placeholder: newConsumeSubfolder,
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
              'Path in NextExplorer that Paperless-ngx watches. Its first folder is the NextExplorer location, such as Files, and is added to NextExplorer if it does not exist; NextExplorer must be installed.',
            ),
            default: newConsumeLocation,
            required: true,
            placeholder: newConsumeLocation,
          }),
        }),
      },
      volume: {
        name: i18n('Shared volume'),
        spec: InputSpec.of({
          volume: volumeSelect(
            i18n(
              'The shared volume to watch. Only volumes Paperless-ngx has read/write access to can be chosen: it deletes each file once imported.',
            ),
            () => storeJson.read((s) => s.consumeVolumeId).once(),
          ),
          subfolder: volumeSubfolder(
            i18n(
              'Folder on the shared volume that Paperless-ngx watches. Created automatically.',
            ),
            newConsumeSubfolder,
          ),
        }),
      },
    }),
  }),
  recursive: Value.toggle({
    name: i18n('Watch Subfolders'),
    description: i18n(
      'Also import documents placed in subfolders of the consume folder. Off by default: Paperless-ngx otherwise ignores everything inside a subfolder.',
    ),
    default: false,
  }),
  subdirsAsTags: Value.toggle({
    name: i18n('Subfolders as Tags'),
    description: i18n(
      'Tag each imported document with the names of the subfolders it came from. Needs Watch Subfolders.',
    ),
    default: false,
  }),
  pollingInterval: Value.number({
    name: i18n('Polling Interval'),
    description: i18n(
      'At 0, Paperless-ngx scans a shared-volume consume folder every ${seconds} seconds and uses file change notifications for other folders. Set a positive value to choose the scan interval.',
      { seconds: String(defaultSharedConsumePollingInterval) },
    ),
    default: 0,
    required: true,
    min: 0,
    max: 3600,
    integer: true,
    units: i18n('seconds'),
  }),
})

export const setConsumeFolder = sdk.Action.withInput(
  'set-consume-folder',

  async () => ({
    name: i18n('Set Consume Folder'),
    description: i18n(
      'Choose where Paperless-ngx watches for new documents: a private folder, or a folder in FileBrowser Quantum, NextExplorer or a shared volume that you can drop files into.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Configuration'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const store = await storeJson.read().once()
    // A saved choice pre-fills its own fields; the other hub offers the nested defaults.
    return {
      recursive: store?.consumeRecursive ?? false,
      subdirsAsTags: store?.consumeSubdirsAsTags ?? false,
      pollingInterval: store?.consumePollingInterval ?? 0,
      source:
        store?.consumeSource === 'filebrowser'
          ? {
              selection: 'filebrowser' as const,
              value: { subfolder: store.filebrowserSubfolder },
            }
          : store?.consumeSource === 'nextexplorer'
            ? {
                selection: 'nextexplorer' as const,
                value: { location: store.nextexplorerLocation },
              }
            : store?.consumeSource === 'volume'
              ? {
                  selection: 'volume' as const,
                  value: {
                    volume: store.consumeVolumeId,
                    subfolder: store.consumeVolumeSubfolder,
                  },
                }
              : { selection: 'local' as const, value: {} },
    }
  },

  async ({ effects, input }) => {
    const subfolderOptions = {
      consumeRecursive: input.recursive,
      consumeSubdirsAsTags: input.recursive && input.subdirsAsTags,
      consumePollingInterval: input.pollingInterval,
    }
    const store = await storeJson.read().once()
    const mediaFolder = store ? mediaFolderOf(store) : null
    if (input.source.selection === 'volume') {
      const folder = volumeFolder(
        input.source.value.volume,
        input.source.value.subfolder,
      )
      resolveFolder(folder, await sdk.getSharedVolumes(effects).once())
      assertSeparateHubFolders(
        folder,
        mediaFolder,
        store ? exportFolderOf(store) : null,
      )
      await storeJson.merge(effects, {
        consumeSource: 'volume',
        consumeVolumeId: folder.volumeId,
        consumeVolumeSubfolder: folder.subfolder,
        ...subfolderOptions,
      })
      return null
    }
    if (input.source.selection !== 'nextexplorer') {
      const subfolder =
        input.source.selection === 'filebrowser'
          ? cleanFolder(input.source.value.subfolder)
          : ''
      assertSeparateHubFolders(
        input.source.selection === 'filebrowser'
          ? { source: 'filebrowser', subfolder }
          : null,
        mediaFolder,
      )
      await storeJson.merge(
        effects,
        input.source.selection === 'filebrowser'
          ? {
              consumeSource: 'filebrowser',
              filebrowserSubfolder: subfolder,
              ...subfolderOptions,
            }
          : { consumeSource: 'local', ...subfolderOptions },
      )
      return null
    }

    const location = cleanFolder(input.source.value.location)
    assertSeparateHubFolders({ source: 'nextexplorer', location }, mediaFolder)
    await withNextexplorerLocation(effects, locationOf(location), () =>
      storeJson.merge(effects, {
        consumeSource: 'nextexplorer',
        nextexplorerLocation: location,
        ...subfolderOptions,
      }),
    )

    return {
      version: '1',
      title: i18n('Consume Folder Set'),
      message: i18n(
        'Paperless-ngx now watches the ${location} location in NextExplorer. NextExplorer accounts other than the admin see it only once you add it in their Volumes tab.',
        { location },
      ),
      result: null,
    }
  },
)

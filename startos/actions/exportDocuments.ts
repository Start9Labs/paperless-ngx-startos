import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  cleanFolder,
  consumeFolderOf,
  dataMountpoint,
  ensureFolderScript,
  exportMountpoint,
  hubMounts,
  hubPath,
  mediaEnv,
  mediaFolderOf,
  newExportSubfolder,
  resolveFolder,
  SavedFolder,
  srcDir,
  volumeSelect,
  volumeSubfolder,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

export const inputSpec = InputSpec.of({
  destination: Value.union({
    name: i18n('Export Folder'),
    description: i18n(
      "Where the export is written.\n- Paperless-ngx's export folder: on its own volume, included in its backup.\n- Shared volume: a folder on a StartOS shared volume that Paperless-ngx has read/write access to, such as an external drive or a network share you back up.",
    ),
    default: 'local',
    variants: Variants.of({
      local: {
        name: i18n("Paperless-ngx's export folder"),
        spec: InputSpec.of({}),
      },
      volume: {
        name: i18n('Shared volume'),
        spec: InputSpec.of({
          volume: volumeSelect(
            i18n(
              'The shared volume to export to. Only volumes Paperless-ngx has read/write access to can be chosen.',
            ),
            () => storeJson.read((s) => s.exportVolumeId).once(),
          ),
          subfolder: volumeSubfolder(
            i18n(
              'Folder on the shared volume for the export. Created automatically.',
            ),
            newExportSubfolder,
          ),
        }),
      },
    }),
  }),
  delete: Value.toggle({
    name: i18n('Remove Deleted Documents'),
    description: i18n(
      'Also delete files in the export folder that are no longer part of the export, such as those of deleted documents. Off by default.',
    ),
    default: false,
  }),
})

export const exportDocuments = sdk.Action.withInput(
  'export-documents',

  async () => ({
    name: i18n('Export Documents'),
    description: i18n(
      "Run Paperless-ngx's document exporter: it writes every document and its metadata to a folder, in a form Paperless-ngx's importer can restore. A repeat export only writes what changed.",
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const store = await storeJson.read().once()
    return {
      destination:
        store?.exportSource === 'volume'
          ? {
              selection: 'volume' as const,
              value: {
                volume: store.exportVolumeId,
                subfolder: store.exportVolumeSubfolder,
              },
            }
          : { selection: 'local' as const, value: {} },
    }
  },

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const grants = await sdk.getSharedVolumes(effects).once()
    const chosen: SavedFolder =
      input.destination.selection === 'volume'
        ? {
            source: 'volume',
            volumeId: input.destination.value.volume,
            subfolder: cleanFolder(input.destination.value.subfolder),
          }
        : null
    assertSeparateHubFolders(store ? consumeFolderOf(store) : null, chosen)
    const target = resolveFolder(chosen, grants)
    const media = resolveFolder(store ? mediaFolderOf(store) : null, grants)
    const dir = target ? hubPath(target) : exportMountpoint

    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'paperless' },
      hubMounts(media, target),
      'export-documents',
      async (sub) => {
        const db = await sub.exec([
          'test',
          '-f',
          `${dataMountpoint}/db.sqlite3`,
        ])
        if (db.exitCode !== 0) {
          throw new Error(
            i18n(
              "Paperless-ngx hasn't initialized its database yet. Start the service, wait for the Web Interface health check to pass, then run this action again.",
            ),
          )
        }
        await sub.execFail(['sh', '-c', ensureFolderScript, 'sh', dir])
        // A large library outlasts exec's 30 s default.
        await sub.execFail(
          [
            'python3',
            'manage.py',
            'document_exporter',
            '--no-progress-bar',
            ...(input.delete ? ['--delete'] : []),
            dir,
          ],
          {
            cwd: srcDir,
            user: 'paperless',
            timeout: null,
            env: {
              PAPERLESS_SECRET_KEY: store?.secretKey ?? '',
              PAPERLESS_CACHE_BACKEND:
                'django.core.cache.backends.locmem.LocMemCache',
              ...mediaEnv(media),
            },
          },
        )
      },
    )

    await storeJson.merge(
      effects,
      target?.source === 'volume'
        ? {
            exportSource: 'volume',
            exportVolumeId: target.volumeId,
            exportVolumeSubfolder: target.subfolder,
          }
        : { exportSource: 'local' },
    )

    return {
      version: '1',
      title: i18n('Documents Exported'),
      message:
        target?.source === 'volume'
          ? i18n('Exported to ${folder} on ${name}.', {
              folder: target.subfolder,
              name: target.name,
            })
          : i18n("Exported to Paperless-ngx's export folder."),
      result: null,
    }
  },
)

import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  cleanFolder,
  consumeFolderOf,
  exportFolderOf,
  exportMountpoint,
  hubMounts,
  hubPath,
  mediaEnv,
  mediaFolderOf,
  newExportSubfolder,
  prepareVolumeFolder,
  requirePaperlessDatabase,
  resolveFolder,
  srcDir,
  volumeFolder,
  volumeFolderProblem,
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
    name: i18n('Remove Files Not in the Export'),
    description: i18n(
      'Deletes all other files in the export folder and its subfolders, including files unrelated to Paperless-ngx. Off by default.',
    ),
    default: false,
  }),
})

export const exportDocuments = sdk.Action.withInput(
  'export-documents',

  async () => ({
    name: i18n('Export Documents'),
    description: i18n(
      "Run Paperless-ngx's document exporter: it writes every document and its metadata to a folder, in a form Paperless-ngx's importer can restore.",
    ),
    warning: i18n(
      'The export includes private documents and account data, including unencrypted email credentials if configured in Paperless-ngx. Use a dedicated folder that only trusted people and services can access.',
    ),
    allowedStatuses: 'any',
    group: i18n('Maintenance'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const store = await storeJson.read().once()
    const folder = store && exportFolderOf(store)
    return {
      destination: folder
        ? {
            selection: 'volume' as const,
            value: { volume: folder.volumeId, subfolder: folder.subfolder },
          }
        : { selection: 'local' as const, value: {} },
    }
  },

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const grants = await sdk.getSharedVolumes(effects).once()
    const chosen =
      input.destination.selection === 'volume'
        ? volumeFolder(
            input.destination.value.volume,
            input.destination.value.subfolder,
          )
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
        await requirePaperlessDatabase(sub)
        const problem =
          (await volumeFolderProblem(sub, media)) ??
          (await prepareVolumeFolder(sub, target))
        if (problem) throw new Error(problem)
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

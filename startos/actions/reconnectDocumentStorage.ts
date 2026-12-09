import { type T } from '@start9labs/start-sdk'
import { storeJson, writeMediaFolder } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  assertSeparateHubFolders,
  consumeFolderOf,
  defaultStorageSubfolder,
  exportFolderOf,
  inspectMediaFolder,
  mediaFolderOf,
  resolveFolder,
  type SavedFolder,
  volumeFolder,
  volumeSelect,
  volumeSubfolder,
} from '../utils'

const checkRestoredFolder = `
from documents.models import Document

docs = Document.global_objects.only('filename', 'mime_type')
if docs.exists() and not any(doc.source_path.is_file() for doc in docs.iterator()):
    raise SystemExit(1)
`

const needsReconnect = (folder: SavedFolder, grants: T.GrantedSharedVolume[]) =>
  folder?.source === 'volume' &&
  !grants.some((grant) => grant.id === folder.volumeId)

export const reconnectDocumentStorage = sdk.Action.withInput(
  'reconnect-document-storage',

  async ({ effects }) => {
    const folder = await storeJson.read(mediaFolderOf).const(effects)
    const grants = await sdk.getSharedVolumes(effects).const()
    return {
      name: i18n('Reconnect Document Storage'),
      description: i18n(
        'Use an existing document folder from a restored shared volume. No files are moved.',
      ),
      warning: i18n(
        'Use a shared-volume backup that matches the Paperless-ngx backup. Run Check Document Integrity afterward to verify every document.',
      ),
      allowedStatuses: 'only-stopped',
      group: i18n('Configuration'),
      visibility: needsReconnect(folder, grants) ? 'enabled' : 'hidden',
    }
  },

  async () =>
    sdk.InputSpec.of({
      volume: volumeSelect(
        i18n(
          'The restored shared volume granted to Paperless-ngx with read/write access.',
        ),
        async () => null,
      ),
      subfolder: volumeSubfolder(
        i18n('Existing document folder on the restored volume.'),
        (await storeJson.read((s) => s.storageVolumeSubfolder).once()) ??
          defaultStorageSubfolder,
      ),
    }),

  async () => null,

  async ({ effects, input }) => {
    const store = await storeJson.read().once()
    const grants = await sdk.getSharedVolumes(effects).once()
    if (!store || !needsReconnect(mediaFolderOf(store), grants)) {
      throw new Error(
        i18n(
          'Reconnect is only available when the saved document volume is no longer granted.',
        ),
      )
    }
    const chosen = volumeFolder(input.volume, input.subfolder)
    assertSeparateHubFolders(
      chosen,
      consumeFolderOf(store),
      exportFolderOf(store),
    )
    const target = resolveFolder(chosen, grants)
    const { exitCode } = await inspectMediaFolder(
      effects,
      target,
      store.secretKey,
      checkRestoredFolder,
    )
    if (exitCode !== 0) {
      throw new Error(
        i18n(
          'Could not verify the restored document folder. Document storage was not changed.',
        ),
      )
    }
    await writeMediaFolder(effects, chosen)

    return {
      version: '1',
      title: i18n('Document Storage Set'),
      message: i18n('Document storage updated.'),
      result: null,
    }
  },
)

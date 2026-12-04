import { FileHelper, type T, smtpShape, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import {
  defaultConsumeLocation,
  defaultConsumeSubfolder,
  defaultStorageLocation,
  defaultStorageSubfolder,
  newConsumeSubfolder,
  newExportSubfolder,
  type SavedFolder,
} from '../utils'

const shape = z.looseObject({
  adminPassword: z.string().catch(''),
  // Generated once at install and not rotatable: changing it invalidates every
  // session and anything else Django derived from it.
  secretKey: z.string().catch(''),
  consumeSource: z
    .enum(['local', 'filebrowser', 'nextexplorer', 'volume'])
    .catch('local'),
  filebrowserSubfolder: z.string().catch(defaultConsumeSubfolder),
  nextexplorerLocation: z.string().catch(defaultConsumeLocation),
  // Shared volumes are saved by id: a rename changes the name, never the id.
  consumeVolumeId: z.string().catch(''),
  consumeVolumeSubfolder: z.string().catch(newConsumeSubfolder),
  filenameFormat: z.string().catch(''),
  consumeRecursive: z.boolean().catch(false),
  consumeSubdirsAsTags: z.boolean().catch(false),
  storageSource: z
    .enum(['local', 'filebrowser', 'nextexplorer', 'volume'])
    .catch('local'),
  storageFilebrowserSubfolder: z.string().catch(defaultStorageSubfolder),
  storageNextexplorerLocation: z.string().catch(defaultStorageLocation),
  storageVolumeId: z.string().catch(''),
  storageVolumeSubfolder: z.string().catch(defaultStorageSubfolder),
  exportSource: z.enum(['local', 'volume']).catch('local'),
  exportVolumeId: z.string().catch(''),
  exportVolumeSubfolder: z.string().catch(newExportSubfolder),
  smtp: smtpShape,
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  shape,
)

export type StoreShape = z.infer<typeof shape>

export const writeMediaFolder = (effects: T.Effects, folder: SavedFolder) =>
  storeJson.merge(effects, {
    storageSource: folder?.source ?? 'local',
    ...(folder?.source === 'filebrowser'
      ? { storageFilebrowserSubfolder: folder.subfolder }
      : {}),
    ...(folder?.source === 'nextexplorer'
      ? { storageNextexplorerLocation: folder.location }
      : {}),
    ...(folder?.source === 'volume'
      ? {
          storageVolumeId: folder.volumeId,
          storageVolumeSubfolder: folder.subfolder,
        }
      : {}),
  })

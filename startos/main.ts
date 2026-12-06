import { T, utils } from '@start9labs/start-sdk'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { uiHostId, uiInterfaceId } from './interfaces'
import { sdk } from './sdk'
import {
  consumeFolderOf,
  consumeMountpoint,
  defaultSharedConsumePollingInterval,
  folderProblem,
  HubFolder,
  hubMounts,
  hubPath,
  mediaEnv,
  mediaFolderOf,
  MountedVolume,
  prepareVolumeFolder,
  redisPort,
  resolveFolder,
  sharedVolumePath,
  sharedVolumesMountpoint,
  settingsEnvOf,
  uiPort,
  volumeFolderProblem,
} from './utils'

export const uiUrls = (host: utils.FilledHost | null) => {
  const iface =
    host &&
    Object.values(host.bindings)
      .flatMap((b) => Object.values(b.interfaces))
      .find((i) => i.id === uiInterfaceId)
  return iface ? iface.addressInfo.format('urlstring') : []
}

function addPaperlessDaemons(
  daemons: ReturnType<typeof sharedVolumeChecks>,
  appSub: ReturnType<typeof sdk.SubContainer.of>,
  {
    secretKey,
    trustedOrigins,
    consumeFolder,
    mediaFolder,
    consumeRecursive,
    consumeSubdirsAsTags,
    consumePollingInterval,
    filenameFormat,
    emailEnv,
    settingsEnv,
  }: {
    secretKey: string
    trustedOrigins: string
    consumeFolder: HubFolder
    mediaFolder: HubFolder
    consumeRecursive: boolean
    consumeSubdirsAsTags: boolean
    consumePollingInterval: number
    filenameFormat: string
    emailEnv: Record<string, string>
    settingsEnv: Record<string, string>
  },
) {
  const { effects } = daemons
  // SMB uploads do not reliably generate local filesystem events.
  const pollingInterval =
    consumePollingInterval ||
    (consumeFolder?.source === 'volume'
      ? defaultSharedConsumePollingInterval
      : 0)
  return daemons
    .addDaemon('redis', {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'redis' },
        null,
        'paperless-redis',
      ),
      exec: {
        command: sdk.useEntrypoint([
          'redis-server',
          '--bind',
          '127.0.0.1',
          '--port',
          `${redisPort}`,
          '--save',
          '',
          '--appendonly',
          'no',
        ]),
      },
      ready: {
        display: i18n('Task Broker'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, redisPort, {
            successMessage: i18n('Redis is ready'),
            errorMessage: i18n('Redis is not responding'),
          }),
      },
      requires: [],
    })
    .addDaemon('paperless', {
      subcontainer: appSub,
      exec: {
        command: sdk.useEntrypoint(),
        runAsInit: true,
        env: {
          PAPERLESS_REDIS: `redis://127.0.0.1:${redisPort}`,
          PAPERLESS_PORT: `${uiPort}`,
          PAPERLESS_SECRET_KEY: secretKey,
          PAPERLESS_ALLOWED_HOSTS: '*',
          PAPERLESS_CORS_ALLOWED_HOSTS: trustedOrigins,
          PAPERLESS_CSRF_TRUSTED_ORIGINS: trustedOrigins,
          PAPERLESS_CONSUMPTION_DIR: consumeFolder
            ? hubPath(consumeFolder)
            : consumeMountpoint,
          ...mediaEnv(mediaFolder),
          ...(pollingInterval > 0
            ? { PAPERLESS_CONSUMER_POLLING_INTERVAL: String(pollingInterval) }
            : {}),
          ...(consumeRecursive ? { PAPERLESS_CONSUMER_RECURSIVE: 'true' } : {}),
          ...(consumeRecursive && consumeSubdirsAsTags
            ? { PAPERLESS_CONSUMER_SUBDIRS_AS_TAGS: 'true' }
            : {}),
          ...(filenameFormat
            ? { PAPERLESS_FILENAME_FORMAT: filenameFormat }
            : {}),
          ...emailEnv,
          ...settingsEnv,
          USERMAP_UID: '1000',
          USERMAP_GID: '1000',
        },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('Paperless-ngx is ready'),
            errorMessage: i18n('Paperless-ngx is not responding'),
          }),
        gracePeriod: 120_000,
      },
      requires: ['redis'],
    })
}

export const main = sdk.setupMain(async ({ effects }) => {
  // Leaves out adminPassword, so resetting it does not restart the service.
  const options = await storeJson
    .read((s) => ({
      secretKey: s.secretKey,
      consumeFolder: consumeFolderOf(s),
      mediaFolder: mediaFolderOf(s),
      consumeRecursive: s.consumeRecursive,
      consumeSubdirsAsTags: s.consumeSubdirsAsTags,
      consumePollingInterval: s.consumePollingInterval,
      filenameFormat: s.filenameFormat,
      smtp: s.smtp,
      settingsEnv: settingsEnvOf(s),
    }))
    .const(effects)
  if (!options?.secretKey) {
    throw new Error('store.json is missing the generated secret key')
  }
  const { smtp, consumeFolder, mediaFolder, ...rest } = options

  // Granting, revoking, renaming or changing a volume's access restarts main.
  const grants = await sdk.getSharedVolumes(effects).const()
  const hubFolders = [consumeFolder, mediaFolder].map((f) =>
    f?.source === 'volume' ? null : f,
  )
  const appSub = sdk.SubContainer.of(
    effects,
    { imageId: 'paperless' },
    hubMounts(...hubFolders),
    'paperless-app',
  )
  const volumes: MountedVolume[] = []
  for (const grant of grants) {
    const outcome = await appSub.tryMountSharedVolume({
      id: grant.id,
      mountpoint: sharedVolumePath(grant.name),
      readonly: grant.readonly,
    })
    volumes.push({ ...grant, mounted: outcome.kind === 'mounted' })
  }

  const mediaMountProblem = folderProblem(mediaFolder, volumes)
  const media = mediaMountProblem ? null : resolveFolder(mediaFolder, grants)
  const mediaProblem =
    mediaMountProblem ?? (await volumeFolderProblem(appSub, media))
  const consumeMountProblem = mediaProblem
    ? null
    : folderProblem(consumeFolder, volumes)
  const consume =
    mediaProblem || consumeMountProblem
      ? null
      : resolveFolder(consumeFolder, grants)
  const consumeProblem =
    consumeMountProblem ?? (await prepareVolumeFolder(appSub, consume))
  const daemons = sharedVolumeChecks(effects, volumes, consumeProblem)

  // Never start Paperless against a replacement for its unavailable document folder.
  if (mediaProblem) {
    return daemons.addHealthCheck('document-storage', {
      ready: {
        display: i18n('Document Storage'),
        gracePeriod: 0,
        trigger: sdk.trigger.onceTrigger,
        fn: () => ({
          result: 'failure',
          message: i18n(
            'Paperless-ngx is not running because it cannot use the folder holding your documents. ${problem}',
            { problem: mediaProblem },
          ),
        }),
      },
      requires: [],
    })
  }

  let mail: T.SmtpValue | null = null
  if (smtp.selection === 'system') {
    mail = await sdk.getSystemSmtp(effects).const()
    if (mail && smtp.value.customFrom) mail.from = smtp.value.customFrom
  } else if (smtp.selection === 'custom') {
    const { host, from, username, password, security } =
      smtp.value.provider.value
    mail = {
      host,
      from,
      username,
      password,
      port: Number(security.value.port),
      security: security.selection,
    }
  }
  return addPaperlessDaemons(daemons, appSub, {
    ...rest,
    consumeFolder: consumeProblem ? null : consume,
    mediaFolder: media,
    emailEnv: mail
      ? {
          PAPERLESS_EMAIL_HOST: mail.host,
          PAPERLESS_EMAIL_PORT: String(mail.port),
          PAPERLESS_EMAIL_FROM: mail.from,
          PAPERLESS_EMAIL_HOST_USER: mail.username,
          PAPERLESS_EMAIL_HOST_PASSWORD: mail.password ?? '',
          ...(mail.security === 'tls'
            ? { PAPERLESS_EMAIL_USE_SSL: 'true' }
            : { PAPERLESS_EMAIL_USE_TLS: 'true' }),
        }
      : {},
    trustedOrigins: (
      await sdk.host.getOwn(effects, uiHostId, uiUrls).const()
    ).join(','),
  })
})

function sharedVolumeChecks(
  effects: T.Effects,
  volumes: MountedVolume[],
  consumeProblem: string | null,
) {
  return sdk.Daemons.of(effects).addHealthCheck('shared-volumes', () => {
    if (!volumes.length && !consumeProblem) return null
    const names = (mounted: boolean) =>
      volumes
        .filter((v) => v.mounted === mounted)
        .map((v) => v.name)
        .join(', ')
    const mounted = names(true)
    const offline = names(false)
    const message = [
      mounted &&
        i18n('Available under ${path}: ${names}.', {
          path: sharedVolumesMountpoint,
          names: mounted,
        }),
      offline && i18n('Not available: ${names}.', { names: offline }),
      consumeProblem &&
        i18n(
          'Consume folder: ${problem} Watching the private consume folder instead.',
          { problem: consumeProblem },
        ),
    ]
      .filter(Boolean)
      .join(' ')
    return {
      ready: {
        display: i18n('Shared Volumes'),
        gracePeriod: 0,
        trigger: sdk.trigger.onceTrigger,
        fn: () => ({
          result: offline || consumeProblem ? 'failure' : 'success',
          message,
        }),
      },
      requires: [],
    }
  })
}

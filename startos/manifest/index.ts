import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'paperless-ngx',
  title: 'Paperless-ngx',
  license: 'GPL-3.0',
  packageRepo: 'https://github.com/Start9Labs/paperless-ngx-startos',
  upstreamRepo: 'https://github.com/paperless-ngx/paperless-ngx',
  marketingUrl: 'https://docs.paperless-ngx.com/',
  donationUrl: 'https://github.com/sponsors/paperless-ngx',
  description: { short, long },
  volumes: ['main'],
  sharedVolumes: true,
  images: {
    paperless: {
      source: {
        dockerBuild: {
          buildArgs: { IMAGE: 'ghcr.io/paperless-ngx/paperless-ngx:3.5.1' },
        },
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
    redis: {
      source: { dockerTag: 'redis:8-alpine' },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: false,
    },
  },
})

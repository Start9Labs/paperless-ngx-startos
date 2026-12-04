import { ISB } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { isTimeZone, timeZoneRegions } from '../timeZones'
import {
  isValidCron,
  normalizeCron,
  OcrLanguage,
  ocrLanguageCodes,
} from '../utils'

const { InputSpec, Value, Variants } = sdk

const languageNames: Record<OcrLanguage, string> = {
  eng: i18n('English'),
  deu: i18n('German'),
  fra: i18n('French'),
  ita: i18n('Italian'),
  spa: i18n('Spanish'),
}

const placeLabel = (place: string) =>
  place.replaceAll('_', ' ').replaceAll('/', ' / ')

// UTC has no place; every region has one.
const timeZoneVariants: Record<
  string,
  { name: string; spec: ISB.InputSpec<{ place?: string }> }
> = {
  UTC: { name: 'UTC', spec: InputSpec.of({}) },
  ...Object.fromEntries(
    Object.entries(timeZoneRegions).map(([region, places]) => [
      region,
      {
        name: region,
        spec: InputSpec.of({
          place: Value.select({
            name: i18n('City'),
            default: places[0],
            values: Object.fromEntries(
              places.map((place) => [place, placeLabel(place)]),
            ),
          }),
        }),
      },
    ]),
  ),
}

const timeZoneOf = (choice: {
  selection: string
  value: { place?: string }
}) =>
  choice.selection === 'UTC'
    ? 'UTC'
    : `${choice.selection}/${choice.value.place}`

const timeZoneChoice = (timeZone: string) => {
  const slash = timeZone.indexOf('/')
  return slash < 0
    ? { selection: 'UTC', value: {} }
    : {
        selection: timeZone.slice(0, slash),
        value: { place: timeZone.slice(slash + 1) },
      }
}

const cronSpec = (placeholder: string) =>
  InputSpec.of({
    cron: Value.text({
      name: i18n('Cron Schedule'),
      description: i18n(
        'Five crontab fields separated by spaces: minute, hour, day of month, month, day of week. "30 7 * * *" runs at 07:30 every day. Times are in the time zone above.',
      ),
      default: null,
      required: true,
      placeholder,
      patterns: [
        {
          regex: '^\\s*\\S+(\\s+\\S+){4}\\s*$',
          description: i18n('Must be five cron fields separated by spaces'),
        },
      ],
    }),
  })

export const inputSpec = InputSpec.of({
  localization: Value.object(
    { name: i18n('OCR & Localization') },
    InputSpec.of({
      ocrLanguage: Value.select({
        name: i18n('Primary OCR Language'),
        description: i18n(
          'The language most of your documents are written in. Search and automatic matching use it too, and changing it rebuilds the search index on the next start. An OCR language set on the Configuration page in Paperless-ngx takes precedence for OCR.',
        ),
        default: 'eng',
        values: languageNames,
      }),
      extraOcrLanguages: Value.multiselect({
        name: i18n('Additional OCR Languages'),
        description: i18n(
          'Other languages your documents use. Each one makes OCR slower. These are the languages the Paperless-ngx image includes.',
        ),
        default: [],
        values: languageNames,
      }),
      timeZone: Value.union({
        name: i18n('Time Zone'),
        description: i18n(
          'The time zone Paperless-ngx shows times in and runs its scheduled tasks by. Choose a region, then a city.',
        ),
        default: 'UTC',
        variants: Variants.of(timeZoneVariants),
      }),
      dateOrder: Value.select({
        name: i18n('Date Order'),
        description: i18n(
          'The order of day, month and year in dates printed on your documents, used to read their created date: 09/07/2019 is 9 July with Day first and 7 September with Month first.',
        ),
        default: 'DMY',
        values: {
          DMY: i18n('Day / Month / Year (default)'),
          MDY: i18n('Month / Day / Year'),
          YMD: i18n('Year / Month / Day'),
        },
      }),
    }),
  ),
  schedules: Value.object(
    { name: i18n('Scheduled Tasks') },
    InputSpec.of({
      mailFetch: Value.union({
        name: i18n('Mail Fetch'),
        description: i18n(
          'When Paperless-ngx checks the mail accounts set up in its web interface for documents. Disable it if you have none. Sending mail is set with Configure SMTP.',
        ),
        default: 'default',
        variants: Variants.of({
          default: {
            name: i18n('Every 10 minutes (default)'),
            spec: InputSpec.of({}),
          },
          disabled: { name: i18n('Disabled'), spec: InputSpec.of({}) },
          custom: {
            name: i18n('Custom schedule'),
            spec: cronSpec('*/30 * * * *'),
          },
        }),
      }),
      aiIndex: Value.union({
        name: i18n('AI Index Update'),
        description: i18n(
          'When Paperless-ngx updates the AI index of your documents. It runs only while AI features are enabled in Paperless-ngx, and the AI backend must be reachable at that time.',
        ),
        default: 'default',
        variants: Variants.of({
          default: {
            name: i18n('Daily at 02:10 (default)'),
            spec: InputSpec.of({}),
          },
          disabled: { name: i18n('Disabled'), spec: InputSpec.of({}) },
          custom: {
            name: i18n('Custom schedule'),
            spec: cronSpec('10 19 * * *'),
          },
        }),
      }),
    }),
  ),
})

type Schedule =
  | { selection: 'default'; value: Record<string, never> }
  | { selection: 'disabled'; value: Record<string, never> }
  | { selection: 'custom'; value: { cron: string } }

const scheduleOf = (cron: string): Schedule =>
  !cron
    ? { selection: 'default', value: {} }
    : cron === 'disable'
      ? { selection: 'disabled', value: {} }
      : { selection: 'custom', value: { cron } }

const cronOf = (schedule: {
  selection: string
  value: { cron?: string | null }
}) => {
  if (schedule.selection === 'disabled') return 'disable'
  if (schedule.selection !== 'custom') return ''
  const cron = normalizeCron(schedule.value.cron ?? '')
  if (!isValidCron(cron)) {
    throw new Error(i18n('Invalid cron schedule: ${cron}', { cron }))
  }
  return cron
}

export const setProcessing = sdk.Action.withInput(
  'set-processing',

  async () => ({
    name: i18n('Processing & Schedules'),
    description: i18n(
      'Set the OCR languages, time zone and date order Paperless-ngx reads documents with, and when it fetches mail and updates its AI index.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Configuration'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const store = await storeJson.read().once()
    const [primary, ...extra] = store?.ocrLanguages ?? ['eng']
    return {
      localization: {
        ocrLanguage: primary,
        extraOcrLanguages: extra,
        timeZone: timeZoneChoice(store?.timeZone ?? 'UTC'),
        dateOrder: store?.dateOrder ?? 'DMY',
      },
      schedules: {
        mailFetch: scheduleOf(store?.emailTaskCron ?? ''),
        aiIndex: scheduleOf(store?.llmIndexTaskCron ?? ''),
      },
    }
  },

  async ({ effects, input }) => {
    const { localization, schedules } = input
    const emailTaskCron = cronOf(schedules.mailFetch)
    const llmIndexTaskCron = cronOf(schedules.aiIndex)
    const timeZone = timeZoneOf(localization.timeZone)
    if (!isTimeZone(timeZone)) {
      throw new Error(i18n('Unknown time zone: ${timeZone}', { timeZone }))
    }
    const primary = localization.ocrLanguage as OcrLanguage
    const extra = ocrLanguageCodes.filter(
      (code) =>
        code !== primary && localization.extraOcrLanguages.includes(code),
    )
    await storeJson.merge(effects, {
      ocrLanguages: [primary, ...extra],
      timeZone,
      dateOrder: localization.dateOrder,
      emailTaskCron,
      llmIndexTaskCron,
    })
    return null
  },
)

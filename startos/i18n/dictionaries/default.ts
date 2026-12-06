export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Task Broker': 0,
  'Redis is ready': 1,
  'Redis is not responding': 2,
  'Web Interface': 3,
  'Paperless-ngx is ready': 4,
  'Paperless-ngx is not responding': 5,

  // interfaces.ts
  'Web UI': 6,
  'The Paperless-ngx web interface': 7,

  // actions/setAdminPassword.ts
  'Set Admin Password': 8,
  'Generate a new password for the Paperless-ngx "admin" user. Run this action to set the initial password or to reset a forgotten one.': 9,
  "Paperless-ngx hasn't initialized its database yet. Start the service, wait for the Web Interface health check to pass, then run this action again.": 10,
  'Admin Credentials': 11,
  'Use these credentials to sign in to Paperless-ngx.': 12,
  Username: 13,
  Password: 14,

  // init/watchCredentials.ts
  'Set the admin password before signing in to Paperless-ngx': 15,

  // init/bootstrapDatabase.ts
  'Initializing Paperless-ngx database': 16,

  // actions/setConsumeFolder.ts
  'Consume Folder': 17,
  'Where Paperless-ngx watches for new documents. Anything placed there is imported and then deleted.\n- Private (web upload only): a folder no other service can reach; add documents through the web interface, email or the API.\n- FileBrowser Quantum: a folder in FileBrowser Quantum that you can drop documents into. Install FileBrowser Quantum before starting Paperless-ngx.\n- NextExplorer: a location in NextExplorer that you can drop documents into. NextExplorer must be installed.': 18,
  'Private (web upload only)': 19,
  'FileBrowser Quantum': 20,
  'FileBrowser Quantum Subfolder': 21,
  'Folder inside FileBrowser Quantum that Paperless-ngx watches. Created automatically.': 22,
  'Set Consume Folder': 23,
  'Choose where Paperless-ngx watches for new documents: a private folder, or a folder in FileBrowser Quantum or NextExplorer you can drop files into.': 24,
  NextExplorer: 25,
  'NextExplorer Location': 26,
  'Path in NextExplorer that Paperless-ngx watches. Its first folder is the NextExplorer location, such as Files, and is added to NextExplorer if it does not exist; NextExplorer must be installed.': 27,
  'Install NextExplorer first': 28,
  'Consume Folder Set': 29,
  'Paperless-ngx now watches the ${location} location in NextExplorer. NextExplorer accounts other than the admin see it only once you add it in their Volumes tab.': 30,
  'Gives the admin account a new password. Its current password stops working, and the new one is shown only once.': 31,

  // actions/setFilenameFormat.ts, actions/checkIntegrity.ts
  'Filename Format': 32,
  'A Paperless-ngx filename template, e.g. {{ created_year }}/{{ correspondent }}/{{ title }}. The last part is the file name, so end with {{ title }}: without it every file is named after its last field (e.g. 2026.pdf) and gets _01, _02 added. For a date like 20260315 - Title, use {{ created_year }}{{ created_month }}{{ created_day }} - {{ title }}. Leave empty for the default numbered names (0000042.pdf).': 33,
  'Set Filename Format': 34,
  'Choose how Paperless-ngx names and arranges stored documents. By default files are numbered (0000042.pdf); a format such as {{ created_year }}/{{ correspondent }}/{{ title }} gives a readable folder tree, which matters most when the documents are shared with another service. Storage paths set inside Paperless-ngx take precedence over this format.': 35,
  'Paperless-ngx renames every stored document to match the new format. This can take a while on a large library, so back up first.': 36,
  'Filename Format Set': 37,
  'Stored documents were renamed to match the new format. Start Paperless-ngx to use it.': 38,
  'Check Document Integrity': 39,
  "Run Paperless-ngx's sanity checker: it reports documents whose files are missing or corrupted, and files no document refers to. Run it after restoring a backup.": 40,
  'Integrity Check': 41,
  'No errors were found. Any warnings are listed below.': 42,
  'Problems were found. Details are listed below.': 43,
  Report: 44,

  // actions/setDocumentStorage.ts
  'Document Storage': 45,
  'Where Paperless-ngx keeps its documents: originals, archive copies and thumbnails. The database always stays local.\n- Local (default): on the Paperless-ngx volume, included in its backup.\n- FileBrowser Quantum: a folder in FileBrowser Quantum, so you can browse the documents there. Install FileBrowser Quantum before moving existing documents to it.\n- NextExplorer: a location in NextExplorer, so you can browse the documents there. NextExplorer must be installed.': 46,
  'Local (default)': 47,
  'Folder inside FileBrowser Quantum that holds the documents. Created automatically. Use a folder no one else writes to.': 48,
  'Path in NextExplorer that holds the documents. Its first folder is the NextExplorer location, such as Files, and is added to NextExplorer if it does not exist; NextExplorer must be installed. Use a folder no one else writes to.': 49,
  'Set Document Storage': 50,
  'Choose where Paperless-ngx keeps its documents: on its own volume, or in a folder in FileBrowser Quantum or NextExplorer where you can browse them.': 51,
  'Existing documents are moved to the new folder. This needs room for a second copy while it runs and can take a while on a large library. Documents kept outside Paperless-ngx are not in its backup: they are backed up with FileBrowser Quantum or NextExplorer, and a restore needs both from around the same time. Uninstalling or wiping that service deletes your documents, so review its dependents before you uninstall.': 52,
  'Document Storage Set': 53,
  'Document storage updated.': 54,
  'Pick a ready-made layout, or Custom to write your own Paperless-ngx filename template.': 55,
  'Numbered (default)': 56,
  'Year / Correspondent / Title': 57,
  'Correspondent / Title': 58,
  'Year / Document type / Title': 59,
  'Document type / Year / Title': 60,
  Custom: 61,
  'Watch Subfolders': 62,
  'Also import documents placed in subfolders of the consume folder. Off by default: Paperless-ngx otherwise ignores everything inside a subfolder.': 63,
  'Subfolders as Tags': 64,
  'Tag each imported document with the names of the subfolders it came from. Needs Watch Subfolders.': 65,
  'Date - Title': 66,
  'Year / Correspondent / Date - Title': 67,
  'Correspondent / Date - Title': 68,
  'Year / Document type / Date - Title': 69,
  'Must name a folder inside FileBrowser Quantum, without ".."': 70,
  'Folder paths must name a subfolder and cannot contain "..".': 71,
  'Consume and document folders must be separate and not nested on the same service.': 72,
  'Document storage updated and existing documents moved.': 73,
  'The new document folder cannot be inside the current one, or contain it.': 74,
  'The new document folder already holds files. Choose an empty folder.': 75,
  'Install FileBrowser Quantum first': 78,
  'Document storage updated and existing documents moved, but the previous folder could not be emptied. Anyone with access to it in FileBrowser Quantum or NextExplorer can still read the copies there, so empty it, and do so before choosing it again.': 79,
  'Update or switch to a supported version of FileBrowser Quantum first.': 80,
  'Document storage updated and existing documents moved, but the previous Local folder could not be emptied. Contact support before switching back to Local.': 81,

  // actions/manageSmtp.ts
  'Configure SMTP': 76,
  'Set the server Paperless-ngx sends email through: workflow Email actions, emailing documents, and password resets.': 77,

  // actions/setConsumeFolder.ts
  'Polling Interval': 82,
  'How often to scan the consume folder for new files. 0, the default, notices new files instantly. Set a value such as 30 only if files placed in the consume folder are not picked up.': 83,
  seconds: 84,

  // action groups
  Configuration: 85,
  Maintenance: 86,

  // actions/setProcessing.ts
  'Processing & Schedules': 87,
  'Set the OCR languages, time zone and date order Paperless-ngx reads documents with, and when it fetches mail and updates its AI index.': 88,
  'OCR & Localization': 89,
  'Primary OCR Language': 90,
  'The language most of your documents are written in. Search and automatic matching use it too, and changing it rebuilds the search index on the next start. An OCR language set on the Configuration page in Paperless-ngx takes precedence for OCR.': 91,
  'Additional OCR Languages': 92,
  'Other languages your documents use. Each one makes OCR slower. These are the languages the Paperless-ngx image includes.': 93,
  English: 94,
  German: 95,
  French: 96,
  Italian: 97,
  Spanish: 98,
  'Time Zone': 99,
  'The time zone Paperless-ngx shows times in and runs its scheduled tasks by. Choose a region, then a city.': 100,
  'Unknown time zone: ${timeZone}': 102,
  'Date Order': 103,
  'The order of day, month and year in dates printed on your documents, used to read their created date: 09/07/2019 is 9 July with Day first and 7 September with Month first.': 104,
  'Day / Month / Year (default)': 105,
  'Month / Day / Year': 106,
  'Year / Month / Day': 107,
  'Scheduled Tasks': 108,
  'Mail Fetch': 109,
  'When Paperless-ngx checks the mail accounts set up in its web interface for documents. Disable it if you have none. Sending mail is set with Configure SMTP.': 110,
  'Every 10 minutes (default)': 111,
  Disabled: 112,
  'Custom schedule': 113,
  'Cron Schedule': 114,
  'Five crontab fields separated by spaces: minute, hour, day of month, month, day of week. "30 7 * * *" runs at 07:30 every day. Times are in the time zone above.': 115,
  'Must be five cron fields separated by spaces': 116,
  'AI Index Update': 117,
  'When Paperless-ngx updates the AI index of your documents. It runs only while AI features are enabled in Paperless-ngx, and the AI backend must be reachable at that time.': 118,
  'Daily at 02:10 (default)': 119,
  'Invalid cron schedule: ${cron}': 120,
  City: 121,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

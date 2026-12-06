# Paperless-ngx

Paperless-ngx is a document management system that scans, indexes, and archives your physical documents. It runs OCR, organizes files by tags and correspondents, and exposes a fast searchable web interface.

## First-run setup

1. Run the **Set Admin Password** action — it is surfaced as a critical task that must be completed before the service will start. It generates a password for the `admin` user and displays it once; copy it somewhere safe.
2. Start the service and wait for the **Web Interface** health check to turn green. The first start may take a minute or two while OCR resources are unpacked.
3. Open the **Web UI** interface and sign in as `admin`.

Forgot your password, or want a new one? Run **Set Admin Password** again at any time — after asking you to confirm, it resets the `admin` password and shows you the new one.

## Adding documents

- **Web upload**: use the drag-and-drop area in the Paperless-ngx UI.
- **Consume folder in FileBrowser Quantum**: run the **Set Consume Folder** action, choose **FileBrowser Quantum**, and pick a subfolder (the default is `paperless/consume`). Paperless-ngx watches that folder, imports anything you drop into it, and then deletes the file. You can save the choice before installing FileBrowser Quantum, but install it before starting Paperless-ngx. The subfolder is created for you, and it is the only part of FileBrowser Quantum that Paperless-ngx can see. If you also have Nextcloud with FileBrowser Quantum mounted as external storage, dropping a file into that folder from Nextcloud works the same way.
- **Consume folder in NextExplorer**: run the **Set Consume Folder** action, choose **NextExplorer**, and pick a path (the default is `Files/paperless/consume`, a folder in the `Files` location). NextExplorer must be installed first; the location is added to NextExplorer for you, and it is the only part of NextExplorer that Paperless-ngx can see. NextExplorer's admin sees it straight away; to let another NextExplorer account drop files into it, add the location in that account's **Volumes** tab. Nextcloud shows NextExplorer's locations as external storage, so dropping a file into it from Nextcloud works too, once Nextcloud has restarted after the location was added.
- **Email**: configure a mail account under **Settings → Mail** in the Paperless-ngx UI and it will fetch and consume attachments automatically — handy for scanners that scan-to-email.
- **Mobile apps and API**: any Paperless-ngx-compatible app can upload via the API using your Web UI address and an API token from your user profile.

Changing the consume folder restarts Paperless-ngx. If files you drop into the consume folder are never picked up, set **Polling Interval** in **Set Consume Folder** to a value such as 30 seconds.

## Readable filenames

By default Paperless-ngx stores documents under numbered names such as `0000042.pdf`. To arrange them into folders and readable names instead, stop the service and run **Set Filename Format** with a template such as `{{ created_year }}/{{ correspondent }}/{{ title }}`, then start it again. The last part of a template is the file name, so end it with `{{ title }}`. For names that start with the date, such as `20260315 - Title.pdf`, pick one of the "Date - Title" layouts or use `{{ created_year }}{{ created_month }}{{ created_day }} - {{ title }}`. Existing documents are renamed to match, which can take a while on a large library, so back up first. Documents without a correspondent are filed under a `none` folder and move out of it when one is assigned. Storage paths you set inside Paperless-ngx take precedence for the documents they apply to.

## Keeping documents in FileBrowser Quantum or NextExplorer

By default Paperless-ngx keeps its documents on its own volume, and its backup includes them. To browse them in FileBrowser Quantum or NextExplorer, stop the service and run **Set Document Storage**. Read the warning first:

- The documents are then backed up with FileBrowser Quantum or NextExplorer, not with Paperless-ngx, and a restore needs both from around the same time.
- Install or update FileBrowser Quantum before moving documents to it. If there is nothing to move, you can choose it before either File Browser flavor is installed; StartOS shows the missing dependency. If classic File Browser is already installed, choose an empty folder there; Quantum keeps its files when you switch. NextExplorer must be installed before you can choose it.
- The new folder must be empty, even when there are no documents yet. Existing documents move into it. Leave room for a second copy. Switching back to Local moves documents back the same way. If the current folder cannot be read, make it available again before switching.
- If the action says it could not empty the previous folder, Paperless-ngx is already using the new folder. If the previous folder was in FileBrowser Quantum or NextExplorer, the copies left there stay readable to anyone with access to it, so empty that folder, and only that folder, before choosing it again. If it was Local, contact support before switching back.
- The consume folder and document folder must be separate and not nested on the same service. The actions reject overlapping folders.
- Uninstalling or wiping that service deletes your documents. Review its dependents before you uninstall.
- Use a folder nobody else writes to: anyone who can reach it can rename or delete files out from under Paperless-ngx. Leave `documents/thumbnails` and `media.lock` alone.
- To see them in Nextcloud, attach that folder through Nextcloud's External Storage action. For a separate set per user, create storage paths in Paperless-ngx (for example `personal/...` and `business/...`) and assign documents to them; the hub folder shows both trees to everyone who can open it.

## Sending email

Paperless-ngx sends email for workflow **Email** actions (for example, a reminder before a document's expiration date), for emailing documents from the UI, and for password resets. To turn it on, run **Configure SMTP** and choose **System** to use the SMTP server set in StartOS, or **Custom** to enter your own. Paperless-ngx restarts to apply it. Choose **Disabled** to turn sending off again.

## Languages, dates and schedules

Run **Processing & Schedules** to change how Paperless-ngx reads your documents and when two of its background jobs run. Saving restarts Paperless-ngx.

- **Primary OCR Language** is the language most of your documents are in. Add others under **Additional OCR Languages**: English, German, French, Italian and Spanish are available. Changing the primary language rebuilds the search index on the next start.
- **Date Order** tells Paperless-ngx how to read dates on your documents. In the US, choose **Month / Day / Year**. Otherwise 09/07/2019 is read as 9 July.
- **Time Zone** sets the time Paperless-ngx shows and schedules by. Pick your region, then your city.
- **Mail Fetch** sets when Paperless-ngx checks the mail accounts you set up in its own **Settings → Mail**. Choose **Disabled** if you have none.
- **AI Index Update** sets when Paperless-ngx refreshes the index its AI features use. It runs daily at 02:10 by default, so if your AI server is off overnight, pick a time when it is on. Cron schedules use five fields, such as `30 7 * * *` for 07:30 every day.

## Checking your documents

With the service stopped, run **Check Document Integrity** to see whether any document is missing its file or has a damaged one. It is worth running after restoring a backup.

## Documentation

- [Paperless-ngx docs](https://docs.paperless-ngx.com/) ([Markdown source](https://github.com/paperless-ngx/paperless-ngx/tree/dev/docs)) — usage, configuration, and the consume directory workflow.
- [Upstream repository](https://github.com/paperless-ngx/paperless-ngx).

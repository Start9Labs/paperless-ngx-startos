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
- **Consume folder on a shared volume**: StartOS 0.4.3 lets you create shared volumes (a folder on the server, an external drive or a network share) and grant them to services. Grant one to Paperless-ngx with **read/write** access under its **Shared Volumes** in StartOS, then run **Set Consume Folder**, choose **Shared volume**, and pick the volume and a folder (the default is `paperless/consume`). A scanner that saves to that network share, or another service with access to the volume, can then drop documents in. Paperless-ngx deletes each file once it is imported.
- **Email**: configure a mail account under **Settings → Mail** in the Paperless-ngx UI and it will fetch and consume attachments automatically — handy for scanners that scan-to-email.
- **Mobile apps and API**: any Paperless-ngx-compatible app can upload via the API using your Web UI address and an API token from your user profile.

Changing the consume folder restarts Paperless-ngx. At **Polling Interval** `0`, Paperless-ngx scans a shared-volume consume folder every five seconds and uses file change notifications for other consume folders. Set a positive value in seconds to choose the scan interval.

## Readable filenames

By default Paperless-ngx stores documents under numbered names such as `0000042.pdf`. To arrange them into folders and readable names instead, stop the service and run **Set Filename Format** with a template such as `{{ created_year }}/{{ correspondent }}/{{ title }}`, then start it again. The last part of a template is the file name, so end it with `{{ title }}`. For names that start with the date, such as `20260315 - Title.pdf`, pick one of the "Date - Title" layouts or use `{{ created_year }}{{ created_month }}{{ created_day }} - {{ title }}`. Existing documents are renamed to match, which can take a while on a large library, so back up first. Documents without a correspondent are filed under a `none` folder and move out of it when one is assigned. Storage paths you set inside Paperless-ngx take precedence for the documents they apply to.

## Keeping documents in FileBrowser Quantum, NextExplorer or a shared volume

By default Paperless-ngx keeps its documents on its own volume, and its backup includes them. To browse them in FileBrowser Quantum or NextExplorer, or keep them on a shared volume, stop the service and run **Set Document Storage**. Read the warning first:

- The documents are then backed up with FileBrowser Quantum, NextExplorer or the shared volume, not with Paperless-ngx, and a restore needs both from around the same time.
- Install or update FileBrowser Quantum before moving documents to it. If there is nothing to move, you can choose it before either File Browser flavor is installed; StartOS shows the missing dependency. If classic File Browser is already installed, choose an empty folder there; Quantum keeps its files when you switch. NextExplorer must be installed before you can choose it.
- The new folder must be empty, even when there are no documents yet. Existing documents move into it. Leave room for a second copy. Some storage, such as an SMB share, gives the copies new file timestamps; the document dates in Paperless-ngx do not change. Switching back to Local moves documents back the same way. If the current folder cannot be read, make it available again before switching.
- If the action says it could not empty the previous folder, Paperless-ngx is already using the new folder. If the previous folder was in FileBrowser Quantum, NextExplorer or a shared volume, the copies left there stay readable to anyone with access to it, so empty that folder, and only that folder, before choosing it again. If it was Local, contact support before switching back.
- The consume folder and document folder must be separate and not nested on the same service. The actions reject overlapping folders.
- Uninstalling or wiping that service deletes your documents. Review its dependents before you uninstall.
- Use a folder nobody else writes to: anyone who can reach it can rename or delete files out from under Paperless-ngx. Leave `documents/thumbnails` and `media.lock` alone.
- To see them in Nextcloud, attach that folder through Nextcloud's External Storage action. For a separate set per user, create storage paths in Paperless-ngx (for example `personal/...` and `business/...`) and assign documents to them; the hub folder shows both trees to everyone who can open it.

## Shared volumes

Every shared volume you grant Paperless-ngx appears inside it under `/mnt/volumes/<volume name>`. Granting, revoking, renaming a volume or changing its access restarts Paperless-ngx; renaming a volume is safe, and its folders keep working under the new name.

Use dedicated folders without symbolic links. This is what Paperless-ngx does in the folders you choose:

- In the consume folder it deletes every file after importing it.
- In a document folder it adds, renames and deletes documents, as it does on its own storage.
- Each time it starts, it makes itself the owner of the files in its consume and document folders.
- **Export Documents** writes there and can also delete files; see below.

A read-only grant cannot be chosen for any of these. **A StartOS backup of Paperless-ngx does not include shared volumes**: back the volume up on its own. If the document folder is missing or unusable, Paperless-ngx will not start; the **Document Storage** health check says why. If only the consume folder is unusable, Paperless-ngx watches its private consume folder instead. The **Shared Volumes** check reports which volumes mounted and which were offline.

To restore documents from a shared-volume backup, stop Paperless-ngx and grant it read/write access to the restored copy. If the old volume is still granted, remove that grant. Run **Reconnect Document Storage** and choose the restored document folder. Nothing is moved or deleted. Run **Check Document Integrity** before restarting, and reselect any consume or export folder on the restored volume.

## Exporting your documents

Run **Export Documents** to write an export that Paperless-ngx's importer can restore. Choose Paperless-ngx's own export folder, which is in its backup, or a dedicated folder on a shared volume. Use a folder only trusted people and services can access: the export contains all documents and account data, including unencrypted mail credentials if configured in Paperless-ngx.

You can export while Paperless-ngx is running. A repeat export skips unchanged document files. **Remove Files Not in the Export** deletes unrelated files too, including in subfolders, so keep other files out of the export folder.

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

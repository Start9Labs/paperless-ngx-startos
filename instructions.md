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

Changing the consume folder restarts Paperless-ngx.

## Readable filenames

By default Paperless-ngx stores documents under numbered names such as `0000042.pdf`. To arrange them into folders and readable names instead, stop the service and run **Set Filename Format** with a template such as `{{ created_year }}/{{ correspondent }}/{{ title }}`, then start it again. The last part of a template is the file name, so end it with `{{ title }}`. For names that start with the date, such as `20260315 - Title.pdf`, pick one of the "Date - Title" layouts or use `{{ created_year }}{{ created_month }}{{ created_day }} - {{ title }}`. Existing documents are renamed to match, which can take a while on a large library, so back up first. Documents without a correspondent are filed under a `none` folder and move out of it when one is assigned. Storage paths you set inside Paperless-ngx take precedence for the documents they apply to.

## Keeping documents in FileBrowser Quantum, NextExplorer or a shared volume

By default Paperless-ngx keeps its documents on its own volume, and its backup includes them. To browse them in FileBrowser Quantum or NextExplorer, or keep them on a shared volume, stop the service and run **Set Document Storage**. Read the warning first:

- The documents are then backed up with FileBrowser Quantum, NextExplorer or the shared volume, not with Paperless-ngx, and a restore needs both from around the same time.
- Install or update FileBrowser Quantum before moving documents to it. If there is nothing to move, you can choose FileBrowser Quantum before installing it; StartOS shows any dependency error. NextExplorer must be installed before you can choose it.
- Existing documents move into the new folder, which must be empty. Leave room for a second copy. Switching back to Local moves documents back the same way. If the current folder cannot be read, make it available again before switching.
- If the action says it could not empty the previous folder, Paperless-ngx is already using the new folder. If the previous folder was in FileBrowser Quantum or NextExplorer, empty only that folder before choosing it again. If it was Local, contact support before switching back.
- The consume folder and document folder must be separate and not nested on the same service. The actions reject overlapping folders.
- Uninstalling or wiping that service deletes your documents. Review its dependents before you uninstall.
- Use a folder nobody else writes to: anyone who can reach it can rename or delete files out from under Paperless-ngx. Leave `documents/thumbnails` and `media.lock` alone.
- To see them in Nextcloud, attach that folder through Nextcloud's External Storage action. For a separate set per user, create storage paths in Paperless-ngx (for example `personal/...` and `business/...`) and assign documents to them; the hub folder shows both trees to everyone who can open it.

## Shared volumes

Every shared volume you grant Paperless-ngx appears inside it under `/mnt/volumes/<volume name>`. Granting, revoking, renaming a volume or changing its access restarts Paperless-ngx; renaming a volume is safe, and its folders keep working under the new name.

What a **read/write** grant lets Paperless-ngx do, and only inside the folders you choose for it:

- In the consume folder it deletes every file after importing it.
- In a document folder it adds, renames and deletes documents, as it does on its own storage.
- Each time it starts, it makes itself the owner of the files in its consume and document folders.
- **Export Documents** writes there, and with **Remove Deleted Documents** on, deletes old export files.

A read-only grant cannot be chosen for any of these. **A StartOS backup of Paperless-ngx does not include shared volumes**: back the volume up on its own. If the volume holding your documents is revoked, made read-only or goes offline, Paperless-ngx does not start until it is back; the **Document Storage** health check says why. If the consume folder's volume is unavailable, Paperless-ngx watches its private consume folder instead, and the **Shared Volumes** health check says so. That check also lists which volumes are mounted and which were offline.

To keep your documents on a shared volume, such as an external drive, stop the service and run **Set Document Storage** with **Shared volume**. The notes in the next section apply: the folder must be empty, and existing documents are moved there.

## Exporting your documents

Run **Export Documents** to write a full Paperless-ngx export (every document and its metadata, in a form Paperless-ngx's importer can restore) to Paperless-ngx's own export folder, which is in its backup, or to a folder on a shared volume, such as a network share you back up. It can run while Paperless-ngx is running. Running it again only writes what changed.

## Sending email

Paperless-ngx sends email for workflow **Email** actions (for example, a reminder before a document's expiration date), for emailing documents from the UI, and for password resets. To turn it on, run **Configure SMTP** and choose **System** to use the SMTP server set in StartOS, or **Custom** to enter your own. Paperless-ngx restarts to apply it. Choose **Disabled** to turn sending off again.

## Checking your documents

With the service stopped, run **Check Document Integrity** to see whether any document is missing its file or has a damaged one. It is worth running after restoring a backup.

## Documentation

- [Paperless-ngx docs](https://docs.paperless-ngx.com/) ([Markdown source](https://github.com/paperless-ngx/paperless-ngx/tree/dev/docs)) — usage, configuration, and the consume directory workflow.
- [Upstream repository](https://github.com/paperless-ngx/paperless-ngx).

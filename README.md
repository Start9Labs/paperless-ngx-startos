<p align="center">
  <img src="icon.png" alt="Paperless-ngx Logo" width="21%">
</p>

# Paperless-ngx on StartOS

> Everything not listed in this document should behave the same as upstream
> Paperless-ngx. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Paperless-ngx](https://github.com/paperless-ngx/paperless-ngx) is a document management system: it consumes scanned documents, runs OCR over them, indexes the text, and makes the result searchable and taggable. This package runs it with its task broker as a private sidecar and bootstraps the database at install so the admin password can be set before the service ever runs.

- **Upstream repo:** <https://github.com/paperless-ngx/paperless-ngx>
- **Wrapper repo:** <https://github.com/Start9-Community/paperless-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Shared Volumes](#shared-volumes)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

Two images: the application, and a Redis sidecar. The root `Dockerfile` upgrades the application image's CA store and certifi, a temporary layer that comes out once upstream ships an image built on fixed stores.

| Property      | Value                                                                  |
| ------------- | ---------------------------------------------------------------------- |
| Images        | `ghcr.io/paperless-ngx/paperless-ngx` + root `Dockerfile`, and `redis` |
| Architectures | x86_64, aarch64                                                        |
| Command       | Each image's own entrypoint                                            |

| Subcontainer      | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `paperless-app`   | The application — the one to `attach` to |
| `paperless-redis` | The task broker, private to this service |

**The application runs with `runAsInit`**, because its image is a supervised stack — the web server, the task workers, and the scheduler are all children of its init, and without one as PID 1 they are not reaped or signalled correctly.

**Redis is configured to persist nothing.** Both its snapshot and append-only files are disabled, and it binds loopback only: it is a work queue for OCR jobs, not a datastore, and anything in it is re-derivable from the database. That is also why it gets no volume.

## Volume and Data Layout

One volume, mounted four times at four different subpaths, plus up to two mounts from FileBrowser Quantum or NextExplorer for the consume folder and document storage, plus every StartOS shared volume granted to Paperless-ngx (see [Shared Volumes](#shared-volumes)).

| Volume                  | Subpath       | Mount Point                    | Purpose                                                            |
| ----------------------- | ------------- | ------------------------------ | ------------------------------------------------------------------ |
| `main`                  | `data`        | `…/data`                       | The database and the search index                                  |
| `main`                  | `media`       | `…/media`                      | The stored documents                                               |
| `main`                  | `consume`     | `…/consume`                    | The private intake folder                                          |
| `main`                  | `export`      | `…/export`                     | Where exports are written                                          |
| `filebrowser` → `data`  | `<subfolder>` | `/mnt/filebrowser/<subfolder>` | A consume or document subfolder in FileBrowser Quantum, read-write |
| `nextexplorer` → `data` | `<location>`  | `/mnt/nextexplorer/<location>` | A consume or document path in NextExplorer, read-write             |
| shared volume `<name>`  | —             | `/mnt/volumes/<name>`          | Each granted shared volume, read-only or read-write as granted     |

**All four `main` mounts are required, not just the ones being used.** Django's startup checks verify every one of those paths exists and is writable, and refuse to run otherwise — which is why the same mount set is used by the password action's temporary container as by the daemon itself.

**The FileBrowser Quantum mount exists only while the consume folder or the document store points there** (see Set Consume Folder). Only each chosen subfolder is mounted, at `/mnt/filebrowser/<subfolder>`; `PAPERLESS_CONSUMPTION_DIR` and `PAPERLESS_MEDIA_ROOT` point at them; the rest of FileBrowser Quantum's files are not visible to Paperless. The private `consume` subpath stays mounted for Django's checks but is not watched. The mount is read-write because consumption **deletes** the source file after a successful import — inside the same database transaction, so a read-only mount would roll back every import. Paperless runs as uid 1000, the uid FileBrowser Quantum serves its volume as, so no id mapping is needed.

**The NextExplorer mounts work the same way while the consume folder or document store points there**: only the chosen paths are mounted, at `/mnt/nextexplorer/<path>`, and `PAPERLESS_CONSUMPTION_DIR` and `PAPERLESS_MEDIA_ROOT` point at them. NextExplorer also serves its volume as uid 1000.

| Path         | Written by  | Holds                                                                                                           |
| ------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `db.sqlite3` | Paperless   | Documents' metadata, tags, users                                                                                |
| `store.json` | The package | The admin password, the secret key, consume settings, document storage, export folder, filename format and SMTP |

**Documents are files, and their metadata is a database.** Both are on this volume by default; external document storage moves only the media files to the hub. Neither is much use without the other.

## File Models

One model, holding generated credentials and package settings.

| File         | Format | Modelled                | Written by           |
| ------------ | ------ | ----------------------- | -------------------- |
| `store.json` | JSON   | Yes — `FileHelper.json` | Init and the actions |

- **The Django secret key**, generated once at install. It signs sessions and is not rotatable — changing it invalidates every session and anything else derived from it.
- **The admin password**, recorded so the package knows whether one has been set.
- **The consume folder** — `consumeSource` (`local`, `filebrowser`, `nextexplorer` or `volume`), `filebrowserSubfolder`, `nextexplorerLocation`, and `consumeVolumeId` with `consumeVolumeSubfolder`. Read reactively by the daemon and by the dependency declaration, so changing them restarts the service with the right mounts and re-evaluates the dependency.
- **The consume options** — `consumeRecursive` and `consumeSubdirsAsTags`, both off by default, and `consumePollingInterval`, `0` by default.
- **Document storage** — `storageSource`, `storageFilebrowserSubfolder`, `storageNextexplorerLocation`, and `storageVolumeId` with `storageVolumeSubfolder`, defaulting to local storage. Read reactively by the daemon and dependency declarations.
- **The export folder** — `exportSource` (`local` or `volume`), `exportVolumeId` and `exportVolumeSubfolder`: the last destination of Export Documents, pre-filled on the next run.
- **Shared volumes are recorded by id**, never by name. A volume's name can change; its id cannot.
- **The filename format** — `filenameFormat`, empty by default. When set, it is passed to Paperless as `PAPERLESS_FILENAME_FORMAT`; when empty the variable is not set and documents keep numbered names.
- **Outgoing email** — `smtp`, the SDK's standard SMTP selection (`disabled`, `system` or `custom`), disabled by default. Read reactively by the daemon.
- **Processing and schedules** — `ocrLanguages` (Tesseract codes, primary first; `['eng']` by default), `timeZone` (`UTC`), `dateOrder` (`DMY`), and `emailTaskCron` and `llmIndexTaskCron` (empty for Paperless's own schedule, `disable`, or a five-field cron expression). Read reactively by the daemon.

Everything else Paperless needs is **passed as environment**, and two of those values are computed rather than fixed: the allowed CORS origins and the CSRF trusted origins are built from the interface's **current addresses**. StartOS terminates TLS in front of the application, so without those the browser's origin would not match what Django expects and **logins would be rejected as CSRF failures** — which presents as a wrong password rather than a proxy problem.

Paperless's own settings — document types, tags, mail rules, workflows — live in its database and are edited in the interface.

## Shared Volumes

The manifest declares `sharedVolumes: true` (StartOS 0.4.3 or later). Granting a volume to Paperless-ngx in StartOS is the switch: `main` reads the grants with `sdk.getSharedVolumes(effects).const()`, so granting, revoking, renaming a volume or changing its access restarts the service.

- **Every granted volume is mounted at `/mnt/volumes/<volume name>`** in `paperless-app`, read-only or read-write as granted, with `tryMountSharedVolume`. An offline volume is skipped rather than failing the start.
- **Three folders can be on a volume**: the consume folder (Set Consume Folder), the document store (Set Document Storage) and the export folder (Export Documents). Each is saved as a volume id plus a folder inside the volume; the path is rebuilt from the volume's current name at every start. Each needs read/write access, and the actions list read-only volumes but do not let them be chosen.
- **A rename needs no rewrite.** Paperless-ngx records document files relative to its media root (`Document.filename`, `archive_filename`), and the consume and export folders are only environment and command-line paths, so after a rename the service restarts with the new path and nothing it stored refers to the old one.
- **What a read/write grant lets Paperless-ngx do.** In the consume folder it **deletes every file it imports**. At each start the image's init takes ownership (`chown` to uid 1000) of the consume folder and the document store. In the document store it writes, renames and deletes documents as it does on its own volume. Export Documents writes to the export folder and can delete other files there. Use dedicated directories without symbolic links. A CIFS share refuses the ownership change; its files stay writable.
- **When a folder is unusable.** If the document store's volume is revoked, read-only or offline, or the folder itself is missing or contains symbolic links, the **Document Storage** check fails and the app stays down. The Shared Volumes check still reports mount results while grants exist. If only the consume folder is unusable, Paperless-ngx watches its private consume folder instead. Restart after repairing a folder on a volume that stayed mounted.
- **Not in the backup.** A StartOS backup of Paperless-ngx does not include any shared volume. Back up the document store with the shared volume separately. A restored volume is a new copy with a new id and no grants; regrant access and use **Reconnect Document Storage** for the document store.

## Dependencies

Two, both optional, and each enabled while the consume folder or document store points at it.

| Dependency          | Id             | Version range               | Required | Kind     | Purpose                                       |
| ------------------- | -------------- | --------------------------- | -------- | -------- | --------------------------------------------- |
| FileBrowser Quantum | `filebrowser`  | `>=#quantum:2.0.2-stable:3` | No       | `exists` | Hosts consume or document storage, read-write |
| NextExplorer        | `nextexplorer` | `>=3.1.0:2 && <4.0.0:0`     | No       | `exists` | Hosts consume or document storage, read-write |

The `filebrowser` range names the `#quantum` flavor, so the unflavored File Browser package does not satisfy it.

While the consume folder or document store points at one of them, `startos/dependencies.ts` enables it as an optional `exists` dependency — it only has to be installed, not running, for the volume to be there — and StartOS shows the usual dependency warning if it is missing. Both dependencies are disabled only when both folders are local.

Redis runs as a private sidecar of this service rather than as a StartOS dependency.

Nothing here needs internet: OCR runs locally, and the service only reaches out if you configure mail fetching yourself.

## Network Access and Interfaces

One interface.

| Interface | Id   | Type | Port | Description                     |
| --------- | ---- | ---- | ---- | ------------------------------- |
| Web UI    | `ui` | ui   | 8000 | The Paperless-ngx web interface |

Bound on the `ui-multi` MultiHost over HTTP and not masked. **Paperless's own login gates it**, and StartOS adds no gate of its own.

Redis is internal, on the service's own loopback, and is not exported.

**A newly added address needs a restart before it works.** The trusted-origin lists are computed at start, so until the service restarts a new address is rejected by Django rather than served.

## Installation and First-Run Flow

Install generates the secret key and then **creates the database without starting the service**: a temporary container hands the volume's folders to the `paperless` user, runs Django's migrations and exits. The web interface never runs before an admin account exists.

That resolves a genuine ordering problem. The admin password is set by an action that operates on the database directly, and the task demanding it is `critical`, which blocks the service from starting. Without the bootstrap the two would deadlock: the action needs a database, and the first start that would otherwise create it is forbidden by the task.

**Migrating a fresh database can take a while**, so it is surfaced as a named install phase rather than as an unexplained wait.

After that, the `critical` task asks for the admin password. Once set, the service starts and the interface is ready to sign in to.

## Actions

Nine. Configuration settings are grouped under **Configuration** and Check Document Integrity and Export Documents under **Maintenance**; Set Admin Password stands alone. Reconnect Document Storage, under **Configuration**, is shown only when the saved document volume is no longer granted.

### Set Admin Password

Generates a password for the `admin` account and shows it once.

- **What it changes:** the password on the account, applied directly to the database, and the recorded value in the store.
- **Creates the account if it does not exist**, with staff and superuser rights — so it works as first-time setup and as recovery for a forgotten password.
- **Cost:** none. It runs in a temporary container with the same mounts, so no restart is needed.
- **Runnable at any status**, including stopped — which is the whole point, since the task that demands it blocks startup.
- **Refuses clearly when the database is missing**, telling you to start the service and wait for it to become healthy, instead of failing with a Django traceback.
- **Repeat safety:** each run generates a **new** password and invalidates the old one. It is never user-chosen.
- **Asks for confirmation once a password has been set**, warning that the current password stops working. The first run, from the install task, does not ask.

### Set Consume Folder

Chooses where Paperless watches for new documents: the private `consume` subpath (the default — reachable only by Paperless itself, so in practice "web upload only"), a subfolder of FileBrowser Quantum's data volume, a NextExplorer path whose first folder is the location, or a folder on a shared volume granted read/write (default `paperless/consume`). A fresh selection defaults to `paperless/consume` (FileBrowser Quantum) or `Files/paperless/consume` (NextExplorer); a saved choice keeps its path, so earlier setups still watch `paperless` or the `Paperless` location.

- **What it changes:** `consumeSource`, and `filebrowserSubfolder`, `nextexplorerLocation` or `consumeVolumeId` and `consumeVolumeSubfolder`, in the store.
- **Shared volume:** refused unless the volume is granted read/write. The package creates the folder if needed and polls it every five seconds; remote SMB writes do not reliably trigger native notifications.
- **Cost:** a restart. The daemon reads both values reactively, mounts just the chosen subfolder of FileBrowser Quantum's volume when selected, and points `PAPERLESS_CONSUMPTION_DIR` at it; StartOS creates the subfolder if it is missing when it mounts it. The subfolder must name a folder inside the volume: the action refuses `..` and paths made only of `/` and `.`.
- **Runnable at any status.** Selecting FileBrowser Quantum before it is installed is accepted, but Paperless then fails to start, since the volume it mounts is missing; the dependency warning says why. Install FileBrowser Quantum, then start Paperless. StartOS reports a version mismatch if classic File Browser is installed instead.
- **NextExplorer:** refused unless NextExplorer is installed. The action declares the dependency, then runs NextExplorer's `add-location` itself (`access: 'dependent'`), which creates the location or accepts one that already exists, and writes the store only once that succeeds. A name NextExplorer rejects leaves the previous choice in place.
- **Subfolders (opt-in):** _Watch Subfolders_ sets `PAPERLESS_CONSUMER_RECURSIVE`; without it Paperless ignores everything inside a subfolder of the consume folder. _Subfolders as Tags_ additionally sets `PAPERLESS_CONSUMER_SUBDIRS_AS_TAGS`, tagging each document with the names of the folders it came from, and has no effect unless the first is on. Both default off and are stored as `consumeRecursive` and `consumeSubdirsAsTags`.
- **Polling Interval:** `0` (the default) leaves Paperless on filesystem notifications, except for a consume folder on a shared volume, which is polled every five seconds. A positive value, in whole seconds up to 3600, sets `PAPERLESS_CONSUMER_POLLING_INTERVAL` and Paperless scans the folder on that interval instead. Use it only when dropped files are not picked up. Stored as `consumePollingInterval`.
- **Repeat safety:** the active folder is pre-filled. Switching away leaves files in place.

### Set Document Storage

Chooses where Paperless keeps its whole media root (originals, archive copies, thumbnails and `media.lock`): its own `media` subpath (the default), a subfolder of FileBrowser Quantum's data volume (prefers the last document folder if it does not overlap the consume folder; otherwise tries `paperless/documents`, then `paperless-documents`), a NextExplorer path (default `Files/paperless/documents`, whose first folder is the location; the action runs `add-location` for it), or a folder on a shared volume granted read/write (default `paperless/documents`). The database, the search index and the secret key always stay on the `main` volume.

- **What it changes:** `storageSource`, and `storageFilebrowserSubfolder`, `storageNextexplorerLocation` or `storageVolumeId` and `storageVolumeSubfolder`, in the store. For external storage, the daemon, Check Document Integrity and Set Filename Format set `PAPERLESS_MEDIA_ROOT` to the chosen folder.
- **Runnable only while stopped.**
- **Dependencies:** copying to FileBrowser Quantum requires a compatible installation. With nothing to copy and neither File Browser flavor installed, the action saves the choice and StartOS reports the missing dependency. If classic File Browser is installed, the action checks its folder: switching to Quantum keeps that volume. NextExplorer must be installed for `add-location`; declaring it preserves the other hub's declaration. On failure the action removes its provisional declaration only if neither saved folder uses NextExplorer.
- **Moves the media root.** A temporary container copies with `cp -R --preserve=timestamps` and hands the copy to uid 1000 (a CIFS share keeps its own owner), records the new location, then empties the old root. An empty source needs no copy; an unavailable source is not treated as empty. A destination with files or symlinks is refused, whether or not there is anything to copy; only a regular `media.lock` is ignored. Inspection errors abort the switch. A failed copy empties the new root again and leaves the store unchanged. If only old-root cleanup fails, the action succeeds with a note: the new copy is active, but files remain in the old root, readable by anyone with access to it in the hub or on the shared volume. The local root is not accessible through the UI. Needs space for a second copy while it runs.
- **Folders must not overlap.** The new root cannot contain or sit inside the old one. The consume folder, document store and last export location must be separate and not nested on the same volume. Shared-volume paths are compared without case.
- **Backups split.** The `main` volume backup no longer contains the documents; they are in the hub's backup, or on the shared volume, backed up on its own, and a restore needs both from around the same time. Moving away from a shared volume needs it still granted read/write and available. Check Document Integrity reports the gaps.
- **Uninstalling or wiping the hub deletes the documents** while Paperless keeps their records. Review dependents before uninstalling.
- **The folder is writable by anyone with access to it in the hub.** Use one no one else writes to, and leave `documents/thumbnails/` and `media.lock` alone.
- **Nextcloud is not offered as a target**; it reads FileBrowser Quantum and NextExplorer through its own External Storage action.

### Reconnect Document Storage

Reattaches a restored shared volume without copying or deleting files. Stop Paperless-ngx, grant the restored copy read/write and choose its existing document folder. The action is available only when the original volume id is no longer granted. If the database has documents, the restored folder must contain an original the database references. Use **Check Document Integrity** to check the entire library before restarting.

### Set Filename Format

Sets the template Paperless uses to name and arrange stored documents. The form offers presets (numbered; date - title; year/correspondent/date - title; correspondent/date - title; year/document type/date - title; year/correspondent/title; correspondent/title; year/document type/title; document type/year/title) and Custom, which takes any template. Numbered, the default, is the empty template and gives names like `0000042.pdf`. The form pre-selects the preset equal to the saved format, or Custom otherwise.

- **What it changes:** `filenameFormat` in the store, and the name and folder of every stored document, through Paperless's own `document_renamer`.
- **Runnable only while stopped.** The rename runs in a temporary container beside a throwaway Redis, which the renamer needs, with no timeout.
- **Cost:** time proportional to the library, then a restart for the daemon to pick up the variable. The renamer never overwrites or deletes a file.
- **The store is written only after the rename succeeds**, including checking the upstream handler's warnings: Paperless logs per-document move failures without failing `document_renamer` itself. A failed run leaves the previous format recorded. A run that fails partway may already have moved some documents, whose database records moved with them; run the action again to finish, and Check Document Integrity to verify.
- **Storage paths set inside Paperless take precedence** over this format for the documents they are assigned to. Documents without a correspondent land in a `none` folder and move out when one is assigned.
- **Back up first** — the action warns before running.

### Export Documents

Runs Paperless's `document_exporter` into a folder: Paperless's own `export` subpath (the default, in the backup) or a folder on a shared volume granted read/write (default `paperless/export`). The export holds every document and a manifest that `document_importer` restores.

- **What it changes:** the export folder, and `exportSource`, `exportVolumeId` and `exportVolumeSubfolder` in the store, so the next run pre-fills the same place.
- **Runnable at any status.** The exporter takes Paperless's media lock, so it does not read a file mid-write. The StartOS action deadline still applies to large or slow exports.
- **Incremental document copies.** A repeat export skips document files with unchanged size and modification time. _Remove Files Not in the Export_ passes `--delete`, removing unrelated files anywhere in the export folder, not just old exports.
- **Use a dedicated, restricted export folder.** The manifest includes account data, including unencrypted mail credentials from Paperless's Mail settings. Keep exports separate from the document and consume folders.

### Configure SMTP

Sets the server Paperless sends mail through — workflow Email actions, emailing documents from the UI, and password-reset and account emails — using the SDK's standard form: Disabled (the default), System (the StartOS system SMTP, with an optional custom From address), or Custom.

- **What it changes:** `smtp` in the store. The daemon turns it into `PAPERLESS_EMAIL_HOST`, `_PORT`, `_FROM`, `_HOST_USER`, `_HOST_PASSWORD`, and `PAPERLESS_EMAIL_USE_SSL` for TLS or `PAPERLESS_EMAIL_USE_TLS` for STARTTLS. Disabled sets none of them, and Paperless's mail features then fail to send.
- **Cost:** a restart. **System** also follows the StartOS system SMTP: changing it there restarts Paperless with the new settings, and while StartOS has none set, Paperless runs as if Disabled.
- **Runnable at any status.**
- **Fetching mail is separate.** Mail accounts that Paperless consumes from are configured in its own **Settings → Mail**; this action only sends.
- **Email verification turns on with it.** Once a server is set, Paperless's account email verification defaults to `optional`, as upstream ships it.

### Processing & Schedules

Sets how Paperless reads documents and when two of its scheduled tasks run. One form in two sections.

- **OCR & Localization:**
  - _Primary OCR Language_ and _Additional OCR Languages_ become `PAPERLESS_OCR_LANGUAGE`, primary first, joined with `+`. The choices are the five Tesseract packs the upstream image ships: English, German, French, Italian and Spanish. `PAPERLESS_OCR_LANGUAGES`, which installs further packs with `apt-get` at every container start, is deliberately not offered.
  - The primary language also picks Paperless's search and classifier stemming. A change makes the image's `document_index reindex --if-needed` rebuild the search index on the next start.
  - An OCR language set on Paperless's own Configuration page overrides the OCR language, but not the search language.
  - _Time Zone_ becomes `PAPERLESS_TIME_ZONE`. It is chosen as UTC or a region and then a city, from `startos/timeZones.ts`. That list is the image's `zone.tab`. Django refuses to start unless `/usr/share/zoneinfo/<name>` exists, and the image's tzdata has only current names (`Asia/Kolkata`, not `Asia/Calcutta`), so free text and `Intl`'s list are both unsafe. A stored name missing from the list falls back to UTC. Celery runs every scheduled task in this zone.
  - _Date Order_ becomes `PAPERLESS_DATE_ORDER`: `DMY` (Paperless's default), `MDY` or `YMD`.
- **Scheduled Tasks:**
  - _Mail Fetch_ sets `PAPERLESS_EMAIL_TASK_CRON`. _AI Index Update_ sets `PAPERLESS_LLM_INDEX_TASK_CRON`.
  - Each offers three choices. _Default_ leaves the variable unset: mail fetch then runs every 10 minutes at a minute offset derived from the secret key, and the AI index update runs daily at 02:10. _Disabled_ sets `disable`. _Custom schedule_ takes a five-field cron expression (minute, hour, day of month, month, day of week). The action uses the image's Celery to parse each custom schedule and check that it has a next run. If either schedule fails, the action saves none of the changes.
  - Mail fetch reads only accounts set up in Paperless's own Settings → Mail. Sending mail is Configure SMTP.
- **What it changes:** the processing and schedule keys in the store.
- **Cost:** a restart.
- **Runnable at any status.**
- **Repeat safety:** the saved values are pre-filled, so submitting the form unchanged changes nothing.

### Check Document Integrity

Runs Paperless's sanity check (`check_sanity()`, the same one `document_sanity_checker` uses) through `manage.py shell` and shows the findings in one scrollable, copyable multiline field, one line per finding, worst first: `LEVEL: #id title: message`.

- **Reports:** missing or corrupted original and archive files, missing or unreadable thumbnails, documents without content (info), and files in the media folder that no document refers to (warning).
- **Cost:** none beyond the run. It reads only, in a temporary container, with no timeout.
- **Runnable only while stopped**, so no file is read mid-write.
- **When to run it:** after restoring a backup, and after Set Filename Format.

## Tasks

One, and it is reactive.

| Task               | Severity   | Raised when                     | Cleared when    |
| ------------------ | ---------- | ------------------------------- | --------------- |
| Set Admin Password | `critical` | Any init that finds no password | The action runs |

`critical` blocks the service from starting and suspends the ordinary controls, so a fresh install shows the task and nothing else.

## Health Checks

Two checks, one per daemon, and a Shared Volumes check while any volume is granted. It lists the volumes mounted under `/mnt/volumes`, and fails naming any that were offline, or a consume folder whose volume is unusable.

| Check              | Displayed as       | Method                                                              | Grace |
| ------------------ | ------------------ | ------------------------------------------------------------------- | ----- |
| `redis`            | "Task Broker"      | Port 6379 is listening                                              | —     |
| `paperless`        | "Web Interface"    | Port 8000 is listening                                              | 120s  |
| `shared-volumes`   | "Shared Volumes"   | Mount outcomes and consume-folder fallback, decided at start        | —     |
| `document-storage` | "Document Storage" | Document store on shared storage is unusable; the app stays stopped | —     |

The application waits for the broker, so a failing broker shows as the application never starting rather than as a confusing pair of states.

**The two-minute grace period is not padding.** A first start — and any start after an upgrade — runs database migrations before the port opens, and on slower hardware that takes minutes.

**Neither check says anything about document processing.** A stuck OCR job, an unreadable scan, or a consume folder nobody is writing to all show two green checks; those are visible in the interface's own task list.

**Nor do they cover the FileBrowser Quantum or NextExplorer mount.** A file dropped there and never imported is a consumer problem — Paperless's log in the interface is where it surfaces — not a health-check failure.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')`. That is all four subpaths: the database, the stored documents, whatever is sitting in the intake folder, and the exports.

**With local document storage, this is the whole library.** With external storage, back up the hub too: the metadata stays here but the live documents do not.

**It includes the secret key and the admin password**, so a restored instance signs in with the same credentials. The trusted-origin lists are recomputed on the new server, so the interface works at the new address after the first start.

Note that the intake and export folders are backed up along with everything else, so a backup taken mid-import is larger than the library alone.

**A StartOS backup of Paperless-ngx does not include any shared volume.** Folders on shared volumes are the volume's data, backed up with it on its own.

**A consume folder or a document store in FileBrowser Quantum or NextExplorer is that package's data**, backed up by it, not this one. The store records the choice, so a restore on a server without that package cannot mount the selected folders or start Paperless until the dependency is restored.

## Limitations and Differences

1. **SQLite only.** There is no option to point Paperless at PostgreSQL, and no migration path from one.
2. **A newly added address needs a restart** before Django will accept requests on it.
3. **The admin password can be reset but not chosen**, and only one account is managed here — further users are created in the interface.
4. **The secret key is generated once and not rotatable.**
5. **The task broker is private.** It cannot be shared, substituted, or reached from outside the service.
6. **OCR languages are limited to the five the image ships**: English, German, French, Italian and Spanish. Naming any other language on Paperless's own Configuration page needs Tesseract data this image does not include.
7. **Backups include the intake and export folders**, not just the library, unless they are on a shared volume.
8. **The consume folder can be shared only through FileBrowser Quantum, NextExplorer or a shared volume**, and only one folder is watched, non-recursively unless Watch Subfolders is on. The document store (`media`) is shared only by moving it into one of those with Set Document Storage; it is never exposed read-only.
9. **On x86_64 the CPU must support SSE4.2.** The document classifier crashes the worker on older CPUs.
10. **Exports are run by hand**, with Export Documents; nothing schedules them.

---

## Quick Reference for AI Consumers

```yaml
package_id: paperless-ngx # note: the repo is paperless-startos
image: ghcr.io/paperless-ngx/paperless-ngx + root Dockerfile (CA store upgrade) # plus redis:8-alpine as a private sidecar
architectures:
  - x86_64
  - aarch64
subcontainers:
  - paperless-app # runAsInit: true — the image supervises web, workers and scheduler
  - paperless-redis # loopback only, persistence disabled, no volume
volumes:
  main: # mounted four times by subpath
    data: /usr/src/paperless/data # db.sqlite3, search index, store.json at the volume root
    media: /usr/src/paperless/media
    consume: /usr/src/paperless/consume # the private intake folder; idle while another consume source is selected
    export: /usr/src/paperless/export
dependency_mounts:
  filebrowser/data/<subfolder>: /mnt/filebrowser/<subfolder> # read-write, per folder, only while consumeSource or storageSource is filebrowser
  nextexplorer/data/<location>: /mnt/nextexplorer/<location> # read-write, per folder, only while consumeSource or storageSource is nextexplorer
shared_volumes: # manifest sharedVolumes: true; StartOS 0.4.3+
  /mnt/volumes/<name>: every granted volume, read-only or read-write as granted; skipped when offline
  folders: consume, document store and export, each saved as volume id + subfolder
file_models:
  - store.json # credentials, consume source/path/options, storage source/path, filenameFormat, smtp, OCR/time zone/date order, task schedules
startos_managed_env_vars:
  - PAPERLESS_REDIS
  - PAPERLESS_PORT
  - PAPERLESS_SECRET_KEY
  - PAPERLESS_ALLOWED_HOSTS
  - PAPERLESS_CORS_ALLOWED_HOSTS # computed from the interface's current addresses
  - PAPERLESS_CSRF_TRUSTED_ORIGINS # same — omit and logins 403 on CSRF
  - PAPERLESS_TIME_ZONE # timeZone, UTC by default
  - PAPERLESS_OCR_LANGUAGE # ocrLanguages joined with +, eng by default
  - PAPERLESS_DATE_ORDER # dateOrder, DMY by default
  - PAPERLESS_CONSUMPTION_DIR # /usr/src/paperless/consume, /mnt/filebrowser/<subfolder>, /mnt/nextexplorer/<location> or /mnt/volumes/<name>/<subfolder>
  - PAPERLESS_MEDIA_ROOT # only while document storage is external
  - PAPERLESS_CONSUMER_RECURSIVE # only while consumeRecursive is true
  - PAPERLESS_CONSUMER_SUBDIRS_AS_TAGS # only while both consume options are true
  - PAPERLESS_FILENAME_FORMAT # only while filenameFormat is non-empty
  - PAPERLESS_CONSUMER_POLLING_INTERVAL # consumePollingInterval while > 0; otherwise 5 for a consume folder on a shared volume, else unset
  - PAPERLESS_EMAIL_TASK_CRON # only while emailTaskCron is non-empty ('disable' or cron)
  - PAPERLESS_LLM_INDEX_TASK_CRON # only while llmIndexTaskCron is non-empty ('disable' or cron)
  - PAPERLESS_EMAIL_HOST / _PORT / _FROM / _HOST_USER / _HOST_PASSWORD # only while smtp is system or custom
  - PAPERLESS_EMAIL_USE_SSL | PAPERLESS_EMAIL_USE_TLS # TLS -> USE_SSL, STARTTLS -> USE_TLS
  - USERMAP_UID
  - USERMAP_GID
dependencies:
  - { id: filebrowser, optional: true, kind: exists } # '>=#quantum:2.0.2-stable:3'; enabled while it hosts consume or document storage
  - { id: nextexplorer, optional: true, kind: exists } # enabled while it hosts consume or document storage; both folder actions run add-location
interfaces:
  ui: { type: ui, port: 8000 } # Paperless's own login; no gate added by StartOS
actions:
  - set-admin-password # temp container, writes to the DB directly, no restart
  - set-consume-folder # writes the store; the daemon re-mounts and restarts
  - set-document-storage # only-stopped; moves the media root to the selected folder
  - reconnect-document-storage # only-stopped; reattaches restored media without moving it
  - set-filename-format # only-stopped; renames stored documents via document_renamer, then writes the store
  - manage-smtp # writes the store; the daemon restarts with PAPERLESS_EMAIL_* set
  - export-documents # any status; document_exporter into the export folder or a shared volume
  - set-processing # writes the store; the daemon restarts with OCR/time zone/date order/task cron env
  - check-integrity # only-stopped; read-only document_sanity_checker
tasks:
  - { action: set-admin-password, severity: critical } # reactive
health_checks:
  - redis # displayed "Task Broker"
  - paperless # displayed "Web Interface"; 120s grace for migrations
  - shared-volumes # displayed "Shared Volumes"; while any volume is granted or consume has fallen back
  - document-storage # displayed "Document Storage"; only while shared document storage is unusable
```

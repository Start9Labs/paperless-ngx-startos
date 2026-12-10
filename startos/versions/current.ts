import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.5.1:7',
  releaseNotes: {
    en_US: `Paperless-ngx can use StartOS shared volumes for intake and document storage.

- **Export Documents** writes to Paperless-ngx's own export folder or a shared volume.
- **Shared Volumes** shows which volumes mounted and which were unavailable. **Reconnect Document Storage** links the document folder on a restored volume.
- A Paperless-ngx backup does not include shared volumes. Back up any shared volume holding documents separately.
- Backups leave out the search index and logs. After a restore, Paperless-ngx rebuilds the search index when it first starts.`,
    es_ES: `Paperless-ngx puede usar volúmenes compartidos de StartOS para recibir y almacenar documentos.

- **Exportar documentos** guarda la exportación en la carpeta de exportación de Paperless-ngx o en un volumen compartido.
- **Volúmenes compartidos** indica qué volúmenes se montaron y cuáles no estaban disponibles. **Volver a conectar el almacenamiento de documentos** vincula la carpeta de documentos de un volumen restaurado.
- La copia de seguridad de Paperless-ngx no incluye los volúmenes compartidos. Haz una copia de seguridad por separado de los volúmenes compartidos que contengan documentos.
- Las copias de seguridad no incluyen el índice de búsqueda ni los registros. Tras una restauración, Paperless-ngx reconstruye el índice de búsqueda al iniciarse por primera vez.`,
    de_DE: `Paperless-ngx kann geteilte StartOS-Volumes für den Konsum-Ordner und den Dokumentenspeicher nutzen.

- **Dokumente exportieren** speichert den Export im eigenen Exportordner von Paperless-ngx oder auf einem geteilten Volume.
- **Geteilte Volumes** zeigt, welche Volumes eingebunden wurden und welche nicht verfügbar waren. **Dokumentenspeicher wiederverbinden** verbindet den Dokumentenordner auf einem wiederhergestellten Volume.
- Die Sicherung von Paperless-ngx enthält keine geteilten Volumes. Sichere geteilte Volumes mit Dokumenten separat.
- Sicherungen enthalten weder den Suchindex noch die Protokolle. Nach einer Wiederherstellung baut Paperless-ngx den Suchindex beim ersten Start neu auf.`,
    pl_PL: `Paperless-ngx może używać współdzielonych woluminów StartOS do pobierania i przechowywania dokumentów.

- **Eksportuj dokumenty** zapisuje eksport we własnym folderze eksportu Paperless-ngx lub na woluminie współdzielonym.
- **Woluminy współdzielone** pokazują, które woluminy zostały zamontowane, a które były niedostępne. **Podłącz ponownie magazyn dokumentów** przyłącza folder dokumentów na przywróconym woluminie.
- Kopia zapasowa Paperless-ngx nie obejmuje woluminów współdzielonych. Twórz osobne kopie zapasowe woluminów współdzielonych zawierających dokumenty.
- Kopie zapasowe nie obejmują indeksu wyszukiwania ani logów. Po przywróceniu Paperless-ngx odbudowuje indeks wyszukiwania przy pierwszym uruchomieniu.`,
    fr_FR: `Paperless-ngx peut utiliser des volumes partagés de StartOS pour le dossier de consommation et le stockage des documents.

- **Exporter les documents** écrit l’export dans le dossier d’exportation de Paperless-ngx ou sur un volume partagé.
- **Volumes partagés** indique quels volumes ont été montés et lesquels étaient indisponibles. **Reconnecter le stockage des documents** rattache le dossier des documents sur un volume restauré.
- La sauvegarde de Paperless-ngx n’inclut pas les volumes partagés. Sauvegardez séparément les volumes partagés qui contiennent des documents.
- Les sauvegardes n’incluent ni l’index de recherche ni les journaux. Après une restauration, Paperless-ngx reconstruit l’index de recherche à son premier démarrage.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

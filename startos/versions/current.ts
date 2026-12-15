import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.6.1:0',
  releaseNotes: {
    en_US: `Updated Paperless-ngx to 3.6.1.

- Fix: documents whose text contains NUL characters can now be stored, and a missing search index folder is recreated and shown in the system status
- Fix: a large custom app logo no longer fails with a server error, and a bulk selection with invalid filters is rejected instead of selecting every document
- Security: document permissions are rechecked when a download bundle is rebuilt, and Django is updated with security fixes

[Full release notes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.1)`,
    es_ES: `Paperless-ngx actualizado a 3.6.1.

- Corrección: ya se pueden guardar documentos cuyo texto contiene caracteres NUL, y una carpeta del índice de búsqueda que falta se vuelve a crear y se muestra en el estado del sistema
- Corrección: un logotipo personalizado grande ya no provoca un error del servidor, y una selección masiva con filtros no válidos se rechaza en lugar de seleccionar todos los documentos
- Seguridad: los permisos de los documentos se vuelven a comprobar al reconstruir un paquete de descarga, y Django se actualiza con correcciones de seguridad

[Notas de versión completas](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.1)`,
    de_DE: `Paperless-ngx auf 3.6.1 aktualisiert.

- Behoben: Dokumente, deren Text NUL-Zeichen enthält, lassen sich jetzt speichern, und ein fehlender Suchindex-Ordner wird neu angelegt und im Systemstatus angezeigt
- Behoben: Ein großes eigenes App-Logo führt nicht mehr zu einem Serverfehler, und eine Massenauswahl mit ungültigen Filtern wird abgelehnt, statt alle Dokumente auszuwählen
- Sicherheit: Dokumentberechtigungen werden beim Neuerstellen eines Download-Pakets erneut geprüft, und Django wurde mit Sicherheitskorrekturen aktualisiert

[Vollständige Versionshinweise](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.1)`,
    pl_PL: `Zaktualizowano Paperless-ngx do wersji 3.6.1.

- Poprawka: można już zapisywać dokumenty, których tekst zawiera znaki NUL, a brakujący folder indeksu wyszukiwania jest tworzony ponownie i pokazywany w stanie systemu
- Poprawka: duże własne logo aplikacji nie powoduje już błędu serwera, a zaznaczenie zbiorcze z nieprawidłowymi filtrami jest odrzucane zamiast zaznaczać wszystkie dokumenty
- Bezpieczeństwo: uprawnienia do dokumentów są ponownie sprawdzane przy przebudowie paczki do pobrania, a Django zaktualizowano o poprawki bezpieczeństwa

[Pełne informacje o wydaniu](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.1)`,
    fr_FR: `Paperless-ngx mis à jour vers 3.6.1.

- Correction : les documents dont le texte contient des caractères NUL peuvent désormais être enregistrés, et un dossier d’index de recherche manquant est recréé et signalé dans l’état du système
- Correction : un grand logo d’application personnalisé ne provoque plus d’erreur serveur, et une sélection groupée avec des filtres invalides est refusée au lieu de sélectionner tous les documents
- Sécurité : les permissions des documents sont revérifiées lors de la reconstruction d’un lot de téléchargement, et Django est mis à jour avec des correctifs de sécurité

[Notes de version complètes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.1)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

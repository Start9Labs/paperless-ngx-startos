import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.6.2:0',
  releaseNotes: {
    en_US: `Updated Paperless-ngx to 3.6.2.

- Fix: viewing notes now requires the global view-note permission, and notes no longer show stale content
- Fix: workflow filters ignore deleted custom fields, and the search index records the page count of a document's latest version
- Fix: emailing an archived document sends it as a PDF, and malformed saved view display fields are rejected
- Faster workflow matching and custom field lookups

[Full release notes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.2)`,
    es_ES: `Paperless-ngx actualizado a 3.6.2.

- Corrección: ver notas ahora requiere el permiso global de ver notas, y las notas ya no muestran contenido desactualizado
- Corrección: los filtros de flujos de trabajo ignoran los campos personalizados eliminados, y el índice de búsqueda registra el número de páginas de la última versión de un documento
- Corrección: enviar por correo un documento archivado lo envía como PDF, y se rechazan los campos de visualización de vistas guardadas mal formados
- Coincidencia de flujos de trabajo y búsqueda de campos personalizados más rápidas

[Notas de versión completas](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.2)`,
    de_DE: `Paperless-ngx auf 3.6.2 aktualisiert.

- Behoben: Das Anzeigen von Notizen erfordert jetzt die globale Berechtigung zum Anzeigen von Notizen, und Notizen zeigen keine veralteten Inhalte mehr
- Behoben: Workflow-Filter ignorieren gelöschte benutzerdefinierte Felder, und der Suchindex erfasst die Seitenzahl der neuesten Version eines Dokuments
- Behoben: Ein archiviertes Dokument wird per E-Mail als PDF versendet, und fehlerhafte Anzeigefelder gespeicherter Ansichten werden abgelehnt
- Schnellerer Workflow-Abgleich und schnellere Abfragen benutzerdefinierter Felder

[Vollständige Versionshinweise](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.2)`,
    pl_PL: `Zaktualizowano Paperless-ngx do wersji 3.6.2.

- Poprawka: wyświetlanie notatek wymaga teraz globalnego uprawnienia do przeglądania notatek, a notatki nie pokazują już nieaktualnej treści
- Poprawka: filtry przepływów pracy pomijają usunięte pola niestandardowe, a indeks wyszukiwania zapisuje liczbę stron najnowszej wersji dokumentu
- Poprawka: wysyłanie e-mailem zarchiwizowanego dokumentu wysyła go jako PDF, a nieprawidłowe pola wyświetlania zapisanych widoków są odrzucane
- Szybsze dopasowywanie przepływów pracy i wyszukiwanie pól niestandardowych

[Pełne informacje o wydaniu](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.2)`,
    fr_FR: `Paperless-ngx mis à jour vers 3.6.2.

- Correction : l’affichage des notes exige désormais la permission globale de voir les notes, et les notes n’affichent plus de contenu obsolète
- Correction : les filtres de workflows ignorent les champs personnalisés supprimés, et l’index de recherche enregistre le nombre de pages de la dernière version d’un document
- Correction : l’envoi par e-mail d’un document archivé l’envoie au format PDF, et les champs d’affichage mal formés des vues enregistrées sont refusés
- Correspondance des workflows et recherche des champs personnalisés plus rapides

[Notes de version complètes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.2)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

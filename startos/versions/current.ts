import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.6.3:0',
  releaseNotes: {
    en_US: `Updated Paperless-ngx to 3.6.3.

- Fix: separator-joined search terms now require every part to match
- Fix: mail fetching skips items without a UID and handles nul characters in email subjects
- Fix: changing a workflow template's owner disables it, and toggling it requires ownership
- Fix: modals no longer double-submit, and global hotkeys are ignored while a modal is open

[Full release notes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.3)`,
    es_ES: `Paperless-ngx actualizado a 3.6.3.

- Corrección: los términos de búsqueda unidos por separadores ahora exigen que coincidan todas sus partes
- Corrección: la obtención de correo omite los elementos sin UID y maneja caracteres nulos en los asuntos
- Corrección: cambiar el propietario de una plantilla de flujo de trabajo la desactiva, y activarla o desactivarla requiere ser su propietario
- Corrección: los modales ya no se envían dos veces, y los atajos globales se ignoran mientras hay un modal abierto

[Notas de versión completas](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.3)`,
    de_DE: `Paperless-ngx auf 3.6.3 aktualisiert.

- Behoben: Durch Trennzeichen verbundene Suchbegriffe erfordern jetzt, dass alle Teile übereinstimmen
- Behoben: Der E-Mail-Abruf überspringt Einträge ohne UID und verarbeitet Nullzeichen in Betreffzeilen
- Behoben: Ein Besitzerwechsel deaktiviert eine Workflow-Vorlage, und nur der Besitzer kann sie aktivieren oder deaktivieren
- Behoben: Dialoge werden nicht mehr doppelt abgeschickt, und globale Tastenkürzel werden bei geöffnetem Dialog ignoriert

[Vollständige Versionshinweise](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.3)`,
    pl_PL: `Zaktualizowano Paperless-ngx do wersji 3.6.3.

- Poprawka: wyszukiwane terminy połączone separatorami wymagają teraz dopasowania każdej części
- Poprawka: pobieranie poczty pomija elementy bez UID i obsługuje znaki null w tematach wiadomości
- Poprawka: zmiana właściciela szablonu przepływu pracy wyłącza go, a jego włączanie i wyłączanie wymaga bycia właścicielem
- Poprawka: okna modalne nie są już wysyłane dwukrotnie, a globalne skróty klawiszowe są ignorowane przy otwartym oknie modalnym

[Pełne informacje o wydaniu](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.3)`,
    fr_FR: `Paperless-ngx mis à jour vers 3.6.3.

- Correction : les termes de recherche reliés par des séparateurs exigent désormais la correspondance de chaque partie
- Correction : la récupération des e-mails ignore les éléments sans UID et gère les caractères nuls dans les objets
- Correction : changer le propriétaire d’un modèle de workflow le désactive, et seul le propriétaire peut l’activer ou le désactiver
- Correction : les fenêtres modales ne sont plus soumises deux fois, et les raccourcis globaux sont ignorés lorsqu’une fenêtre modale est ouverte

[Notes de version complètes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.3)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

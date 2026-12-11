import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.6.0:0',
  releaseNotes: {
    en_US: `Updated Paperless-ngx to 3.6.0.

- New: OCR templates, a Croatian translation, in-app release notes, and a simpler way to manage private tags
- Fix: mail rules that produced several processed-mail entries per message, and consume-folder files reusing an earlier file's name
- Security: cached values are signed, and the API token limit no longer trusts client-supplied forwarding headers
- The first start after the update rebuilds the search index. The web interface opens once it finishes, which can take a while for a large library.

[Full release notes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.0)`,
    es_ES: `Paperless-ngx actualizado a 3.6.0.

- Nuevo: plantillas de OCR, traducción al croata, notas de versión dentro de la aplicación y una forma más sencilla de gestionar etiquetas privadas
- Corrección: reglas de correo que generaban varias entradas de correo procesado por mensaje, y archivos de la carpeta de consumo que reutilizaban el nombre de uno anterior
- Seguridad: los valores en caché van firmados y el límite de tokens de la API ya no confía en cabeceras de reenvío enviadas por el cliente
- El primer inicio tras la actualización reconstruye el índice de búsqueda. La interfaz web se abre cuando termina, lo que puede llevar un tiempo con una biblioteca grande.

[Notas de versión completas](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.0)`,
    de_DE: `Paperless-ngx auf 3.6.0 aktualisiert.

- Neu: OCR-Vorlagen, eine kroatische Übersetzung, Versionshinweise in der App und eine einfachere Verwaltung privater Tags
- Behoben: E-Mail-Regeln, die pro Nachricht mehrere Einträge für verarbeitete E-Mails erzeugten, sowie Dateien im Konsum-Ordner, die den Namen einer früheren Datei wiederverwenden
- Sicherheit: Zwischengespeicherte Werte werden signiert, und das API-Token-Limit vertraut keinen vom Client gesendeten Weiterleitungs-Headern mehr
- Der erste Start nach dem Update baut den Suchindex neu auf. Die Weboberfläche öffnet sich, sobald das abgeschlossen ist, was bei einer großen Bibliothek eine Weile dauern kann.

[Vollständige Versionshinweise](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.0)`,
    pl_PL: `Zaktualizowano Paperless-ngx do wersji 3.6.0.

- Nowość: szablony OCR, tłumaczenie chorwackie, informacje o wydaniu w aplikacji i prostsze zarządzanie prywatnymi tagami
- Poprawka: reguły poczty tworzące kilka wpisów przetworzonej poczty dla jednej wiadomości oraz pliki w folderze konsumpcji używające nazwy wcześniejszego pliku
- Bezpieczeństwo: wartości w pamięci podręcznej są podpisywane, a limit tokenów API nie ufa już nagłówkom przekierowania wysyłanym przez klienta
- Pierwsze uruchomienie po aktualizacji przebudowuje indeks wyszukiwania. Interfejs WWW otwiera się po jego zakończeniu, co przy dużej bibliotece może chwilę potrwać.

[Pełne informacje o wydaniu](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.0)`,
    fr_FR: `Paperless-ngx mis à jour vers 3.6.0.

- Nouveau : modèles d’OCR, traduction croate, notes de version dans l’application et gestion simplifiée des étiquettes privées
- Correction : règles de courrier qui créaient plusieurs entrées de courrier traité par message, et fichiers du dossier de consommation réutilisant le nom d’un fichier précédent
- Sécurité : les valeurs en cache sont signées, et la limite de jetons de l’API ne fait plus confiance aux en-têtes de transfert envoyés par le client
- Le premier démarrage après la mise à jour reconstruit l’index de recherche. L’interface web s’ouvre une fois l’opération terminée, ce qui peut prendre un moment pour une grande bibliothèque.

[Notes de version complètes](https://github.com/paperless-ngx/paperless-ngx/releases/tag/v3.6.0)`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

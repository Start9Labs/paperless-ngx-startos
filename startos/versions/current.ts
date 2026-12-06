import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.5.1:4',
  releaseNotes: {
    en_US: `Set Document Storage refuses a FileBrowser Quantum or NextExplorer folder that already holds files, even before Paperless-ngx has any documents. When the previous folder cannot be emptied after a move, the result warns that its copies are still readable there.`,
    es_ES: `Establecer almacenamiento de documentos rechaza una carpeta de FileBrowser Quantum o NextExplorer que ya contiene archivos, incluso antes de que Paperless-ngx tenga documentos. Si la carpeta anterior no se puede vaciar tras un traslado, el resultado advierte de que sus copias siguen siendo legibles allí.`,
    de_DE: `„Dokumentenspeicher festlegen“ lehnt einen Ordner in FileBrowser Quantum oder NextExplorer ab, der bereits Dateien enthält, auch wenn Paperless-ngx noch keine Dokumente hat. Kann der vorherige Ordner nach einem Umzug nicht geleert werden, weist das Ergebnis darauf hin, dass die Kopien dort weiterhin lesbar sind.`,
    pl_PL: `Ustaw przechowywanie dokumentów odrzuca folder w FileBrowser Quantum lub NextExplorer, który zawiera już pliki, nawet zanim Paperless-ngx ma jakiekolwiek dokumenty. Jeśli po przeniesieniu nie da się opróżnić poprzedniego folderu, wynik ostrzega, że kopie są tam nadal czytelne.`,
    fr_FR: `Définir le stockage des documents refuse un dossier de FileBrowser Quantum ou NextExplorer qui contient déjà des fichiers, même avant que Paperless-ngx n’ait de documents. Si l’ancien dossier ne peut pas être vidé après un déplacement, le résultat avertit que ses copies y restent lisibles.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

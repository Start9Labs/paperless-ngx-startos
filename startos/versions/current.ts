import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.5.1:4',
  releaseNotes: {
    en_US: `New Processing & Schedules action: choose the OCR languages, time zone and date order, and when Paperless-ngx fetches mail and updates its AI index. Set Consume Folder gains a Polling Interval for consume folders whose new files are not picked up. Configuration actions are now grouped under Configuration, and Check Document Integrity under Maintenance.`,
    es_ES: `Nueva acción Procesamiento y programación: elige los idiomas de OCR, la zona horaria y el orden de fecha, y cuándo Paperless-ngx recoge el correo y actualiza su índice de IA. Establecer carpeta de consumo añade un intervalo de sondeo para carpetas de consumo cuyos archivos nuevos no se recogen. Las acciones de configuración se agrupan ahora en Configuración, y Comprobar integridad de los documentos en Mantenimiento.`,
    de_DE: `Neue Aktion „Verarbeitung und Zeitpläne“: Wähle OCR-Sprachen, Zeitzone und Datumsreihenfolge sowie, wann Paperless-ngx E-Mails abruft und seinen KI-Index aktualisiert. „Konsum-Ordner festlegen“ erhält ein Abfrageintervall für Konsum-Ordner, deren neue Dateien nicht übernommen werden. Konfigurationsaktionen sind jetzt unter „Konfiguration“ gruppiert, „Dokumentintegrität prüfen“ unter „Wartung“.`,
    pl_PL: `Nowa akcja Przetwarzanie i harmonogramy: wybierz języki OCR, strefę czasową i kolejność daty oraz kiedy Paperless-ngx pobiera pocztę i aktualizuje indeks AI. Ustaw folder konsumpcji ma teraz interwał sprawdzania dla folderów, z których nowe pliki nie są pobierane. Akcje konfiguracyjne są teraz zgrupowane w sekcji Konfiguracja, a Sprawdź integralność dokumentów w sekcji Konserwacja.`,
    fr_FR: `Nouvelle action Traitement et planifications : choisissez les langues d’OCR, le fuseau horaire et l’ordre des dates, ainsi que le moment où Paperless-ngx relève le courrier et met à jour son index d’IA. Définir le dossier de consommation propose un intervalle d’interrogation pour les dossiers dont les nouveaux fichiers ne sont pas pris en compte. Les actions de configuration sont désormais regroupées sous Configuration, et Vérifier l’intégrité des documents sous Maintenance.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

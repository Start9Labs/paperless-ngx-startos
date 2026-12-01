import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.5.1:2',
  releaseNotes: {
    en_US: `New Configure SMTP action: send email from Paperless-ngx — workflow Email actions, emailing documents and password resets — through the StartOS system SMTP server or your own.`,
    es_ES: `Nueva acción Configurar SMTP: envía correo desde Paperless-ngx (acciones de correo de los flujos de trabajo, envío de documentos y restablecimiento de contraseñas) a través del servidor SMTP del sistema StartOS o del tuyo propio.`,
    de_DE: `Neue Aktion „SMTP konfigurieren“: Paperless-ngx versendet E-Mails – E-Mail-Aktionen in Workflows, Dokumentversand und Passwort-Zurücksetzungen – über den System-SMTP-Server von StartOS oder einen eigenen.`,
    pl_PL: `Nowa akcja Skonfiguruj SMTP: wysyłaj e-maile z Paperless-ngx — akcje e-mail w przepływach pracy, wysyłanie dokumentów i resetowanie haseł — przez systemowy serwer SMTP StartOS lub własny.`,
    fr_FR: `Nouvelle action Configurer SMTP : envoyez des e-mails depuis Paperless-ngx — actions E-mail des workflows, envoi de documents et réinitialisation des mots de passe — via le serveur SMTP système de StartOS ou le vôtre.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})

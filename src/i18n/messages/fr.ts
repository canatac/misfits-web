const fr = {
  nav: {
    dashboard: "Tableau de bord",
    mail: "Mail",
    compose: "Composer",
    contacts: "Contacts",
    calendar: "Calendrier",
    newsletters: "Newsletters",
    translation: "Traduction",
    docs: "Docs",
    documentation: "Documentation",
    monitoring: "Monitoring",
    security: "Sécurité",
    admin: "Admin",
    settings: "Paramètres",
    language: "Langue",
  },
  dashboard: {
    badge: "Morning Journalist Dashboard",
    title: "Bonjour. Voici l'état de votre monde ce matin.",
    subtitle:
      "Vue novamail: inbox prioritaire, veille signal, agenda intelligent et sécurité opérationnelle.",
    metrics: {
      unread: "Mails non lus",
      highSignal: "Veille >80%",
      actions: "Actions",
      alerts: "Alertes",
      storage: "Stockage",
      receivedTonight: "reçus cette nuit",
      newslettersHighSignal: "newsletters à fort signal",
      urgentCount: "dont 3 urgentes",
      criticalOne: "1 critique",
      afterCleanup: "après purge",
    },
    blocks: {
      dayMails: "Mails du jour",
      watch: "Veille & Presse",
      agenda: "Agenda & TODO",
      ops: "Sécurité & Ops",
      processInbox: "Traiter dans l'inbox",
      openCalendar: "Voir Smart Calendar",
      inspect: "Inspecter",
    },
  },
  mailShell: {
    searchPlaceholder: "Rechercher (from:, subject:, has:attachment...)",
    proMode: "Mode Pro",
  },
  toast: {
    welcomeSignedIn: "Bienvenue ! Connexion réussie.",
  },
  errorBoundary: {
    fallbackTitle: "Un problème est survenu",
    fallbackMessage: "Une erreur inattendue s'est produite. Veuillez réessayer.",
  },
  oauth2Providers: {
    error: {
      title: "Impossible de charger les fournisseurs de comptes externes",
      message: "Le service de comptes externes est temporairement indisponible.",
      action: "Veuillez réessayer plus tard ou contactez le support si le problème persiste.",
      retry: "Réessayer",
      serverError: "Impossible de charger les fournisseurs de comptes externes. Le service est temporairement indisponible. Veuillez réessayer plus tard ou contactez le support si le problème persiste.",
      notFound: "Impossible de charger les fournisseurs de comptes externes. Le point de terminaison du service est introuvable. Veuillez réessayer plus tard ou contactez le support si le problème persiste.",
      clientError: "Impossible de charger les fournisseurs de comptes externes. Il y a eu un problème avec la demande. Veuillez réessayer plus tard ou contactez le support si le problème persiste.",
      generic: "Impossible de charger les fournisseurs de comptes externes. Une erreur inattendue s'est produite. Veuillez réessayer plus tard ou contactez le support si le problème persiste.",
      network: "Impossible de charger les fournisseurs de comptes externes. Une erreur réseau s'est produite. Vérifiez votre connexion et réessayez.",
    },
  },
} as const;

export default fr;
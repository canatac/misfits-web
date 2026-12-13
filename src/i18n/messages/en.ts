const en = {
  nav: {
    dashboard: "Dashboard",
    mail: "Mail",
    compose: "Compose",
    contacts: "Contacts",
    calendar: "Calendar",
    newsletters: "Newsletters",
    translation: "Translation",
    docs: "Docs",
    documentation: "Documentation",
    monitoring: "Monitoring",
    security: "Security",
    admin: "Admin",
    settings: "Settings",
    language: "Language",
  },
  dashboard: {
    badge: "Morning Journalist Dashboard",
    title: "Good morning. Here is your world status for today.",
    subtitle:
      "Novamail-style overview: priority inbox, high-signal watch, smart schedule and operational security.",
    metrics: {
      unread: "Unread emails",
      highSignal: "Watch >80%",
      actions: "Actions",
      alerts: "Alertes",
      storage: "Storage",
      receivedTonight: "received overnight",
      newslettersHighSignal: "high-signal newsletters",
      urgentCount: "including 3 urgent",
      criticalOne: "1 critical",
      afterCleanup: "after cleanup",
    },
    blocks: {
      dayMails: "Today emails",
      watch: "Watch & Press",
      agenda: "Agenda & TODO",
      ops: "Security & Ops",
      processInbox: "Process in inbox",
      openHub: "Open Hub",
      openCalendar: "Open Smart Calendar",
      inspect: "Inspect",
    },
  },
  mailShell: {
    searchPlaceholder: "Search (from:, subject:, has:attachment...)",
    proMode: "Pro mode",
  },
  toast: {
    welcomeSignedIn: "Welcome! Signed in successfully.",
  },
  errorBoundary: {
    fallbackTitle: "Something went wrong",
    fallbackMessage: "An unexpected error occurred. Please try again.",
  },
  oauth2Providers: {
    error: {
      title: "Unable to load external account providers",
      message: "The external account service is temporarily unavailable.",
      action: "Please try again later or contact support if this persists.",
      retry: "Retry",
      serverError: "Unable to load external account providers. The service is temporarily unavailable. Please try again later or contact support if this persists.",
      notFound: "Unable to load external account providers. The service endpoint was not found. Please try again later or contact support if this persists.",
      clientError: "Unable to load external account providers. There was a problem with the request. Please try again later or contact support if this persists.",
      generic: "Unable to load external account providers. An unexpected error occurred. Please try again later or contact support if this persists.",
      network: "Unable to load external account providers. A network error occurred. Please check your connection and try again.",
    },
  },
} as const;

export default en;
/**
 * The owner's dashboard and its weekly report (docs/metrics.md), in the app's
 * three languages. Shared: the page draws these texts, the report writes them.
 */
export type MetricsLang = "fr" | "es" | "en";
export const isMetricsLang = (v: unknown): v is MetricsLang => v === "fr" || v === "es" || v === "en";

export interface MetricsTexts {
  title: string;
  hint: string;
  week: string;
  weekOf: (start: string, end: string) => string;
  report: string;
  stage: string;
  gateTitle: string;
  gateGoal: string;
  gateFamilies: string;
  gateRising: string;
  of: (a: number, b: number) => string;
  tiles: { learners: string; learnersTarget: string; days: string; daysTarget: string; retention: string; retentionTarget: string; parents: string; parentsTarget: string };
  learning: string;
  use: string;
  cohorts: string;
  arithmetic: string;
  business: string;
  businessNote: string;
  metric: string;
  definition: string;
  target: string;
  thisWeek: string;
  rows: {
    accuracy: [string, string, string];
    recall: [string, string, string];
    words: [string, string, string];
    levels: [string, string, string];
    families: [string, string, string];
    firstSession: [string, string, string];
    flags: [string, string, string];
    invited: [string, string, string];
  };
  measured: (n: number) => string;
  cohort: string;
  familiesCol: string;
  weekN: (k: number) => string;
  operator: string;
  answers28: string;
  wrong28: string;
  wrongBefore: string;
  recognised: string;
  carry: string;
  borrow: string;
  remainder: string;
  noData: string;
  aggregates: string;
}

const fr: MetricsTexts = {
  title: "Tableau de bord",
  hint: "Comment Luma est utilisée, et si l'on y apprend : des totaux seulement, jamais une personne.",
  week: "Semaine",
  weekOf: (s, e) => `Semaine du ${s} au ${e}`,
  report: "Rapport de la semaine",
  stage: "Étape 1 · amis et famille",
  gateTitle: "Porte 1 · ils reviennent",
  gateGoal: "6 familles sur 10 actives à leur 8e semaine, la justesse en hausse pour la plupart des apprenants.",
  gateFamilies: "Familles actives à leur 8e semaine",
  gateRising: "Apprenants dont la justesse monte",
  of: (a, b) => `${a} sur ${b}`,
  tiles: {
    learners: "Apprenants actifs",
    learnersTarget: "Objectif 10 · 10 réponses ou plus",
    days: "Jours actifs par apprenant",
    daysTarget: "Objectif 3 ou plus",
    retention: "Rétention à 8 semaines",
    retentionTarget: "Porte 1 : 60 % · porte 2 : 40 %",
    parents: "Progrès vus par un parent",
    parentsTarget: "Objectif 50 % des familles",
  },
  learning: "Ce qui est appris",
  use: "Utilisation",
  cohorts: "Familles par semaine d'arrivée",
  arithmetic: "Calcul en colonnes, 28 derniers jours",
  business: "Abonnements",
  businessNote: "À partir de la version 10.2 : foyers payants, conversion, résiliations, revenu net par foyer.",
  metric: "Mesure",
  definition: "Définition",
  target: "Objectif",
  thisWeek: "Cette semaine",
  rows: {
    accuracy: ["Gain de justesse", "Réponses justes du premier coup : les 4 dernières semaines moins les 4 premières (médiane)", "+10 points en 8 semaines"],
    recall: ["Mémoire à une semaine", "Cartes réussies, revues 7 jours ou plus après la dernière fois", "80 % ou plus"],
    words: ["Mots acquis", "Mots nouvellement sus (boîte 4 ou plus), par apprenant actif", "15 ou plus"],
    levels: ["Niveaux réussis", "Premier test à 80 % ou plus dans un niveau, par apprenant actif, sur 28 jours", "2 ou plus"],
    families: ["Familles actives", "Familles dont un apprenant est actif cette semaine", "Étape 1 : 10"],
    firstSession: ["Premier pas", "Nouveaux apprenants qui répondent dans les 24 heures", "80 % ou plus"],
    flags: ["Signalements et avis", "Questions signalées et avis, pour 1 000 réponses", "Moins de 2"],
    invited: ["Invitations", "Comptes venus par une invitation", "30 % ou plus"],
  },
  measured: (n) => (n === 0 ? "personne encore" : `${n} mesuré${n > 1 ? "s" : ""}`),
  cohort: "Semaine du",
  familiesCol: "Familles",
  weekN: (k) => `Sem. ${k}`,
  operator: "Opération",
  answers28: "Réponses",
  wrong28: "Erreurs",
  wrongBefore: "28 jours avant",
  recognised: "Erreurs reconnues",
  carry: "retenue oubliée",
  borrow: "emprunt oublié",
  remainder: "reste faux",
  noData: "Pas encore de données.",
  aggregates: "Des totaux seulement : aucun nom ne sort de la base de données.",
};

const es: MetricsTexts = {
  title: "Panel",
  hint: "Cómo se usa Luma, y si se aprende con ella: solo totales, nunca una persona.",
  week: "Semana",
  weekOf: (s, e) => `Semana del ${s} al ${e}`,
  report: "Informe de la semana",
  stage: "Etapa 1 · amigos y familia",
  gateTitle: "Puerta 1 · vuelven",
  gateGoal: "6 familias de 10 activas en su 8.ª semana, el acierto en alza para la mayoría de los alumnos.",
  gateFamilies: "Familias activas en su 8.ª semana",
  gateRising: "Alumnos cuyo acierto sube",
  of: (a, b) => `${a} de ${b}`,
  tiles: {
    learners: "Alumnos activos",
    learnersTarget: "Objetivo 10 · 10 respuestas o más",
    days: "Días activos por alumno",
    daysTarget: "Objetivo 3 o más",
    retention: "Retención a 8 semanas",
    retentionTarget: "Puerta 1: 60 % · puerta 2: 40 %",
    parents: "Progreso visto por un padre o madre",
    parentsTarget: "Objetivo 50 % de las familias",
  },
  learning: "Lo que se aprende",
  use: "Uso",
  cohorts: "Familias por semana de llegada",
  arithmetic: "Cálculo en columnas, últimos 28 días",
  business: "Suscripciones",
  businessNote: "A partir de la versión 10.2: hogares de pago, conversión, bajas, ingreso neto por hogar.",
  metric: "Medida",
  definition: "Definición",
  target: "Objetivo",
  thisWeek: "Esta semana",
  rows: {
    accuracy: ["Ganancia de acierto", "Respuestas correctas al primer intento: las 4 últimas semanas menos las 4 primeras (mediana)", "+10 puntos en 8 semanas"],
    recall: ["Memoria a una semana", "Tarjetas acertadas, repasadas 7 días o más después de la última vez", "80 % o más"],
    words: ["Palabras adquiridas", "Palabras recién sabidas (caja 4 o más), por alumno activo", "15 o más"],
    levels: ["Niveles superados", "Primera prueba al 80 % o más en un nivel, por alumno activo, en 28 días", "2 o más"],
    families: ["Familias activas", "Familias con un alumno activo esta semana", "Etapa 1: 10"],
    firstSession: ["Primer paso", "Alumnos nuevos que responden en 24 horas", "80 % o más"],
    flags: ["Avisos y opiniones", "Preguntas señaladas y opiniones, por cada 1000 respuestas", "Menos de 2"],
    invited: ["Invitaciones", "Cuentas llegadas por una invitación", "30 % o más"],
  },
  measured: (n) => (n === 0 ? "nadie aún" : `${n} medido${n > 1 ? "s" : ""}`),
  cohort: "Semana del",
  familiesCol: "Familias",
  weekN: (k) => `Sem. ${k}`,
  operator: "Operación",
  answers28: "Respuestas",
  wrong28: "Errores",
  wrongBefore: "28 días antes",
  recognised: "Errores reconocidos",
  carry: "llevada olvidada",
  borrow: "préstamo olvidado",
  remainder: "resto erróneo",
  noData: "Aún no hay datos.",
  aggregates: "Solo totales: ningún nombre sale de la base de datos.",
};

const en: MetricsTexts = {
  title: "Dashboard",
  hint: "How Luma is used, and whether people learn with it: totals only, never a person.",
  week: "Week",
  weekOf: (s, e) => `Week of ${s} to ${e}`,
  report: "Weekly report",
  stage: "Stage 1 · friends and family",
  gateTitle: "Gate 1 · they come back",
  gateGoal: "6 of 10 families active in their 8th week, accuracy rising for most learners.",
  gateFamilies: "Families active in their 8th week",
  gateRising: "Learners with accuracy rising",
  of: (a, b) => `${a} of ${b}`,
  tiles: {
    learners: "Active learners",
    learnersTarget: "Target 10 · 10 answers or more",
    days: "Active days per learner",
    daysTarget: "Target 3 or more",
    retention: "Week-8 retention",
    retentionTarget: "Gate 1: 60% · gate 2: 40%",
    parents: "Progress seen by a parent",
    parentsTarget: "Target 50% of families",
  },
  learning: "Learning",
  use: "Use",
  cohorts: "Families by week of arrival",
  arithmetic: "Column arithmetic, last 28 days",
  business: "Subscriptions",
  businessNote: "From release 10.2: paying households, conversion, churn, net revenue per household.",
  metric: "Metric",
  definition: "Definition",
  target: "Target",
  thisWeek: "This week",
  rows: {
    accuracy: ["Accuracy gain", "First-try right answers: the last 4 weeks minus the first 4 (median)", "+10 points in 8 weeks"],
    recall: ["Delayed recall", "Cards answered right, 7 days or more after they were last seen", "80% or more"],
    words: ["Words mastered", "Words newly known (box 4 or above), per active learner", "15 or more"],
    levels: ["Levels passed", "A first test at 80% or more in a level, per active learner, over 28 days", "2 or more"],
    families: ["Active families", "Families with a learner active this week", "Stage 1: 10"],
    firstSession: ["First session", "New learners who answer within 24 hours", "80% or more"],
    flags: ["Flags and feedback", "Questions flagged and feedback, per 1,000 answers", "Under 2"],
    invited: ["Invitations", "Accounts that joined by an invitation", "30% or more"],
  },
  measured: (n) => (n === 0 ? "nobody yet" : `${n} measured`),
  cohort: "Week of",
  familiesCol: "Families",
  weekN: (k) => `Wk ${k}`,
  operator: "Operation",
  answers28: "Answers",
  wrong28: "Mistakes",
  wrongBefore: "28 days before",
  recognised: "Mistakes recognised",
  carry: "carry left out",
  borrow: "borrow left out",
  remainder: "wrong remainder",
  noData: "No data yet.",
  aggregates: "Totals only: no name leaves the database.",
};

export const METRICS_TEXTS: Record<MetricsLang, MetricsTexts> = { fr, es, en };

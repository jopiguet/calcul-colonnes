import type { AuthOptions } from "../shared/types";
import { button, el } from "./dom";
import { currentLang } from "./i18n";

/**
 * The privacy page (#privacy): what Luma stores, where, who sees it, for how
 * long, and how to download or delete it. Reached from the sign-in screen,
 * the landing page and the account page (GDPR Art. 13; docs/privacy.md). The
 * server's operator adds who is responsible (PRIVACY_CONTROLLER), the hosting
 * and its providers (PRIVACY_HOSTING) and a contact (PRIVACY_CONTACT).
 */

type Section = { title: string; text: string[] };

interface Texts {
  title: string;
  intro: string;
  sections: Section[];
  controller: (who: string) => string;
  controllerUnknown: string;
  hosting: (where: string) => string;
  hostingUnknown: string;
  contact: (who: string) => string;
  contactUnknown: string;
  back: string;
}

const fr: Texts = {
  title: "Confidentialité",
  intro:
    "Luma est une application privée, ouverte sur invitation par la personne qui l'héberge. Elle n'a ni publicité, ni mesure d'audience par un tiers, ni cookie tiers. Cette page dit ce qui est enregistré, pourquoi, qui le traite, combien de temps, et comment exercer vos droits (règlement général sur la protection des données, RGPD).",
  sections: [
    {
      title: "Ce qui est enregistré",
      text: [
        "Le compte : un nom, une adresse e-mail, les façons de se connecter (le mot de passe n'est gardé que sous forme hachée ; d'un fournisseur comme Google, seulement son identifiant), le type du compte (famille, amis, investisseurs).",
        "Les joueurs : un prénom ou un surnom, et ce que chacun voit sur sa page d'accueil.",
        "Les résultats : opérations posées, tests (avec leurs réponses, pour en revoir les corrections), mots de vocabulaire, exercices, signalements de questions.",
        "Les partages d'un joueur avec un autre compte, les avis envoyés.",
        "Les appareils connectés : la date de connexion et le nom du navigateur, pour la liste « Sessions » de la page Compte.",
        "Pour le tableau de bord de la personne qui héberge Luma : les connexions, les pages de progrès ouvertes, le choix fait sur la page d'accueil d'un nouveau joueur, et chaque jour le nombre de mots sus par joueur. Ce tableau ne montre que des totaux, jamais un nom.",
        "Pour la sécurité : le journal des requêtes de l'hébergeur (adresse IP, navigateur, page demandée), et pendant 15 minutes en mémoire, l'adresse IP des tentatives de connexion.",
      ],
    },
    {
      title: "Pourquoi, et sur quelle base",
      text: [
        "Fournir Luma à votre famille (le compte, les joueurs, les résultats, les partages, les avis) : l'exécution du service que vous avez demandé (article 6.1.b du RGPD).",
        "Protéger les comptes (limites de tentatives, journal des requêtes, sessions) et savoir si Luma aide à apprendre (le tableau de bord, en totaux) : l'intérêt légitime de la personne qui héberge Luma (article 6.1.f). Vous pouvez vous y opposer en écrivant au contact ci-dessous.",
        "Un seul cookie, celui de la session, strictement nécessaire à la connexion : il ne demande pas de consentement.",
      ],
    },
    {
      title: "Qui le voit, qui le traite",
      text: [
        "Votre compte, et les comptes avec qui vous partagez un joueur (pour ce joueur seulement).",
        "La personne qui héberge Luma a un accès technique à la base de données.",
        "Les prestataires d'hébergement nommés plus bas traitent les données pour elle, sous contrat (article 28). Certains appartiennent à des sociétés américaines : les transferts sont couverts par le cadre UE–États-Unis de protection des données ou par les clauses contractuelles types de la Commission européenne.",
        "Rien n'est vendu ni transmis à qui que ce soit d'autre.",
      ],
    },
    {
      title: "Combien de temps",
      text: [
        "Tant que le compte existe. « Supprimer mon compte », sur la page Compte, efface tout aussitôt : le compte, ses joueurs, tous leurs résultats et les avis envoyés.",
        "Les connexions, pages de progrès ouvertes et nombres de mots sus du tableau de bord : 13 mois. Les avis : 24 mois. Une invitation utilisée ou expirée, avec sa note : 90 jours. Une session : 30 jours sans visite.",
        "Le journal des requêtes de l'hébergeur : 30 jours. Les sauvegardes de la base gardent l'état passé quelques jours encore, puis disparaissent.",
      ],
    },
    {
      title: "Les enfants",
      text: [
        "Un enfant n'a ni compte ni adresse e-mail : son joueur appartient au compte d'un parent, qui gère ses données et ses droits.",
        "En créant un compte, la personne déclare être majeure et n'ajouter comme joueurs qu'elle-même ou des enfants dont elle a l'autorité parentale (ou d'autres adultes qui l'ont accepté).",
      ],
    },
    {
      title: "Vos droits",
      text: [
        "Accéder à vos données et les emporter : page Compte, « Télécharger mes données » (un fichier JSON complet).",
        "Les corriger (nom des comptes et des joueurs), les supprimer (« Supprimer mon compte », ou un joueur), demander d'en limiter l'usage ou vous opposer à un traitement fondé sur l'intérêt légitime : en écrivant au contact ci-dessous, réponse sous un mois.",
        "Si la réponse ne vous satisfait pas, vous pouvez vous plaindre à l'autorité de protection des données de votre pays ; en Espagne, l'Agencia Española de Protección de Datos (www.aepd.es).",
      ],
    },
  ],
  controller: (who) => `Responsable du traitement : ${who}.`,
  controllerUnknown: "Responsable du traitement : la personne qui héberge l'application et vous a invité.",
  hosting: (where) => `Hébergement et prestataires : ${where}.`,
  hostingUnknown: "Hébergement : sur le serveur et la base de données de la personne qui héberge l'application.",
  contact: (who) => `Contact pour vos données : ${who}.`,
  contactUnknown: "Contact pour vos données : la personne qui vous a invité.",
  back: "← Retour",
};

const es: Texts = {
  title: "Privacidad",
  intro:
    "Luma es una aplicación privada, abierta por invitación por la persona que la aloja. No tiene publicidad, ni medición de audiencia por terceros, ni cookies de terceros. Esta página dice qué se guarda, por qué, quién lo trata, cuánto tiempo y cómo ejercer tus derechos (Reglamento General de Protección de Datos, RGPD).",
  sections: [
    {
      title: "Qué se guarda",
      text: [
        "La cuenta: un nombre, un correo electrónico, las formas de conectarse (la contraseña solo se guarda cifrada con hash; de un proveedor como Google, solo su identificador), el tipo de cuenta (familia, amigos, inversores).",
        "Los jugadores: un nombre o un apodo, y lo que cada uno ve en su página de inicio.",
        "Los resultados: operaciones, tests (con sus respuestas, para volver a ver las correcciones), palabras de vocabulario, ejercicios, preguntas señaladas.",
        "Los jugadores compartidos con otra cuenta, las opiniones enviadas.",
        "Los dispositivos conectados: la fecha de conexión y el nombre del navegador, para la lista «Sesiones» de la página Cuenta.",
        "Para el panel de la persona que aloja Luma: las conexiones, las páginas de progreso abiertas, la elección hecha en la página de bienvenida de un jugador nuevo, y cada día el número de palabras sabidas por jugador. Ese panel solo muestra totales, nunca un nombre.",
        "Para la seguridad: el registro de peticiones del proveedor de alojamiento (dirección IP, navegador, página pedida) y, durante 15 minutos en memoria, la dirección IP de los intentos de conexión.",
      ],
    },
    {
      title: "Por qué, y con qué base",
      text: [
        "Ofrecer Luma a tu familia (la cuenta, los jugadores, los resultados, los compartidos, las opiniones): la ejecución del servicio que pediste (artículo 6.1.b del RGPD).",
        "Proteger las cuentas (límites de intentos, registro de peticiones, sesiones) y saber si Luma ayuda a aprender (el panel, en totales): el interés legítimo de la persona que aloja Luma (artículo 6.1.f). Puedes oponerte escribiendo al contacto de abajo.",
        "Una sola cookie, la de la sesión, estrictamente necesaria para conectarse: no requiere consentimiento.",
      ],
    },
    {
      title: "Quién lo ve, quién lo trata",
      text: [
        "Tu cuenta, y las cuentas con las que compartes un jugador (solo ese jugador).",
        "La persona que aloja Luma tiene acceso técnico a la base de datos.",
        "Los proveedores de alojamiento nombrados abajo tratan los datos por encargo suyo, bajo contrato (artículo 28). Algunos pertenecen a empresas estadounidenses: las transferencias están cubiertas por el Marco de Privacidad de Datos UE–EE. UU. o por las cláusulas contractuales tipo de la Comisión Europea.",
        "Nada se vende ni se transmite a nadie más.",
      ],
    },
    {
      title: "Cuánto tiempo",
      text: [
        "Mientras exista la cuenta. «Eliminar mi cuenta», en la página Cuenta, lo borra todo al instante: la cuenta, sus jugadores, todos sus resultados y las opiniones enviadas.",
        "Las conexiones, páginas de progreso abiertas y palabras sabidas del panel: 13 meses. Las opiniones: 24 meses. Una invitación usada o caducada, con su nota: 90 días. Una sesión: 30 días sin visita.",
        "El registro de peticiones del proveedor: 30 días. Las copias de seguridad de la base guardan el estado anterior unos días más y luego desaparecen.",
      ],
    },
    {
      title: "Los niños",
      text: [
        "Un niño no tiene cuenta ni correo electrónico: su jugador pertenece a la cuenta de uno de sus padres, que gestiona sus datos y sus derechos.",
        "Al crear una cuenta, la persona declara ser mayor de edad y añadir como jugadores solo a sí misma o a niños sobre los que tiene la patria potestad (o a otros adultos que lo hayan aceptado).",
      ],
    },
    {
      title: "Tus derechos",
      text: [
        "Acceder a tus datos y llevártelos: página Cuenta, «Descargar mis datos» (un archivo JSON completo).",
        "Corregirlos (nombre de las cuentas y de los jugadores), eliminarlos («Eliminar mi cuenta», o un jugador), pedir que se limite su uso u oponerte a un tratamiento basado en el interés legítimo: escribiendo al contacto de abajo, con respuesta en un mes.",
        "Si la respuesta no te satisface, puedes reclamar ante la autoridad de protección de datos de tu país; en España, la Agencia Española de Protección de Datos (www.aepd.es).",
      ],
    },
  ],
  controller: (who) => `Responsable del tratamiento: ${who}.`,
  controllerUnknown: "Responsable del tratamiento: la persona que aloja la aplicación y te invitó.",
  hosting: (where) => `Alojamiento y proveedores: ${where}.`,
  hostingUnknown: "Alojamiento: en el servidor y la base de datos de la persona que aloja la aplicación.",
  contact: (who) => `Contacto para tus datos: ${who}.`,
  contactUnknown: "Contacto para tus datos: la persona que te invitó.",
  back: "← Volver",
};

const en: Texts = {
  title: "Privacy",
  intro:
    "Luma is a private app, opened by invitation by the person who hosts it. It has no advertising, no third-party analytics and no third-party cookies. This page says what is stored, why, who processes it, for how long, and how to use your rights (General Data Protection Regulation, GDPR).",
  sections: [
    {
      title: "What is stored",
      text: [
        "The account: a name, an email address, the ways to sign in (a password is kept only hashed; from a provider such as Google, only its identifier), the account's type (family, friends, investors).",
        "The players: a first name or nickname, and what each one sees on their home page.",
        "The results: column sums, tests (with their answers, to see the corrections again), vocabulary, exercises, questions reported.",
        "Players shared with another account, feedback sent.",
        "The devices signed in: when, and the browser's name, for the \"Sessions\" list on the Account page.",
        "For the dashboard of the person who hosts Luma: sign-ins, progress pages opened, the choice made on a new player's welcome page, and each day the number of words each player knows. That dashboard shows totals only, never a name.",
        "For security: the hosting provider's request log (IP address, browser, page requested), and for 15 minutes in memory, the IP address of sign-in attempts.",
      ],
    },
    {
      title: "Why, and on what basis",
      text: [
        "Providing Luma to your family (the account, players, results, sharing, feedback): performing the service you asked for (GDPR Article 6(1)(b)).",
        "Protecting the accounts (attempt limits, request log, sessions) and knowing whether Luma helps people learn (the dashboard, in totals): the legitimate interest of the person who hosts Luma (Article 6(1)(f)). You can object by writing to the contact below.",
        "A single cookie, the session's, strictly necessary to stay signed in: it needs no consent.",
      ],
    },
    {
      title: "Who sees it, who processes it",
      text: [
        "Your account, and the accounts you share a player with (that player only).",
        "The person who hosts Luma has technical access to the database.",
        "The hosting providers named below process the data on that person's behalf, under contract (Article 28). Some belong to US companies: transfers are covered by the EU–US Data Privacy Framework or by the European Commission's standard contractual clauses.",
        "Nothing is sold or passed on to anyone else.",
      ],
    },
    {
      title: "For how long",
      text: [
        "As long as the account exists. \"Delete my account\", on the Account page, erases everything at once: the account, its players, all their results and the feedback sent.",
        "The dashboard's sign-ins, progress pages opened and words known: 13 months. Feedback: 24 months. A used or expired invitation, with its note: 90 days. A session: 30 days without a visit.",
        "The hosting provider's request log: 30 days. Backups of the database keep the earlier state for a few more days, then disappear.",
      ],
    },
    {
      title: "Children",
      text: [
        "A child has no account and no email address: their player belongs to a parent's account, and the parent manages the child's data and rights.",
        "Whoever creates an account declares being an adult, and adding as players only themselves or children they have parental responsibility for (or other adults who agreed).",
      ],
    },
    {
      title: "Your rights",
      text: [
        "Access your data and take it with you: Account page, \"Download my data\" (a complete JSON file).",
        "Correct it (account and player names), delete it (\"Delete my account\", or a player), ask to restrict its use, or object to processing based on legitimate interest: write to the contact below; you get an answer within a month.",
        "If the answer does not satisfy you, you can complain to the data protection authority of your country; in Spain, the Agencia Española de Protección de Datos (www.aepd.es).",
      ],
    },
  ],
  controller: (who) => `Controller: ${who}.`,
  controllerUnknown: "Controller: the person who hosts the app and invited you.",
  hosting: (where) => `Hosting and providers: ${where}.`,
  hostingUnknown: "Hosting: on the server and database of the person who hosts the app.",
  contact: (who) => `Contact for your data: ${who}.`,
  contactUnknown: "Contact for your data: the person who invited you.",
  back: "← Back",
};

const TEXTS: Record<string, Texts> = { fr, es, en };

export const privacyLinkText = (): string => (TEXTS[currentLang()] ?? en).title;

export function privacyView(options: AuthOptions | null, onBack: () => void): HTMLElement {
  const tx = TEXTS[currentLang()] ?? en;
  const wrap = el("section", "sheet privacy");
  wrap.append(el("h1", "title", `🔒 ${tx.title}`), el("p", "privacy-intro", tx.intro));
  for (const section of tx.sections) {
    wrap.append(el("h2", "subtitle", section.title));
    const list = el("ul", "privacy-list");
    for (const line of section.text) list.append(el("li", undefined, line));
    wrap.append(list);
  }
  wrap.append(
    el("p", "privacy-where", options?.controller ? tx.controller(options.controller) : tx.controllerUnknown),
    el("p", "privacy-where", options?.hosting ? tx.hosting(options.hosting) : tx.hostingUnknown),
    el("p", "privacy-where", options?.contact ? tx.contact(options.contact) : tx.contactUnknown),
    button("primary", tx.back, onBack),
  );
  return wrap;
}

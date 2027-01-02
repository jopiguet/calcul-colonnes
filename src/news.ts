import { at } from "./auth-i18n";
import { button, el } from "./dom";
import { currentLang } from "./i18n";
import { sendFeedback } from "./store";
import { tourLink } from "./tour";

/**
 * What a user sees of the releases: the version, a few lines of news per
 * release in their language (the CHANGELOG is the developer's), a banner
 * once after an update, and "Send feedback" for the owner to read.
 */

declare const __APP_VERSION__: string;
export const APP_VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";

interface News {
  version: string;
  fr: string[];
  es: string[];
  en: string[];
}

/** Newest first. A release with nothing a user would notice has no entry. */
export const NEWS: News[] = [
  {
    version: "10.1.3",
    fr: ["🔒 La page Confidentialité dit maintenant, pour chaque donnée, pourquoi elle est gardée, combien de temps, et comment exercer vos droits. Les avis envoyés sont effacés après 24 mois, et avec le compte."],
    es: ["🔒 La página de Privacidad dice ahora, para cada dato, por qué se guarda, cuánto tiempo y cómo ejercer tus derechos. Las opiniones enviadas se borran a los 24 meses, y con la cuenta."],
    en: ["🔒 The Privacy page now says, for each kind of data, why it is kept, for how long, and how to use your rights. Feedback sent is deleted after 24 months, and with the account."],
  },
  {
    version: "10.1.0",
    fr: [
      "👪 Chaque compte a maintenant un type : famille, amis ou investisseurs. La personne qui héberge Luma choisit ce que chaque type peut ouvrir ; le contenu tiré d'un livre n'est jamais montré aux investisseurs.",
      "🛠 Tableau de bord, comptes, accès et exports ont leur propre page, à part des paramètres.",
    ],
    es: [
      "👪 Cada cuenta tiene ahora un tipo: familia, amigos o inversores. Quien aloja Luma elige lo que cada tipo puede abrir; el contenido sacado de un libro nunca se muestra a los inversores.",
      "🛠 Panel, cuentas, acceso y exportaciones tienen su propia página, aparte de los ajustes.",
    ],
    en: [
      "👪 Each account now has a type: family, friends or investors. The person who hosts Luma chooses what each type may open; content taken from a book is never shown to investors.",
      "🛠 Dashboard, accounts, access and exports have a page of their own, apart from the settings.",
    ],
  },
  {
    version: "10.0.0",
    fr: [
      "📊 La personne qui héberge Luma a maintenant un tableau de bord : qui revient chaque semaine, et si l'on progresse. Il ne montre que des totaux, jamais un nom.",
      "🔒 Pour cela, Luma garde 13 mois les connexions et les pages de progrès ouvertes, et chaque jour le nombre de mots sus. Tout est dans « Télécharger mes données » ; la page Confidentialité le dit.",
    ],
    es: [
      "📊 La persona que aloja Luma tiene ahora un panel: quién vuelve cada semana, y si se progresa. Solo muestra totales, nunca un nombre.",
      "🔒 Para ello, Luma guarda 13 meses las conexiones y las páginas de progreso abiertas, y cada día el número de palabras sabidas. Todo está en «Descargar mis datos»; la página Privacidad lo explica.",
    ],
    en: [
      "📊 The person who hosts Luma now has a dashboard: who comes back each week, and whether people progress. It shows totals only, never a name.",
      "🔒 For it, Luma keeps sign-ins and progress pages opened for 13 months, and each day the number of words known. It is all in \"Download my data\"; the Privacy page says so.",
    ],
  },
  {
    version: "9.8.0",
    fr: ["📊 Chaque QCM a maintenant ses statistiques, comme les livres : les 30 derniers jours, tes derniers scores, tes thèmes forts et faibles. Dans « 📈 Mes progrès ».", "👋 Les nouveaux joueurs choisissent d'abord ce qui les intéresse."],
    es: ["📊 Cada test tiene ahora sus estadísticas, como los libros: los últimos 30 días, tus últimas notas, tus temas fuertes y débiles. En «📈 Mi progreso».", "👋 Los nuevos jugadores eligen primero lo que les interesa."],
    en: ["📊 Each test now has its own statistics, like the books: the last 30 days, your last scores, your strong and weak topics. In \"📈 My progress\".", "👋 New players first choose what they are interested in."],
  },
  {
    version: "9.7.0",
    fr: ["⚠ Cartes : taper la prononciation au lieu du sens, ou le sens dans une autre langue, n'est plus une faute. Un avertissement, et tu réponds de nouveau."],
    es: ["⚠ Tarjetas: escribir la pronunciación en vez del significado, o el significado en otro idioma, ya no es un error. Un aviso, y respondes de nuevo."],
    en: ["⚠ Cards: typing the pronunciation instead of the meaning, or the meaning in another language, is no longer a mistake. A warning, and you answer again."],
  },
  {
    version: "9.6.2",
    fr: ["📱 Sur iPhone, le clavier s'ouvre de nouveau quand une carte demande d'écrire la réponse."],
    es: ["📱 En el iPhone, el teclado vuelve a abrirse cuando una tarjeta pide escribir la respuesta."],
    en: ["📱 On an iPhone, the keyboard opens again when a card asks you to type the answer."],
  },
  {
    version: "9.6.0",
    fr: ["📐 Nouveau, dans « Sciences » : 50 constantes physiques à connaître à trois chiffres et 149 équations à écrire en LaTeX ou au clavier (F = ma), sous n'importe quelle forme équivalente."],
    es: ["📐 Novedad, en «Ciencias»: 50 constantes físicas para saber con tres cifras y 149 ecuaciones para escribir en LaTeX o con el teclado (F = ma), en cualquier forma equivalente."],
    en: ["📐 New, under \"Sciences\": 50 physical constants to know to three digits and 149 equations to write in LaTeX or from the keyboard (F = ma), in any equivalent form."],
  },
  {
    version: "9.5.0",
    fr: ["🔗 Nouveau : un cours complet sur LinkML (décrire des données en YAML, les valider, en générer code, SQL et RDF) et son QCM, 128 questions en quatre niveaux, dans « Informatique »."],
    es: ["🔗 Novedad: un curso completo sobre LinkML (describir datos en YAML, validarlos, generar a partir de ellos código, SQL y RDF) y su test, 128 preguntas en cuatro niveles, en «Informática»."],
    en: ["🔗 New: a complete LinkML course (describing data in YAML, validating it, generating code, SQL and RDF from it) and its test, 128 questions over four levels, under \"Computing\"."],
  },
  {
    version: "9.4.0",
    fr: [
      "🐙 Le cours GitHub s'agrandit : dix parties, dont « Les applications à installer » (GitHub Desktop, la CLI, GitHub Mobile, les GitHub Apps) et « Autour du code » (Pages, Packages, Codespaces, Copilot), et des sections nouvelles ou mises à jour dans les autres parties.",
      "Le test GitHub suit : un groupe « Outils et plateforme » avec 32 nouvelles questions.",
    ],
    es: [
      "🐙 El curso de GitHub crece: diez partes, entre ellas «Las aplicaciones que se instalan» (GitHub Desktop, la CLI, GitHub Mobile, las GitHub Apps) y «Alrededor del código» (Pages, Packages, Codespaces, Copilot), y secciones nuevas o actualizadas en las demás partes.",
      "El test de GitHub lo sigue: un grupo «Herramientas y plataforma» con 32 preguntas nuevas.",
    ],
    en: [
      "🐙 The GitHub course grows: ten parts, including \"Apps you can install\" (GitHub Desktop, the CLI, GitHub Mobile, GitHub Apps) and \"Around the code\" (Pages, Packages, Codespaces, Copilot), and new or updated sections in the other parts.",
      "The GitHub test follows: a \"Tools and platform\" group with 32 new questions.",
    ],
  },
  {
    version: "9.3.0",
    fr: ["⌨️ Sous une réponse à écrire, des boutons pour les lettres absentes du clavier dans chaque langue : ł en inuktitut, š en bulgare, ḥ en égyptien, ʿ en araméen…"],
    es: ["⌨️ Bajo una respuesta escrita, botones para las letras que faltan en el teclado en cada idioma: ł en inuktitut, š en búlgaro, ḥ en egipcio, ʿ en arameo…"],
    en: ["⌨️ Under a written answer, buttons for the letters missing from the keyboard in every language: ł in Inuktitut, š in Bulgarian, ḥ in Egyptian, ʿ in Aramaic…"],
  },
  {
    version: "9.2.0",
    fr: [
      "⚡ L'application s'ouvre bien plus vite : la page d'accueil charge environ dix fois moins, les QCM et les expériences arrivent quand on les ouvre.",
      "🎯 Mots difficiles : une séance avec les mots les plus souvent manqués, depuis la page d'un livre.",
      "Dans les statistiques d'un livre, touche « acquis », « connus », « en cours » ou une boîte pour voir les mots qui s'y trouvent.",
      "Des cartes et des réglages qui ne débordent plus de leur cadre, sur téléphone comme sur ordinateur.",
    ],
    es: [
      "⚡ La aplicación se abre mucho más rápido: la página de inicio carga unas diez veces menos; los tests y los experimentos llegan al abrirlos.",
      "🎯 Palabras difíciles: una sesión con las palabras falladas más a menudo, desde la página de un libro.",
      "En las estadísticas de un libro, toca «dominadas», «conocidas», «en curso» o una caja para ver sus palabras.",
      "Tarjetas y ajustes que ya no se salen de su marco, en el móvil y en el ordenador.",
    ],
    en: [
      "⚡ The app opens much faster: the home page loads about ten times less, and tests and experiments arrive when opened.",
      "🎯 Difficult words: a session of the words missed most often, from a book's page.",
      "In a book's statistics, tap \"mastered\", \"known\", \"learning\" or a box to see the words in it.",
      "Cards and settings no longer crowd the edges of their frames, on phones and computers alike.",
    ],
  },
  {
    version: "9.1.1",
    fr: ["Correction de la mise en ligne : les livres de notes sont inclus dans l'application déployée."],
    es: ["Corrección del despliegue: los libros de notas se incluyen en la aplicación desplegada."],
    en: ["Deployment fix: the note books are included in the deployed app."],
  },
  {
    version: "9.1.0",
    fr: [
      "🎵 Les notes de musique arrivent dans Sons : « Notes à l'oreille » (écouter une note et la nommer, d'abord après un do, puis seule) et « Notes sur la portée » (lire une note en clé de sol ou de fa, puis l'entendre).",
      "Les noms en français, en espagnol ou en anglais : ré, re ou D ; un dièse aussi bien écrit do dièse, ré bémol, C# ou Db.",
    ],
    es: [
      "🎵 Las notas musicales llegan a Sonidos: «Notas de oído» (escuchar una nota y nombrarla, primero tras un do, luego sola) y «Notas en el pentagrama» (leer una nota en clave de sol o de fa, y luego oírla).",
      "Los nombres en español, francés o inglés: re, ré o D; un sostenido escrito do sostenido, re bemol, C# o Db.",
    ],
    en: [
      "🎵 Musical notes arrive in Sounds: \"Notes by ear\" (hear a note and name it, first after a C, then alone) and \"Notes on the staff\" (read a note in treble or bass clef, then hear it).",
      "Names in English, French or Spanish: D, ré or re; a sharp written C sharp, D flat, C# or Db.",
    ],
  },
  {
    version: "9.0.2",
    fr: ["npm run birds:fetch réessaie quand xeno-canto est surchargé, et reprend plus tard ce qui manque, au lieu de s'arrêter."],
    es: ["npm run birds:fetch vuelve a intentarlo cuando xeno-canto está saturado y retoma después lo que falta, en lugar de detenerse."],
    en: ["npm run birds:fetch tries again when xeno-canto is busy, and picks up what is missing later, instead of stopping."],
  },
  {
    version: "9.0.1",
    fr: ["La récupération des chants d'oiseaux (npm run birds:fetch) affiche sa demande de clé, puis sa progression oiseau par oiseau."],
    es: ["La descarga de los cantos de aves (npm run birds:fetch) muestra su petición de clave y luego su avance ave por ave."],
    en: ["Fetching the bird songs (npm run birds:fetch) now shows its key prompt, then its progress bird by bird."],
  },
  {
    version: "9.0.0",
    fr: [
      "🎧 Une nouvelle section, Sons : reconnaître les oiseaux à leur chant. Trois livres, l'Europe, la Méditerranée et les Baléares, la Suisse et les Alpes : on écoute, on nomme l'oiseau, d'abord parmi quatre noms, puis en l'écrivant.",
      "Le chant d'abord, le cri ensuite : le cri d'un oiseau arrive une fois son chant connu. Chaque enregistrement nomme son auteur et sa licence.",
    ],
    es: [
      "🎧 Una nueva sección, Sonidos: reconocer las aves por su canto. Tres libros, Europa, el Mediterráneo y Baleares, Suiza y los Alpes: se escucha, se nombra el ave, primero entre cuatro nombres, luego escribiéndolo.",
      "Primero el canto, luego el reclamo: el reclamo de un ave llega cuando su canto ya se conoce. Cada grabación nombra a su autor y su licencia.",
    ],
    en: [
      "🎧 A new section, Sounds: recognising birds by their song. Three books, Europe, the Mediterranean and the Balearics, Switzerland and the Alps: listen, then name the bird, first among four names, then by typing it.",
      "Song first, call later: a bird's call comes once its song is known. Each recording names its recordist and licence.",
    ],
  },
  {
    version: "8.11.0",
    fr: [
      "Deux nouveaux cours, deux alphabets vivants : 🌹 Bulgare, le cyrillique là où il est né, l'article à la fin du mot et les nombres ; 🍇 Géorgien, ses trois écritures, les consonnes éjectives, les salutations « victoire » et les nombres comptés par vingt.",
      "Les réponses se tapent dans l'écriture ou en lettres latines (dobar den, k'ari), et les mots et les lettres des deux cours s'écoutent.",
    ],
    es: [
      "Dos cursos nuevos, dos alfabetos vivos: 🌹 Búlgaro, el cirílico donde nació, el artículo al final de la palabra y los números; 🍇 Georgiano, sus tres escrituras, las consonantes eyectivas, los saludos de «victoria» y los números contados de veinte en veinte.",
      "Las respuestas se escriben en la escritura o en letras latinas (dobar den, k'ari), y las palabras y las letras de los dos cursos se escuchan.",
    ],
    en: [
      "Two new courses, two living alphabets: 🌹 Bulgarian, Cyrillic where it was born, the article at the end of the word and numbers; 🍇 Georgian, its three scripts, the ejective consonants, the \"victory\" greetings and counting by twenties.",
      "Answers are typed in the script or in Latin letters (dobar den, k'ari), and the words and letters of both courses can be listened to.",
    ],
  },
  {
    version: "8.10.0",
    fr: [
      "Un nouveau cours, 𐡀 Araméen d'empire : l'araméen des rois perses, de droite à gauche dans son écriture, avec l'état emphatique, les papyrus d'Éléphantine et les signes des nombres ; 34 mots et 28 cartes de lettres et de nombres.",
      "Une traduction anglaise du type « lack of scruple / recklessness » accepte maintenant « recklessness » seul.",
    ],
    es: [
      "Un nuevo curso, 𐡀 Arameo imperial: el arameo de los reyes persas, de derecha a izquierda en su escritura, con el estado enfático, los papiros de Elefantina y los signos de los números; 34 palabras y 28 tarjetas de letras y números.",
      "Una traducción inglesa del tipo «lack of scruple / recklessness» acepta ahora «recklessness» solo.",
    ],
    en: [
      "A new course, 𐡀 Imperial Aramaic: the Aramaic of the Persian kings, right to left in its own script, with the emphatic state, the Elephantine papyri and the number signs; 34 words and 28 letter and number cards.",
      "An English meaning such as \"lack of scruple / recklessness\" now accepts \"recklessness\" on its own.",
    ],
  },
  {
    version: "8.9.1",
    fr: [
      "Le rōmaji et les translittérations se choisissent par cours : les mots et les lettres d'un cours ensemble, sur la page du livre ou dans ⚙️ Paramètres › Affichage.",
      "Les groupes de l'accueil gardent leur place : ce qui est à réviser passe en tête de son groupe seulement.",
    ],
    es: [
      "El rōmaji y las transliteraciones se eligen por curso: las palabras y las letras de un curso juntas, en la página del libro o en ⚙️ Ajustes › Visualización.",
      "Los grupos del inicio conservan su lugar: lo que hay que repasar pasa al principio de su grupo solamente.",
    ],
    en: [
      "Rōmaji and transliterations are chosen per course: a course's words and letters together, on the book's page or in ⚙️ Settings › Display.",
      "The home page's groups keep their place: what is due moves to the front of its own group only.",
    ],
  },
  {
    version: "8.9.0",
    fr: [
      "⚙️ Paramètres réorganisés : des rubriques (Joueurs, Compte, Données, et pour le propriétaire Contenus et Famille), un joueur à la fois choisi dans une liste, des groupes d'activités qui s'ouvrent avec Tout et Rien. Le bouton Retour du navigateur ramène où vous étiez.",
      "Afficher ou non le rōmaji et les translittérations est désormais un choix de chaque joueur, qui le suit sur tous ses appareils.",
      "Les livres de caractères (kana, kanji, lettres et signes des cours) ont leur propre groupe sur l'accueil : Caractères.",
    ],
    es: [
      "⚙️ Ajustes reorganizados: secciones (Jugadores, Cuenta, Datos y, para el propietario, Contenidos y Familia), un jugador a la vez elegido en una lista, grupos de actividades que se abren con Todo y Nada. El botón Atrás del navegador vuelve adonde estaba.",
      "Mostrar o no el rōmaji y las transliteraciones es ahora una elección de cada jugador, que lo sigue en todos sus dispositivos.",
      "Los libros de caracteres (kana, kanji, letras y signos de los cursos) tienen su propio grupo en el inicio: Caracteres.",
    ],
    en: [
      "⚙️ Settings reorganised: sections (Players, Account, Data, and for the owner Content and Family), one player at a time chosen from a list, activity groups that open with All and None. The browser's Back button takes you back where you were.",
      "Showing rōmaji and transliterations or not is now each player's own choice, and it follows them on every device.",
      "Books of characters (kana, kanji, the courses' letters and signs) have their own group on the home page: Characters.",
    ],
  },
  {
    version: "8.8.0",
    fr: ["Un nouveau cours, 🦁 Élamite linéaire : l'écriture de l'Élam, déchiffrée en 2022, dans une police dessinée pour Luma avec ses 348 signes. Voyelles, séries syllabiques, signes de consonne, puis des noms de rois et de dieux, avec 144 cartes de signes."],
    es: ["Un curso nuevo, 🦁 Elamita lineal: la escritura de Elam, descifrada en 2022, en una fuente dibujada para Luma con sus 348 signos. Vocales, series silábicas, signos de consonante y luego nombres de reyes y dioses, con 144 tarjetas de signos."],
    en: ["A new course, 🦁 Linear Elamite: the script of Elam, deciphered in 2022, in a font drawn for Luma with its 348 signs. Vowels, syllabic series, consonant signs, then names of kings and gods, with 144 sign cards."],
  },
  {
    version: "8.7.0",
    fr: ["Nouveau test avec son cours, dans Informatique : 📦 Node.js et npm, du runtime et de la boucle d'événements aux modules, à package.json, aux lockfiles, à la publication et à la sécurité de la chaîne d'approvisionnement, à jour des changements de npm après les vers de 2025."],
    es: ["Nuevo test con su curso, en Informatique: 📦 Node.js y npm, del runtime y el bucle de eventos a los módulos, package.json, los lockfiles, la publicación y la seguridad de la cadena de suministro, al día de los cambios de npm tras los gusanos de 2025."],
    en: ["A new test with its course, under Informatique: 📦 Node.js and npm, from the runtime and the event loop to modules, package.json, lockfiles, publishing and supply-chain security, up to date with npm's changes after the 2025 worms."],
  },
  {
    version: "8.6.0",
    fr: ["Un nouveau cours, ᚱ Runes : le futhark ancien, la corne d'or de Gallehus, le futhark récent des pierres runiques vikings et le futhorc anglo-saxon, avec leur vocabulaire et 69 cartes de runes. Les réponses comptent en runes ou en lettres latines."],
    es: ["Un curso nuevo, ᚱ Runas: el futhark antiguo, el cuerno de oro de Gallehus, el futhark nuevo de las piedras rúnicas vikingas y el futhorc anglosajón, con su vocabulario y 69 tarjetas de runas. Las respuestas valen en runas o en letras latinas."],
    en: ["A new course, ᚱ Runes: the Elder Futhark, the golden horn of Gallehus, the Younger Futhark of the Viking runestones and the Anglo-Saxon futhorc, with their vocabulary and 69 rune cards. Answers count in runes or in Latin letters."],
  },
  {
    version: "8.5.1",
    fr: ["Les réponses séparées par des virgules : « fils, garçon » accepte « fils », « garçon », ou les deux. Et l'application se met de nouveau à jour d'elle-même, même quand une série de mots a été laissée en cours."],
    es: ["Las respuestas separadas por comas: «hijo, chico» acepta «hijo», «chico» o las dos. Y la aplicación vuelve a actualizarse sola, aunque se haya dejado una serie de palabras a medias."],
    en: ["Answers separated by commas: \"son, boy\" accepts \"son\", \"boy\", or both. And the app updates itself again, even when a vocabulary session was left unfinished."],
  },
  {
    version: "8.5.0",
    fr: ["Deux nouveaux cours de langue avec leur vocabulaire et leurs cartes d'écriture : 🛷 inuktitut, la langue des Inuit du Nunavut, en syllabiques, et 🏔️ tibétain, la langue de Lhassa, en écriture tibétaine. Les réponses comptent en syllabiques ou en orthographe latine, en écriture tibétaine ou en Wylie."],
    es: ["Dos cursos de idioma nuevos con su vocabulario y sus tarjetas de escritura: 🛷 inuktitut, la lengua de los inuit de Nunavut, en silabarios, y 🏔️ tibetano, la lengua de Lhasa, en escritura tibetana. Las respuestas valen en silabarios o en ortografía latina, en escritura tibetana o en Wylie."],
    en: ["Two new language courses with their vocabulary and script cards: 🛷 Inuktitut, the language of the Inuit of Nunavut, in syllabics, and 🏔️ Tibetan, the language of Lhasa, in Tibetan script. Answers count in syllabics or Roman spelling, in Tibetan script or Wylie."],
  },
  {
    version: "8.4.1",
    fr: ["Les lettres de translittération ꜣ et ꜥ de l'égyptien (wḏꜣt, ꜥnḫ) s'affichaient comme des cases vides sur certains appareils : elles sont maintenant dessinées par une police fournie avec l'application, comme ḥ, ḫ, ṯ et ḏ."],
    es: ["Las letras de transliteración ꜣ y ꜥ del egipcio (wḏꜣt, ꜥnḫ) aparecían como cuadros vacíos en algunos dispositivos: ahora las dibuja una fuente incluida en la aplicación, igual que ḥ, ḫ, ṯ y ḏ."],
    en: ["The Egyptian transliteration letters ꜣ and ꜥ (wḏꜣt, ꜥnḫ) showed as empty boxes on some devices: they are now drawn by a font bundled with the app, as are ḥ, ḫ, ṯ and ḏ."],
  },
  {
    version: "8.4.0",
    fr: ["Nouveau cours de langue : 🦙 quechua, le quechua du Sud tel qu'on le parle à Cusco, en 16 leçons, des aspirées et éjectives aux suffixes qui disent comment on sait ce qu'on dit, jusqu'à un conte du renard et du condor. Les réponses écrites avec cinq voyelles (« Qosqo ») ou à l'espagnole (« huasi ») comptent."],
    es: ["Nuevo curso de idioma: 🦙 quechua, el quechua sureño tal como se habla en el Cusco, en 16 lecciones, de las aspiradas y glotalizadas a los sufijos que dicen cómo se sabe lo que se dice, hasta un cuento del zorro y el cóndor. Las respuestas escritas con cinco vocales («Qosqo») o a la española («huasi») valen."],
    en: ["New language course: 🦙 Quechua, Southern Quechua as spoken in Cusco, in 16 lessons, from the aspirated and ejective stops to the suffixes that say how you know what you say, ending with a tale of the fox and the condor. Answers typed with five vowels (\"Qosqo\") or in Spanish spelling (\"huasi\") count."],
  },
  {
    version: "8.3.0",
    fr: ["Deux nouveaux tests avec leur cours, dans Informatique : 🐙 GitHub (issues, pull requests, Actions, Dependabot, travail en équipe, processus) et 🚀 Déploiement (pipelines, conteneurs, Terraform, Kubernetes, GitOps, Cloud Run, exploitation)."],
    es: ["Dos tests nuevos con su curso, en Informatique: 🐙 GitHub (issues, pull requests, Actions, Dependabot, trabajo en equipo, procesos) y 🚀 Despliegue (pipelines, contenedores, Terraform, Kubernetes, GitOps, Cloud Run, operación)."],
    en: ["Two new tests with their courses, under Informatique: 🐙 GitHub (issues, pull requests, Actions, Dependabot, teamwork, process) and 🚀 Deployment (pipelines, containers, Terraform, Kubernetes, GitOps, Cloud Run, operations)."],
  },
  {
    version: "8.2.1",
    fr: ["Le réglage du rōmaji vaut aussi pour les kanji et kana : « Jamais » retire la lecture de tes mots montrés sous un caractère. Le son d'un kana reste : c'est la réponse."],
    es: ["El ajuste del rōmaji vale también para los kanji y kana: «Nunca» quita la lectura de tus palabras mostradas bajo un carácter. El sonido de un kana se queda: es la respuesta."],
    en: ["The rōmaji setting applies to kanji and kana too: “Never” takes the reading off your words shown under a character. A kana's sound stays: it is the answer."],
  },
  {
    version: "8.2.0",
    fr: ["Le rōmaji et les translittérations peuvent être masqués : nouveau choix « Jamais », sur les cartes comme dans la liste des mots.", "Le choix vaut pour tous les livres de toutes les langues, ou pour un seul livre : « Le même choix dans tous les livres »."],
    es: ["El rōmaji y las transliteraciones pueden ocultarse: nueva opción «Nunca», en las tarjetas y en la lista de palabras.", "La elección vale para todos los libros de todas las lenguas, o para un solo libro: «La misma elección en todos los libros»."],
    en: ["Rōmaji and transliterations can be hidden: a new choice, “Never”, on the cards and in the word list.", "The choice applies to every book of every language, or to one book: “The same choice in every book”."],
  },
  {
    version: "8.1.1",
    fr: ["Sur ordinateur, les réglages d'un test tiennent à nouveau dans la hauteur de l'écran."],
    es: ["En el ordenador, los ajustes de un test vuelven a caber en la altura de la pantalla."],
    en: ["On a computer, a test's settings fit the screen's height again."],
  },
  {
    version: "8.1.0",
    fr: ["Sur tablette et ordinateur, les écrans prennent plus de place : questions, cartes, labos et leurs images.", "La page d'un livre de vocabulaire sur grand écran : les révisions et les réglages à gauche, les leçons à droite.", "Les signes des tableaux des leçons (hiéroglyphes, cunéiformes) sont plus grands. Sur téléphone, rien ne change."],
    es: ["En tableta y ordenador, las pantallas ocupan más espacio: preguntas, tarjetas, laboratorios y sus imágenes.", "La página de un libro de vocabulario en pantalla grande: los repasos y los ajustes a la izquierda, las lecciones a la derecha.", "Los signos de las tablas de las lecciones (jeroglíficos, cuneiformes) son más grandes. En el móvil, nada cambia."],
    en: ["On a tablet or a computer, the screens use more room: questions, cards, labs and their pictures.", "A vocabulary book's page on a large screen: reviews and settings on the left, the lessons on the right.", "The signs in the lessons' tables (hieroglyphs, cuneiform) are larger. On a phone, nothing changes."],
  },
  {
    version: "8.0.1",
    fr: ["Sur iPhone : les niveaux d'un test gardent leur taille, et les cartes d'une section sur une ligne ne sont plus coupées en bas."],
    es: ["En iPhone: los niveles de un test conservan su tamaño, y las tarjetas de una sección en una línea ya no se cortan por abajo."],
    en: ["On iPhone: a test's levels keep their size, and the cards of a section on one line are no longer cut at the bottom."],
  },
  {
    version: "8.0.0",
    fr: ["Les cours s'écoutent : en malayalam, égyptien, sumérien et akkadien, un ▶ après les mots, les lettres des tableaux et les proverbes dit le mot.", "Les cartes des lettres malayalam disent la lettre une fois la réponse donnée.", "Une voix de synthèse : pour les langues anciennes, la lecture des enseignants (nfr « nefer »), non le son perdu de la langue."],
    es: ["Los cursos se escuchan: en malayalam, egipcio, sumerio y acadio, un ▶ tras las palabras, las letras de las tablas y los proverbios dice la palabra.", "Las tarjetas de las letras malayalam dicen la letra una vez respondida.", "Una voz sintética: para las lenguas antiguas, la lectura de los profesores (nfr «nefer»), no el sonido perdido de la lengua."],
    en: ["The courses can be listened to: in Malayalam, Egyptian, Sumerian and Akkadian, a ▶ after the words, the letters of the tables and the proverbs says the word.", "The Malayalam letter cards say the letter once answered.", "A synthetic voice: for the ancient languages, the reading teachers use (nfr “nefer”), not the lost sound of the language."],
  },
  {
    version: "7.10.0",
    fr: ["Accueil : chaque groupe tient sur une ligne, son titre l'ouvre en entier.", "Ce qui attend (mots à réviser, notions à revoir) passe en tête, le plus nombreux d'abord, puis reprend sa place une fois fait.", "Le ⋯ de chaque carte réorganise l'accueil comme sur un téléphone : déplacer les cartes et les groupes, retirer, rajouter."],
    es: ["Inicio: cada grupo cabe en una línea, su título lo abre entero.", "Lo pendiente (palabras por repasar, nociones por revisar) pasa delante, lo más numeroso primero, y vuelve a su sitio una vez hecho.", "El ⋯ de cada tarjeta reorganiza el inicio como en un teléfono: mover tarjetas y grupos, quitar, volver a añadir."],
    en: ["Home page: each group fits on one line; its title opens it whole.", "What waits (words to review, notions to revise) comes first, the most first, then goes back to its place once done.", "Each card's ⋯ arranges the home page as on a phone: move cards and groups, remove, add back."],
  },
  {
    version: "7.9.0",
    fr: ["Vocabulaire : le propriétaire du serveur peut exporter chaque livre en JSON, ou tous d'un coup, cours de langues compris, depuis sa page « Famille et amis ». Le fichier est au format que l'import relit."],
    es: ["Vocabulario: el propietario del servidor puede exportar cada libro en JSON, o todos de una vez, cursos de idiomas incluidos, desde su página «Familia y amigos». El archivo está en el formato que la importación vuelve a leer."],
    en: ["Vocabulary: the server's owner can export each book as JSON, or all of them at once, language courses included, from the \"Family and friends\" page. The file is in the format the import reads back."],
  },
  {
    version: "7.8.0",
    fr: ["Le vocabulaire des cours de langues est maintenant sous « Langues » sur l'accueil, avec les mots à réviser, à côté de vos livres de la même langue : chaque langue des cours y a sa carte, même sans autre livre. Les lettres malayalam aussi.", "Malayalam : un recueil de trente-trois proverbes par thème (leçon 19), tous dans le vocabulaire du cours."],
    es: ["El vocabulario de los cursos de idiomas está ahora en «Idiomas» en el inicio, con las palabras por repasar, junto a sus libros de la misma lengua: cada lengua de los cursos tiene su tarjeta, aunque no haya otro libro. Las letras malayalam también.", "Malayalam: un compendio de treinta y tres refranes por temas (lección 19), todos en el vocabulario del curso."],
    en: ["The language courses' vocabulary is now under \"Languages\" on the home page, with its words to review, beside your own books of the same language: every course language has its card, even with no other book. The Malayalam letters too.", "Malayalam: a compendium of thirty-three proverbs by theme (lesson 19), all of them in the course vocabulary."],
  },
  {
    version: "7.7.0",
    fr: ["Cours de langues : le malayalam, en 18 leçons, de l'écriture et ses ligatures aux cas, aux temps et aux participes, la langue parlée du Kerala, le calendrier de Kollam, puis les proverbes, Ezhuthachan et Kumaran Asan. Les réponses se tapent en malayalam, en ISO ou en « manglish » : « keralam » vaut കേരളം. Et 96 cartes des lettres, comme pour les kana."],
    es: ["Cursos de idiomas: el malayalam, en 18 lecciones, de la escritura y sus ligaduras a los casos, los tiempos y los participios, la lengua hablada de Kerala, el calendario de Kollam, y luego los refranes, Ezhuthachan y Kumaran Asan. Las respuestas se escriben en malayalam, en ISO o en «manglish»: «keralam» vale കേരളം. Y 96 tarjetas de las letras, como para los kana."],
    en: ["Language courses: Malayalam, 18 lessons from the script and its conjuncts to the cases, tenses and participles, the spoken language of Kerala, the Kollam calendar, then proverbs, Ezhuthachan and Kumaran Asan. Answers can be typed in Malayalam, ISO or Manglish: \"keralam\" counts as കേരളം. Plus 96 letter cards, as for the kana."],
  },
  {
    version: "7.6.0",
    fr: ["Cours de langues : l'hébreu, en 19 leçons, de l'alef-bet et du niqqud aux binyanim, aux temps et à la smikhout, l'hébreu parlé d'aujourd'hui, puis l'hébreu biblique : Genèse 1, le Chema, la bénédiction sacerdotale, le psaume 23 et l'Ecclésiaste. Les réponses se tapent en hébreu ou en lettres latines : « shalom » vaut שלום."],
    es: ["Cursos de idiomas: el hebreo, en 19 lecciones, del alef-bet y el niqud a los binyanim, los tiempos y la smijut, el hebreo hablado de hoy, y luego el hebreo bíblico: Génesis 1, el Shemá, la bendición sacerdotal, el salmo 23 y el Eclesiastés. Las respuestas se escriben en hebreo o en letras latinas: «shalom» vale שלום."],
    en: ["Language courses: Hebrew, 19 lessons from the alef-bet and niqqud to the binyanim, the tenses and smikhut, the Hebrew spoken today, then Biblical Hebrew: Genesis 1, the Shema, the Priestly Blessing, Psalm 23 and Ecclesiastes. Answers can be typed in Hebrew or Latin letters: \"shalom\" counts as שלום."],
  },
  {
    version: "7.5.0",
    fr: ["Cours de langues : l'arabe, en 22 leçons, de l'alphabet aux formes verbales, avec des exemples coraniques tout au long, puis l'écriture du Coran, la Fâtiha et les sourates courtes, et les dialectes d'aujourd'hui. Les réponses se tapent en arabe ou en lettres latines : « kitab » vaut كتاب."],
    es: ["Cursos de idiomas: el árabe, en 22 lecciones, del alfabeto a las formas verbales, con ejemplos coránicos a lo largo del curso, y luego la escritura del Corán, la Fátiha y las suras breves, y los dialectos de hoy. Las respuestas se escriben en árabe o en letras latinas: «kitab» vale كتاب."],
    en: ["Language courses: Arabic, 22 lessons from the alphabet to the verb forms, with Quranic examples throughout, then the script of the Quran, al-Fatiha and the short suras, and today's dialects. Answers can be typed in Arabic or Latin letters: \"kitab\" counts as كتاب."],
  },
  {
    version: "7.4.0",
    fr: ["Cours de langues : le persan, en 18 leçons, de l'alphabet au persan parlé de Téhéran, puis Ferdowsi, Saadi, Rûmî, Hâfez et Khayyâm. Le persan s'affiche de droite à gauche, et les réponses se tapent en persan ou en lettres latines : « ketab » vaut کتاب."],
    es: ["Cursos de idiomas: el persa, en 18 lecciones, del alfabeto al persa hablado de Teherán, y luego Ferdousí, Saadí, Rumi, Hafez y Jayam. El persa se muestra de derecha a izquierda, y las respuestas se escriben en persa o en letras latinas: «ketab» vale کتاب."],
    en: ["Language courses: Persian, 18 lessons from the alphabet to the spoken Persian of Tehran, then Ferdowsi, Saadi, Rumi, Hafez and Khayyam. Persian is shown right to left, and answers can be typed in Persian or Latin letters: \"ketab\" counts as کتاب."],
  },
  {
    version: "7.3.0",
    fr: ["Cours de langues : le grec ancien, en 24 leçons, de l'alphabet et des accents à l'optatif et aux verbes en -μι, puis Homère, Platon et l'Évangile de Jean. Les réponses se tapent en lettres grecques ou latines : « logos » vaut λόγος."],
    es: ["Cursos de idiomas: el griego antiguo, en 24 lecciones, del alfabeto y los acentos al optativo y los verbos en -μι, y luego Homero, Platón y el Evangelio de Juan. Las respuestas se escriben en letras griegas o latinas: «logos» vale λόγος."],
    en: ["Language courses: Ancient Greek, 24 lessons from the alphabet and accents to the optative and the -μι verbs, then Homer, Plato and the Gospel of John. Answers can be typed in Greek or Latin letters: \"logos\" counts as λόγος."],
  },
  {
    version: "7.2.0",
    fr: ["Cours de langues : le sumérien, en 12 leçons, et l'akkadien, en 14, de l'écriture cunéiforme aux inscriptions royales, au Code de Hammurabi et à Gilgamesh. Les signes sont dessinés en cunéiforme, et « digir » ou « sharraku » se tapent sans clavier spécial."],
    es: ["Cursos de idiomas: el sumerio, en 12 lecciones, y el acadio, en 14, de la escritura cuneiforme a las inscripciones reales, el Código de Hammurabi y Gilgamesh. Los signos se dibujan en cuneiforme, y «digir» o «sharraku» se escriben sin teclado especial."],
    en: ["Language courses: Sumerian in 12 lessons and Akkadian in 14, from cuneiform writing to royal inscriptions, the Laws of Hammurabi and Gilgamesh. The signs are drawn in cuneiform, and \"digir\" or \"sharraku\" can be typed on any keyboard."],
  },
  {
    version: "7.1.0",
    fr: ["Cours de langues : l'égyptien hiéroglyphique, en 21 leçons, des signes à Sinouhé, avec la formule d'offrande, les noms des rois et les symboles. Les lettres spéciales ont leurs boutons, et « ankh » vaut ꜥnḫ."],
    es: ["Cursos de idiomas: el egipcio jeroglífico, en 21 lecciones, de los signos a Sinuhé, con la fórmula de ofrenda, los nombres de los reyes y los símbolos. Las letras especiales tienen sus botones, y «ankh» vale ꜥnḫ."],
    en: ["Language courses: hieroglyphic Egyptian, 21 lessons from the signs to Sinuhe, with the offering formula, the kings' names and the symbols. The special letters have buttons, and \"ankh\" counts as ꜥnḫ."],
  },
  {
    version: "7.0.0",
    fr: ["Cours de langues : un cours de latin complet, en 31 leçons, de l'alphabet à Virgile. Chaque leçon a ses explications et tableaux, ses exercices corrigés, un résumé et ses mots à réviser."],
    es: ["Cursos de idiomas: un curso completo de latín, en 31 lecciones, del alfabeto a Virgilio. Cada lección tiene sus explicaciones y tablas, ejercicios corregidos, un resumen y sus palabras para repasar."],
    en: ["Language courses: a complete Latin course, 31 lessons from the alphabet to Virgil. Each lesson has its explanations and tables, marked exercises, a summary and its words to practise."],
  },
  {
    version: "6.37.0",
    fr: ["Vocabulaire : après la réponse, un signe cunéiforme montre ce qu'il est et fait et ses lectures par langue (chacune acceptée), un mot latin son genre, son génitif ou ses temps primitifs."],
    es: ["Vocabulario: tras la respuesta, un signo cuneiforme muestra lo que es y lo que hace y sus lecturas por idioma (cada una se acepta), una palabra latina su género, su genitivo o su enunciado."],
    en: ["Vocabulary: after the answer, a cuneiform sign shows what it is and does and its readings by language (each one accepted), a Latin word its gender, genitive or principal parts."],
  },
  {
    version: "6.36.0",
    fr: ["Exercices des livres : les cahiers en EPUB, comme Complete Spanish Grammar, se remplissent sur la page, avec la correction à la fin de l'unité."],
    es: ["Ejercicios de los libros: los cuadernos en EPUB, como Complete Spanish Grammar, se rellenan en la página, con la corrección al final de la unidad."],
    en: ["Workbook exercises: workbooks sold as EPUB, such as Complete Spanish Grammar, are filled in on the page, corrected at the end of the unit."],
  },
  {
    version: "6.35.1",
    fr: ["Vocabulaire : « el jugador de baloncesto » est accepté quand le livre écrit « el jugador / la jugadora de baloncesto », et en anglais « I'm » vaut « I am », « don't » vaut « do not »."],
    es: ["Vocabulario: «el jugador de baloncesto» se acepta cuando el libro escribe «el jugador / la jugadora de baloncesto», y en inglés «I'm» vale «I am», «don't» vale «do not»."],
    en: ["Vocabulary: \"el jugador de baloncesto\" is accepted when the book prints \"el jugador / la jugadora de baloncesto\", and in English \"I'm\" counts as \"I am\", \"don't\" as \"do not\"."],
  },
  {
    version: "6.35.0",
    fr: ["Vocabulaire : les dictionnaires illustrés. L'image accompagne le mot, et « L'image seule » demande le mot d'après l'image."],
    es: ["Vocabulario: los diccionarios ilustrados. La imagen acompaña la palabra, y «Solo la imagen» pide la palabra a partir de la imagen."],
    en: ["Vocabulary: picture dictionaries. The picture comes with the word, and \"Picture alone\" asks for the word from the picture."],
  },
  {
    version: "6.34.0",
    fr: ["Vocabulaire : portugais, swahili, chinois, sumérien (cunéiforme) et égyptien (hiéroglyphes), les signes en grand avec leur lecture. Une réponse courte comme « becoming » n'est plus refusée quand le livre en donne deux."],
    es: ["Vocabulario: portugués, suajili, chino, sumerio (cuneiforme) y egipcio (jeroglíficos), los signos en grande con su lectura. Una respuesta corta como «becoming» ya no se rechaza cuando el libro da dos."],
    en: ["Vocabulary: Portuguese, Swahili, Chinese, Sumerian (cuneiform) and Egyptian (hieroglyphs), the signs large with their reading. A short answer such as \"becoming\" is no longer refused when the book gives two."],
  },
  {
    version: "6.33.0",
    fr: [
      "Quatre niveaux partout : chaque QCM a maintenant Débutant, Intermédiaire, Avancé et Expert. Tes anciens tests et tes progrès restent à leur place.",
      "📖 Lire le cours : chaque QCM a maintenant son cours, court et dans ta langue, et une mauvaise réponse mène à la partie qui l'explique.",
    ],
    es: [
      "Cuatro niveles en todos: cada test tiene ahora Principiante, Intermedio, Avanzado y Experto. Tus tests anteriores y tu progreso siguen en su sitio.",
      "📖 Leer el curso: cada test tiene ahora su curso, breve y en tu idioma, y una respuesta incorrecta lleva a la parte que la explica.",
    ],
    en: [
      "Four levels everywhere: every test now has Beginner, Intermediate, Advanced and Expert. Your past tests and progress stay where they were.",
      "📖 Read the course: every test now has its course, short and in your language, and a wrong answer leads to the part that explains it.",
    ],
  },
  {
    version: "6.32.0",
    fr: [
      "⚒️ Le Capital : un nouveau QCM sur les trois livres du Capital de Marx, en trois niveaux, avec des questions calculées (plus-value, profit, schémas de reproduction, prix de production, rente).",
      "📖 Lire le cours : le Capital et Cloudflare ont maintenant leur cours dans l'appli, et une mauvaise réponse mène à la partie qui l'explique.",
    ],
    es: [
      "⚒️ El capital: un nuevo test sobre los tres libros de El capital de Marx, en tres niveles, con preguntas calculadas (plusvalor, ganancia, esquemas de reproducción, precios de producción, renta).",
      "📖 Leer el curso: El capital y Cloudflare tienen ahora su curso en la aplicación, y una respuesta incorrecta lleva a la parte que la explica.",
    ],
    en: [
      "⚒️ Capital: a new test on the three volumes of Marx's Capital, at three levels, with computed questions (surplus value, profit, reproduction schemes, prices of production, rent).",
      "📖 Read the course: Capital and Cloudflare now have their course in the app, and a wrong answer leads to the part that explains it.",
    ],
  },
  {
    version: "6.31.0",
    fr: ["🔶 Cloudflare : un nouveau QCM en quatre niveaux, du DNS et du cache aux Workers, à Zero Trust et à l'IA, avec des questions calculées sur les règles, le SSL/TLS, le cache, les tunnels et Access."],
    es: ["🔶 Cloudflare: un nuevo test en cuatro niveles, del DNS y la caché a los Workers, Zero Trust y la IA, con preguntas calculadas sobre reglas, SSL/TLS, caché, túneles y Access."],
    en: ["🔶 Cloudflare: a new test at four levels, from DNS and the cache to Workers, Zero Trust and AI, with computed questions on rules, SSL/TLS, caching, tunnels and Access."],
  },
  {
    version: "6.30.0",
    fr: ["Curiosités mathématiques : cinq nouveaux labos, avant Chimie et biologie. Le flocon de Koch, l'ensemble de Mandelbrot (zoome dans le bord), le jeu du chaos, l'attracteur de Lorenz (l'effet papillon) et le passage de l'ordre au chaos."],
    es: ["Curiosidades matemáticas: cinco laboratorios nuevos, antes de Química y biología. El copo de Koch, el conjunto de Mandelbrot (amplía el borde), el juego del caos, el atractor de Lorenz (el efecto mariposa) y el paso del orden al caos."],
    en: ["Mathematical curiosities: five new labs, before Chemistry and biology. The Koch snowflake, the Mandelbrot set (zoom into the edge), the chaos game, the Lorenz attractor (the butterfly effect) and the road from order to chaos."],
  },
  {
    version: "6.29.1",
    fr: ["Sur l'accueil, les exercices des livres ont leur propre groupe, à côté du vocabulaire ; Chimie et biologie passe à la fin."],
    es: ["En el inicio, los ejercicios de los libros tienen su propio grupo, junto al vocabulario; Química y biología pasa al final."],
    en: ["On the home page, the book exercises have a group of their own, next to the vocabulary; Chemistry and biology moves to the end."],
  },
  {
    version: "6.29.0",
    fr: ["✏️ Exercices des livres : les exercices de tes livres d'anglais (Grammar in Use, Vocabulary in Use, Idioms in Use…), à remplir sur la page même, corrigés à la fin de chaque unité."],
    es: ["✏️ Ejercicios de los libros: los ejercicios de tus libros de inglés (Grammar in Use, Vocabulary in Use, Idioms in Use…), para rellenar en la misma página, corregidos al final de cada unidad."],
    en: ["✏️ Book exercises: the exercises of your English workbooks (Grammar in Use, Vocabulary in Use, Idioms in Use…), filled in on the page itself, corrected at the end of each unit."],
  },
  {
    version: "6.28.0",
    fr: ["∫ Analyse : un nouveau QCM d'analyse, des limites au calcul stochastique, avec des questions sur des graphiques (tangentes, sommes de Riemann, champs de pentes, polynômes de Taylor…). Le QCM de maths reste là."],
    es: ["∫ Cálculo: un nuevo test de cálculo, de los límites al cálculo estocástico, con preguntas sobre gráficas (tangentes, sumas de Riemann, campos de pendientes, polinomios de Taylor…). El test de matemáticas sigue ahí."],
    en: ["∫ Calculus: a new test, from limits to stochastic calculus, with questions on graphs (tangents, Riemann sums, slope fields, Taylor polynomials…). The maths QCM stays."],
  },
  {
    version: "6.27.0",
    fr: [
      "📚 Les livres d'une même langue se rangent ensemble : une carte « Vocabulaire allemand » pour Collins, Lernwortschatz et Nietzsche, des séances sur les livres cochés, et chaque livre toujours ouvrable seul.",
      "Devoirs : « Passer toute la section » dans la liste des mots, et « Passer ce mot » sur une carte.",
      "Allemand : « die Ehre » suffit pour « die Ehre, -n », « finden » pour un verbe avec ses formes. En français, l'article est facultatif.",
    ],
    es: [
      "📚 Los libros de un mismo idioma se agrupan: una tarjeta «Vocabulario de alemán» para Collins, Lernwortschatz y Nietzsche, sesiones con los libros marcados, y cada libro se sigue abriendo solo.",
      "Deberes: «Saltar toda la sección» en la lista de palabras, y «Saltar esta palabra» en una tarjeta.",
      "Alemán: «die Ehre» basta para «die Ehre, -n», «finden» para un verbo con sus formas. En francés, el artículo es opcional.",
    ],
    en: [
      "📚 Books of one language are shelved together: one \"German vocabulary\" card for Collins, Lernwortschatz and Nietzsche, sessions across the books ticked, and each book still opens on its own.",
      "Homework: \"Skip the whole section\" in the word list, and \"Skip this word\" on a card.",
      "German: \"die Ehre\" is enough for \"die Ehre, -n\", \"finden\" for a verb with its forms. In French, the article is optional.",
    ],
  },
  {
    version: "6.26.0",
    fr: ["🏛️ Économie publique : un nouveau QCM sur la fiscalité, le bien-être, l'assurance sociale et le travail, avec des questions sur des graphiques (aires, courbes de Lorenz, monopsone…)."],
    es: ["🏛️ Economía pública: un nuevo test sobre impuestos, bienestar, seguro social y trabajo, con preguntas sobre gráficos (áreas, curvas de Lorenz, monopsonio…)."],
    en: ["🏛️ Public economics: a new test on taxation, welfare, social insurance and labour, with questions on charts (areas, Lorenz curves, monopsony…)."],
  },
  {
    version: "6.25.0",
    fr: ["☁️ Google Cloud : un nouveau QCM en quatre niveaux, centré sur IAM et l'infrastructure, avec des stratégies d'accès et des règles de pare-feu à évaluer."],
    es: ["☁️ Google Cloud: un nuevo test en cuatro niveles, centrado en IAM y la infraestructura, con políticas de acceso y reglas de firewall que evaluar."],
    en: ["☁️ Google Cloud: a new test at four levels, focused on IAM and infrastructure, with access policies and firewall rules to evaluate."],
  },
  {
    version: "6.24.0",
    fr: ["⚛️ React : un nouveau QCM en quatre niveaux, des composants à la pile qui les entoure (Vite, tests, déploiement), avec des composants dont il faut prédire l'affichage."],
    es: ["⚛️ React: un nuevo test en cuatro niveles, de los componentes a la pila que los rodea (Vite, tests, despliegue), con componentes cuya salida hay que predecir."],
    en: ["⚛️ React: a new test at four levels, from components to the stack around them (Vite, tests, deployment), with components whose output you predict."],
  },
  {
    version: "6.23.0",
    fr: ["🧭 Visite guidée : quelques pages pour faire le tour de Luma, à retrouver en bas de la page d'accueil."],
    es: ["🧭 Visita guiada: unas páginas para recorrer Luma, disponible al pie de la página de inicio."],
    en: ["🧭 Guided tour: a few pages around Luma, at the bottom of the home page whenever you want it."],
  },
  {
    version: "6.22.0",
    fr: ["🔷 TypeScript : un nouveau QCM en quatre niveaux, des types au JavaScript qui tourne dessous, avec des programmes dont il faut prédire l'affichage."],
    es: ["🔷 TypeScript: un nuevo test en cuatro niveles, de los tipos al JavaScript que se ejecuta debajo, con programas cuya salida hay que predecir."],
    en: ["🔷 TypeScript: a new test at four levels, from the types to the JavaScript running underneath, with programs whose output you predict."],
  },
  {
    version: "6.21.0",
    fr: ["🦀 Rust : un nouveau QCM en quatre niveaux, de Débutant à Expert, avec des programmes dont il faut prédire l'affichage."],
    es: ["🦀 Rust: un nuevo test en cuatro niveles, de Principiante a Experto, con programas cuya salida hay que predecir."],
    en: ["🦀 Rust: a new test at four levels, from Beginner to Expert, with programs whose output you predict."],
  },
  {
    version: "6.20.0",
    fr: ["🗄️ SQL : un nouveau QCM, du SELECT aux transactions, avec PostgreSQL, SQLite et MySQL, et les bonnes pratiques."],
    es: ["🗄️ SQL: un nuevo test, del SELECT a las transacciones, con PostgreSQL, SQLite y MySQL, y las buenas prácticas."],
    en: ["🗄️ SQL: a new test, from SELECT to transactions, with PostgreSQL, SQLite and MySQL, and good practice."],
  },
  {
    version: "6.19.0",
    fr: [
      "Luma s'ouvre à la famille et aux amis, sur invitation.",
      "Page Compte : télécharger vos données, ou supprimer votre compte.",
      "💬 Envoyer un avis, en bas de la page d'accueil.",
    ],
    es: [
      "Luma se abre a la familia y los amigos, por invitación.",
      "Página Cuenta: descargar tus datos, o eliminar tu cuenta.",
      "💬 Enviar una opinión, al pie de la página de inicio.",
    ],
    en: [
      "Luma opens to family and friends, by invitation.",
      "Account page: download your data, or delete your account.",
      "💬 Send feedback, at the bottom of the home page.",
    ],
  },
  {
    version: "6.18.0",
    fr: ["🗂️ Mes tests : chaque test passé, avec ses corrections, sur la page Mes progrès de chaque matière. Refaire ce test redonne les mêmes questions."],
    es: ["🗂️ Mis tests: cada test hecho, con sus correcciones, en la página Mi progreso de cada materia. Repetir este test da las mismas preguntas."],
    en: ["🗂️ My tests: every test taken, with its corrections, on each subject's progress page. Take this test again gives the same questions."],
  },
  {
    version: "6.17.2",
    fr: ["Vocabulaire : apprendre dans tout le livre apporte toujours de nouveaux mots, dans l'ordre du livre."],
    es: ["Vocabulario: aprender en todo el libro siempre trae palabras nuevas, en el orden del libro."],
    en: ["Vocabulary: learning from the whole book always brings new words, in the book's order."],
  },
  {
    version: "6.17.0",
    fr: ["Chimie physique : la thermodynamique statistique (Focus 13). Grilles logiques et réglages des tests plus compacts, sans sauts de page."],
    es: ["Química física: la termodinámica estadística (Focus 13). Rejillas lógicas y ajustes de los tests más compactos, sin saltos de página."],
    en: ["Physical chemistry: statistical thermodynamics (Focus 13). Logic grids and test settings more compact, without page jumps."],
  },
];

const SEEN_KEY = "luma-news-seen";

const linesOf = (n: News): string[] => (currentLang() === "es" ? n.es : currentLang() === "en" ? n.en : n.fr);

/** The release news not seen yet on this device, once: null when there is none. */
export function newsBanner(): HTMLElement | null {
  let seen: string | null = null;
  try {
    seen = localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
  const latest = NEWS[0];
  if (!latest || latest.version !== APP_VERSION || seen === latest.version) return null;
  // A first visit: nothing is "new" yet; the news start with the next release.
  if (seen === null) {
    try {
      localStorage.setItem(SEEN_KEY, latest.version);
    } catch {
      // nothing kept
    }
    return null;
  }
  const box = el("aside", "news-banner");
  box.setAttribute("role", "status");
  const list = el("ul");
  for (const line of linesOf(latest)) list.append(el("li", undefined, line));
  box.append(
    el("strong", "news-title", `✨ ${at("newsBanner", { version: latest.version })}`),
    list,
    button("ghost small", at("newsClose"), () => {
      try {
        localStorage.setItem(SEEN_KEY, latest.version);
      } catch {
        // shown again next time
      }
      box.remove();
    }),
  );
  return box;
}

/** The foot of the home page: version and news, feedback, privacy. */
export function appFooter(page: string): HTMLElement {
  const foot = el("footer", "app-footer");
  const line = el("div", "app-footer-line");
  const version = el("span", "app-version", at("version", { version: APP_VERSION }));
  const newsPanel = el("div", "news-panel");
  newsPanel.hidden = true;
  const toggleNews = button("link", at("whatsNew"), () => {
    if (newsPanel.childElementCount === 0) {
      for (const n of NEWS) {
        newsPanel.append(el("h3", "news-version", n.version));
        const list = el("ul");
        for (const l of linesOf(n)) list.append(el("li", undefined, l));
        newsPanel.append(list);
      }
    }
    newsPanel.hidden = !newsPanel.hidden;
  });
  const privacy = el("a", "privacy-link", at("privacyLink"));
  privacy.href = "#privacy";

  const form = el("form", "feedback-form");
  form.hidden = true;
  const text = el("textarea", "feedback-text");
  text.maxLength = 2000;
  text.rows = 4;
  text.placeholder = at("feedbackPlaceholder");
  text.setAttribute("aria-label", at("feedbackOpen"));
  const send = el("button", "primary small", at("feedbackSend"));
  send.type = "submit";
  const said = el("p", "feedback-status");
  said.setAttribute("role", "status");
  form.append(text, send);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!text.value.trim()) return;
    send.disabled = true;
    sendFeedback(text.value.trim(), page)
      .then(() => {
        form.hidden = true;
        text.value = "";
        said.textContent = at("feedbackThanks");
      })
      .catch(() => (said.textContent = at("feedbackFailed")))
      .finally(() => (send.disabled = false));
  });
  const open = button("ghost small feedback-open", at("feedbackOpen"), () => {
    form.hidden = !form.hidden;
    said.textContent = "";
    if (!form.hidden) text.focus();
  });
  line.append(version, el("span", "app-footer-dot", "·"), toggleNews, el("span", "app-footer-dot", "·"), privacy);
  // The guided tour, opened again: on the home page, where the tour says it is.
  if (page === "home") line.append(el("span", "app-footer-dot", "·"), tourLink());
  foot.append(open, form, said, line, newsPanel);
  return foot;
}

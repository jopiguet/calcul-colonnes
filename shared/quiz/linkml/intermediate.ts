/**
 * LinkML, Intermédiaire: prefixes and imports, inheritance and slot_usage, enum meanings, patterns and cardinality, inlining and plugins, SQL and diagrams, mappings, and the linter.
 * Code between backticks is the same in the three languages.
 */
import type { LinuxQuestion as LinkmlQuestion } from "../linux/types";

const schemaWork: LinkmlQuestion[] = [
  {
    id: "lm-schema-05",
    q: ["What does `default_range: string` do in a schema?", "Que fait `default_range: string` dans un schéma ?", "¿Qué hace `default_range: string` en un esquema?"],
    a: ["It gives the range `string` to every slot that declares no range", "Il donne le range `string` à tout slot qui n'en déclare pas", "Da el range `string` a todo slot que no declara uno"],
    w: [["It makes every slot required", "Il rend tous les slots obligatoires", "Hace obligatorios todos los slots"], ["It converts all data to text before validation", "Il convertit toutes les données en texte avant la validation", "Convierte todos los datos en texto antes de validar"], ["It limits strings to a default length", "Il limite les chaînes à une longueur par défaut", "Limita las cadenas a una longitud por defecto"]],
    e: [
      "Without a default range, a slot with no `range` has none, and generators must guess. Setting `string` makes simple text slots short to write.",
      "Sans range par défaut, un slot sans `range` n'en a aucun, et les générateurs doivent deviner. Fixer `string` rend les slots de texte simples courts à écrire.",
      "Sin range por defecto, un slot sin `range` no tiene ninguno, y los generadores deben adivinar. Fijar `string` hace que los slots de texto simples sean cortos de escribir.",
    ],
  },
  {
    id: "lm-schema-06",
    q: ["What is `tree_root: true` for?", "À quoi sert `tree_root: true` ?", "¿Para qué sirve `tree_root: true`?"],
    a: ["It marks the class of the top-level object of a data file, the container", "Il marque la classe de l'objet de plus haut niveau d'un fichier de données, le conteneur", "Marca la clase del objeto de nivel superior de un archivo de datos, el contenedor"],
    w: [["It makes a class abstract", "Il rend une classe abstraite", "Hace abstracta una clase"], ["It marks the root of the inheritance tree, whose slots every class gets", "Il marque la racine de l'arbre d'héritage, dont toutes les classes reçoivent les slots", "Marca la raíz del árbol de herencia, cuyos slots reciben todas las clases"], ["It sets the default prefix", "Il fixe le préfixe par défaut", "Fija el prefijo por defecto"]],
    e: [
      "A data file usually holds one container object with the lists, such as a collection of samples and researchers. Only one class may carry `tree_root`; generators and validators use it as the default target.",
      "Un fichier de données contient en général un objet conteneur avec les listes, comme une collection d'échantillons et de chercheurs. Une seule classe peut porter `tree_root` ; générateurs et validateurs s'en servent comme cible par défaut.",
      "Un archivo de datos suele contener un objeto contenedor con las listas, como una colección de muestras e investigadores. Solo una clase puede llevar `tree_root`; generadores y validadores la usan como objetivo por defecto.",
    ],
  },
  {
    id: "lm-schema-07",
    q: ["With `default_prefix: labs`, what does the class `Sample` get without a `class_uri`?", "Avec `default_prefix: labs`, que reçoit la classe `Sample` sans `class_uri` ?", "Con `default_prefix: labs`, ¿qué recibe la clase `Sample` sin `class_uri`?"],
    a: ["The URI `labs:Sample`, built from the default prefix and its name", "L'URI `labs:Sample`, construite à partir du préfixe par défaut et de son nom", "La URI `labs:Sample`, construida a partir del prefijo por defecto y su nombre"],
    w: [["No URI at all", "Aucune URI", "Ninguna URI"], ["The URI `linkml:Sample`", "L'URI `linkml:Sample`", "La URI `linkml:Sample`"], ["The URI of the data file", "L'URI du fichier de données", "La URI del archivo de datos"]],
    e: [
      "Every element has a URI. `class_uri` or `slot_uri` reuse an existing term; otherwise the schema's own namespace, given by `default_prefix`, is used.",
      "Chaque élément a une URI. `class_uri` ou `slot_uri` réutilisent un terme existant ; sinon l'espace de noms du schéma, donné par `default_prefix`, est utilisé.",
      "Cada elemento tiene una URI. `class_uri` o `slot_uri` reutilizan un término existente; si no, se usa el espacio de nombres del esquema, dado por `default_prefix`.",
    ],
  },
  {
    id: "lm-schema-08",
    q: ["What does the single command `linkml` offer next to `gen-pydantic` and `linkml-validate`?", "Qu'offre la commande unique `linkml` à côté de `gen-pydantic` et `linkml-validate` ?", "¿Qué ofrece el comando único `linkml` junto a `gen-pydantic` y `linkml-validate`?"],
    a: ["The same tools as subcommands, such as `linkml generate pydantic` and `linkml validate`", "Les mêmes outils en sous-commandes, comme `linkml generate pydantic` et `linkml validate`", "Las mismas herramientas como subcomandos, como `linkml generate pydantic` y `linkml validate`"],
    w: [["A graphical interface, opened with `linkml ui` and `linkml serve`", "Une interface graphique, ouverte par `linkml ui` et `linkml serve`", "Una interfaz gráfica, abierta con `linkml ui` y `linkml serve`"], ["Validation on a remote server, with `linkml upload` and `linkml check`", "Une validation sur un serveur distant, avec `linkml upload` et `linkml check`", "Una validación en un servidor remoto, con `linkml upload` y `linkml check`"], ["Support for older Pythons, with `linkml py2` and `linkml legacy`", "La prise en charge d'anciens Python, avec `linkml py2` et `linkml legacy`", "El soporte de Pythons antiguos, con `linkml py2` y `linkml legacy`"]],
    e: [
      "`linkml` groups `generate`, `validate`, `lint` and `config`. The older entry points such as `gen-json-schema` remain, and many tutorials still use them.",
      "`linkml` regroupe `generate`, `validate`, `lint` et `config`. Les anciens points d'entrée comme `gen-json-schema` restent, et beaucoup de tutoriels les utilisent encore.",
      "`linkml` agrupa `generate`, `validate`, `lint` y `config`. Los antiguos puntos de entrada como `gen-json-schema` siguen ahí, y muchos tutoriales aún los usan.",
    ],
  },
];

const classesWork: LinkmlQuestion[] = [
  {
    id: "lm-classes-05",
    q: ["What is a mixin in LinkML?", "Qu'est-ce qu'un mixin dans LinkML ?", "¿Qué es un mixin en LinkML?"],
    a: ["A class marked `mixin: true` whose slots other classes add through `mixins`, outside the `is_a` tree", "Une classe marquée `mixin: true` dont d'autres classes ajoutent les slots par `mixins`, hors de l'arbre `is_a`", "Una clase marcada `mixin: true` cuyos slots añaden otras clases con `mixins`, fuera del árbol `is_a`"],
    w: [["A class that merges two schemas", "Une classe qui fusionne deux schémas", "Una clase que fusiona dos esquemas"], ["A slot that holds several types", "Un slot qui contient plusieurs types", "Un slot que contiene varios tipos"], ["A class generated automatically from data", "Une classe générée automatiquement à partir des données", "Una clase generada automáticamente a partir de los datos"]],
    e: [
      "A mixin such as `HasAliases` brings its slots to classes that are otherwise unrelated: instruments, reagents, people. It keeps the inheritance tree simple.",
      "Un mixin comme `HasAliases` apporte ses slots à des classes sans autre lien : instruments, réactifs, personnes. Il garde l'arbre d'héritage simple.",
      "Un mixin como `HasAliases` aporta sus slots a clases sin otra relación: instrumentos, reactivos, personas. Mantiene sencillo el árbol de herencia.",
    ],
  },
  {
    id: "lm-classes-06",
    q: ["What does `abstract: true` mean on a class?", "Que signifie `abstract: true` sur une classe ?", "¿Qué significa `abstract: true` en una clase?"],
    a: ["The class is never instantiated directly in data; only its subclasses are", "La classe n'est jamais instanciée directement dans les données ; seules ses sous-classes le sont", "La clase nunca se instancia directamente en los datos; solo sus subclases"],
    w: [["The class has no slots", "La classe n'a pas de slots", "La clase no tiene slots"], ["The class is hidden from every tool", "La classe est cachée à tous les outils", "La clase se oculta a todas las herramientas"], ["The class is optional in data", "La classe est facultative dans les données", "La clase es opcional en los datos"]],
    e: [
      "An abstract `NamedThing` gathers shared slots; data contains instruments or people, never a bare `NamedThing`. Some generators skip abstract classes.",
      "Un `NamedThing` abstrait regroupe les slots partagés ; les données contiennent des instruments ou des personnes, jamais un `NamedThing` tout court. Certains générateurs ignorent les classes abstraites.",
      "Un `NamedThing` abstracto reúne los slots compartidos; los datos contienen instrumentos o personas, nunca un `NamedThing` a secas. Algunos generadores omiten las clases abstractas.",
    ],
  },
  {
    id: "lm-classes-07",
    q: ["What does `slot_usage` do?", "Que fait `slot_usage` ?", "¿Qué hace `slot_usage`?"],
    a: ["It refines a slot within one class (range, pattern, required, description) without changing it elsewhere", "Il affine un slot dans une classe (range, motif, obligation, description) sans le changer ailleurs", "Refina un slot dentro de una clase (range, patrón, obligatoriedad, descripción) sin cambiarlo en otra parte"],
    w: [["It lists the slots a class uses", "Il liste les slots qu'une classe utilise", "Enumera los slots que usa una clase"], ["It renames a slot in one class", "Il renomme un slot dans une classe", "Renombra un slot en una clase"], ["It counts how often a slot is used in data", "Il compte combien de fois un slot est utilisé dans les données", "Cuenta cuántas veces se usa un slot en los datos"]],
    e: [
      "The slot keeps its global definition; in that class, the refinement adds constraints or a better description. The class's induced slot combines both.",
      "Le slot garde sa définition globale ; dans cette classe, l'affinement ajoute des contraintes ou une meilleure description. Le slot induit de la classe combine les deux.",
      "El slot conserva su definición global; en esa clase, el refinamiento añade restricciones o una descripción mejor. El slot inducido de la clase combina ambos.",
    ],
  },
  {
    id: "lm-classes-08",
    q: ["A class needs one parent, `NamedThing`, and aliases shared with unrelated classes. How do you write it?", "Une classe a besoin d'un parent, `NamedThing`, et d'alias partagés avec des classes sans lien. Comment l'écris-tu ?", "Una clase necesita un padre, `NamedThing`, y alias compartidos con clases sin relación. ¿Cómo lo escribes?"],
    a: ["`is_a: NamedThing` and `mixins: [HasAliases]`", "`is_a: NamedThing` et `mixins: [HasAliases]`", "`is_a: NamedThing` y `mixins: [HasAliases]`"],
    w: [["`is_a: [NamedThing, HasAliases]`", "`is_a: [NamedThing, HasAliases]`", "`is_a: [NamedThing, HasAliases]`"], ["`mixins: [NamedThing]` and `is_a: HasAliases`", "`mixins: [NamedThing]` et `is_a: HasAliases`", "`mixins: [NamedThing]` e `is_a: HasAliases`"], ["`slot_usage: [NamedThing, HasAliases]`", "`slot_usage: [NamedThing, HasAliases]`", "`slot_usage: [NamedThing, HasAliases]`"]],
    e: [
      "`is_a` takes exactly one parent, the main line of the tree; capabilities shared across the tree come as mixins. `slot_usage` refines slots, it does not inherit.",
      "`is_a` prend exactement un parent, la ligne principale de l'arbre ; les capacités partagées à travers l'arbre viennent en mixins. `slot_usage` affine des slots, il n'hérite pas.",
      "`is_a` toma exactamente un padre, la línea principal del árbol; las capacidades compartidas a través del árbol vienen como mixins. `slot_usage` refina slots, no hereda.",
    ],
  },
];

const typesWork: LinkmlQuestion[] = [
  {
    id: "lm-types-05",
    q: ["What does `meaning` on a permissible value do?", "Que fait `meaning` sur une valeur permise ?", "¿Qué hace `meaning` en un valor permitido?"],
    a: ["It ties the value to an ontology term by a CURIE, without changing validation", "Elle relie la valeur à un terme d'ontologie par un CURIE, sans changer la validation", "Vincula el valor a un término de ontología mediante un CURIE, sin cambiar la validación"],
    w: [["It sets the text shown instead of the value", "Elle fixe le texte affiché à la place de la valeur", "Fija el texto que se muestra en lugar del valor"], ["It makes the value required", "Elle rend la valeur obligatoire", "Hace obligatorio el valor"], ["It renames the value in the data", "Elle renomme la valeur dans les données", "Renombra el valor en los datos"]],
    e: [
      "`ALIVE` with `meaning: PATO:0001421` stays `ALIVE` in the data, but RDF, documentation and mapping tools know which concept it is, and can match it with another schema's value.",
      "`ALIVE` avec `meaning: PATO:0001421` reste `ALIVE` dans les données, mais le RDF, la documentation et les outils de correspondance savent de quel concept il s'agit, et peuvent le faire correspondre à la valeur d'un autre schéma.",
      "`ALIVE` con `meaning: PATO:0001421` sigue siendo `ALIVE` en los datos, pero el RDF, la documentación y las herramientas de correspondencia saben qué concepto es, y pueden hacerlo corresponder con el valor de otro esquema.",
    ],
  },
  {
    id: "lm-types-06",
    q: ["A type `OrcidId` has `typeof: string` and a `pattern`. What does `typeof` say?", "Un type `OrcidId` a `typeof: string` et un `pattern`. Que dit `typeof` ?", "Un tipo `OrcidId` tiene `typeof: string` y un `pattern`. ¿Qué dice `typeof`?"],
    a: ["The type it extends: its values are strings, further restricted by the pattern", "Le type qu'il étend : ses valeurs sont des chaînes, restreintes en plus par le motif", "El tipo que extiende: sus valores son cadenas, restringidas además por el patrón"],
    w: [["The Python class that implements it", "La classe Python qui l'implémente", "La clase Python que lo implementa"], ["The slot that uses it", "Le slot qui l'utilise", "El slot que lo usa"], ["The language of its documentation", "La langue de sa documentation", "El idioma de su documentación"]],
    e: [
      "Your own types narrow built-in ones and are reused like them: every slot with `range: OrcidId` gets the pattern, and every generator renders it in its own way.",
      "Tes propres types restreignent les types intégrés et se réutilisent comme eux : chaque slot avec `range: OrcidId` reçoit le motif, et chaque générateur le rend à sa façon.",
      "Tus propios tipos restringen los integrados y se reutilizan como ellos: cada slot con `range: OrcidId` recibe el patrón, y cada generador lo representa a su manera.",
    ],
  },
  {
    id: "lm-types-07",
    q: ["What is the difference between `uri` and `uriorcurie`?", "Quelle est la différence entre `uri` et `uriorcurie` ?", "¿Qué diferencia hay entre `uri` y `uriorcurie`?"],
    a: ["`uri` expects a full URI; `uriorcurie` also accepts a CURIE such as `ORCID:0000-0002-1825-0097`", "`uri` attend une URI complète ; `uriorcurie` accepte aussi un CURIE comme `ORCID:0000-0002-1825-0097`", "`uri` espera una URI completa; `uriorcurie` acepta también un CURIE como `ORCID:0000-0002-1825-0097`"],
    w: [["None: they are two names for one type, and `ORCID:0000-0002-1825-0097` is rejected by both", "Aucune : ce sont deux noms d'un même type, et `ORCID:0000-0002-1825-0097` est refusé par les deux", "Ninguna: son dos nombres de un mismo tipo, y los dos rechazan `ORCID:0000-0002-1825-0097`"], ["`uriorcurie` accepts only CURIEs, such as `ORCID:0000-0002-1825-0097`", "`uriorcurie` n'accepte que des CURIE, comme `ORCID:0000-0002-1825-0097`", "`uriorcurie` solo acepta CURIE, como `ORCID:0000-0002-1825-0097`"], ["`uri` is for local files; a CURIE such as `ORCID:0000-0002-1825-0097` needs `string`", "`uri` est pour les fichiers locaux ; un CURIE comme `ORCID:0000-0002-1825-0097` demande `string`", "`uri` es para archivos locales; un CURIE como `ORCID:0000-0002-1825-0097` necesita `string`"]],
    e: [
      "Identifiers are often written as CURIEs in data and expanded to URIs with the schema's prefixes. `uriorcurie` is the usual range for them.",
      "Les identifiants s'écrivent souvent en CURIE dans les données et s'étendent en URI avec les préfixes du schéma. `uriorcurie` est leur range habituel.",
      "Los identificadores se escriben a menudo como CURIE en los datos y se expanden a URI con los prefijos del esquema. `uriorcurie` es su range habitual.",
    ],
  },
  {
    id: "lm-types-08",
    q: ["Why keep the permissible values of an enum stable once data exists?", "Pourquoi garder stables les valeurs permises d'un enum une fois que des données existent ?", "¿Por qué mantener estables los valores permitidos de un enum una vez que hay datos?"],
    a: ["Renaming a value breaks existing data, which then fails validation", "Renommer une valeur casse les données existantes, qui échouent alors à la validation", "Renombrar un valor rompe los datos existentes, que entonces fallan la validación"],
    w: [["Generators cache the values for a year", "Les générateurs gardent les valeurs en cache pendant un an", "Los generadores guardan los valores en caché durante un año"], ["An enum may hold only ten values", "Un enum ne peut contenir que dix valeurs", "Un enum solo puede contener diez valores"], ["A renamed value loses its `meaning` for good", "Une valeur renommée perd sa `meaning` pour toujours", "Un valor renombrado pierde su `meaning` para siempre"]],
    e: [
      "Data stores the value itself, such as `FROZEN`. A new name is a breaking change: add the new value, deprecate the old one, and migrate the data before removing it.",
      "Les données stockent la valeur elle-même, comme `FROZEN`. Un nouveau nom est un changement cassant : ajoute la nouvelle valeur, déprécie l'ancienne, et migre les données avant de la retirer.",
      "Los datos guardan el propio valor, como `FROZEN`. Un nombre nuevo es un cambio que rompe: añade el valor nuevo, marca el antiguo como obsoleto y migra los datos antes de quitarlo.",
    ],
  },
];

const constraintsWork: LinkmlQuestion[] = [
  {
    id: "lm-constraints-05",
    q: ["What is the difference between `identifier` and `key`?", "Quelle est la différence entre `identifier` et `key` ?", "¿Qué diferencia hay entre `identifier` y `key`?"],
    a: ["An identifier is unique across all data and allows references; a key is unique only within its list and allows the dictionary form", "Un identifiant est unique dans toutes les données et permet les références ; une clé n'est unique que dans sa liste et permet la forme dictionnaire", "Un identificador es único en todos los datos y permite referencias; una clave solo es única en su lista y permite la forma de diccionario"],
    w: [["None: two names for the same thing", "Aucune : deux noms pour la même chose", "Ninguna: dos nombres para lo mismo"], ["A key is optional, an identifier required", "Une clé est facultative, un identifiant obligatoire", "Una clave es opcional, un identificador obligatorio"], ["An identifier only works for strings, a key for numbers", "Un identifiant ne marche que pour les chaînes, une clé pour les nombres", "Un identificador solo sirve para cadenas, una clave para números"]],
    e: [
      "Both are required and unique, at different scopes. A class has at most one of the two.",
      "Les deux sont obligatoires et uniques, à des portées différentes. Une classe a au plus l'un des deux.",
      "Los dos son obligatorios y únicos, con alcances distintos. Una clase tiene como máximo uno de los dos.",
    ],
  },
  {
    id: "lm-constraints-06",
    q: ["What do `unique_keys` declare on a class?", "Que déclarent les `unique_keys` sur une classe ?", "¿Qué declaran las `unique_keys` en una clase?"],
    a: ["A combination of slots that must be unique together", "Une combinaison de slots qui doit être unique ensemble", "Una combinación de slots que debe ser única en conjunto"],
    w: [["Several identifiers for the class", "Plusieurs identifiants pour la classe", "Varios identificadores para la clase"], ["Slots that must each be unique on their own", "Des slots qui doivent chacun être uniques séparément", "Slots que deben ser únicos cada uno por separado"], ["The keys of a dictionary in the data", "Les clés d'un dictionnaire dans les données", "Las claves de un diccionario en los datos"]],
    e: [
      "With `unique_key_slots` listing `plate` and `well`, two aliquots may share a plate or a well, never both: the pair is a compound key.",
      "Avec des `unique_key_slots` qui listent `plate` et `well`, deux aliquotes peuvent partager une plaque ou un puits, jamais les deux : la paire est une clé composée.",
      "Con `unique_key_slots` que enumeran `plate` y `well`, dos alícuotas pueden compartir una placa o un pocillo, nunca las dos cosas: el par es una clave compuesta.",
    ],
  },
  {
    id: "lm-constraints-07",
    q: ["What does `ifabsent: int(0)` do on a slot?", "Que fait `ifabsent: int(0)` sur un slot ?", "¿Qué hace `ifabsent: int(0)` en un slot?"],
    a: ["It gives the default 0 when no value is given", "Il donne la valeur par défaut 0 quand aucune valeur n'est donnée", "Da el valor por defecto 0 cuando no se da ninguno"],
    w: [["It forbids the value 0", "Il interdit la valeur 0", "Prohíbe el valor 0"], ["It replaces 0 by an absent value", "Il remplace 0 par une valeur absente", "Sustituye 0 por un valor ausente"], ["It makes the slot an integer", "Il fait du slot un entier", "Convierte el slot en entero"]],
    e: [
      "`ifabsent` sets defaults in a small syntax: `string(pending)`, `int(0)`, `True`, `date(\"2026-01-01\")`. Generated classes use it as the field's default.",
      "`ifabsent` fixe des valeurs par défaut dans une petite syntaxe : `string(pending)`, `int(0)`, `True`, `date(\"2026-01-01\")`. Les classes générées s'en servent comme valeur par défaut du champ.",
      "`ifabsent` fija valores por defecto con una pequeña sintaxis: `string(pending)`, `int(0)`, `True`, `date(\"2026-01-01\")`. Las clases generadas lo usan como valor por defecto del campo.",
    ],
  },
  {
    id: "lm-constraints-08",
    q: ["On a multivalued slot, what do `minimum_cardinality: 1` and `maximum_cardinality: 3` set?", "Sur un slot multivalué, que fixent `minimum_cardinality: 1` et `maximum_cardinality: 3` ?", "En un slot multivaluado, ¿qué fijan `minimum_cardinality: 1` y `maximum_cardinality: 3`?"],
    a: ["The list holds from 1 to 3 items", "La liste contient de 1 à 3 éléments", "La lista contiene de 1 a 3 elementos"],
    w: [["Each value lies between 1 and 3", "Chaque valeur est comprise entre 1 et 3", "Cada valor está entre 1 y 3"], ["Each value has 1 to 3 characters", "Chaque valeur a de 1 à 3 caractères", "Cada valor tiene de 1 a 3 caracteres"], ["1 to 3 classes may use the slot", "De 1 à 3 classes peuvent utiliser le slot", "De 1 a 3 clases pueden usar el slot"]],
    e: [
      "Cardinalities bound the length of a list, inclusively; `exact_cardinality` fixes it. Bounds on the values themselves are `minimum_value` and `maximum_value`.",
      "Les cardinalités bornent la longueur d'une liste, bornes incluses ; `exact_cardinality` la fixe. Les bornes des valeurs elles-mêmes sont `minimum_value` et `maximum_value`.",
      "Las cardinalidades limitan la longitud de una lista, límites incluidos; `exact_cardinality` la fija. Los límites de los propios valores son `minimum_value` y `maximum_value`.",
    ],
  },
];

const dataWork: LinkmlQuestion[] = [
  {
    id: "lm-data-05",
    q: ["A slot's range is `Address`, a class without an identifier. How does the data hold it?", "Le range d'un slot est `Address`, une classe sans identifiant. Comment les données la contiennent-elles ?", "El range de un slot es `Address`, una clase sin identificador. ¿Cómo la contienen los datos?"],
    a: ["Always nested, as an object inside the parent", "Toujours imbriquée, comme objet dans le parent", "Siempre anidada, como objeto dentro del padre"],
    w: [["As a reference to an address elsewhere", "Comme référence à une adresse ailleurs", "Como referencia a una dirección en otra parte"], ["As a string the validator splits", "Comme chaîne que le validateur découpe", "Como cadena que el validador divide"], ["It cannot: such a range is invalid", "Impossible : un tel range est invalide", "No puede: un range así no es válido"]],
    e: [
      "Without an identifier there is nothing to refer to, so the object must be written where it is used.",
      "Sans identifiant, il n'y a rien à quoi renvoyer, donc l'objet doit être écrit là où il sert.",
      "Sin identificador no hay nada a lo que remitir, así que el objeto debe escribirse donde se usa.",
    ],
  },
  {
    id: "lm-data-06",
    q: ["A multivalued, inlined slot holds objects with an `id`. What does `inlined_as_list: true` change?", "Un slot multivalué et imbriqué contient des objets avec un `id`. Que change `inlined_as_list: true` ?", "Un slot multivaluado y anidado contiene objetos con un `id`. ¿Qué cambia `inlined_as_list: true`?"],
    a: ["The objects are written as a list, each with its `id`, instead of a dictionary keyed by it", "Les objets sont écrits en liste, chacun avec son `id`, au lieu d'un dictionnaire indexé par lui", "Los objetos se escriben como lista, cada uno con su `id`, en lugar de un diccionario indexado por él"],
    w: [["The objects become references", "Les objets deviennent des références", "Los objetos se convierten en referencias"], ["Only the first object is kept", "Seul le premier objet est gardé", "Solo se conserva el primer objeto"], ["The list is sorted by identifier", "La liste est triée par identifiant", "La lista se ordena por identificador"]],
    e: [
      "Both forms carry the same data. Lists suit JSON arrays and most programs; dictionaries make each object easy to find by its key.",
      "Les deux formes portent les mêmes données. Les listes conviennent aux tableaux JSON et à la plupart des programmes ; les dictionnaires rendent chaque objet facile à trouver par sa clé.",
      "Las dos formas llevan los mismos datos. Las listas encajan con los arrays JSON y la mayoría de programas; los diccionarios facilitan encontrar cada objeto por su clave.",
    ],
  },
  {
    id: "lm-data-07",
    q: ["In a validation configuration, what does `closed: true` on the JSON Schema plugin do?", "Dans une configuration de validation, que fait `closed: true` sur le plugin JSON Schema ?", "En una configuración de validación, ¿qué hace `closed: true` en el plugin JSON Schema?"],
    a: ["It rejects fields the schema does not declare", "Il refuse les champs que le schéma ne déclare pas", "Rechaza los campos que el esquema no declara"],
    w: [["It refuses enums without a `meaning`", "Il refuse les enums sans `meaning`", "Rechaza los enums sin `meaning`"], ["It closes the data file after reading", "Il ferme le fichier de données après lecture", "Cierra el archivo de datos tras leerlo"], ["It stops at the first error", "Il s'arrête à la première erreur", "Se detiene en el primer error"]],
    e: [
      "An unknown field is often a typo, such as `volum_ml`. Refusing it catches the mistake instead of silently dropping the value.",
      "Un champ inconnu est souvent une faute de frappe, comme `volum_ml`. Le refuser attrape l'erreur au lieu de perdre la valeur en silence.",
      "Un campo desconocido suele ser una errata, como `volum_ml`. Rechazarlo atrapa el error en lugar de perder el valor en silencio.",
    ],
  },
  {
    id: "lm-data-08",
    q: ["A TSV file holds one sample per row. What must `linkml-validate` be told?", "Un fichier TSV contient un échantillon par ligne. Que faut-il indiquer à `linkml-validate` ?", "Un archivo TSV contiene una muestra por fila. ¿Qué hay que indicar a `linkml-validate`?"],
    a: ["The class of each row, with `--target-class Sample`", "La classe de chaque ligne, avec `--target-class Sample`", "La clase de cada fila, con `--target-class Sample`"],
    w: [["Nothing: rows are always matched to the tree root", "Rien : les lignes sont toujours associées à la racine", "Nada: las filas siempre se asocian a la raíz"], ["The column separator, with `--tsv-tab`", "Le séparateur de colonnes, avec `--tsv-tab`", "El separador de columnas, con `--tsv-tab`"], ["The number of rows, with `--rows`", "Le nombre de lignes, avec `--rows`", "El número de filas, con `--rows`"]],
    e: [
      "A table has no container object, so the validator must know which class each row is. A YAML file under the `tree_root` class needs no such option.",
      "Un tableau n'a pas d'objet conteneur, donc le validateur doit savoir quelle classe est chaque ligne. Un fichier YAML sous la classe `tree_root` n'a pas besoin de cette option.",
      "Una tabla no tiene objeto contenedor, así que el validador debe saber qué clase es cada fila. Un archivo YAML bajo la clase `tree_root` no necesita esa opción.",
    ],
  },
];

const generatorsWork: LinkmlQuestion[] = [
  {
    id: "lm-generators-05",
    q: ["What does `gen-sqltables` write?", "Qu'écrit `gen-sqltables` ?", "¿Qué escribe `gen-sqltables`?"],
    a: ["`CREATE TABLE` statements: a table per class, a column per single-valued slot, foreign keys for references", "Des instructions `CREATE TABLE` : une table par classe, une colonne par slot à valeur unique, des clés étrangères pour les références", "Sentencias `CREATE TABLE`: una tabla por clase, una columna por slot de valor único, claves foráneas para las referencias"],
    w: [["A database already filled with the data", "Une base déjà remplie avec les données", "Una base ya llena con los datos"], ["SQL queries that validate data", "Des requêtes SQL qui valident les données", "Consultas SQL que validan los datos"], ["One table holding the whole schema as text", "Une table contenant tout le schéma en texte", "Una tabla que contiene todo el esquema como texto"]],
    e: [
      "It is a sound first draft of a relational schema, which you then adjust for indexes and performance.",
      "C'est une bonne première ébauche de schéma relationnel, qu'on ajuste ensuite pour les index et les performances.",
      "Es un buen primer borrador de esquema relacional, que luego se ajusta para índices y rendimiento.",
    ],
  },
  {
    id: "lm-generators-06",
    q: ["A slot has `minimum_value: 0`. What does the generated JSON Schema contain for it?", "Un slot a `minimum_value: 0`. Que contient pour lui le JSON Schema généré ?", "Un slot tiene `minimum_value: 0`. ¿Qué contiene para él el JSON Schema generado?"],
    a: ["A `minimum` of 0 on that property", "Un `minimum` de 0 sur cette propriété", "Un `minimum` de 0 en esa propiedad"],
    w: [["Nothing: bounds are checked only in Python", "Rien : les bornes ne sont vérifiées qu'en Python", "Nada: los límites solo se comprueban en Python"], ["A comment for human readers", "Un commentaire pour les lecteurs humains", "Un comentario para lectores humanos"], ["A default value of 0", "Une valeur par défaut de 0", "Un valor por defecto de 0"]],
    e: [
      "Each generator translates the constraint into its own language, so the bound written once in the schema is enforced by JSON validators, Pydantic and the rest.",
      "Chaque générateur traduit la contrainte dans son propre langage, si bien que la borne écrite une fois dans le schéma est appliquée par les validateurs JSON, Pydantic et les autres.",
      "Cada generador traduce la restricción a su propio lenguaje, así que el límite escrito una vez en el esquema lo aplican los validadores JSON, Pydantic y los demás.",
    ],
  },
  {
    id: "lm-generators-07",
    q: ["Which generator draws the classes and their relations as a Mermaid diagram?", "Quel générateur dessine les classes et leurs relations en diagramme Mermaid ?", "¿Qué generador dibuja las clases y sus relaciones como diagrama Mermaid?"],
    a: ["`gen-erdiagram`", "`gen-erdiagram`", "`gen-erdiagram`"],
    w: [["`gen-owl`", "`gen-owl`", "`gen-owl`"], ["`gen-sqltables`", "`gen-sqltables`", "`gen-sqltables`"], ["`gen-jsonld-context`", "`gen-jsonld-context`", "`gen-jsonld-context`"]],
    e: [
      "GitHub and many wikis render Mermaid directly, which makes the diagram handy in design reviews. `gen-plantuml` does the same in PlantUML.",
      "GitHub et beaucoup de wikis affichent Mermaid directement, ce qui rend le diagramme pratique en revue de conception. `gen-plantuml` fait de même en PlantUML.",
      "GitHub y muchas wikis muestran Mermaid directamente, lo que hace útil el diagrama en revisiones de diseño. `gen-plantuml` hace lo mismo en PlantUML.",
    ],
  },
  {
    id: "lm-generators-08",
    q: ["How do `gen-python` and `gen-pydantic` differ?", "En quoi `gen-python` et `gen-pydantic` diffèrent-ils ?", "¿En qué se diferencian `gen-python` y `gen-pydantic`?"],
    a: ["`gen-python` writes dataclasses for programs using the LinkML runtime; `gen-pydantic` writes Pydantic models that validate on construction", "`gen-python` écrit des dataclasses pour les programmes qui utilisent le runtime LinkML ; `gen-pydantic` écrit des modèles Pydantic qui valident à la construction", "`gen-python` escribe dataclasses para programas que usan el runtime de LinkML; `gen-pydantic` escribe modelos Pydantic que validan al construirse"],
    w: [["They are two names for the same generator", "Ce sont deux noms du même générateur", "Son dos nombres del mismo generador"], ["`gen-python` writes Python 2 code", "`gen-python` écrit du code Python 2", "`gen-python` escribe código Python 2"], ["`gen-pydantic` writes only type stubs", "`gen-pydantic` n'écrit que des fichiers de types", "`gen-pydantic` solo escribe archivos de tipos"]],
    e: [
      "Pydantic is the common choice for web services and APIs; the dataclasses suit tools built on the LinkML runtime libraries.",
      "Pydantic est le choix courant pour les services web et les API ; les dataclasses conviennent aux outils bâtis sur les bibliothèques du runtime LinkML.",
      "Pydantic es la opción habitual para servicios web y API; las dataclasses encajan con herramientas construidas sobre las bibliotecas del runtime de LinkML.",
    ],
  },
];

const semanticsWork: LinkmlQuestion[] = [
  {
    id: "lm-semantics-05",
    q: ["When is `close_mappings` the right choice rather than `exact_mappings`?", "Quand `close_mappings` est-il le bon choix plutôt que `exact_mappings` ?", "¿Cuándo es `close_mappings` la opción correcta en lugar de `exact_mappings`?"],
    a: ["When the other term is nearly the same and usable in most cases, but not identical", "Quand l'autre terme est presque le même et utilisable dans la plupart des cas, sans être identique", "Cuando el otro término es casi el mismo y utilizable en la mayoría de los casos, pero no idéntico"],
    w: [["When the other term comes from a nearby organization", "Quand l'autre terme vient d'une organisation proche", "Cuando el otro término viene de una organización cercana"], ["When the terms have similar spellings", "Quand les termes ont des orthographes voisines", "Cuando los términos se escriben de forma parecida"], ["Never: close mappings are deprecated", "Jamais : les mappings proches sont dépréciés", "Nunca: los mappings cercanos están obsoletos"]],
    e: [
      "An exact mapping lets tools treat the two terms as interchangeable everywhere. If that would be wrong even in a few cases, the mapping is close.",
      "Un mapping exact autorise les outils à traiter les deux termes comme interchangeables partout. Si c'était faux même dans quelques cas, le mapping est proche.",
      "Un mapping exacto permite a las herramientas tratar los dos términos como intercambiables en todas partes. Si eso fuera falso aunque sea en pocos casos, el mapping es cercano.",
    ],
  },
  {
    id: "lm-semantics-06",
    q: ["What does `slot_uri: schema:name` on the slot `name` do?", "Que fait `slot_uri: schema:name` sur le slot `name` ?", "¿Qué hace `slot_uri: schema:name` en el slot `name`?"],
    a: ["RDF output uses `schema:name` as the property for that slot's values", "La sortie RDF utilise `schema:name` comme propriété pour les valeurs de ce slot", "La salida RDF usa `schema:name` como propiedad para los valores de ese slot"],
    w: [["It renames the slot in the YAML data", "Il renomme le slot dans les données YAML", "Renombra el slot en los datos YAML"], ["It imports a definition of `name` from schema.org", "Il importe une définition de `name` depuis schema.org", "Importa una definición de `name` desde schema.org"], ["It makes the slot required", "Il rend le slot obligatoire", "Hace obligatorio el slot"]],
    e: [
      "The data keeps the key `name`; only its meaning in RDF changes, so the triples use a property that other datasets already understand.",
      "Les données gardent la clé `name` ; seul son sens en RDF change, si bien que les triplets emploient une propriété que d'autres jeux de données comprennent déjà.",
      "Los datos conservan la clave `name`; solo cambia su significado en RDF, así que las tripletas usan una propiedad que otros conjuntos de datos ya entienden.",
    ],
  },
  {
    id: "lm-semantics-07",
    q: ["What does `id_prefixes` on a class list?", "Que liste `id_prefixes` sur une classe ?", "¿Qué enumera `id_prefixes` en una clase?"],
    a: ["The prefixes accepted for its identifiers, in order of preference", "Les préfixes acceptés pour ses identifiants, par ordre de préférence", "Los prefijos aceptados para sus identificadores, por orden de preferencia"],
    w: [["The prefixes the class imports", "Les préfixes que la classe importe", "Los prefijos que importa la clase"], ["The prefixes of its subclasses", "Les préfixes de ses sous-classes", "Los prefijos de sus subclases"], ["The prefixes removed from output", "Les préfixes retirés de la sortie", "Los prefijos eliminados de la salida"]],
    e: [
      "For researchers, `ORCID` might come first. It documents which identifier schemes the data should use and lets tools check or convert them.",
      "Pour des chercheurs, `ORCID` viendrait en premier. Il documente quels schémas d'identifiants les données doivent utiliser et permet aux outils de les vérifier ou les convertir.",
      "Para investigadores, `ORCID` iría primero. Documenta qué esquemas de identificadores deben usar los datos y permite a las herramientas comprobarlos o convertirlos.",
    ],
  },
  {
    id: "lm-semantics-08",
    q: ["Where should the expansion of a prefix such as `CL` come from?", "D'où doit venir l'expansion d'un préfixe comme `CL` ?", "¿De dónde debe venir la expansión de un prefijo como `CL`?"],
    a: ["From the expansion used by the community, as listed in registries such as Bioregistry", "De l'expansion utilisée par la communauté, telle que listée dans des registres comme Bioregistry", "De la expansión que usa la comunidad, tal como figura en registros como Bioregistry"],
    w: [["From any URL that resolves in a browser", "De n'importe quelle URL qui s'ouvre dans un navigateur", "De cualquier URL que se abra en un navegador"], ["From the schema's own namespace", "De l'espace de noms du schéma lui-même", "Del espacio de nombres del propio esquema"], ["It does not matter, as long as it is declared", "Peu importe, du moment qu'elle est déclarée", "Da igual, mientras esté declarada"]],
    e: [
      "A wrong expansion silently creates identifiers nobody else recognizes, so data that looks linked joins nothing.",
      "Une mauvaise expansion crée en silence des identifiants que personne d'autre ne reconnaît, et des données qui semblent liées ne se relient à rien.",
      "Una expansión errónea crea en silencio identificadores que nadie más reconoce, y unos datos que parecen enlazados no se enlazan con nada.",
    ],
  },
];

const practiceWork: LinkmlQuestion[] = [
  {
    id: "lm-practice-05",
    q: ["What does `extends: recommended` in `.linkmllint.yaml` do?", "Que fait `extends: recommended` dans `.linkmllint.yaml` ?", "¿Qué hace `extends: recommended` en `.linkmllint.yaml`?"],
    a: ["It starts from the linter's recommended rule set, which the file then adjusts", "Il part de l'ensemble de règles recommandé du linter, que le fichier ajuste ensuite", "Parte del conjunto de reglas recomendado del linter, que el archivo ajusta después"],
    w: [["It makes every `recommended` slot required", "Il rend obligatoire chaque slot `recommended`", "Hace obligatorio cada slot `recommended`"], ["It imports a recommended schema", "Il importe un schéma recommandé", "Importa un esquema recomendado"], ["It disables all rules but one", "Il désactive toutes les règles sauf une", "Desactiva todas las reglas salvo una"]],
    e: [
      "Under `rules`, each rule can then be raised to `error`, lowered to `warning` or `disabled`. The recommended set covers naming, prefixes, invalid `slot_usage` and descriptions.",
      "Sous `rules`, chaque règle peut alors passer à `error`, descendre à `warning` ou être `disabled`. L'ensemble recommandé couvre noms, préfixes, `slot_usage` invalides et descriptions.",
      "Bajo `rules`, cada regla puede subir a `error`, bajar a `warning` o quedar `disabled`. El conjunto recomendado cubre nombres, prefijos, `slot_usage` inválidos y descripciones.",
    ],
  },
  {
    id: "lm-practice-06",
    q: ["A team has a large TSV file and no schema yet. Which command drafts one?", "Une équipe a un grand fichier TSV et pas encore de schéma. Quelle commande en ébauche un ?", "Un equipo tiene un archivo TSV grande y aún ningún esquema. ¿Qué comando esboza uno?"],
    a: ["`schemauto generalize-tsv`", "`schemauto generalize-tsv`", "`schemauto generalize-tsv`"],
    w: [["`gen-json-schema`", "`gen-json-schema`", "`gen-json-schema`"], ["`linkml-validate`", "`linkml-validate`", "`linkml-validate`"], ["`sheets2linkml`", "`sheets2linkml`", "`sheets2linkml`"]],
    e: [
      "schema-automator infers classes, slots, types and candidate enums from the columns. `sheets2linkml` needs a sheet already written in the schemasheets layout.",
      "schema-automator déduit classes, slots, types et enums candidats à partir des colonnes. `sheets2linkml` demande une feuille déjà écrite au format schemasheets.",
      "schema-automator deduce clases, slots, tipos y enums candidatos a partir de las columnas. `sheets2linkml` necesita una hoja ya escrita con el formato schemasheets.",
    ],
  },
  {
    id: "lm-practice-07",
    q: ["A Python tool needs every class of a schema and its slots. What should it use?", "Un outil Python a besoin de chaque classe d'un schéma et de ses slots. Que doit-il utiliser ?", "Una herramienta Python necesita cada clase de un esquema y sus slots. ¿Qué debe usar?"],
    a: ["`SchemaView` from `linkml_runtime`", "`SchemaView` de `linkml_runtime`", "`SchemaView` de `linkml_runtime`"],
    w: [["`yaml.safe_load` on the schema file", "`yaml.safe_load` sur le fichier de schéma", "`yaml.safe_load` sobre el archivo de esquema"], ["The generated JSON Schema", "Le JSON Schema généré", "El JSON Schema generado"], ["Regular expressions on the YAML text", "Des expressions régulières sur le texte YAML", "Expresiones regulares sobre el texto YAML"]],
    e: [
      "Raw YAML has no imports resolved, no inheritance and no defaults. `SchemaView` gives the schema as the LinkML tools themselves see it.",
      "Le YAML brut n'a ni imports résolus, ni héritage, ni valeurs par défaut. `SchemaView` donne le schéma tel que le voient les outils LinkML eux-mêmes.",
      "El YAML en bruto no tiene imports resueltos, ni herencia, ni valores por defecto. `SchemaView` da el esquema tal como lo ven las propias herramientas LinkML.",
    ],
  },
  {
    id: "lm-practice-08",
    q: ["In the project template, what are `uv` and `just` for?", "Dans le modèle de projet, à quoi servent `uv` et `just` ?", "En la plantilla de proyecto, ¿para qué sirven `uv` y `just`?"],
    a: ["`uv` manages the Python environment and packages; `just` runs the project's tasks, such as `just test`", "`uv` gère l'environnement Python et les paquets ; `just` lance les tâches du projet, comme `just test`", "`uv` gestiona el entorno Python y los paquetes; `just` ejecuta las tareas del proyecto, como `just test`"],
    w: [["`uv` validates data; `just` generates documentation", "`uv` valide les données ; `just` génère la documentation", "`uv` valida los datos; `just` genera la documentación"], ["Both are LinkML generators", "Les deux sont des générateurs LinkML", "Los dos son generadores LinkML"], ["`uv` publishes to PyPI; `just` lints the schema", "`uv` publie sur PyPI ; `just` vérifie le schéma", "`uv` publica en PyPI; `just` revisa el esquema"]],
    e: [
      "The tasks in the `justfile` call the LinkML tools; `just setup` prepares the environment and `just test` regenerates and checks the examples.",
      "Les tâches du `justfile` appellent les outils LinkML ; `just setup` prépare l'environnement et `just test` régénère et vérifie les exemples.",
      "Las tareas del `justfile` llaman a las herramientas LinkML; `just setup` prepara el entorno y `just test` regenera y comprueba los ejemplos.",
    ],
  },
];

export const schema = { schemaWork };
export const classes = { classesWork };
export const types = { typesWork };
export const constraints = { constraintsWork };
export const data = { dataWork };
export const generators = { generatorsWork };
export const semantics = { semanticsWork };
export const practice = { practiceWork };

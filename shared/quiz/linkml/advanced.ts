/**
 * LinkML, Avancé: modules and versions, induced slots, dynamic enums, structured patterns and rules, dictionaries and RDF, link tables and CI, OWL and SHACL, and schema evolution.
 * Code between backticks is the same in the three languages.
 */
import type { LinuxQuestion as LinkmlQuestion } from "../linux/types";

const schemaAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-schema-09",
    q: ["How should a large schema be split?", "Comment découper un grand schéma ?", "¿Cómo dividir un esquema grande?"],
    a: ["Into modules joined by `imports`, with one top-level schema that generators start from", "En modules reliés par `imports`, avec un schéma de tête d'où partent les générateurs", "En módulos unidos por `imports`, con un esquema principal del que parten los generadores"],
    w: [["Into copies of the whole schema, one per team", "En copies du schéma entier, une par équipe", "En copias del esquema entero, una por equipo"], ["Into one file per class, with no imports between them", "En un fichier par classe, sans imports entre eux", "En un archivo por clase, sin imports entre ellos"], ["It cannot be: a LinkML schema must be a single file", "Impossible : un schéma LinkML doit être un seul fichier", "No se puede: un esquema LinkML debe ser un solo archivo"]],
    e: [
      "Imports bring in other schemas' elements; tools such as `SchemaView` work on the whole import closure. A single entry point keeps generation and validation reproducible.",
      "Les imports apportent les éléments d'autres schémas ; des outils comme `SchemaView` travaillent sur toute la fermeture des imports. Un point d'entrée unique garde la génération et la validation reproductibles.",
      "Los imports traen los elementos de otros esquemas; herramientas como `SchemaView` trabajan con todo el cierre de imports. Un único punto de entrada mantiene reproducibles la generación y la validación.",
    ],
  },
  {
    id: "lm-schema-10",
    q: ["Why declare prefixes explicitly rather than rely on `default_curi_maps`?", "Pourquoi déclarer les préfixes explicitement plutôt que compter sur `default_curi_maps` ?", "¿Por qué declarar los prefijos explícitamente en lugar de confiar en `default_curi_maps`?"],
    a: ["So every CURIE expands to a known URI that the linter can check against registries", "Pour que chaque CURIE s'étende en une URI connue que le linter peut vérifier par rapport aux registres", "Para que cada CURIE se expanda a una URI conocida que el linter pueda comprobar con los registros"],
    w: [["`default_curi_maps` was never supported", "`default_curi_maps` n'a jamais été pris en charge", "`default_curi_maps` nunca fue compatible"], ["Explicit prefixes make validation faster", "Les préfixes explicites accélèrent la validation", "Los prefijos explícitos aceleran la validación"], ["Generators ignore prefixes that come from maps", "Les générateurs ignorent les préfixes venus de listes", "Los generadores ignoran los prefijos que vienen de listas"]],
    e: [
      "The documentation now recommends listing every prefix in the schema; the linter's `canonical_prefixes` rule compares them with community registries.",
      "La documentation recommande désormais de lister chaque préfixe dans le schéma ; la règle `canonical_prefixes` du linter les compare aux registres de la communauté.",
      "La documentación recomienda ahora enumerar cada prefijo en el esquema; la regla `canonical_prefixes` del linter los compara con los registros de la comunidad.",
    ],
  },
  {
    id: "lm-schema-11",
    q: ["A schema has no `imports: [linkml:types]` but declares `range: date`. What happens?", "Un schéma n'a pas `imports: [linkml:types]` mais déclare `range: date`. Que se passe-t-il ?", "Un esquema no tiene `imports: [linkml:types]` pero declara `range: date`. ¿Qué pasa?"],
    a: ["`date` is undefined: the schema refers to a type it does not know, and tools report it", "`date` n'est pas défini : le schéma renvoie à un type qu'il ne connaît pas, et les outils le signalent", "`date` no está definido: el esquema remite a un tipo que no conoce, y las herramientas lo señalan"],
    w: [["LinkML treats it as an ISO date anyway", "LinkML le traite quand même comme une date ISO", "LinkML lo trata como una fecha ISO de todos modos"], ["The slot silently becomes a string", "Le slot devient discrètement une chaîne", "El slot se convierte en silencio en una cadena"], ["Generators add the import automatically", "Les générateurs ajoutent l'import automatiquement", "Los generadores añaden el import automáticamente"]],
    e: [
      "The built-in types are ordinary schema elements, defined in `linkml:types`. Almost every schema imports them in its header.",
      "Les types intégrés sont des éléments de schéma ordinaires, définis dans `linkml:types`. Presque tout schéma les importe dans son en-tête.",
      "Los tipos integrados son elementos de esquema corrientes, definidos en `linkml:types`. Casi todo esquema los importa en su cabecera.",
    ],
  },
  {
    id: "lm-schema-12",
    q: ["What is the `version` field of a schema for?", "À quoi sert le champ `version` d'un schéma ?", "¿Para qué sirve el campo `version` de un esquema?"],
    a: ["Naming the release of the model, ideally in semantic versioning, so data and code can say which one they follow", "Nommer la version publiée du modèle, idéalement en versionnage sémantique, pour que données et code disent laquelle ils suivent", "Nombrar la versión publicada del modelo, idealmente con versionado semántico, para que datos y código digan cuál siguen"],
    w: [["Choosing the LinkML release to install", "Choisir la version de LinkML à installer", "Elegir la versión de LinkML que se instala"], ["Every generator refuses a schema without it", "Tous les générateurs refusent un schéma sans lui", "Todos los generadores rechazan un esquema sin él"], ["Setting the Python version of generated code", "Fixer la version de Python du code généré", "Fijar la versión de Python del código generado"]],
    e: [
      "A schema evolves like software: adding an optional slot is minor, removing a slot or narrowing a range is major. The version tells consumers what changed.",
      "Un schéma évolue comme du logiciel : ajouter un slot facultatif est mineur, retirer un slot ou resserrer un range est majeur. La version dit aux utilisateurs ce qui a changé.",
      "Un esquema evoluciona como el software: añadir un slot opcional es menor, quitar un slot o estrechar un range es mayor. La versión dice a los usuarios qué cambió.",
    ],
  },
];

const classesAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-classes-09",
    q: ["What are the induced slots of a class?", "Que sont les slots induits d'une classe ?", "¿Qué son los slots inducidos de una clase?"],
    a: ["All its slots once inheritance, mixins and `slot_usage` are applied", "Tous ses slots une fois appliqués l'héritage, les mixins et `slot_usage`", "Todos sus slots una vez aplicados la herencia, los mixins y `slot_usage`"],
    w: [["Slots guessed from example data", "Des slots devinés à partir de données d'exemple", "Slots deducidos de datos de ejemplo"], ["The slots of its subclasses", "Les slots de ses sous-classes", "Los slots de sus subclases"], ["Slots created by `ifabsent`", "Des slots créés par `ifabsent`", "Slots creados por `ifabsent`"]],
    e: [
      "For `Instrument`, they are `id` and `name` from `NamedThing`, `aliases` from its mixin and its own `serial_number`, each with the class's refinements.",
      "Pour `Instrument`, ce sont `id` et `name` de `NamedThing`, `aliases` de son mixin et son propre `serial_number`, chacun avec les affinements de la classe.",
      "Para `Instrument`, son `id` y `name` de `NamedThing`, `aliases` de su mixin y su propio `serial_number`, cada uno con los refinamientos de la clase.",
    ],
  },
  {
    id: "lm-classes-10",
    q: ["May `slot_usage` widen a slot's range from `Researcher` to `NamedThing`?", "`slot_usage` peut-il élargir le range d'un slot de `Researcher` à `NamedThing` ?", "¿Puede `slot_usage` ampliar el range de un slot de `Researcher` a `NamedThing`?"],
    a: ["No: a refinement may tighten what the slot says, never loosen or contradict it", "Non : un affinement peut resserrer ce que dit le slot, jamais l'assouplir ni le contredire", "No: un refinamiento puede endurecer lo que dice el slot, nunca relajarlo ni contradecirlo"],
    w: [["Yes, always", "Oui, toujours", "Sí, siempre"], ["Yes, but only in abstract classes", "Oui, mais seulement dans les classes abstraites", "Sí, pero solo en clases abstractas"], ["Only when the range is an enum", "Seulement quand le range est un enum", "Solo cuando el range es un enum"]],
    e: [
      "Constraints from the slot and its refinements are combined. Data valid for the subclass must still satisfy what the slot promises everywhere.",
      "Les contraintes du slot et de ses affinements se combinent. Des données valides pour la sous-classe doivent encore satisfaire ce que le slot promet partout.",
      "Las restricciones del slot y de sus refinamientos se combinan. Los datos válidos para la subclase deben seguir cumpliendo lo que el slot promete en todas partes.",
    ],
  },
  {
    id: "lm-classes-11",
    q: ["Which tool gives a Python program the induced slots of a class?", "Quel outil donne à un programme Python les slots induits d'une classe ?", "¿Qué herramienta da a un programa Python los slots inducidos de una clase?"],
    a: ["`SchemaView`, with `class_induced_slots`", "`SchemaView`, avec `class_induced_slots`", "`SchemaView`, con `class_induced_slots`"],
    w: [["`linkml-convert`, with `--induced`", "`linkml-convert`, avec `--induced`", "`linkml-convert`, con `--induced`"], ["`gen-doc`, with `--slots`", "`gen-doc`, avec `--slots`", "`gen-doc`, con `--slots`"], ["`yaml`, with `safe_load`", "`yaml`, avec `safe_load`", "`yaml`, con `safe_load`"]],
    e: [
      "`SchemaView` reads the schema with its imports and resolves inheritance, mixins and refinements, as the LinkML tools themselves do. Parsing the YAML yourself misses all of that.",
      "`SchemaView` lit le schéma avec ses imports et résout héritage, mixins et affinements, comme le font les outils LinkML eux-mêmes. Analyser le YAML soi-même manque tout cela.",
      "`SchemaView` lee el esquema con sus imports y resuelve herencia, mixins y refinamientos, como las propias herramientas LinkML. Analizar el YAML por tu cuenta se pierde todo eso.",
    ],
  },
  {
    id: "lm-classes-12",
    q: ["What does `--materialize-attributes` do for the `linkml` generator?", "Que fait l'option `--materialize-attributes` du générateur `linkml` ?", "¿Qué hace la opción `--materialize-attributes` del generador `linkml`?"],
    a: ["It writes every induced slot as an explicit attribute of each class, for consumers that cannot follow inheritance", "Elle écrit chaque slot induit comme attribut explicite de chaque classe, pour les programmes qui ne savent pas suivre l'héritage", "Escribe cada slot inducido como atributo explícito de cada clase, para los programas que no saben seguir la herencia"],
    w: [["It generates Python attributes from the schema", "Elle génère des attributs Python à partir du schéma", "Genera atributos Python a partir del esquema"], ["It deletes the slots no class uses", "Elle supprime les slots qu'aucune classe n'utilise", "Borra los slots que ninguna clase usa"], ["It turns slots into enums", "Elle transforme les slots en enums", "Convierte los slots en enums"]],
    e: [
      "The output is still a LinkML schema, with each class carrying its full set of slots and refinements, so a simple tool reads one class without walking the hierarchy.",
      "La sortie reste un schéma LinkML, où chaque classe porte l'ensemble de ses slots et affinements, si bien qu'un outil simple lit une classe sans parcourir la hiérarchie.",
      "La salida sigue siendo un esquema LinkML, con cada clase llevando todos sus slots y refinamientos, así que una herramienta sencilla lee una clase sin recorrer la jerarquía.",
    ],
  },
];

const typesAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-types-09",
    q: ["What is a dynamic enum?", "Qu'est-ce qu'un enum dynamique ?", "¿Qué es un enum dinámico?"],
    a: ["An enum whose values are defined by an ontology query, such as `reachable_from` with source nodes and relations", "Un enum dont les valeurs sont définies par une requête sur une ontologie, comme `reachable_from` avec des nœuds sources et des relations", "Un enum cuyos valores se definen con una consulta a una ontología, como `reachable_from` con nodos de origen y relaciones"],
    w: [["An enum rebuilt from the data at each validation", "Un enum reconstruit à partir des données à chaque validation", "Un enum reconstruido a partir de los datos en cada validación"], ["An enum whose values users can edit in the app", "Un enum dont les utilisateurs modifient les valeurs dans l'application", "Un enum cuyos valores editan los usuarios en la aplicación"], ["An enum that accepts any value", "Un enum qui accepte n'importe quelle valeur", "Un enum que acepta cualquier valor"]],
    e: [
      "Listing every subclass of an ontology term by hand is tedious and goes stale; a dynamic enum states the query, for example every subclass of *neuron* in the Cell Ontology.",
      "Lister à la main chaque sous-classe d'un terme d'ontologie est fastidieux et vieillit ; un enum dynamique énonce la requête, par exemple toutes les sous-classes de *neurone* dans la Cell Ontology.",
      "Enumerar a mano cada subclase de un término de ontología es tedioso y envejece; un enum dinámico expresa la consulta, por ejemplo todas las subclases de *neurona* en la Cell Ontology.",
    ],
  },
  {
    id: "lm-types-10",
    q: ["In `reachable_from`, what does `include_self: false` do?", "Dans `reachable_from`, que fait `include_self: false` ?", "En `reachable_from`, ¿qué hace `include_self: false`?"],
    a: ["It leaves the source node itself out, keeping only the terms reachable from it", "Il laisse de côté le nœud source lui-même, pour ne garder que les termes atteignables depuis lui", "Deja fuera el propio nodo de origen, y conserva solo los términos alcanzables desde él"],
    w: [["It excludes all subclasses", "Il exclut toutes les sous-classes", "Excluye todas las subclases"], ["It excludes the source ontology", "Il exclut l'ontologie source", "Excluye la ontología de origen"], ["It disables the enum", "Il désactive l'enum", "Desactiva el enum"]],
    e: [
      "With `CL:0000540` as source and `include_self: false`, the generic term *neuron* is not itself a permitted value; its descendants are.",
      "Avec `CL:0000540` comme source et `include_self: false`, le terme générique *neurone* n'est pas lui-même une valeur permise ; ses descendants le sont.",
      "Con `CL:0000540` como origen e `include_self: false`, el término genérico *neurona* no es en sí un valor permitido; sus descendientes sí.",
    ],
  },
  {
    id: "lm-types-11",
    q: ["How do the values of a dynamic enum reach strict validation?", "Comment les valeurs d'un enum dynamique arrivent-elles à la validation stricte ?", "¿Cómo llegan los valores de un enum dinámico a la validación estricta?"],
    a: ["They are materialized, for example with `vskit expand` from oaklib, into explicit values", "Elles sont matérialisées, par exemple avec `vskit expand` d'oaklib, en valeurs explicites", "Se materializan, por ejemplo con `vskit expand` de oaklib, en valores explícitos"],
    w: [["`linkml-validate` queries the ontology online every time", "`linkml-validate` interroge l'ontologie en ligne à chaque fois", "`linkml-validate` consulta la ontología en línea cada vez"], ["`gen-doc` adds them to the schema", "`gen-doc` les ajoute au schéma", "`gen-doc` los añade al esquema"], ["They cannot: dynamic enums are documentation only", "Impossible : les enums dynamiques ne sont que de la documentation", "No pueden: los enums dinámicos son solo documentación"]],
    e: [
      "Plain validation does not query ontologies, and the documentation calls the default behaviour too permissive. Expanding the enum first gives a list the validator can check.",
      "La validation simple n'interroge pas les ontologies, et la documentation juge le comportement par défaut trop permissif. Développer l'enum d'abord donne une liste que le validateur peut vérifier.",
      "La validación simple no consulta ontologías, y la documentación considera demasiado permisivo el comportamiento por defecto. Expandir antes el enum da una lista que el validador puede comprobar.",
    ],
  },
  {
    id: "lm-types-12",
    q: ["Which built-in types are meant for identifier values that refer to objects?", "Quels types intégrés sont prévus pour des valeurs d'identifiants qui renvoient à des objets ?", "¿Qué tipos integrados están pensados para valores de identificadores que remiten a objetos?"],
    a: ["`objectidentifier` and `nodeidentifier`", "`objectidentifier` et `nodeidentifier`", "`objectidentifier` y `nodeidentifier`"],
    w: [["`curie` and `ncname`", "`curie` et `ncname`", "`curie` y `ncname`"], ["`string` and `integer`", "`string` et `integer`", "`string` e `integer`"], ["`jsonpointer` and `jsonpath`", "`jsonpointer` et `jsonpath`", "`jsonpointer` y `jsonpath`"]],
    e: [
      "`objectidentifier` maps to `shex:iri`, a URI; `nodeidentifier` to `shex:nonLiteral`, which also allows blank nodes. `jsonpointer` and `jsonpath` hold paths into JSON documents.",
      "`objectidentifier` correspond à `shex:iri`, une URI ; `nodeidentifier` à `shex:nonLiteral`, qui admet aussi les nœuds anonymes. `jsonpointer` et `jsonpath` contiennent des chemins dans des documents JSON.",
      "`objectidentifier` corresponde a `shex:iri`, una URI; `nodeidentifier` a `shex:nonLiteral`, que también admite nodos en blanco. `jsonpointer` y `jsonpath` contienen rutas dentro de documentos JSON.",
    ],
  },
];

const constraintsAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-constraints-09",
    q: ["What is `structured_pattern` for?", "À quoi sert `structured_pattern` ?", "¿Para qué sirve `structured_pattern`?"],
    a: ["Building a pattern from named pieces declared under `settings`, with `interpolated: true`, so the pieces are reused", "Construire un motif à partir de pièces nommées déclarées sous `settings`, avec `interpolated: true`, pour réutiliser les pièces", "Construir un patrón con piezas con nombre declaradas bajo `settings`, con `interpolated: true`, para reutilizar las piezas"],
    w: [["Patterns for the structure of JSON documents", "Des motifs pour la structure des documents JSON", "Patrones para la estructura de los documentos JSON"], ["Patterns that apply to whole classes", "Des motifs qui s'appliquent à des classes entières", "Patrones que se aplican a clases enteras"], ["Patterns learned from example data", "Des motifs appris à partir de données d'exemple", "Patrones aprendidos de datos de ejemplo"]],
    e: [
      "A `syntax` such as `\"{row}{column}\"` combines the regular expressions of `row` and `column`. Generators resolve it, so each tool gets an ordinary pattern.",
      "Une `syntax` comme `\"{row}{column}\"` combine les expressions régulières de `row` et de `column`. Les générateurs la résolvent, et chaque outil reçoit un motif ordinaire.",
      "Una `syntax` como `\"{row}{column}\"` combina las expresiones regulares de `row` y `column`. Los generadores la resuelven, así que cada herramienta recibe un patrón corriente.",
    ],
  },
  {
    id: "lm-constraints-10",
    q: ["Why is a slot's range often `Any` when it uses `any_of` with several ranges?", "Pourquoi le range d'un slot vaut-il souvent `Any` quand il utilise `any_of` avec plusieurs ranges ?", "¿Por qué el range de un slot suele ser `Any` cuando usa `any_of` con varios ranges?"],
    a: ["So that the alternatives in `any_of` decide; `Any` is a class whose `class_uri` is `linkml:Any`", "Pour que les alternatives de `any_of` décident ; `Any` est une classe dont la `class_uri` est `linkml:Any`", "Para que decidan las alternativas de `any_of`; `Any` es una clase cuya `class_uri` es `linkml:Any`"],
    w: [["Because `Any` turns validation off for that slot; `any_of` is then documentation", "Parce que `Any` coupe la validation de ce slot ; `any_of` n'est alors que de la documentation", "Porque `Any` desactiva la validación de ese slot; `any_of` es entonces solo documentación"], ["Because Python needs `Any` for every slot that uses `any_of`", "Parce que Python exige `Any` pour tout slot qui utilise `any_of`", "Porque Python exige `Any` en todo slot que usa `any_of`"], ["Because `Any` is a built-in type of `linkml:types` that `any_of` requires", "Parce que `Any` est un type intégré de `linkml:types` qu'exige `any_of`", "Porque `Any` es un tipo integrado de `linkml:types` que exige `any_of`"]],
    e: [
      "Without it, the slot's own range (the default range, say `string`) would also apply and could contradict an alternative such as `float`.",
      "Sans cela, le range propre du slot (le range par défaut, par exemple `string`) s'appliquerait aussi et pourrait contredire une alternative comme `float`.",
      "Sin ello, el range propio del slot (el range por defecto, por ejemplo `string`) también se aplicaría y podría contradecir una alternativa como `float`.",
    ],
  },
  {
    id: "lm-constraints-11",
    q: ["What does a rule with `preconditions` and `postconditions` express?", "Qu'exprime une règle avec `preconditions` et `postconditions` ?", "¿Qué expresa una regla con `preconditions` y `postconditions`?"],
    a: ["If-then logic: when the preconditions hold, the postconditions must hold too", "Une logique si-alors : quand les préconditions sont remplies, les postconditions doivent l'être aussi", "Una lógica si-entonces: cuando se cumplen las precondiciones, deben cumplirse también las postcondiciones"],
    w: [["The order in which validation steps run", "L'ordre dans lequel s'exécutent les étapes de validation", "El orden en que se ejecutan los pasos de validación"], ["The steps of a data migration", "Les étapes d'une migration de données", "Los pasos de una migración de datos"], ["What must be installed before the schema can be used", "Ce qu'il faut installer avant de pouvoir utiliser le schéma", "Lo que hay que instalar antes de poder usar el esquema"]],
    e: [
      "For example, when `status` equals `FROZEN`, the slot `freezer` becomes required. Conditions are written with `slot_conditions` and ordinary slot constraints.",
      "Par exemple, quand `status` vaut `FROZEN`, le slot `freezer` devient obligatoire. Les conditions s'écrivent avec `slot_conditions` et des contraintes de slot ordinaires.",
      "Por ejemplo, cuando `status` vale `FROZEN`, el slot `freezer` pasa a ser obligatorio. Las condiciones se escriben con `slot_conditions` y restricciones de slot corrientes.",
    ],
  },
  {
    id: "lm-constraints-12",
    q: ["Can a class have both an identifier slot and a key slot?", "Une classe peut-elle avoir à la fois un slot identifiant et un slot clé ?", "¿Puede una clase tener a la vez un slot identificador y un slot clave?"],
    a: ["No: a class has at most one identifier or key slot", "Non : une classe a au plus un slot identifiant ou clé", "No: una clase tiene como máximo un slot identificador o clave"],
    w: [["Yes, as many as needed", "Oui, autant qu'il en faut", "Sí, tantos como haga falta"], ["Yes, exactly one of each", "Oui, exactement un de chaque", "Sí, exactamente uno de cada"], ["Only abstract classes may", "Seules les classes abstraites le peuvent", "Solo las clases abstractas pueden"]],
    e: [
      "The single key or identifier is what the class is referenced or keyed by. Other combinations that must be unique go in `unique_keys`.",
      "L'unique clé ou identifiant est ce par quoi la classe est référencée ou indexée. Les autres combinaisons qui doivent être uniques vont dans `unique_keys`.",
      "La única clave o identificador es aquello con lo que la clase se referencia o indexa. Las demás combinaciones que deben ser únicas van en `unique_keys`.",
    ],
  },
];

const dataAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-data-09",
    q: ["A multivalued slot is inlined and its class has an identifier. Without `inlined_as_list`, what form does the data take?", "Un slot multivalué est imbriqué et sa classe a un identifiant. Sans `inlined_as_list`, quelle forme prennent les données ?", "Un slot multivaluado está anidado y su clase tiene identificador. Sin `inlined_as_list`, ¿qué forma toman los datos?"],
    a: ["A dictionary keyed by the identifier", "Un dictionnaire indexé par l'identifiant", "Un diccionario indexado por el identificador"],
    w: [["A list of identifiers only", "Une liste d'identifiants seulement", "Una lista de identificadores solamente"], ["A comma-separated string", "Une chaîne séparée par des virgules", "Una cadena separada por comas"], ["A list sorted by identifier", "Une liste triée par identifiant", "Una lista ordenada por identificador"]],
    e: [
      "Each entry's key is the object's identifier and its value the rest of the object. Writers who expect a JSON array should set `inlined_as_list: true`.",
      "La clé de chaque entrée est l'identifiant de l'objet et sa valeur le reste de l'objet. Qui attend un tableau JSON doit mettre `inlined_as_list: true`.",
      "La clave de cada entrada es el identificador del objeto y su valor el resto del objeto. Quien espere un array JSON debe poner `inlined_as_list: true`.",
    ],
  },
  {
    id: "lm-data-10",
    q: ["When data is converted to RDF, what does a slot referring to another object become?", "Quand des données sont converties en RDF, que devient un slot qui renvoie à un autre objet ?", "Cuando los datos se convierten a RDF, ¿en qué se convierte un slot que remite a otro objeto?"],
    a: ["A triple whose object is that object's URI, expanded from its identifier", "Un triplet dont l'objet est l'URI de cet objet, développée à partir de son identifiant", "Una tripleta cuyo objeto es la URI de ese objeto, expandida a partir de su identificador"],
    w: [["A copy of the other object's fields", "Une copie des champs de l'autre objet", "Una copia de los campos del otro objeto"], ["A string literal holding the identifier", "Un littéral texte contenant l'identifiant", "Un literal de texto con el identificador"], ["Nothing: references are dropped", "Rien : les références sont abandonnées", "Nada: las referencias se descartan"]],
    e: [
      "In a graph everything is linked by URIs, so nesting or referencing in the YAML makes no difference to the triples about the referenced object.",
      "Dans un graphe, tout est relié par des URI, donc imbriquer ou référencer dans le YAML ne change rien aux triplets sur l'objet référencé.",
      "En un grafo todo se enlaza con URI, así que anidar o referenciar en el YAML no cambia las tripletas sobre el objeto referenciado.",
    ],
  },
  {
    id: "lm-data-11",
    q: ["What does `RecommendedSlotsPlugin` report?", "Que signale `RecommendedSlotsPlugin` ?", "¿Qué señala `RecommendedSlotsPlugin`?"],
    a: ["Missing values for slots marked `recommended`", "Les valeurs manquantes des slots marqués `recommended`", "Los valores que faltan en slots marcados `recommended`"],
    w: [["Slots the schema should add", "Les slots que le schéma devrait ajouter", "Los slots que el esquema debería añadir"], ["Missing values for required slots", "Les valeurs manquantes des slots obligatoires", "Los valores que faltan en slots obligatorios"], ["Slots without a description", "Les slots sans description", "Los slots sin descripción"]],
    e: [
      "A recommended slot may be empty without making the data invalid, but its absence is worth knowing. Required slots are already checked by the JSON Schema plugin.",
      "Un slot recommandé peut être vide sans rendre les données invalides, mais son absence mérite d'être connue. Les slots obligatoires sont déjà vérifiés par le plugin JSON Schema.",
      "Un slot recomendado puede estar vacío sin que los datos sean inválidos, pero conviene saber que falta. Los slots obligatorios ya los comprueba el plugin JSON Schema.",
    ],
  },
  {
    id: "lm-data-12",
    q: ["How does a Python program validate an object against a schema?", "Comment un programme Python valide-t-il un objet par rapport à un schéma ?", "¿Cómo valida un programa Python un objeto frente a un esquema?"],
    a: ["With `validate` from `linkml.validator`, which returns a report listing the problems", "Avec `validate` de `linkml.validator`, qui renvoie un rapport listant les problèmes", "Con `validate` de `linkml.validator`, que devuelve un informe con los problemas"],
    w: [["By calling the `linkml-validate` command and reading its output", "En appelant la commande `linkml-validate` et en lisant sa sortie", "Llamando al comando `linkml-validate` y leyendo su salida"], ["It cannot: validation is command-line only", "Impossible : la validation ne se fait qu'en ligne de commande", "No puede: la validación solo se hace en la línea de comandos"], ["By loading the schema with `json.load`", "En chargeant le schéma avec `json.load`", "Cargando el esquema con `json.load`"]],
    e: [
      "The function takes the data, the schema and optionally the target class; the report's results each have a message and a severity.",
      "La fonction prend les données, le schéma et éventuellement la classe cible ; chaque résultat du rapport a un message et une gravité.",
      "La función recibe los datos, el esquema y opcionalmente la clase objetivo; cada resultado del informe tiene un mensaje y una gravedad.",
    ],
  },
];

const generatorsAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-generators-09",
    q: ["How does `gen-sqltables` store a multivalued slot such as a sample's list of tags?", "Comment `gen-sqltables` stocke-t-il un slot multivalué comme la liste d'étiquettes d'un échantillon ?", "¿Cómo guarda `gen-sqltables` un slot multivaluado como la lista de etiquetas de una muestra?"],
    a: ["In a separate link table, one row per value", "Dans une table de liaison à part, une ligne par valeur", "En una tabla de enlace aparte, una fila por valor"],
    w: [["In one column, as a comma-separated string", "Dans une colonne, en chaîne séparée par des virgules", "En una columna, como cadena separada por comas"], ["In one column per possible value", "Dans une colonne par valeur possible", "En una columna por cada valor posible"], ["It leaves multivalued slots out", "Il laisse de côté les slots multivalués", "Deja fuera los slots multivaluados"]],
    e: [
      "A relational column holds one value, so a list becomes rows in a table that points back to the sample, as a database designer would do by hand.",
      "Une colonne relationnelle contient une valeur, donc une liste devient des lignes dans une table qui renvoie à l'échantillon, comme le ferait à la main un concepteur de bases.",
      "Una columna relacional contiene un valor, así que una lista se convierte en filas de una tabla que remite a la muestra, como haría a mano un diseñador de bases.",
    ],
  },
  {
    id: "lm-generators-10",
    q: ["Why regenerate the artifacts in CI on every change to the schema?", "Pourquoi régénérer les produits en CI à chaque modification du schéma ?", "¿Por qué regenerar los productos en CI con cada cambio del esquema?"],
    a: ["So code, JSON Schema, SQL and documentation always match the schema that was reviewed", "Pour que code, JSON Schema, SQL et documentation correspondent toujours au schéma relu", "Para que código, JSON Schema, SQL y documentación coincidan siempre con el esquema revisado"],
    w: [["Because generated files expire after a while", "Parce que les fichiers générés expirent au bout d'un moment", "Porque los archivos generados caducan con el tiempo"], ["Because generators run only on CI servers", "Parce que les générateurs ne tournent que sur des serveurs de CI", "Porque los generadores solo funcionan en servidores de CI"], ["To make the schema file smaller", "Pour réduire la taille du fichier de schéma", "Para reducir el tamaño del archivo de esquema"]],
    e: [
      "Generation by hand gets forgotten, and the outputs then describe an older model. The project template's workflow regenerates, validates and publishes automatically.",
      "La génération à la main s'oublie, et les sorties décrivent alors un modèle plus ancien. Le workflow du modèle de projet régénère, valide et publie automatiquement.",
      "La generación a mano se olvida, y las salidas describen entonces un modelo más antiguo. El workflow de la plantilla de proyecto regenera, valida y publica automáticamente.",
    ],
  },
  {
    id: "lm-generators-11",
    q: ["What is `gen-jsonld-context` for?", "À quoi sert `gen-jsonld-context` ?", "¿Para qué sirve `gen-jsonld-context`?"],
    a: ["Writing a JSON-LD context that lets plain JSON data be read as RDF without changing it", "Écrire un contexte JSON-LD qui permet de lire des données JSON ordinaires comme du RDF sans les modifier", "Escribir un contexto JSON-LD que permite leer datos JSON corrientes como RDF sin cambiarlos"],
    w: [["Converting the schema into JSON", "Convertir le schéma en JSON", "Convertir el esquema a JSON"], ["Validating JSON data", "Valider des données JSON", "Validar datos JSON"], ["Writing documentation in JSON", "Écrire la documentation en JSON", "Escribir la documentación en JSON"]],
    e: [
      "The context maps each JSON key to the slot's URI and each type to its datatype. The data stays as it is; a JSON-LD processor reads triples out of it.",
      "Le contexte associe chaque clé JSON à l'URI du slot et chaque type à son type de données. Les données restent telles quelles ; un processeur JSON-LD en tire des triplets.",
      "El contexto asocia cada clave JSON a la URI del slot y cada tipo a su tipo de datos. Los datos quedan como están; un procesador JSON-LD extrae de ellos tripletas.",
    ],
  },
  {
    id: "lm-generators-12",
    q: ["Where do the `gen-*` commands write their output by default?", "Où les commandes `gen-*` écrivent-elles leur sortie par défaut ?", "¿Dónde escriben su salida por defecto los comandos `gen-*`?"],
    a: ["To standard output, so it is redirected to a file with `>`", "Sur la sortie standard, qu'on redirige vers un fichier avec `>`", "En la salida estándar, que se redirige a un archivo con `>`"],
    w: [["Into a `generated` folder next to the schema", "Dans un dossier `generated` à côté du schéma", "En una carpeta `generated` junto al esquema"], ["Back into the schema file", "Dans le fichier de schéma lui-même", "En el propio archivo de esquema"], ["To a temporary file that is then printed", "Dans un fichier temporaire ensuite affiché", "En un archivo temporal que luego se muestra"]],
    e: [
      "`gen-pydantic labsamples.yaml > labsamples.py` is the usual form. Generators that write many files, such as `gen-doc`, take a directory option instead.",
      "`gen-pydantic labsamples.yaml > labsamples.py` est la forme habituelle. Les générateurs qui écrivent beaucoup de fichiers, comme `gen-doc`, prennent plutôt une option de dossier.",
      "`gen-pydantic labsamples.yaml > labsamples.py` es la forma habitual. Los generadores que escriben muchos archivos, como `gen-doc`, usan en cambio una opción de carpeta.",
    ],
  },
];

const semanticsAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-semantics-09",
    q: ["A local class `Freezer` maps to an external term meaning any cold-storage equipment. Which mapping fits?", "Une classe locale `Freezer` correspond à un terme externe désignant tout équipement de stockage au froid. Quel mapping convient ?", "Una clase local `Freezer` corresponde a un término externo que designa cualquier equipo de almacenamiento en frío. ¿Qué mapping encaja?"],
    a: ["`broad_mappings`: the other term is broader", "`broad_mappings` : l'autre terme est plus large", "`broad_mappings`: el otro término es más amplio"],
    w: [["`narrow_mappings`", "`narrow_mappings`", "`narrow_mappings`"], ["`exact_mappings`", "`exact_mappings`", "`exact_mappings`"], ["`close_mappings`", "`close_mappings`", "`close_mappings`"]],
    e: [
      "Every freezer is cold-storage equipment, not the reverse. The mapping is read from the local element: the external term is broader.",
      "Tout congélateur est un équipement de stockage au froid, pas l'inverse. Le mapping se lit depuis l'élément local : le terme externe est plus large.",
      "Todo congelador es un equipo de almacenamiento en frío, no al revés. El mapping se lee desde el elemento local: el término externo es más amplio.",
    ],
  },
  {
    id: "lm-semantics-10",
    q: ["What does `gen-owl` produce?", "Que produit `gen-owl` ?", "¿Qué produce `gen-owl`?"],
    a: ["The schema itself expressed as an OWL ontology", "Le schéma lui-même exprimé en ontologie OWL", "El propio esquema expresado como ontología OWL"],
    w: [["The data converted to OWL individuals", "Les données converties en individus OWL", "Los datos convertidos en individuos OWL"], ["A report of ontology terms used in the data", "Un rapport des termes d'ontologie utilisés dans les données", "Un informe de los términos de ontología usados en los datos"], ["A copy of an imported ontology", "Une copie d'une ontologie importée", "Una copia de una ontología importada"]],
    e: [
      "Classes become OWL classes and slots properties, for reasoners and ontology editors. Data goes to RDF through `linkml-convert`.",
      "Les classes deviennent des classes OWL et les slots des propriétés, pour les raisonneurs et éditeurs d'ontologies. Les données passent en RDF avec `linkml-convert`.",
      "Las clases se convierten en clases OWL y los slots en propiedades, para razonadores y editores de ontologías. Los datos pasan a RDF con `linkml-convert`.",
    ],
  },
  {
    id: "lm-semantics-11",
    q: ["What do the shapes from `gen-shacl` do?", "Que font les formes produites par `gen-shacl` ?", "¿Qué hacen las formas producidas por `gen-shacl`?"],
    a: ["They check RDF graphs against the model, the way `linkml-validate` checks YAML", "Elles vérifient des graphes RDF par rapport au modèle, comme `linkml-validate` vérifie du YAML", "Comprueban grafos RDF frente al modelo, como `linkml-validate` comprueba YAML"],
    w: [["They draw the schema as shapes in a diagram", "Elles dessinent le schéma sous forme de figures dans un diagramme", "Dibujan el esquema como figuras en un diagrama"], ["They convert YAML data into RDF", "Elles convertissent des données YAML en RDF", "Convierten datos YAML en RDF"], ["They describe the layout of generated forms", "Elles décrivent la mise en page de formulaires générés", "Describen el diseño de formularios generados"]],
    e: [
      "SHACL is the W3C standard for constraints on graphs: required properties, datatypes, permitted values. A graph store can run the shapes before accepting data.",
      "SHACL est la norme du W3C pour les contraintes sur les graphes : propriétés obligatoires, types de données, valeurs permises. Une base de graphes peut appliquer les formes avant d'accepter des données.",
      "SHACL es la norma del W3C para restricciones sobre grafos: propiedades obligatorias, tipos de datos, valores permitidos. Una base de grafos puede aplicar las formas antes de aceptar datos.",
    ],
  },
  {
    id: "lm-semantics-12",
    q: ["Why publish a JSON-LD context next to a JSON API?", "Pourquoi publier un contexte JSON-LD à côté d'une API JSON ?", "¿Por qué publicar un contexto JSON-LD junto a una API JSON?"],
    a: ["Clients that want linked data can read the same JSON as RDF, while others keep using plain JSON", "Les clients qui veulent des données liées lisent le même JSON comme du RDF, tandis que les autres gardent le JSON ordinaire", "Los clientes que quieren datos enlazados leen el mismo JSON como RDF, mientras los demás siguen con JSON corriente"],
    w: [["It makes the API respond faster", "Il rend l'API plus rapide", "Hace más rápida la API"], ["It replaces the JSON Schema for validation", "Il remplace le JSON Schema pour la validation", "Sustituye al JSON Schema para la validación"], ["JSON APIs require one to be valid", "Les API JSON en ont besoin pour être valides", "Las API JSON lo necesitan para ser válidas"]],
    e: [
      "The context adds meaning without changing the payload, so the API serves both audiences with one format.",
      "Le contexte ajoute du sens sans changer les données envoyées, si bien que l'API sert les deux publics avec un seul format.",
      "El contexto añade significado sin cambiar los datos enviados, así que la API sirve a los dos públicos con un solo formato.",
    ],
  },
];

const practiceAdvanced: LinkmlQuestion[] = [
  {
    id: "lm-practice-09",
    q: ["`linkml-lint` finds only warnings. What is its exit code?", "`linkml-lint` ne trouve que des avertissements. Quel est son code de sortie ?", "`linkml-lint` solo encuentra avisos. ¿Cuál es su código de salida?"],
    a: ["1; it is 2 when there is an error", "1 ; c'est 2 quand il y a une erreur", "1; es 2 cuando hay un error"],
    w: [["0, since warnings never fail", "0, puisque les avertissements n'échouent jamais", "0, porque los avisos nunca fallan"], ["2, the same as errors", "2, comme pour les erreurs", "2, igual que los errores"], ["It prints warnings but has no exit code", "Il affiche les avertissements mais n'a pas de code de sortie", "Muestra los avisos pero no tiene código de salida"]],
    e: [
      "A CI step fails on any non-zero code, so warnings fail the job too unless the workflow tolerates exit code 1.",
      "Une étape de CI échoue sur tout code non nul, donc les avertissements font aussi échouer le job, sauf si le workflow tolère le code 1.",
      "Un paso de CI falla con cualquier código distinto de cero, así que los avisos también hacen fallar el job, salvo que el workflow tolere el código 1.",
    ],
  },
  {
    id: "lm-practice-10",
    q: ["The project template has improved since a project was created. How does the project get the improvements?", "Le modèle de projet s'est amélioré depuis la création d'un projet. Comment le projet en profite-t-il ?", "La plantilla de proyecto ha mejorado desde que se creó un proyecto. ¿Cómo recibe el proyecto las mejoras?"],
    a: ["`copier update`, which merges the template's changes into the project", "`copier update`, qui fusionne les changements du modèle dans le projet", "`copier update`, que fusiona los cambios de la plantilla en el proyecto"],
    w: [["By creating a new project and copying the schema over", "En créant un nouveau projet et en y recopiant le schéma", "Creando un proyecto nuevo y copiando allí el esquema"], ["`linkml-lint --fix`", "`linkml-lint --fix`", "`linkml-lint --fix`"], ["It cannot: templates apply only once", "Impossible : un modèle ne s'applique qu'une fois", "No puede: una plantilla solo se aplica una vez"]],
    e: [
      "Copier records the answers and template version used, so it can replay the template's changes. This is one advantage over the older Cookiecutter template.",
      "Copier enregistre les réponses et la version du modèle utilisées, ce qui lui permet de rejouer les changements du modèle. C'est un avantage sur l'ancien modèle Cookiecutter.",
      "Copier guarda las respuestas y la versión de plantilla usadas, así que puede reproducir los cambios de la plantilla. Es una ventaja sobre la antigua plantilla Cookiecutter.",
    ],
  },
  {
    id: "lm-practice-11",
    q: ["Under semantic versioning, what does removing a slot from a published schema call for?", "En versionnage sémantique, qu'exige le retrait d'un slot d'un schéma publié ?", "Con versionado semántico, ¿qué exige quitar un slot de un esquema publicado?"],
    a: ["A new major version, since existing data may no longer validate", "Une nouvelle version majeure, puisque des données existantes peuvent ne plus valider", "Una nueva versión mayor, porque los datos existentes pueden dejar de validar"],
    w: [["A patch version", "Une version corrective", "Una versión de parche"], ["A minor version", "Une version mineure", "Una versión menor"], ["No new version", "Aucune nouvelle version", "Ninguna versión nueva"]],
    e: [
      "Data using the slot becomes invalid, especially with `closed: true`, and generated code loses a field. Narrowing a range breaks data in the same way.",
      "Les données qui utilisent le slot deviennent invalides, surtout avec `closed: true`, et le code généré perd un champ. Resserrer un range casse les données de la même façon.",
      "Los datos que usan el slot se vuelven inválidos, sobre todo con `closed: true`, y el código generado pierde un campo. Estrechar un range rompe los datos del mismo modo.",
    ],
  },
  {
    id: "lm-practice-12",
    q: ["What does linkml-map describe?", "Que décrit linkml-map ?", "¿Qué describe linkml-map?"],
    a: ["How data of one schema becomes data of another, written in YAML", "Comment des données d'un schéma deviennent des données d'un autre, écrit en YAML", "Cómo los datos de un esquema se convierten en datos de otro, escrito en YAML"],
    w: [["A map of the classes, drawn as a diagram", "Une carte des classes, dessinée en diagramme", "Un mapa de las clases, dibujado como diagrama"], ["Mappings from a schema to ontology terms", "Des correspondances d'un schéma vers des termes d'ontologie", "Correspondencias de un esquema a términos de ontología"], ["Where each generator writes its files", "Où chaque générateur écrit ses fichiers", "Dónde escribe cada generador sus archivos"]],
    e: [
      "It serves migrations between versions of a schema and between standards. The `exact_mappings` and friends, by contrast, only state how terms relate.",
      "Il sert aux migrations entre versions d'un schéma et entre normes. Les `exact_mappings` et apparentés, eux, disent seulement comment les termes se relient.",
      "Sirve para migraciones entre versiones de un esquema y entre normas. Los `exact_mappings` y similares, en cambio, solo dicen cómo se relacionan los términos.",
    ],
  },
];

export const schema = { schemaAdvanced };
export const classes = { classesAdvanced };
export const types = { typesAdvanced };
export const constraints = { constraintsAdvanced };
export const data = { dataAdvanced };
export const generators = { generatorsAdvanced };
export const semantics = { semanticsAdvanced };
export const practice = { practiceAdvanced };

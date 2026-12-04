/**
 * LinkML, Expert: shared core schemas, mixins and refinements, value-set algebra, expressions and keys, compact forms and blank nodes, drift and coverage, mapping precision, and review of drafts.
 * Code between backticks is the same in the three languages.
 */
import type { LinuxQuestion as LinkmlQuestion } from "../linux/types";

const schemaExpert: LinkmlQuestion[] = [
  {
    id: "lm-schema-13",
    q: ["Two teams need a shared `Person` with different extra slots. Which design fits LinkML best?", "Deux équipes ont besoin d'une `Person` partagée avec des slots supplémentaires différents. Quelle conception convient le mieux à LinkML ?", "Dos equipos necesitan una `Person` compartida con slots adicionales distintos. ¿Qué diseño encaja mejor con LinkML?"],
    a: ["A core schema with `Person`, imported by each team's schema, which adds its slots in its own subclasses or mixins", "Un schéma central avec `Person`, importé par le schéma de chaque équipe, qui ajoute ses slots dans ses propres sous-classes ou mixins", "Un esquema central con `Person`, importado por el esquema de cada equipo, que añade sus slots en sus propias subclases o mixins"],
    w: [["Each team copies `Person` into its own schema and edits it", "Chaque équipe copie `Person` dans son schéma et la modifie", "Cada equipo copia `Person` en su esquema y la modifica"], ["Both teams edit the core schema directly for their own needs", "Les deux équipes modifient directement le schéma central pour leurs besoins", "Los dos equipos editan directamente el esquema central para sus necesidades"], ["One schema in which every slot of both teams is optional on `Person`", "Un seul schéma où chaque slot des deux équipes est facultatif sur `Person`", "Un solo esquema en el que cada slot de los dos equipos es opcional en `Person`"]],
    e: [
      "Imports share one definition; subclasses and mixins extend it without changing it for others. Copies drift apart, and one class with everything optional constrains nothing.",
      "Les imports partagent une seule définition ; sous-classes et mixins l'étendent sans la changer pour les autres. Les copies divergent, et une classe où tout est facultatif ne contraint rien.",
      "Los imports comparten una sola definición; subclases y mixins la amplían sin cambiarla para los demás. Las copias divergen, y una clase con todo opcional no restringe nada.",
    ],
  },
  {
    id: "lm-schema-14",
    q: ["Why give a schema a persistent `id` such as one under w3id.org?", "Pourquoi donner à un schéma un `id` persistant, par exemple sous w3id.org ?", "¿Por qué dar a un esquema un `id` persistente, por ejemplo bajo w3id.org?"],
    a: ["The id is a permanent identifier: it stays valid when the hosting moves, since the persistent URL redirects", "L'id est un identifiant permanent : il reste valable quand l'hébergement change, puisque l'URL persistante redirige", "El id es un identificador permanente: sigue siendo válido cuando cambia el alojamiento, porque la URL persistente redirige"],
    w: [["w3id.org validates the schema on upload", "w3id.org valide le schéma au dépôt", "w3id.org valida el esquema al subirlo"], ["LinkML refuses ids outside w3id.org", "LinkML refuse les id hors de w3id.org", "LinkML rechaza los id fuera de w3id.org"], ["It makes generation faster", "Cela accélère la génération", "Acelera la generación"]],
    e: [
      "The schema id and its namespace end up in every URI the schema mints. A URL tied to one server breaks the day the server changes; a persistent URL is redirected instead.",
      "L'id du schéma et son espace de noms finissent dans chaque URI que le schéma crée. Une URL liée à un serveur casse le jour où le serveur change ; une URL persistante est redirigée.",
      "El id del esquema y su espacio de nombres acaban en cada URI que crea el esquema. Una URL ligada a un servidor se rompe el día que cambia el servidor; una URL persistente se redirige.",
    ],
  },
  {
    id: "lm-schema-15",
    q: ["Which Python version does the `linkml` package 1.12 require at least?", "Quelle version de Python le paquet `linkml` 1.12 exige-t-il au minimum ?", "¿Qué versión de Python exige como mínimo el paquete `linkml` 1.12?"],
    a: ["Python 3.10", "Python 3.10", "Python 3.10"],
    w: [["Python 3.6", "Python 3.6", "Python 3.6"], ["Python 3.8", "Python 3.8", "Python 3.8"], ["Python 3.13", "Python 3.13", "Python 3.13"]],
    e: [
      "linkml 1.12.1, released in October 2026, requires Python 3.10 or later and is tested up to 3.14.",
      "linkml 1.12.1, sorti en octobre 2026, exige Python 3.10 ou plus récent et est testé jusqu'à 3.14.",
      "linkml 1.12.1, publicado en octubre de 2026, exige Python 3.10 o posterior y se prueba hasta 3.14.",
    ],
  },
  {
    id: "lm-schema-16",
    q: ["Data with `collected_by: ORCID:0000-0002-1825-0097` validates, but the URI in the RDF output is wrong. What is the likely cause?", "Des données avec `collected_by: ORCID:0000-0002-1825-0097` sont valides, mais l'URI dans la sortie RDF est fausse. Quelle est la cause probable ?", "Unos datos con `collected_by: ORCID:0000-0002-1825-0097` validan, pero la URI en la salida RDF es errónea. ¿Cuál es la causa probable?"],
    a: ["The `ORCID` prefix is declared with a wrong expansion in `prefixes`", "Le préfixe `ORCID` est déclaré avec une mauvaise expansion dans `prefixes`", "El prefijo `ORCID` está declarado con una expansión errónea en `prefixes`"],
    w: [["ORCID identifiers cannot be used in LinkML", "Les identifiants ORCID ne sont pas utilisables dans LinkML", "Los identificadores ORCID no se pueden usar en LinkML"], ["The value needs quotation marks", "La valeur doit être entre guillemets", "El valor necesita comillas"], ["`default_range` must be `uri`", "`default_range` doit valoir `uri`", "`default_range` debe ser `uri`"]],
    e: [
      "Validation checks the CURIE's form, not where it expands. A typo in the expansion silently mints URIs that no one else uses, which is why prefixes should come from a registry.",
      "La validation vérifie la forme du CURIE, pas son expansion. Une faute dans l'expansion crée en silence des URI que personne d'autre n'utilise, d'où l'intérêt de prendre les préfixes dans un registre.",
      "La validación comprueba la forma del CURIE, no su expansión. Un error en la expansión crea en silencio URI que nadie más usa; por eso conviene tomar los prefijos de un registro.",
    ],
  },
];

const classesExpert: LinkmlQuestion[] = [
  {
    id: "lm-classes-13",
    q: ["Why prefer mixins to several `is_a` parents?", "Pourquoi préférer les mixins à plusieurs parents `is_a` ?", "¿Por qué preferir los mixins a varios padres `is_a`?"],
    a: ["`is_a` takes one parent and keeps a tree; mixins add capabilities without diamond inheritance, and single-inheritance generators can still follow the tree", "`is_a` prend un parent et garde un arbre ; les mixins ajoutent des capacités sans héritage en losange, et les générateurs à héritage simple peuvent encore suivre l'arbre", "`is_a` toma un padre y mantiene un árbol; los mixins añaden capacidades sin herencia en diamante, y los generadores de herencia simple aún pueden seguir el árbol"],
    w: [["Mixins are faster to validate", "Les mixins se valident plus vite", "Los mixins se validan más rápido"], ["`is_a` is deprecated", "`is_a` est déprécié", "`is_a` está obsoleto"], ["Mixins are required for abstract classes", "Les mixins sont obligatoires pour les classes abstraites", "Los mixins son obligatorios para las clases abstractas"]],
    e: [
      "`is_a` accepts a single class, so a second parent is not even possible; mixins exist for exactly that need, and the documentation advises `is_a` between two mixins or between two ordinary classes only.",
      "`is_a` n'accepte qu'une classe, un second parent n'est donc même pas possible ; les mixins existent précisément pour ce besoin, et la documentation conseille `is_a` seulement entre deux mixins ou entre deux classes ordinaires.",
      "`is_a` acepta una sola clase, así que un segundo padre ni siquiera es posible; los mixins existen justo para eso, y la documentación aconseja `is_a` solo entre dos mixins o entre dos clases corrientes.",
    ],
  },
  {
    id: "lm-classes-14",
    q: ["A class uses `slot_usage` on a slot it does not have. What happens?", "Une classe utilise `slot_usage` sur un slot qu'elle n'a pas. Que se passe-t-il ?", "Una clase usa `slot_usage` en un slot que no tiene. ¿Qué pasa?"],
    a: ["It is a mistake that the linter's recommended rule `no_invalid_slot_usage` reports", "C'est une erreur que signale la règle recommandée `no_invalid_slot_usage` du linter", "Es un error que señala la regla recomendada `no_invalid_slot_usage` del linter"],
    w: [["The slot is added to the class silently", "Le slot est ajouté discrètement à la classe", "El slot se añade en silencio a la clase"], ["Every tool ignores it without notice", "Tous les outils l'ignorent sans rien dire", "Todas las herramientas lo ignoran sin avisar"], ["The slot becomes required in every class", "Le slot devient obligatoire dans toutes les classes", "El slot pasa a ser obligatorio en todas las clases"]],
    e: [
      "It usually comes from a typo or a slot removed from `slots`. List the slot in the class (or its parents) first; `slot_usage` only refines what the class already has.",
      "Elle vient en général d'une faute de frappe ou d'un slot retiré de `slots`. Liste d'abord le slot dans la classe (ou ses parents) ; `slot_usage` n'affine que ce que la classe a déjà.",
      "Suele venir de una errata o de un slot quitado de `slots`. Enumera primero el slot en la clase (o en sus padres); `slot_usage` solo refina lo que la clase ya tiene.",
    ],
  },
  {
    id: "lm-classes-15",
    q: ["`Instrument` inherits `name` from `NamedThing` and adds `pattern: \"^[A-Z]\"` with `slot_usage`. What must an instrument's name satisfy?", "`Instrument` hérite de `name` de `NamedThing` et ajoute `pattern: \"^[A-Z]\"` avec `slot_usage`. Que doit satisfaire le nom d'un instrument ?", "`Instrument` hereda `name` de `NamedThing` y añade `pattern: \"^[A-Z]\"` con `slot_usage`. ¿Qué debe cumplir el nombre de un instrumento?"],
    a: ["Everything `name` says in `NamedThing`, plus the pattern", "Tout ce que dit `name` dans `NamedThing`, plus le motif", "Todo lo que dice `name` en `NamedThing`, más el patrón"],
    w: [["Only the pattern: `slot_usage` replaces the inherited definition", "Seulement le motif : `slot_usage` remplace la définition héritée", "Solo el patrón: `slot_usage` sustituye la definición heredada"], ["Only the inherited definition: refinements apply to data of `NamedThing`", "Seulement la définition héritée : les affinements s'appliquent aux données de `NamedThing`", "Solo la definición heredada: los refinamientos se aplican a los datos de `NamedThing`"], ["Neither: the two conflict and the slot is dropped", "Ni l'un ni l'autre : les deux se contredisent et le slot est abandonné", "Ninguna: las dos chocan y el slot se descarta"]],
    e: [
      "Refinements combine with the inherited constraints. If `name` is required in `NamedThing`, an instrument's name is required and must start with a capital letter.",
      "Les affinements se combinent avec les contraintes héritées. Si `name` est obligatoire dans `NamedThing`, le nom d'un instrument est obligatoire et doit commencer par une majuscule.",
      "Los refinamientos se combinan con las restricciones heredadas. Si `name` es obligatorio en `NamedThing`, el nombre de un instrumento es obligatorio y debe empezar por mayúscula.",
    ],
  },
  {
    id: "lm-classes-16",
    q: ["What does `class_ancestors(\"Instrument\")` return in `SchemaView`?", "Que renvoie `class_ancestors(\"Instrument\")` dans `SchemaView` ?", "¿Qué devuelve `class_ancestors(\"Instrument\")` en `SchemaView`?"],
    a: ["The classes `Instrument` inherits from, through `is_a` and mixins", "Les classes dont hérite `Instrument`, par `is_a` et les mixins", "Las clases de las que hereda `Instrument`, por `is_a` y los mixins"],
    w: [["The subclasses of `Instrument`", "Les sous-classes d'`Instrument`", "Las subclases de `Instrument`"], ["The slots `Instrument` inherits", "Les slots dont hérite `Instrument`", "Los slots que hereda `Instrument`"], ["The schemas that import `Instrument`", "Les schémas qui importent `Instrument`", "Los esquemas que importan `Instrument`"]],
    e: [
      "Options choose whether to follow mixins and `is_a` and whether to include the class itself. The opposite direction is `class_descendants`, and the slots are `class_induced_slots`.",
      "Des options choisissent de suivre ou non les mixins et `is_a`, et d'inclure ou non la classe elle-même. Le sens inverse est `class_descendants`, et les slots sont `class_induced_slots`.",
      "Unas opciones eligen si seguir los mixins e `is_a` y si incluir la propia clase. La dirección contraria es `class_descendants`, y los slots son `class_induced_slots`.",
    ],
  },
];

const typesExpert: LinkmlQuestion[] = [
  {
    id: "lm-types-13",
    q: ["Two schemas call the same state `FROZEN` and `DEEP_FROZEN`. How can tools tell they mean the same thing?", "Deux schémas appellent le même état `FROZEN` et `DEEP_FROZEN`. Comment les outils peuvent-ils savoir que c'est la même chose ?", "Dos esquemas llaman al mismo estado `FROZEN` y `DEEP_FROZEN`. ¿Cómo pueden saber las herramientas que es lo mismo?"],
    a: ["Both permissible values carry the same `meaning` CURIE", "Les deux valeurs permises portent la même `meaning` en CURIE", "Los dos valores permitidos llevan la misma `meaning` en CURIE"],
    w: [["Their descriptions use the same words", "Leurs descriptions emploient les mêmes mots", "Sus descripciones usan las mismas palabras"], ["They are at the same position in their enums", "Elles sont à la même position dans leurs enums", "Están en la misma posición en sus enums"], ["Both enums use `equals_string`", "Les deux enums utilisent `equals_string`", "Los dos enums usan `equals_string`"]],
    e: [
      "The value names are local labels; the `meaning` is a shared identifier from an ontology. Matching on it is reliable where matching names or texts is guesswork.",
      "Les noms des valeurs sont des étiquettes locales ; la `meaning` est un identifiant partagé venant d'une ontologie. Faire correspondre par elle est fiable, là où comparer noms ou textes reste approximatif.",
      "Los nombres de los valores son etiquetas locales; la `meaning` es un identificador compartido de una ontología. Hacer corresponder por ella es fiable, mientras que comparar nombres o textos es adivinar.",
    ],
  },
  {
    id: "lm-types-14",
    q: ["Which construction expresses \"every neuron type except one branch\"?", "Quelle construction exprime « tous les types de neurones sauf une branche » ?", "¿Qué construcción expresa «todos los tipos de neurona salvo una rama»?"],
    a: ["An enum that includes one `reachable_from` set and subtracts another with `minus`", "Un enum qui inclut un ensemble `reachable_from` et en retire un autre avec `minus`", "Un enum que incluye un conjunto `reachable_from` y resta otro con `minus`"],
    w: [["Two enums combined on the slot with `any_of`", "Deux enums combinés sur le slot avec `any_of`", "Dos enums combinados en el slot con `any_of`"], ["A `pattern` on the enum's values", "Un `pattern` sur les valeurs de l'enum", "Un `pattern` sobre los valores del enum"], ["`permissible_values` whose descriptions say which to avoid", "Des `permissible_values` dont les descriptions disent lesquelles éviter", "`permissible_values` cuyas descripciones dicen cuáles evitar"]],
    e: [
      "`include` and `minus` combine sets of terms, each given by `reachable_from`, `concepts` or explicit values, and `inherits` extends another enum.",
      "`include` et `minus` combinent des ensembles de termes, chacun donné par `reachable_from`, `concepts` ou des valeurs explicites, et `inherits` étend un autre enum.",
      "`include` y `minus` combinan conjuntos de términos, cada uno dado por `reachable_from`, `concepts` o valores explícitos, e `inherits` amplía otro enum.",
    ],
  },
  {
    id: "lm-types-15",
    q: ["Which XML Schema type does the built-in `datetime` map to?", "À quel type XML Schema correspond le type intégré `datetime` ?", "¿A qué tipo XML Schema corresponde el tipo integrado `datetime`?"],
    a: ["`xsd:dateTime`", "`xsd:dateTime`", "`xsd:dateTime`"],
    w: [["`xsd:date`", "`xsd:date`", "`xsd:date`"], ["`xsd:string`", "`xsd:string`", "`xsd:string`"], ["`xsd:time`", "`xsd:time`", "`xsd:time`"]],
    e: [
      "Each built-in type has a `uri`: `date` is `xsd:date`, `datetime` is `xsd:dateTime`, `time` is `xsd:time`. RDF output types the literals with them.",
      "Chaque type intégré a une `uri` : `date` est `xsd:date`, `datetime` est `xsd:dateTime`, `time` est `xsd:time`. La sortie RDF type les littéraux avec elles.",
      "Cada tipo integrado tiene una `uri`: `date` es `xsd:date`, `datetime` es `xsd:dateTime`, `time` es `xsd:time`. La salida RDF tipa los literales con ellas.",
    ],
  },
  {
    id: "lm-types-16",
    q: ["A slot holds identifiers that may be blank nodes in RDF. Which built-in type fits?", "Un slot contient des identifiants qui peuvent être des nœuds anonymes en RDF. Quel type intégré convient ?", "Un slot contiene identificadores que pueden ser nodos en blanco en RDF. ¿Qué tipo integrado encaja?"],
    a: ["`nodeidentifier`", "`nodeidentifier`", "`nodeidentifier`"],
    w: [["`objectidentifier`", "`objectidentifier`", "`objectidentifier`"], ["`uri`", "`uri`", "`uri`"], ["`curie`", "`curie`", "`curie`"]],
    e: [
      "`nodeidentifier` maps to `shex:nonLiteral`, a URI or a blank node; `objectidentifier` maps to `shex:iri` and admits only URIs, like `uri`.",
      "`nodeidentifier` correspond à `shex:nonLiteral`, une URI ou un nœud anonyme ; `objectidentifier` correspond à `shex:iri` et n'admet que des URI, comme `uri`.",
      "`nodeidentifier` corresponde a `shex:nonLiteral`, una URI o un nodo en blanco; `objectidentifier` corresponde a `shex:iri` y solo admite URI, como `uri`.",
    ],
  },
];

const constraintsExpert: LinkmlQuestion[] = [
  {
    id: "lm-constraints-13",
    q: ["Why test rules and expressions before relying on them?", "Pourquoi tester règles et expressions avant de compter dessus ?", "¿Por qué probar reglas y expresiones antes de contar con ellas?"],
    a: ["They are marked experimental, and support differs between validators and generators", "Elles sont marquées expérimentales, et leur prise en charge diffère selon les validateurs et les générateurs", "Están marcadas como experimentales, y su soporte varía entre validadores y generadores"],
    w: [["Rules slow every validation down tenfold", "Les règles ralentissent dix fois chaque validation", "Las reglas multiplican por diez el tiempo de validación"], ["Rules work only in Python", "Les règles ne marchent qu'en Python", "Las reglas solo funcionan en Python"], ["Rules are deprecated and will be removed", "Les règles sont dépréciées et seront retirées", "Las reglas están obsoletas y se eliminarán"]],
    e: [
      "A rule that one validator ignores gives a false sense of safety. Write a test with data that should fail, and check that your chosen validator rejects it.",
      "Une règle qu'un validateur ignore donne un faux sentiment de sécurité. Écris un test avec des données qui doivent échouer, et vérifie que le validateur choisi les refuse.",
      "Una regla que un validador ignora da una falsa sensación de seguridad. Escribe una prueba con datos que deban fallar, y comprueba que el validador elegido los rechaza.",
    ],
  },
  {
    id: "lm-constraints-14",
    q: ["`equals_expression: \"{volume_ml} * 1000\"` is set on `volume_ul`. What does it state?", "`equals_expression: \"{volume_ml} * 1000\"` est placé sur `volume_ul`. Qu'énonce-t-il ?", "`equals_expression: \"{volume_ml} * 1000\"` está en `volume_ul`. ¿Qué afirma?"],
    a: ["`volume_ul` equals `volume_ml` times 1000; tools may compute or check it", "`volume_ul` vaut `volume_ml` fois 1000 ; les outils peuvent le calculer ou le vérifier", "`volume_ul` es `volume_ml` por 1000; las herramientas pueden calcularlo o comprobarlo"],
    w: [["It multiplies `volume_ml` by 1000 in the stored data", "Elle multiplie `volume_ml` par 1000 dans les données stockées", "Multiplica `volume_ml` por 1000 en los datos guardados"], ["It is a pattern that `volume_ul` must match", "C'est un motif que `volume_ul` doit satisfaire", "Es un patrón que `volume_ul` debe cumplir"], ["It gives `volume_ul` a default only when `volume_ml` is absent", "Elle donne une valeur par défaut à `volume_ul` seulement quand `volume_ml` est absent", "Da un valor por defecto a `volume_ul` solo cuando falta `volume_ml`"]],
    e: [
      "An expression derives a slot from others; inference tools can fill it in, validators can check consistency. Like rules, it is experimental.",
      "Une expression dérive un slot d'autres ; des outils d'inférence peuvent le remplir, des validateurs vérifier la cohérence. Comme les règles, elle est expérimentale.",
      "Una expresión deriva un slot de otros; las herramientas de inferencia pueden rellenarlo y los validadores comprobar la coherencia. Como las reglas, es experimental.",
    ],
  },
  {
    id: "lm-constraints-15",
    q: ["Which keyword requires exactly one of several conditions to hold?", "Quel mot-clé exige qu'exactement une de plusieurs conditions soit remplie ?", "¿Qué palabra clave exige que se cumpla exactamente una de varias condiciones?"],
    a: ["`exactly_one_of`", "`exactly_one_of`", "`exactly_one_of`"],
    w: [["`any_of`", "`any_of`", "`any_of`"], ["`all_of`", "`all_of`", "`all_of`"], ["`none_of`", "`none_of`", "`none_of`"]],
    e: [
      "`any_of` needs at least one, `all_of` all, `none_of` none, `exactly_one_of` one and only one: useful when, say, a sample has either a volume or a mass, never both.",
      "`any_of` en demande au moins une, `all_of` toutes, `none_of` aucune, `exactly_one_of` une et une seule : utile quand, par exemple, un échantillon a soit un volume, soit une masse, jamais les deux.",
      "`any_of` pide al menos una, `all_of` todas, `none_of` ninguna, `exactly_one_of` una y solo una: útil cuando, por ejemplo, una muestra tiene un volumen o una masa, nunca las dos.",
    ],
  },
  {
    id: "lm-constraints-16",
    q: ["Besides uniqueness within its list, what does a `key` slot imply?", "Outre l'unicité dans sa liste, qu'implique un slot `key` ?", "Además de la unicidad dentro de su lista, ¿qué implica un slot `key`?"],
    a: ["It is required, and it lets an inlined list be written as a dictionary keyed by it", "Il est obligatoire, et il permet d'écrire une liste imbriquée comme un dictionnaire indexé par lui", "Es obligatorio, y permite escribir una lista anidada como un diccionario indexado por él"],
    w: [["It becomes the object's URI everywhere", "Il devient partout l'URI de l'objet", "Se convierte en la URI del objeto en todas partes"], ["It makes the class abstract", "Il rend la classe abstraite", "Hace abstracta la clase"], ["It allows references from anywhere in the data", "Il permet des références depuis n'importe où dans les données", "Permite referencias desde cualquier parte de los datos"]],
    e: [
      "References from anywhere need an `identifier`, which is unique globally; a `key` serves within one container, for example the name of a setting in a list of settings.",
      "Les références depuis n'importe où demandent un `identifier`, unique globalement ; une `key` sert dans un seul conteneur, par exemple le nom d'un réglage dans une liste de réglages.",
      "Las referencias desde cualquier parte necesitan un `identifier`, único globalmente; una `key` sirve dentro de un contenedor, por ejemplo el nombre de un ajuste en una lista de ajustes.",
    ],
  },
];

const dataExpert: LinkmlQuestion[] = [
  {
    id: "lm-data-13",
    q: ["A class has a key slot and one other slot. What compact form may an inlined dictionary of it take?", "Une classe a un slot clé et un seul autre slot. Quelle forme compacte peut prendre un dictionnaire imbriqué de cette classe ?", "Una clase tiene un slot clave y un solo slot más. ¿Qué forma compacta puede tomar un diccionario anidado de esa clase?"],
    a: ["Each key maps directly to the value of the other slot, as in `row: \"[A-H]\"`", "Chaque clé correspond directement à la valeur de l'autre slot, comme dans `row: \"[A-H]\"`", "Cada clave corresponde directamente al valor del otro slot, como en `row: \"[A-H]\"`"],
    w: [["Each key maps to an empty object", "Chaque clé correspond à un objet vide", "Cada clave corresponde a un objeto vacío"], ["The keys are written as a list", "Les clés s'écrivent en liste", "Las claves se escriben como lista"], ["No compact form exists", "Aucune forme compacte n'existe", "No existe forma compacta"]],
    e: [
      "This simple-dictionary form suits settings, prefixes and other name-value pairs; the full form with nested objects stays valid.",
      "Cette forme de dictionnaire simple convient aux réglages, préfixes et autres paires nom-valeur ; la forme complète avec objets imbriqués reste valable.",
      "Esta forma de diccionario simple encaja con ajustes, prefijos y otros pares nombre-valor; la forma completa con objetos anidados sigue siendo válida.",
    ],
  },
  {
    id: "lm-data-14",
    q: ["When should a slot whose range has an identifier be set `inlined: true`?", "Quand mettre `inlined: true` sur un slot dont le range a un identifiant ?", "¿Cuándo poner `inlined: true` en un slot cuyo range tiene identificador?"],
    a: ["When the object is owned by its parent and never shared, so writing it in place is clearer", "Quand l'objet appartient à son parent et n'est jamais partagé, si bien que l'écrire sur place est plus clair", "Cuando el objeto pertenece a su padre y nunca se comparte, así que escribirlo en su sitio es más claro"],
    w: [["Always, because references are slower to validate", "Toujours, parce que les références se valident plus lentement", "Siempre, porque las referencias se validan más despacio"], ["When the object is shared by many parents", "Quand l'objet est partagé par beaucoup de parents", "Cuando muchos padres comparten el objeto"], ["Never: such ranges must be referenced", "Jamais : ces ranges doivent être référencés", "Nunca: esos ranges deben referenciarse"]],
    e: [
      "A researcher who collects many samples is better described once and referenced; a well plate's wells, which belong to that plate alone, read naturally nested.",
      "Un chercheur qui collecte beaucoup d'échantillons est mieux décrit une fois et référencé ; les puits d'une plaque, qui n'appartiennent qu'à elle, se lisent naturellement imbriqués.",
      "Un investigador que recoge muchas muestras se describe mejor una vez y se referencia; los pocillos de una placa, que solo le pertenecen a ella, se leen con naturalidad anidados.",
    ],
  },
  {
    id: "lm-data-15",
    q: ["Why keep validation settings in a configuration file rather than in command options?", "Pourquoi garder les réglages de validation dans un fichier de configuration plutôt qu'en options de commande ?", "¿Por qué guardar los ajustes de validación en un archivo de configuración en lugar de en opciones del comando?"],
    a: ["The schema, target class, data sources and plugins are written once and run the same way locally and in CI", "Schéma, classe cible, sources de données et plugins sont écrits une fois et s'exécutent de la même façon en local et en CI", "Esquema, clase objetivo, fuentes de datos y plugins se escriben una vez y se ejecutan igual en local y en CI"],
    w: [["Command options are deprecated", "Les options de commande sont dépréciées", "Las opciones del comando están obsoletas"], ["Only a configuration file can validate TSV", "Seul un fichier de configuration peut valider du TSV", "Solo un archivo de configuración puede validar TSV"], ["The file makes validation faster", "Le fichier accélère la validation", "El archivo acelera la validación"]],
    e: [
      "Plugin options such as `closed: true` have no short command form, and a file under version control documents exactly which checks the project relies on.",
      "Les options de plugin comme `closed: true` n'ont pas de forme courte en commande, et un fichier sous contrôle de version documente exactement les vérifications dont dépend le projet.",
      "Las opciones de plugin como `closed: true` no tienen forma corta en el comando, y un archivo bajo control de versiones documenta exactamente las comprobaciones de las que depende el proyecto.",
    ],
  },
  {
    id: "lm-data-16",
    q: ["Data is converted to RDF and some nested objects have no identifier. What do they become?", "Des données sont converties en RDF et certains objets imbriqués n'ont pas d'identifiant. Que deviennent-ils ?", "Unos datos se convierten a RDF y algunos objetos anidados no tienen identificador. ¿En qué se convierten?"],
    a: ["Blank nodes, which other graphs cannot refer to", "Des nœuds anonymes, auxquels d'autres graphes ne peuvent pas renvoyer", "Nodos en blanco, a los que otros grafos no pueden remitir"],
    w: [["URIs made from their position in the file", "Des URI tirées de leur position dans le fichier", "URI sacadas de su posición en el archivo"], ["Nothing: the conversion fails", "Rien : la conversion échoue", "Nada: la conversión falla"], ["String literals holding their YAML", "Des littéraux texte contenant leur YAML", "Literales de texto con su YAML"]],
    e: [
      "Objects that others must point to, such as people or samples, need an identifier; small owned objects such as an address can stay anonymous.",
      "Les objets que d'autres doivent désigner, comme des personnes ou des échantillons, ont besoin d'un identifiant ; de petits objets possédés comme une adresse peuvent rester anonymes.",
      "Los objetos a los que otros deben apuntar, como personas o muestras, necesitan un identificador; objetos pequeños y propios como una dirección pueden quedar anónimos.",
    ],
  },
];

const generatorsExpert: LinkmlQuestion[] = [
  {
    id: "lm-generators-13",
    q: ["Generated files are committed to the repository. A pull request changes the schema only. What should CI catch?", "Les fichiers générés sont versionnés dans le dépôt. Une pull request ne modifie que le schéma. Que doit attraper la CI ?", "Los archivos generados están en el repositorio. Una pull request solo cambia el esquema. ¿Qué debe detectar la CI?"],
    a: ["That regenerating changes the committed files, meaning they have drifted from the schema", "Que la régénération modifie les fichiers versionnés, signe qu'ils ont dérivé par rapport au schéma", "Que regenerar cambia los archivos del repositorio, señal de que se han desviado del esquema"],
    w: [["Nothing: generated files never need checking", "Rien : les fichiers générés n'ont jamais besoin d'être vérifiés", "Nada: los archivos generados nunca necesitan comprobarse"], ["That the schema file is larger than before", "Que le fichier de schéma est plus gros qu'avant", "Que el archivo de esquema es más grande que antes"], ["That the generators' version changed", "Que la version des générateurs a changé", "Que la versión de los generadores cambió"]],
    e: [
      "Regenerate in CI and compare with what is committed; a difference fails the job. Either the generated files are rebuilt in the pull request or they are not committed at all.",
      "Régénérer en CI et comparer avec ce qui est versionné ; une différence fait échouer le job. Soit les fichiers générés sont reconstruits dans la pull request, soit ils ne sont pas versionnés du tout.",
      "Regenerar en CI y comparar con lo que está en el repositorio; una diferencia hace fallar el job. O los archivos generados se reconstruyen en la pull request, o no se versionan en absoluto.",
    ],
  },
  {
    id: "lm-generators-14",
    q: ["A knowledge graph must be checked against the model before loading. Which generator helps?", "Un graphe de connaissances doit être vérifié par rapport au modèle avant chargement. Quel générateur aide ?", "Un grafo de conocimiento debe comprobarse frente al modelo antes de cargarlo. ¿Qué generador ayuda?"],
    a: ["`gen-shacl`, whose shapes a SHACL engine checks against the graph", "`gen-shacl`, dont un moteur SHACL vérifie les formes sur le graphe", "`gen-shacl`, cuyas formas comprueba un motor SHACL sobre el grafo"],
    w: [["`gen-owl`, because an ontology rejects bad data", "`gen-owl`, parce qu'une ontologie refuse les mauvaises données", "`gen-owl`, porque una ontología rechaza los datos malos"], ["`gen-jsonld-context`, because contexts validate", "`gen-jsonld-context`, parce que les contextes valident", "`gen-jsonld-context`, porque los contextos validan"], ["`gen-erdiagram`, to compare by eye", "`gen-erdiagram`, pour comparer à l'œil", "`gen-erdiagram`, para comparar a ojo"]],
    e: [
      "OWL describes meaning for reasoning and assumes an open world: a missing value is unknown, not an error. SHACL shapes check closed constraints on a graph, as `linkml-validate` does on YAML.",
      "OWL décrit le sens pour le raisonnement et suppose un monde ouvert : une valeur absente est inconnue, pas une erreur. Les formes SHACL vérifient des contraintes fermées sur un graphe, comme `linkml-validate` sur du YAML.",
      "OWL describe el significado para razonar y supone un mundo abierto: un valor ausente es desconocido, no un error. Las formas SHACL comprueban restricciones cerradas sobre un grafo, como `linkml-validate` sobre YAML.",
    ],
  },
  {
    id: "lm-generators-15",
    q: ["A schema uses rules. Why check what each generator does with them?", "Un schéma utilise des règles. Pourquoi vérifier ce que chaque générateur en fait ?", "Un esquema usa reglas. ¿Por qué comprobar qué hace cada generador con ellas?"],
    a: ["Generators do not all support every construct; some carry rules over, others drop them", "Les générateurs ne prennent pas tous en charge chaque construction ; certains reportent les règles, d'autres les abandonnent", "No todos los generadores admiten cada construcción; unos trasladan las reglas, otros las descartan"],
    w: [["Rules make every generator fail", "Les règles font échouer tous les générateurs", "Las reglas hacen fallar a todos los generadores"], ["Generators turn rules into documentation only", "Les générateurs ne font des règles que de la documentation", "Los generadores solo convierten las reglas en documentación"], ["Rules must be repeated in each generated file", "Les règles doivent être répétées dans chaque fichier généré", "Las reglas deben repetirse en cada archivo generado"]],
    e: [
      "A constraint missing from the generated Pydantic code or SQL is not enforced there. Know which output enforces what, and test the important constraints in each.",
      "Une contrainte absente du code Pydantic ou du SQL généré n'y est pas appliquée. Sache quelle sortie applique quoi, et teste dans chacune les contraintes importantes.",
      "Una restricción que falta en el código Pydantic o el SQL generado no se aplica allí. Sabe qué salida aplica qué, y prueba en cada una las restricciones importantes.",
    ],
  },
  {
    id: "lm-generators-16",
    q: ["A front end in TypeScript and a Python API share one model. What does LinkML offer?", "Un front end en TypeScript et une API Python partagent un modèle. Que propose LinkML ?", "Un front end en TypeScript y una API Python comparten un modelo. ¿Qué ofrece LinkML?"],
    a: ["`gen-typescript` and `gen-pydantic` from the same schema, so both sides agree by construction", "`gen-typescript` et `gen-pydantic` à partir du même schéma, si bien que les deux côtés concordent par construction", "`gen-typescript` y `gen-pydantic` a partir del mismo esquema, así que los dos lados coinciden por construcción"],
    w: [["A converter from Python classes to TypeScript", "Un convertisseur de classes Python en TypeScript", "Un conversor de clases Python a TypeScript"], ["Nothing: LinkML targets Python only", "Rien : LinkML ne vise que Python", "Nada: LinkML solo apunta a Python"], ["A shared database the two must query", "Une base partagée que les deux doivent interroger", "Una base compartida que los dos deben consultar"]],
    e: [
      "Each side gets types in its own language from one source; a schema change shows up as a type error on whichever side has not caught up.",
      "Chaque côté reçoit des types dans son propre langage depuis une seule source ; une modification du schéma apparaît comme une erreur de type du côté qui n'a pas suivi.",
      "Cada lado recibe tipos en su propio lenguaje desde una sola fuente; un cambio del esquema aparece como error de tipo en el lado que no se ha puesto al día.",
    ],
  },
];

const semanticsExpert: LinkmlQuestion[] = [
  {
    id: "lm-semantics-13",
    q: ["Data holds `collected_by: ORCID:0000-0002-1825-0097` and the prefix is declared correctly. What is the researcher's subject URI in RDF?", "Les données contiennent `collected_by: ORCID:0000-0002-1825-0097` et le préfixe est déclaré correctement. Quelle est l'URI sujet du chercheur en RDF ?", "Los datos contienen `collected_by: ORCID:0000-0002-1825-0097` y el prefijo está bien declarado. ¿Cuál es la URI sujeto del investigador en RDF?"],
    a: ["`https://orcid.org/0000-0002-1825-0097`", "`https://orcid.org/0000-0002-1825-0097`", "`https://orcid.org/0000-0002-1825-0097`"],
    w: [["`labs:0000-0002-1825-0097`", "`labs:0000-0002-1825-0097`", "`labs:0000-0002-1825-0097`"], ["`https://example.org/labsamples/ORCID:0000-0002-1825-0097`", "`https://example.org/labsamples/ORCID:0000-0002-1825-0097`", "`https://example.org/labsamples/ORCID:0000-0002-1825-0097`"], ["A blank node", "Un nœud anonyme", "Un nodo en blanco"]],
    e: [
      "The identifier is a CURIE, so it expands with the `ORCID` prefix to the URI that every other dataset uses for that person.",
      "L'identifiant est un CURIE, donc il se développe avec le préfixe `ORCID` en l'URI que tout autre jeu de données emploie pour cette personne.",
      "El identificador es un CURIE, así que se expande con el prefijo `ORCID` a la URI que usa cualquier otro conjunto de datos para esa persona.",
    ],
  },
  {
    id: "lm-semantics-14",
    q: ["`A` has `broad_mappings: [B]`. What may a tool conclude?", "`A` a `broad_mappings: [B]`. Que peut conclure un outil ?", "`A` tiene `broad_mappings: [B]`. ¿Qué puede concluir una herramienta?"],
    a: ["Data about `A` can be counted as data about `B`, but not the reverse", "Des données sur `A` peuvent compter comme données sur `B`, mais pas l'inverse", "Los datos sobre `A` pueden contar como datos sobre `B`, pero no al revés"],
    w: [["`A` and `B` are interchangeable", "`A` et `B` sont interchangeables", "`A` y `B` son intercambiables"], ["Data about `B` can be counted as data about `A`", "Des données sur `B` peuvent compter comme données sur `A`", "Los datos sobre `B` pueden contar como datos sobre `A`"], ["Nothing: broad mappings carry no meaning", "Rien : les mappings larges n'ont pas de sens", "Nada: los mappings amplios no tienen significado"]],
    e: [
      "`B` is broader, so everything that is an `A` falls under `B`. Merging the other way would claim more than is true.",
      "`B` est plus large, donc tout ce qui est un `A` tombe sous `B`. Fusionner dans l'autre sens prétendrait plus que ce qui est vrai.",
      "`B` es más amplio, así que todo lo que es un `A` cae bajo `B`. Fusionar en el otro sentido afirmaría más de lo que es cierto.",
    ],
  },
  {
    id: "lm-semantics-15",
    q: ["A class should be typed as `schema:Person` in RDF and also be noted as equivalent to `foaf:Person`. How?", "Une classe doit être typée `schema:Person` en RDF et notée aussi comme équivalente à `foaf:Person`. Comment ?", "Una clase debe tiparse como `schema:Person` en RDF y anotarse también como equivalente a `foaf:Person`. ¿Cómo?"],
    a: ["`class_uri: schema:Person` and `exact_mappings: [foaf:Person]`", "`class_uri: schema:Person` et `exact_mappings: [foaf:Person]`", "`class_uri: schema:Person` y `exact_mappings: [foaf:Person]`"],
    w: [["Two `class_uri` entries", "Deux entrées `class_uri`", "Dos entradas `class_uri`"], ["`exact_mappings` with both terms and no `class_uri`", "`exact_mappings` avec les deux termes et sans `class_uri`", "`exact_mappings` con los dos términos y sin `class_uri`"], ["`is_a: schema:Person` and `mixins: [foaf:Person]`", "`is_a: schema:Person` et `mixins: [foaf:Person]`", "`is_a: schema:Person` y `mixins: [foaf:Person]`"]],
    e: [
      "An element has one URI, its identity; mappings record any number of relations. `is_a` and `mixins` name classes of the schema, not external terms.",
      "Un élément a une URI, son identité ; les mappings consignent autant de relations qu'il faut. `is_a` et `mixins` nomment des classes du schéma, pas des termes externes.",
      "Un elemento tiene una URI, su identidad; los mappings registran tantas relaciones como haga falta. `is_a` y `mixins` nombran clases del esquema, no términos externos.",
    ],
  },
  {
    id: "lm-semantics-16",
    q: ["The linter's `canonical_prefixes` rule reports `GO`. What does that usually mean?", "La règle `canonical_prefixes` du linter signale `GO`. Qu'est-ce que cela signifie en général ?", "La regla `canonical_prefixes` del linter señala `GO`. ¿Qué suele significar?"],
    a: ["The schema expands `GO` differently from the community registries", "Le schéma développe `GO` autrement que les registres de la communauté", "El esquema expande `GO` de forma distinta a los registros de la comunidad"],
    w: [["`GO` is not allowed as a prefix name", "`GO` n'est pas autorisé comme nom de préfixe", "`GO` no está permitido como nombre de prefijo"], ["No data uses `GO`", "Aucune donnée n'utilise `GO`", "Ningún dato usa `GO`"], ["`GO` must be written in lower case", "`GO` doit s'écrire en minuscules", "`GO` debe escribirse en minúsculas"]],
    e: [
      "Using the registry's expansion makes the schema's URIs match everyone else's. Fix the expansion rather than silencing the rule.",
      "Prendre l'expansion du registre fait correspondre les URI du schéma à celles de tous les autres. Corrige l'expansion plutôt que de faire taire la règle.",
      "Usar la expansión del registro hace que las URI del esquema coincidan con las de todos. Corrige la expansión en lugar de silenciar la regla.",
    ],
  },
];

const practiceExpert: LinkmlQuestion[] = [
  {
    id: "lm-practice-13",
    q: ["A team wants badly named classes and slots to fail CI. What goes in `.linkmllint.yaml`?", "Une équipe veut que les classes et slots mal nommés fassent échouer la CI. Que mettre dans `.linkmllint.yaml` ?", "Un equipo quiere que las clases y slots mal nombrados hagan fallar la CI. ¿Qué va en `.linkmllint.yaml`?"],
    a: ["The rule `standard_naming` with `level: error`", "La règle `standard_naming` avec `level: error`", "La regla `standard_naming` con `level: error`"],
    w: [["The rule `tree_root_class` with `level: disabled`", "La règle `tree_root_class` avec `level: disabled`", "La regla `tree_root_class` con `level: disabled`"], ["The rule `recommended` with `level: warning`", "La règle `recommended` avec `level: warning`", "La regla `recommended` con `level: warning`"], ["The rule `no_empty_title` with `level: error`", "La règle `no_empty_title` avec `level: error`", "La regla `no_empty_title` con `level: error`"]],
    e: [
      "`standard_naming` checks `CamelCase` classes and enums and `snake_case` slots. At error level it makes the linter exit with 2, which fails the job.",
      "`standard_naming` vérifie les classes et enums en `CamelCase` et les slots en `snake_case`. Au niveau erreur, il fait sortir le linter avec 2, ce qui fait échouer le job.",
      "`standard_naming` comprueba las clases y enums en `CamelCase` y los slots en `snake_case`. En nivel error hace que el linter salga con 2, lo que hace fallar el job.",
    ],
  },
  {
    id: "lm-practice-14",
    q: ["A public-health lab wants spreadsheet-like data entry that checks each cell against the schema as people type. Which tool fits?", "Un laboratoire de santé publique veut une saisie façon tableur qui vérifie chaque cellule par rapport au schéma pendant la frappe. Quel outil convient ?", "Un laboratorio de salud pública quiere una entrada de datos tipo hoja de cálculo que compruebe cada celda frente al esquema mientras se escribe. ¿Qué herramienta encaja?"],
    a: ["DataHarmonizer, which is driven by a LinkML schema", "DataHarmonizer, piloté par un schéma LinkML", "DataHarmonizer, que funciona a partir de un esquema LinkML"],
    w: [["schemasheets, which validates data rows", "schemasheets, qui valide des lignes de données", "schemasheets, que valida filas de datos"], ["`gen-doc`, whose pages accept input", "`gen-doc`, dont les pages acceptent la saisie", "`gen-doc`, cuyas páginas aceptan entrada"], ["`schemauto generalize-tsv`, run on each save", "`schemauto generalize-tsv`, lancé à chaque enregistrement", "`schemauto generalize-tsv`, ejecutado en cada guardado"]],
    e: [
      "schemasheets writes the schema in a spreadsheet; DataHarmonizer is for entering the data itself, with the schema's columns, enums and patterns checked in place.",
      "schemasheets écrit le schéma dans un tableur ; DataHarmonizer sert à saisir les données elles-mêmes, avec colonnes, enums et motifs du schéma vérifiés sur place.",
      "schemasheets escribe el esquema en una hoja de cálculo; DataHarmonizer sirve para introducir los propios datos, con las columnas, enums y patrones del esquema comprobados en el sitio.",
    ],
  },
  {
    id: "lm-practice-15",
    q: ["Version 1.3.0 of a schema adds an optional slot. What is the next version number?", "La version 1.3.0 d'un schéma ajoute un slot facultatif. Quel est le numéro de version suivant ?", "La versión 1.3.0 de un esquema añade un slot opcional. ¿Cuál es el número de versión siguiente?"],
    a: ["1.4.0", "1.4.0", "1.4.0"],
    w: [["2.0.0", "2.0.0", "2.0.0"], ["1.3.1", "1.3.1", "1.3.1"], ["1.3.0, unchanged", "1.3.0, inchangé", "1.3.0, sin cambios"]],
    e: [
      "Existing data stays valid, so the change is backward compatible: a minor version. A required slot would break existing data and call for 2.0.0.",
      "Les données existantes restent valides, donc le changement est rétrocompatible : version mineure. Un slot obligatoire casserait les données existantes et demanderait 2.0.0.",
      "Los datos existentes siguen siendo válidos, así que el cambio es retrocompatible: versión menor. Un slot obligatorio rompería los datos existentes y pediría 2.0.0.",
    ],
  },
  {
    id: "lm-practice-16",
    q: ["How should the output of `schemauto annotate-schema` be treated?", "Comment traiter la sortie de `schemauto annotate-schema` ?", "¿Cómo tratar la salida de `schemauto annotate-schema`?"],
    a: ["As suggested mappings to read and correct before they go into the schema", "Comme des correspondances suggérées à relire et corriger avant de les mettre dans le schéma", "Como correspondencias sugeridas que hay que revisar y corregir antes de ponerlas en el esquema"],
    w: [["As final: the tool checks each term against the ontology", "Comme définitive : l'outil vérifie chaque terme dans l'ontologie", "Como definitiva: la herramienta comprueba cada término en la ontología"], ["As documentation only, never as part of the schema", "Comme de la documentation seulement, jamais comme partie du schéma", "Solo como documentación, nunca como parte del esquema"], ["As a replacement for `linkml-lint`", "Comme remplaçant de `linkml-lint`", "Como sustituto de `linkml-lint`"]],
    e: [
      "Matching by labels finds candidates, not certainties: a wrong `meaning` or exact mapping spreads into every graph built from the data.",
      "Rapprocher par libellés trouve des candidats, pas des certitudes : une `meaning` ou un mapping exact erroné se propage dans chaque graphe construit à partir des données.",
      "Emparejar por etiquetas encuentra candidatos, no certezas: una `meaning` o un mapping exacto erróneo se propaga a cada grafo construido con los datos.",
    ],
  },
];

export const schema = { schemaExpert };
export const classes = { classesExpert };
export const types = { typesExpert };
export const constraints = { constraintsExpert };
export const data = { dataExpert };
export const generators = { generatorsExpert };
export const semantics = { semanticsExpert };
export const practice = { practiceExpert };

/**
 * LinkML, Débutant: what LinkML is and the schema header, classes and slots, types and enums, the first constraints, data and validation, the first generators, CURIEs and URIs, and the project tools.
 * Code between backticks is the same in the three languages.
 */
import type { LinuxQuestion as LinkmlQuestion } from "../linux/types";

const schemaBasics: LinkmlQuestion[] = [
  {
    id: "lm-schema-01",
    q: ["What is LinkML?", "Qu'est-ce que LinkML ?", "¿Qué es LinkML?"],
    a: ["A language for describing data models in YAML, from which validators, code and other schema formats are generated", "Un langage pour décrire des modèles de données en YAML, dont on génère validateurs, code et autres formats de schéma", "Un lenguaje para describir modelos de datos en YAML, del que se generan validadores, código y otros formatos de esquema"],
    w: [["A database engine for linked data", "Un moteur de base de données pour les données liées", "Un motor de base de datos para datos enlazados"], ["A programming language compiled to Python", "Un langage de programmation compilé en Python", "Un lenguaje de programación compilado a Python"], ["A graphical editor for diagrams", "Un éditeur graphique de diagrammes", "Un editor gráfico de diagramas"]],
    e: [
      "LinkML, the Linked Data Modeling Language, puts the description of the data in one schema; JSON Schema, Python and Pydantic classes, SQL, documentation and RDF are generated from it instead of being written by hand.",
      "LinkML, le Linked Data Modeling Language, met la description des données dans un seul schéma ; JSON Schema, classes Python et Pydantic, SQL, documentation et RDF en sont générés au lieu d'être écrits à la main.",
      "LinkML, el Linked Data Modeling Language, pone la descripción de los datos en un solo esquema; JSON Schema, clases Python y Pydantic, SQL, documentación y RDF se generan a partir de él en lugar de escribirse a mano.",
    ],
  },
  {
    id: "lm-schema-02",
    q: ["Which two header fields must every LinkML schema have?", "Quels deux champs d'en-tête tout schéma LinkML doit-il avoir ?", "¿Qué dos campos de cabecera debe tener todo esquema LinkML?"],
    a: ["`id` and `name`", "`id` et `name`", "`id` y `name`"],
    w: [["`title` and `version`", "`title` et `version`", "`title` y `version`"], ["`classes` and `slots`", "`classes` et `slots`", "`classes` y `slots`"], ["`prefixes` and `imports`", "`prefixes` et `imports`", "`prefixes` e `imports`"]],
    e: [
      "`id` is the schema's URI and `name` its short name. A title, a version and a description are strongly advised, and almost every schema has prefixes and imports, but only the first two are required.",
      "`id` est l'URI du schéma et `name` son nom court. Un titre, une version et une description sont vivement conseillés, et presque tout schéma a des préfixes et des imports, mais seuls les deux premiers sont obligatoires.",
      "`id` es la URI del esquema y `name` su nombre corto. Un título, una versión y una descripción son muy recomendables, y casi todo esquema tiene prefijos e imports, pero solo los dos primeros son obligatorios.",
    ],
  },
  {
    id: "lm-schema-03",
    q: ["What does `imports: [linkml:types]` bring into a schema?", "Qu'apporte `imports: [linkml:types]` dans un schéma ?", "¿Qué aporta `imports: [linkml:types]` a un esquema?"],
    a: ["The built-in types, such as `string`, `integer` and `date`", "Les types intégrés, comme `string`, `integer` et `date`", "Los tipos integrados, como `string`, `integer` y `date`"],
    w: [["Every class of the Biolink Model, and also `Person`, `Thing` and `Agent`", "Toutes les classes du Biolink Model, et aussi `Person`, `Thing` et `Agent`", "Todas las clases del Biolink Model, y también `Person`, `Thing` y `Agent`"], ["The Python runtime, with `pydantic`, `rdflib` and `jsonschema`", "Le runtime Python, avec `pydantic`, `rdflib` et `jsonschema`", "El runtime de Python, con `pydantic`, `rdflib` y `jsonschema`"], ["The default validator plugins, such as `closed`, `strict` and `lenient`", "Les plugins de validation par défaut, comme `closed`, `strict` et `lenient`", "Los plugins de validación por defecto, como `closed`, `strict` y `lenient`"]],
    e: [
      "The types are themselves defined in a small LinkML schema. Without this import, a slot with a range such as `date` refers to something the schema does not know.",
      "Les types sont eux-mêmes définis dans un petit schéma LinkML. Sans cet import, un slot avec un range comme `date` renvoie à quelque chose que le schéma ne connaît pas.",
      "Los tipos se definen a su vez en un pequeño esquema LinkML. Sin este import, un slot con un range como `date` remite a algo que el esquema no conoce.",
    ],
  },
  {
    id: "lm-schema-04",
    q: ["Which command checks `data.yaml` against `schema.yaml`?", "Quelle commande vérifie `data.yaml` par rapport à `schema.yaml` ?", "¿Qué comando comprueba `data.yaml` con `schema.yaml`?"],
    a: ["`linkml-validate -s schema.yaml data.yaml`", "`linkml-validate -s schema.yaml data.yaml`", "`linkml-validate -s schema.yaml data.yaml`"],
    w: [["`gen-json-schema data.yaml`", "`gen-json-schema data.yaml`", "`gen-json-schema data.yaml`"], ["`linkml-convert data.yaml`", "`linkml-convert data.yaml`", "`linkml-convert data.yaml`"], ["`pip install schema.yaml`", "`pip install schema.yaml`", "`pip install schema.yaml`"]],
    e: [
      "`linkml-validate` answers that no issues were found, or lists each problem with its path in the data. `gen-json-schema` turns a schema into JSON Schema, and `linkml-convert` changes the format of data.",
      "`linkml-validate` répond qu'aucun problème n'a été trouvé, ou liste chaque problème avec son chemin dans les données. `gen-json-schema` transforme un schéma en JSON Schema, et `linkml-convert` change le format des données.",
      "`linkml-validate` responde que no se encontró ningún problema, o enumera cada problema con su ruta en los datos. `gen-json-schema` convierte un esquema en JSON Schema, y `linkml-convert` cambia el formato de los datos.",
    ],
  },
];

const classesBasics: LinkmlQuestion[] = [
  {
    id: "lm-classes-01",
    q: ["What is the difference between a slot and an attribute?", "Quelle est la différence entre un slot et un attribut ?", "¿Qué diferencia hay entre un slot y un atributo?"],
    a: ["A slot is defined once at the top level and reused by classes; an attribute is declared inside one class only", "Un slot se définit une fois au premier niveau et se réutilise dans les classes ; un attribut se déclare dans une seule classe", "Un slot se define una vez en el nivel superior y lo reutilizan las clases; un atributo se declara dentro de una sola clase"],
    w: [["Attributes are required, slots are optional", "Les attributs sont obligatoires, les slots facultatifs", "Los atributos son obligatorios, los slots opcionales"], ["Slots hold numbers, attributes hold text", "Les slots contiennent des nombres, les attributs du texte", "Los slots contienen números, los atributos texto"], ["Attributes belong to enums, slots to classes", "Les attributs appartiennent aux enums, les slots aux classes", "Los atributos pertenecen a los enums, los slots a las clases"]],
    e: [
      "Shared fields such as `id` or `name` belong under `slots`, listed by every class that uses them. An attribute, under a class's `attributes`, is quicker to write but cannot be reused.",
      "Les champs partagés comme `id` ou `name` vont sous `slots`, listés par chaque classe qui les utilise. Un attribut, sous les `attributes` d'une classe, s'écrit plus vite mais ne se réutilise pas.",
      "Los campos compartidos como `id` o `name` van bajo `slots`, enumerados por cada clase que los usa. Un atributo, bajo los `attributes` de una clase, se escribe más rápido pero no se reutiliza.",
    ],
  },
  {
    id: "lm-classes-02",
    q: ["What does `is_a: NamedThing` in the class `Instrument` mean?", "Que signifie `is_a: NamedThing` dans la classe `Instrument` ?", "¿Qué significa `is_a: NamedThing` en la clase `Instrument`?"],
    a: ["`Instrument` is a kind of `NamedThing` and inherits all its slots", "`Instrument` est une sorte de `NamedThing` et hérite de tous ses slots", "`Instrument` es un tipo de `NamedThing` y hereda todos sus slots"],
    w: [["`Instrument` contains a `NamedThing` as a nested object", "`Instrument` contient un `NamedThing` comme objet imbriqué", "`Instrument` contiene un `NamedThing` como objeto anidado"], ["`Instrument` is another name for `NamedThing`", "`Instrument` est un autre nom de `NamedThing`", "`Instrument` es otro nombre de `NamedThing`"], ["`NamedThing` inherits the slots of `Instrument`", "`NamedThing` hérite des slots d'`Instrument`", "`NamedThing` hereda los slots de `Instrument`"]],
    e: [
      "`is_a` names a single parent: the child gets every slot of the parent and may add its own. Chains of `is_a` form a tree of classes.",
      "`is_a` nomme un seul parent : l'enfant reçoit tous les slots du parent et peut ajouter les siens. Les chaînes de `is_a` forment un arbre de classes.",
      "`is_a` nombra un solo padre: el hijo recibe todos los slots del padre y puede añadir los suyos. Las cadenas de `is_a` forman un árbol de clases.",
    ],
  },
  {
    id: "lm-classes-03",
    q: ["What does `multivalued: true` mean on a slot?", "Que signifie `multivalued: true` sur un slot ?", "¿Qué significa `multivalued: true` en un slot?"],
    a: ["The value is a list", "La valeur est une liste", "El valor es una lista"],
    w: [["The slot accepts several types at once", "Le slot accepte plusieurs types à la fois", "El slot acepta varios tipos a la vez"], ["The slot may be listed twice in a class", "Le slot peut être listé deux fois dans une classe", "El slot puede aparecer dos veces en una clase"], ["The slot is required", "Le slot est obligatoire", "El slot es obligatorio"]],
    e: [
      "A multivalued slot holds a list of values of its range: several aliases, several samples. Its length can be bounded with `minimum_cardinality` and `maximum_cardinality`.",
      "Un slot multivalué contient une liste de valeurs de son range : plusieurs alias, plusieurs échantillons. Sa longueur peut être bornée avec `minimum_cardinality` et `maximum_cardinality`.",
      "Un slot multivaluado contiene una lista de valores de su range: varios alias, varias muestras. Su longitud se puede limitar con `minimum_cardinality` y `maximum_cardinality`.",
    ],
  },
  {
    id: "lm-classes-04",
    q: ["Why write a `description` on every class and slot?", "Pourquoi écrire une `description` sur chaque classe et chaque slot ?", "¿Por qué escribir una `description` en cada clase y cada slot?"],
    a: ["It is carried into the generated documentation, JSON Schema, docstrings and column comments", "Elle passe dans la documentation générée, le JSON Schema, les docstrings et les commentaires de colonnes", "Pasa a la documentación generada, el JSON Schema, los docstrings y los comentarios de las columnas"],
    w: [["Validation fails without it", "La validation échoue sans elle", "La validación falla sin ella"], ["It sets the slot's default value", "Elle fixe la valeur par défaut du slot", "Fija el valor por defecto del slot"], ["Generators use it as the field's name", "Les générateurs s'en servent comme nom du champ", "Los generadores la usan como nombre del campo"]],
    e: [
      "Written once in the schema, the description reaches people through every generated artefact. The linter's recommended rules flag missing descriptions.",
      "Écrite une fois dans le schéma, la description atteint les personnes par chaque artefact généré. Les règles recommandées du linter signalent les descriptions manquantes.",
      "Escrita una vez en el esquema, la descripción llega a las personas a través de cada artefacto generado. Las reglas recomendadas del linter señalan las descripciones que faltan.",
    ],
  },
];

const typesBasics: LinkmlQuestion[] = [
  {
    id: "lm-types-01",
    q: ["Which built-in type is meant for values such as 2026-11-30?", "Quel type intégré est prévu pour des valeurs comme 2026-11-30 ?", "¿Qué tipo integrado está pensado para valores como 2026-11-30?"],
    a: ["`date`", "`date`", "`date`"],
    w: [["`time`", "`time`", "`time`"], ["`integer`", "`integer`", "`integer`"], ["`uri`", "`uri`", "`uri`"]],
    e: [
      "`date` holds an ISO 8601 date and maps to `xsd:date`; `datetime` adds the time of day, and `time` holds a time alone.",
      "`date` contient une date ISO 8601 et correspond à `xsd:date` ; `datetime` ajoute l'heure, et `time` contient une heure seule.",
      "`date` contiene una fecha ISO 8601 y corresponde a `xsd:date`; `datetime` añade la hora, y `time` contiene solo una hora.",
    ],
  },
  {
    id: "lm-types-02",
    q: ["What is an enum in LinkML?", "Qu'est-ce qu'un enum dans LinkML ?", "¿Qué es un enum en LinkML?"],
    a: ["A closed list of permitted values", "Une liste fermée de valeurs permises", "Una lista cerrada de valores permitidos"],
    w: [["A numbered list of classes", "Une liste numérotée de classes", "Una lista numerada de clases"], ["A type for whole numbers", "Un type pour les nombres entiers", "Un tipo para números enteros"], ["A slot that accepts any text", "Un slot qui accepte n'importe quel texte", "Un slot que acepta cualquier texto"]],
    e: [
      "An enum lists its `permissible_values`; a slot whose range is the enum accepts only those values. Each value may carry a description and a meaning.",
      "Un enum liste ses `permissible_values` ; un slot dont le range est l'enum n'accepte que ces valeurs. Chaque valeur peut porter une description et une signification.",
      "Un enum enumera sus `permissible_values`; un slot cuyo range es el enum solo acepta esos valores. Cada valor puede llevar una descripción y un significado.",
    ],
  },
  {
    id: "lm-types-03",
    q: ["The data says `status: UNDEAD`, but the enum allows ALIVE, DEAD and UNKNOWN. What happens?", "Les données disent `status: UNDEAD`, mais l'enum permet ALIVE, DEAD et UNKNOWN. Que se passe-t-il ?", "Los datos dicen `status: UNDEAD`, pero el enum permite ALIVE, DEAD y UNKNOWN. ¿Qué pasa?"],
    a: ["Validation fails: the value is not one of the permitted values", "La validation échoue : la valeur ne fait pas partie des valeurs permises", "La validación falla: el valor no está entre los permitidos"],
    w: [["The value is stored as UNKNOWN", "La valeur est enregistrée comme UNKNOWN", "El valor se guarda como UNKNOWN"], ["The value is added to the enum", "La valeur est ajoutée à l'enum", "El valor se añade al enum"], ["It is accepted with a warning", "Elle est acceptée avec un avertissement", "Se acepta con un aviso"]],
    e: [
      "An enum is closed: the validator reports the value and its path. Adding a value is a change to the schema, made deliberately.",
      "Un enum est fermé : le validateur signale la valeur et son chemin. Ajouter une valeur est un changement du schéma, fait délibérément.",
      "Un enum es cerrado: el validador señala el valor y su ruta. Añadir un valor es un cambio del esquema, hecho a propósito.",
    ],
  },
  {
    id: "lm-types-04",
    q: ["Which built-in type keeps exact decimal digits, for amounts of money?", "Quel type intégré garde les chiffres décimaux exacts, pour des montants d'argent ?", "¿Qué tipo integrado conserva los dígitos decimales exactos, para importes de dinero?"],
    a: ["`decimal`", "`decimal`", "`decimal`"],
    w: [["`float`", "`float`", "`float`"], ["`double`", "`double`", "`double`"], ["`string`", "`string`", "`string`"]],
    e: [
      "`float` and `double` are binary floating point and round values such as 0.1; `decimal` keeps them exactly. Use `float` for measured quantities, where rounding is harmless.",
      "`float` et `double` sont des nombres à virgule flottante binaires et arrondissent des valeurs comme 0,1 ; `decimal` les garde exactement. Utilise `float` pour les grandeurs mesurées, où l'arrondi est sans danger.",
      "`float` y `double` son de coma flotante binaria y redondean valores como 0,1; `decimal` los conserva exactos. Usa `float` para magnitudes medidas, donde el redondeo no importa.",
    ],
  },
];

const constraintsBasics: LinkmlQuestion[] = [
  {
    id: "lm-constraints-01",
    q: ["What does `required: true` mean on a slot?", "Que signifie `required: true` sur un slot ?", "¿Qué significa `required: true` en un slot?"],
    a: ["Every instance of a class using the slot must have a value", "Chaque instance d'une classe qui utilise le slot doit avoir une valeur", "Cada instancia de una clase que usa el slot debe tener un valor"],
    w: [["The slot is multivalued", "Le slot est multivalué", "El slot es multivaluado"], ["The value must be unique", "La valeur doit être unique", "El valor debe ser único"], ["The slot must be listed first in the class", "Le slot doit être listé en premier dans la classe", "El slot debe aparecer primero en la clase"]],
    e: [
      "A missing required value fails validation. `recommended: true` is the softer form: a missing value stays valid, but tools may warn.",
      "Une valeur obligatoire manquante fait échouer la validation. `recommended: true` est la forme douce : une valeur manquante reste valide, mais les outils peuvent avertir.",
      "Un valor obligatorio que falta hace fallar la validación. `recommended: true` es la forma suave: un valor que falta sigue siendo válido, pero las herramientas pueden avisar.",
    ],
  },
  {
    id: "lm-constraints-02",
    q: ["What does `pattern` do on a slot?", "Que fait `pattern` sur un slot ?", "¿Qué hace `pattern` en un slot?"],
    a: ["It gives a regular expression that the value must match", "Il donne une expression régulière que la valeur doit satisfaire", "Da una expresión regular que el valor debe cumplir"],
    w: [["It formats the value for display", "Il formate la valeur pour l'affichage", "Formatea el valor para mostrarlo"], ["It selects which slots a class uses", "Il choisit les slots qu'une classe utilise", "Elige qué slots usa una clase"], ["It gives a default value", "Il donne une valeur par défaut", "Da un valor por defecto"]],
    e: [
      "A pattern such as one for a phone number or a sample code is checked by the validator and carried into JSON Schema, Pydantic and other generated forms.",
      "Un motif, par exemple pour un numéro de téléphone ou un code d'échantillon, est vérifié par le validateur et passe dans le JSON Schema, Pydantic et les autres formes générées.",
      "Un patrón, por ejemplo para un teléfono o un código de muestra, lo comprueba el validador y pasa al JSON Schema, a Pydantic y a las demás formas generadas.",
    ],
  },
  {
    id: "lm-constraints-03",
    q: ["The slot `volume_ml` has `minimum_value: 0`. Which value fails?", "Le slot `volume_ml` a `minimum_value: 0`. Quelle valeur échoue ?", "El slot `volume_ml` tiene `minimum_value: 0`. ¿Qué valor falla?"],
    a: ["-1", "-1", "-1"],
    w: [["0", "0", "0"], ["2.5", "2,5", "2,5"], ["1000", "1000", "1000"]],
    e: [
      "Bounds are inclusive: 0 is accepted, any negative number is not. `maximum_value` sets the upper bound the same way.",
      "Les bornes sont incluses : 0 est accepté, aucun nombre négatif ne l'est. `maximum_value` fixe la borne supérieure de la même façon.",
      "Los límites están incluidos: 0 se acepta, ningún número negativo. `maximum_value` fija el límite superior del mismo modo.",
    ],
  },
  {
    id: "lm-constraints-04",
    q: ["What does `identifier: true` mean on a slot?", "Que signifie `identifier: true` sur un slot ?", "¿Qué significa `identifier: true` en un slot?"],
    a: ["Its value is required, unique across the data, and lets other objects refer to the object", "Sa valeur est obligatoire, unique dans les données, et permet à d'autres objets de renvoyer à l'objet", "Su valor es obligatorio, único en los datos, y permite que otros objetos remitan al objeto"],
    w: [["The slot is shown first in the documentation", "Le slot est affiché en premier dans la documentation", "El slot se muestra primero en la documentación"], ["The value becomes the schema's URI", "La valeur devient l'URI du schéma", "El valor se convierte en la URI del esquema"], ["The slot is an optional label", "Le slot est une étiquette facultative", "El slot es una etiqueta opcional"]],
    e: [
      "An identifier makes a class referable: another object can hold just the identifier, such as a researcher's ORCID, instead of a copy of the object.",
      "Un identifiant rend une classe référençable : un autre objet peut contenir seulement l'identifiant, comme l'ORCID d'un chercheur, au lieu d'une copie de l'objet.",
      "Un identificador hace referenciable una clase: otro objeto puede contener solo el identificador, como el ORCID de un investigador, en lugar de una copia del objeto.",
    ],
  },
];

const dataBasics: LinkmlQuestion[] = [
  {
    id: "lm-data-01",
    q: ["In which formats can data for a LinkML schema be written?", "Dans quels formats peut-on écrire des données pour un schéma LinkML ?", "¿En qué formatos se pueden escribir datos para un esquema LinkML?"],
    a: ["Plain YAML, JSON or TSV, among others; the schema describes the data, not one file format", "YAML, JSON ou TSV ordinaires, entre autres ; le schéma décrit les données, pas un format de fichier", "YAML, JSON o TSV corrientes, entre otros; el esquema describe los datos, no un formato de archivo"],
    w: [["Only a special LinkML data format", "Seulement un format de données propre à LinkML", "Solo un formato de datos propio de LinkML"], ["Only RDF", "Seulement RDF", "Solo RDF"], ["Only SQL tables", "Seulement des tables SQL", "Solo tablas SQL"]],
    e: [
      "The data files carry no LinkML syntax at all. The same schema validates a YAML file, a JSON API response or a spreadsheet exported as TSV.",
      "Les fichiers de données ne portent aucune syntaxe LinkML. Le même schéma valide un fichier YAML, une réponse JSON d'API ou un tableur exporté en TSV.",
      "Los archivos de datos no llevan ninguna sintaxis LinkML. El mismo esquema valida un archivo YAML, una respuesta JSON de una API o una hoja exportada en TSV.",
    ],
  },
  {
    id: "lm-data-02",
    q: ["By default, how does `linkml-validate` check data?", "Par défaut, comment `linkml-validate` vérifie-t-il les données ?", "Por defecto, ¿cómo comprueba los datos `linkml-validate`?"],
    a: ["Through a JSON Schema generated from the LinkML schema", "Au moyen d'un JSON Schema généré à partir du schéma LinkML", "Mediante un JSON Schema generado a partir del esquema LinkML"],
    w: [["By querying a LinkML web service", "En interrogeant un service web LinkML", "Consultando un servicio web de LinkML"], ["By loading the data into a SQL database", "En chargeant les données dans une base SQL", "Cargando los datos en una base SQL"], ["By comparing it with example files", "En la comparant à des fichiers d'exemple", "Comparándolos con archivos de ejemplo"]],
    e: [
      "The JSON Schema plugin reports unknown fields, missing required values, wrong types, values outside an enum and failed patterns, each with its path in the data.",
      "Le plugin JSON Schema signale champs inconnus, valeurs obligatoires manquantes, mauvais types, valeurs hors enum et motifs non respectés, chacun avec son chemin dans les données.",
      "El plugin JSON Schema señala campos desconocidos, valores obligatorios que faltan, tipos erróneos, valores fuera del enum y patrones incumplidos, cada uno con su ruta en los datos.",
    ],
  },
  {
    id: "lm-data-03",
    q: ["`collected_by` has range `Researcher`, a class with an identifier. What does the data hold by default?", "`collected_by` a pour range `Researcher`, une classe avec un identifiant. Que contiennent les données par défaut ?", "`collected_by` tiene como range `Researcher`, una clase con identificador. ¿Qué contienen los datos por defecto?"],
    a: ["The researcher's identifier, a reference to an object described elsewhere", "L'identifiant du chercheur, une référence à un objet décrit ailleurs", "El identificador del investigador, una referencia a un objeto descrito en otro lugar"],
    w: [["The researcher's whole object, nested", "L'objet entier du chercheur, imbriqué", "El objeto entero del investigador, anidado"], ["The researcher's name as free text", "Le nom du chercheur en texte libre", "El nombre del investigador como texto libre"], ["Nothing: the slot must be filled by a generator", "Rien : le slot doit être rempli par un générateur", "Nada: el slot debe rellenarlo un generador"]],
    e: [
      "A class with an identifier is referenced unless the slot says `inlined: true`. A class without one is always nested.",
      "Une classe avec un identifiant est référencée, sauf si le slot dit `inlined: true`. Une classe sans identifiant est toujours imbriquée.",
      "Una clase con identificador se referencia, salvo que el slot diga `inlined: true`. Una clase sin identificador siempre se anida.",
    ],
  },
  {
    id: "lm-data-04",
    q: ["Which command turns YAML data into Turtle?", "Quelle commande transforme des données YAML en Turtle ?", "¿Qué comando convierte datos YAML en Turtle?"],
    a: ["`linkml-convert`, given the schema and an output file ending in `.ttl`", "`linkml-convert`, avec le schéma et un fichier de sortie en `.ttl`", "`linkml-convert`, con el esquema y un archivo de salida en `.ttl`"],
    w: [["`linkml-validate`, given an output file ending in `.ttl`", "`linkml-validate`, avec un fichier de sortie en `.ttl`", "`linkml-validate`, con un archivo de salida en `.ttl`"], ["`gen-owl`, given the data file", "`gen-owl`, avec le fichier de données", "`gen-owl`, con el archivo de datos"], ["`gen-doc`, given the data file", "`gen-doc`, avec le fichier de données", "`gen-doc`, con el archivo de datos"]],
    e: [
      "`linkml-convert` reads data in one format and writes it in another, using the schema for types and URIs. `gen-owl` turns the schema itself, not the data, into an ontology.",
      "`linkml-convert` lit des données dans un format et les écrit dans un autre, en s'appuyant sur le schéma pour les types et les URI. `gen-owl` transforme le schéma lui-même, pas les données, en ontologie.",
      "`linkml-convert` lee datos en un formato y los escribe en otro, con el esquema para los tipos y las URI. `gen-owl` convierte el propio esquema, no los datos, en ontología.",
    ],
  },
];

const generatorsBasics: LinkmlQuestion[] = [
  {
    id: "lm-generators-01",
    q: ["Which command writes a JSON Schema from a LinkML schema?", "Quelle commande écrit un JSON Schema à partir d'un schéma LinkML ?", "¿Qué comando escribe un JSON Schema a partir de un esquema LinkML?"],
    a: ["`gen-json-schema`", "`gen-json-schema`", "`gen-json-schema`"],
    w: [["`linkml-convert`", "`linkml-convert`", "`linkml-convert`"], ["`gen-doc`", "`gen-doc`", "`gen-doc`"], ["`linkml-lint`", "`linkml-lint`", "`linkml-lint`"]],
    e: [
      "Every generator is a `gen-*` command, also available as `linkml generate <name>`. The JSON Schema serves APIs, forms and any JSON validator.",
      "Chaque générateur est une commande `gen-*`, aussi disponible sous `linkml generate <name>`. Le JSON Schema sert aux API, aux formulaires et à tout validateur JSON.",
      "Cada generador es un comando `gen-*`, también disponible como `linkml generate <name>`. El JSON Schema sirve para API, formularios y cualquier validador JSON.",
    ],
  },
  {
    id: "lm-generators-02",
    q: ["Which generator gives a Python service classes that validate their input?", "Quel générateur donne à un service Python des classes qui valident leurs entrées ?", "¿Qué generador da a un servicio Python clases que validan su entrada?"],
    a: ["`gen-pydantic`", "`gen-pydantic`", "`gen-pydantic`"],
    w: [["`gen-typescript`", "`gen-typescript`", "`gen-typescript`"], ["`gen-erdiagram`", "`gen-erdiagram`", "`gen-erdiagram`"], ["`gen-shacl`", "`gen-shacl`", "`gen-shacl`"]],
    e: [
      "Pydantic classes check types, required fields and enums when an object is built, so bad input fails at the door of the service.",
      "Les classes Pydantic vérifient types, champs obligatoires et enums à la construction d'un objet, si bien qu'une entrée fautive échoue à l'entrée du service.",
      "Las clases Pydantic comprueban tipos, campos obligatorios y enums al construir un objeto, así que una entrada errónea falla a la puerta del servicio.",
    ],
  },
  {
    id: "lm-generators-03",
    q: ["A generated Python file needs a new field. Where should the change be made?", "Un fichier Python généré a besoin d'un nouveau champ. Où faire la modification ?", "Un archivo Python generado necesita un campo nuevo. ¿Dónde hay que hacer el cambio?"],
    a: ["In the schema, then regenerate the file", "Dans le schéma, puis régénérer le fichier", "En el esquema, y luego regenerar el archivo"],
    w: [["In the generated file, by hand", "Dans le fichier généré, à la main", "En el archivo generado, a mano"], ["In both, so they agree", "Dans les deux, pour qu'ils concordent", "En los dos, para que coincidan"], ["In a separate patch file applied after each generation", "Dans un fichier de correctifs appliqué après chaque génération", "En un archivo de parches aplicado tras cada generación"]],
    e: [
      "The schema is the single source. A hand edit to generated code is lost at the next generation and makes the code disagree with the JSON Schema, SQL and documentation.",
      "Le schéma est l'unique source. Une retouche manuelle du code généré se perd à la génération suivante et met le code en désaccord avec JSON Schema, SQL et documentation.",
      "El esquema es la única fuente. Un retoque manual del código generado se pierde en la siguiente generación y deja el código en desacuerdo con el JSON Schema, el SQL y la documentación.",
    ],
  },
  {
    id: "lm-generators-04",
    q: ["What does `gen-doc` produce?", "Que produit `gen-doc` ?", "¿Qué produce `gen-doc`?"],
    a: ["Markdown pages, one per class, slot, enum and type, ready for a documentation site", "Des pages Markdown, une par classe, slot, enum et type, prêtes pour un site de documentation", "Páginas Markdown, una por clase, slot, enum y tipo, listas para un sitio de documentación"],
    w: [["A PDF of the schema file", "Un PDF du fichier de schéma", "Un PDF del archivo de esquema"], ["Comments added inside the YAML", "Des commentaires ajoutés dans le YAML", "Comentarios añadidos dentro del YAML"], ["Docstrings in existing Python code", "Des docstrings dans du code Python existant", "Docstrings en código Python existente"]],
    e: [
      "The `description` fields become the text of the pages. Published with each release, they keep people reading the same model as the code.",
      "Les champs `description` deviennent le texte des pages. Publiées à chaque version, elles font lire aux gens le même modèle que le code.",
      "Los campos `description` se convierten en el texto de las páginas. Publicadas con cada versión, hacen que la gente lea el mismo modelo que el código.",
    ],
  },
];

const semanticsBasics: LinkmlQuestion[] = [
  {
    id: "lm-semantics-01",
    q: ["What is a CURIE such as `schema:Person`?", "Qu'est-ce qu'un CURIE comme `schema:Person` ?", "¿Qué es un CURIE como `schema:Person`?"],
    a: ["A prefixed name that stands for a full URI once the prefix is declared", "Un nom préfixé qui représente une URI complète une fois le préfixe déclaré", "Un nombre con prefijo que representa una URI completa una vez declarado el prefijo"],
    w: [["A Python class generated from the schema", "Une classe Python générée à partir du schéma", "Una clase Python generada a partir del esquema"], ["A comment for human readers", "Un commentaire pour les lecteurs humains", "Un comentario para lectores humanos"], ["A file path inside the project", "Un chemin de fichier dans le projet", "Una ruta de archivo dentro del proyecto"]],
    e: [
      "With `schema` declared as `http://schema.org/`, `schema:Person` stands for `http://schema.org/Person`. CURIEs keep schemas and data readable.",
      "Avec `schema` déclaré comme `http://schema.org/`, `schema:Person` représente `http://schema.org/Person`. Les CURIE gardent schémas et données lisibles.",
      "Con `schema` declarado como `http://schema.org/`, `schema:Person` representa `http://schema.org/Person`. Los CURIE mantienen legibles esquemas y datos.",
    ],
  },
  {
    id: "lm-semantics-02",
    q: ["What does `class_uri: schema:Person` on `Researcher` say?", "Que dit `class_uri: schema:Person` sur `Researcher` ?", "¿Qué dice `class_uri: schema:Person` en `Researcher`?"],
    a: ["That a researcher is a `schema:Person`: RDF output types researchers with that URI", "Qu'un chercheur est une `schema:Person` : la sortie RDF type les chercheurs avec cette URI", "Que un investigador es una `schema:Person`: la salida RDF tipa a los investigadores con esa URI"],
    w: [["That `Researcher` inherits the slots of a class called `Person`", "Que `Researcher` hérite des slots d'une classe appelée `Person`", "Que `Researcher` hereda los slots de una clase llamada `Person`"], ["That the class is loaded from schema.org at validation", "Que la classe est chargée depuis schema.org à la validation", "Que la clase se carga desde schema.org al validar"], ["That researchers must have a schema.org account", "Que les chercheurs doivent avoir un compte schema.org", "Que los investigadores deben tener una cuenta en schema.org"]],
    e: [
      "`class_uri` gives the class its identity in RDF by reusing an existing term. It brings in no slots: those still come from the schema.",
      "`class_uri` donne à la classe son identité en RDF en réutilisant un terme existant. Il n'apporte aucun slot : ceux-ci viennent toujours du schéma.",
      "`class_uri` da a la clase su identidad en RDF reutilizando un término existente. No aporta ningún slot: esos siguen viniendo del esquema.",
    ],
  },
  {
    id: "lm-semantics-03",
    q: ["Why reuse an existing term with `class_uri` rather than keep the URI the schema would mint?", "Pourquoi réutiliser un terme existant avec `class_uri` plutôt que garder l'URI que créerait le schéma ?", "¿Por qué reutilizar un término existente con `class_uri` en lugar de quedarse con la URI que crearía el esquema?"],
    a: ["Other datasets and tools already understand that term, so graphs built from different sources join up", "D'autres jeux de données et outils comprennent déjà ce terme, si bien que des graphes de sources différentes se relient", "Otros conjuntos de datos y herramientas ya entienden ese término, así que grafos de fuentes distintas se enlazan"],
    w: [["A schema without `class_uri` cannot be validated", "Un schéma sans `class_uri` ne peut pas être validé", "Un esquema sin `class_uri` no se puede validar"], ["Minted URIs expire after a year", "Les URI créées expirent au bout d'un an", "Las URI creadas caducan al cabo de un año"], ["Generators refuse classes without it", "Les générateurs refusent les classes sans lui", "Los generadores rechazan las clases sin él"]],
    e: [
      "A URI minted from `default_prefix` is valid but known only to this schema. Reusing `schema:Person` makes every researcher recognizable to anyone who knows schema.org.",
      "Une URI créée à partir de `default_prefix` est valable mais connue de ce seul schéma. Réutiliser `schema:Person` rend chaque chercheur reconnaissable pour quiconque connaît schema.org.",
      "Una URI creada a partir de `default_prefix` es válida pero solo la conoce este esquema. Reutilizar `schema:Person` hace reconocible a cada investigador para quien conozca schema.org.",
    ],
  },
  {
    id: "lm-semantics-04",
    q: ["Which mapping states that another term is the same concept?", "Quel mapping dit qu'un autre terme est le même concept ?", "¿Qué mapping dice que otro término es el mismo concepto?"],
    a: ["`exact_mappings`", "`exact_mappings`", "`exact_mappings`"],
    w: [["`close_mappings`", "`close_mappings`", "`close_mappings`"], ["`related_mappings`", "`related_mappings`", "`related_mappings`"], ["`broad_mappings`", "`broad_mappings`", "`broad_mappings`"]],
    e: [
      "Mappings follow SKOS: exact, close, broad, narrow and related. Choose the most precise one that is true.",
      "Les mappings suivent SKOS : exact, proche, plus large, plus étroit et apparenté. Choisis le plus précis qui soit vrai.",
      "Los mappings siguen SKOS: exacto, cercano, más amplio, más estrecho y relacionado. Elige el más preciso que sea cierto.",
    ],
  },
];

const practiceBasics: LinkmlQuestion[] = [
  {
    id: "lm-practice-01",
    q: ["How is a new LinkML project best started?", "Comment démarrer au mieux un nouveau projet LinkML ?", "¿Cómo se empieza mejor un proyecto LinkML nuevo?"],
    a: ["From the project template, with `copier copy`", "À partir du modèle de projet, avec `copier copy`", "A partir de la plantilla de proyecto, con `copier copy`"],
    w: [["With `gen-project`, which writes only the schema file", "Avec `gen-project`, qui n'écrit que le fichier de schéma", "Con `gen-project`, que solo escribe el archivo de esquema"], ["By copying another team's repository and deleting its schema", "En copiant le dépôt d'une autre équipe et en effaçant son schéma", "Copiando el repositorio de otro equipo y borrando su esquema"], ["With `linkml-lint --init`", "Avec `linkml-lint --init`", "Con `linkml-lint --init`"]],
    e: [
      "The template lays out the schema, examples, tests, documentation and a GitHub Actions workflow, with `uv` for Python and `just` for tasks.",
      "Le modèle met en place schéma, exemples, tests, documentation et un workflow GitHub Actions, avec `uv` pour Python et `just` pour les tâches.",
      "La plantilla organiza esquema, ejemplos, pruebas, documentación y un workflow de GitHub Actions, con `uv` para Python y `just` para las tareas.",
    ],
  },
  {
    id: "lm-practice-02",
    q: ["Which command checks a schema for style and common mistakes?", "Quelle commande vérifie le style et les erreurs courantes d'un schéma ?", "¿Qué comando comprueba el estilo y los errores comunes de un esquema?"],
    a: ["`linkml-lint`", "`linkml-lint`", "`linkml-lint`"],
    w: [["`linkml-validate`", "`linkml-validate`", "`linkml-validate`"], ["`gen-doc`", "`gen-doc`", "`gen-doc`"], ["`linkml-convert`", "`linkml-convert`", "`linkml-convert`"]],
    e: [
      "The linter reads the schema itself: naming, prefixes, descriptions, invalid `slot_usage`. `linkml-validate` checks data against the schema.",
      "Le linter lit le schéma lui-même : noms, préfixes, descriptions, `slot_usage` invalides. `linkml-validate` vérifie les données par rapport au schéma.",
      "El linter lee el propio esquema: nombres, prefijos, descripciones, `slot_usage` inválidos. `linkml-validate` comprueba los datos frente al esquema.",
    ],
  },
  {
    id: "lm-practice-03",
    q: ["Domain experts prefer spreadsheets. Which tool lets them write the schema there?", "Les spécialistes du domaine préfèrent les tableurs. Quel outil leur permet d'y écrire le schéma ?", "Los expertos del dominio prefieren las hojas de cálculo. ¿Qué herramienta les permite escribir allí el esquema?"],
    a: ["schemasheets, whose `sheets2linkml` turns the sheet into YAML", "schemasheets, dont `sheets2linkml` transforme la feuille en YAML", "schemasheets, cuyo `sheets2linkml` convierte la hoja en YAML"],
    w: [["`gen-doc`, which reads spreadsheets", "`gen-doc`, qui lit les tableurs", "`gen-doc`, que lee hojas de cálculo"], ["`linkml-convert`, given an `.xlsx` schema", "`linkml-convert`, avec un schéma `.xlsx`", "`linkml-convert`, con un esquema `.xlsx`"], ["None: schemas exist only as YAML", "Aucun : les schémas n'existent qu'en YAML", "Ninguna: los esquemas solo existen en YAML"]],
    e: [
      "One row per class or slot, and a descriptor row that maps columns to LinkML properties. `linkml2sheets` goes the other way.",
      "Une ligne par classe ou slot, et une ligne descriptive qui associe les colonnes aux propriétés LinkML. `linkml2sheets` fait le chemin inverse.",
      "Una fila por clase o slot, y una fila descriptiva que asocia las columnas a propiedades LinkML. `linkml2sheets` hace el camino inverso.",
    ],
  },
  {
    id: "lm-practice-04",
    q: ["A slot will be removed in the next major version. What should be done now?", "Un slot sera retiré dans la prochaine version majeure. Que faire dès maintenant ?", "Un slot se quitará en la próxima versión mayor. ¿Qué hay que hacer ya?"],
    a: ["Mark it `deprecated` with a reason and, if there is one, its replacement", "Le marquer `deprecated` avec une raison et, s'il y en a un, son remplaçant", "Marcarlo `deprecated` con un motivo y, si lo hay, su sustituto"],
    w: [["Delete it at once and announce it", "Le supprimer tout de suite et l'annoncer", "Borrarlo ya y anunciarlo"], ["Rename it so no one uses it", "Le renommer pour que personne ne s'en serve", "Renombrarlo para que nadie lo use"], ["Make it required so users notice", "Le rendre obligatoire pour que les utilisateurs le remarquent", "Hacerlo obligatorio para que los usuarios lo noten"]],
    e: [
      "Deprecation warns users while their data still validates; `deprecated_element_has_exact_replacement` names the successor. Removal follows in a major version.",
      "La dépréciation prévient les utilisateurs tant que leurs données valident encore ; `deprecated_element_has_exact_replacement` nomme le successeur. Le retrait suit dans une version majeure.",
      "La obsolescencia avisa a los usuarios mientras sus datos siguen validando; `deprecated_element_has_exact_replacement` nombra el sucesor. La eliminación llega en una versión mayor.",
    ],
  },
];

export const schema = { schemaBasics };
export const classes = { classesBasics };
export const types = { typesBasics };
export const constraints = { constraintsBasics };
export const data = { dataBasics };
export const generators = { generatorsBasics };
export const semantics = { semanticsBasics };
export const practice = { practiceBasics };

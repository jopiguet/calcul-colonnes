# LinkML — un cours complet

## Comment utiliser ce cours

Ce cours enseigne LinkML, le Linked Data Modeling Language : décrire des données dans un schéma écrit en YAML, vérifier des données par rapport à lui, et générer depuis ce seul schéma le JSON Schema, les classes Python et Pydantic, les tables SQL, la documentation, les diagrammes et le RDF que les projets écrivent sinon à la main et laissent diverger. Il décrit les outils tels qu'ils sont fin 2026 (le paquet `linkml` 1.12, Python 3.10 ou plus récent) et privilégie ce qui restera vrai quand ils changeront.

**Pour qui.** Toute personne qui doit s'accorder avec d'autres sur la forme des données : chercheurs qui partagent des jeux de données, ingénieurs qui conçoivent une API ou une base de données, responsables d'un standard. Il faut être à l'aise avec YAML ou JSON et avec un terminal ; Python aide pour les parties 6 et 8, et une première idée de ce qu'est une ontologie aide pour la partie 7.

**Organisation.** Huit parties en deux blocs :

| Bloc | Parties | Ce que tu sais faire ensuite |
|---|---|---|
| Écrire un schéma | 1 Premier schéma · 2 Classes, slots et héritage · 3 Types et énumérations · 4 Contraintes et règles | Décrire un domaine précisément, avec des pièces réutilisables et des règles vérifiables |
| S'en servir | 5 Données, inlining et validation · 6 Générateurs · 7 URI, correspondances et RDF · 8 Projets et outils | Valider de vraies données, générer code et documents, se relier aux ontologies et mener un projet de schéma comme du logiciel |

Chaque partie se termine par ce qu'il faut retenir. Les exercices à la fin donnent une tâche par partie, avec les réponses.

**Avec Luma.** Le test *🔗 LinkML* du groupe *Informatique* de Luma suit les mêmes thèmes sur quatre niveaux (Débutant à Expert), avec 128 questions rédigées ; une mauvaise réponse renvoie à sa partie.

**Ce qu'il te faut.** Python 3.10 ou plus récent et un terminal. Les exemples construisent un seul schéma tout du long, pour les échantillons d'un petit laboratoire ; tape-les et lance les commandes au fur et à mesure.

## Partie 1 — Ce qu'est LinkML et un premier schéma

### Pourquoi un langage de modélisation

Un jeu de données partagé sans description se devine : `date` est-elle la date de prélèvement ou d'analyse, `volume` est-il en millilitres, `status` peut-il valoir n'importe quoi ? Les équipes écrivent alors la réponse plusieurs fois, dans un JSON Schema pour l'API, des classes Python pour le code, du SQL pour la base et une page de wiki pour les personnes, et les copies divergent.

LinkML met la réponse dans **un seul schéma**, écrit en YAML, dont les autres formes sont **générées**. Il est orienté objet (classes, héritage) et sémantique : chaque classe, slot et valeur peut renvoyer à un terme d'ontologie par une URI, pour que les données de projets différents puissent être réunies. Il est né dans la recherche biomédicale (le Biolink Model, NMDC et de nombreux standards de données sont écrits avec) et sert bien au-delà.

Le vocabulaire est réduit :

| Élément | Ce que c'est | Exemple |
|---|---|---|
| Schéma | Le modèle entier, avec son id, ses préfixes et ses imports | `labsamples` |
| Classe | Une sorte de chose | `Sample`, `Researcher` |
| Slot | Un champ, défini une fois et utilisé par des classes | `label`, `collected_on` |
| Type | Une sorte de valeur littérale | `string`, `date`, `float` |
| Enum | Une liste fermée de valeurs permises | `SampleStatus` |

### Un premier schéma

```yaml
id: https://example.org/labsamples
name: labsamples
title: Laboratory samples
prefixes:
  linkml: https://w3id.org/linkml/
  labs: https://example.org/labsamples/
  schema: http://schema.org/
  ORCID: https://orcid.org/
default_prefix: labs
default_range: string
imports:
  - linkml:types

classes:
  SampleCollection:
    tree_root: true
    attributes:
      researchers:
        range: Researcher
        multivalued: true
        inlined_as_list: true
      samples:
        range: Sample
        multivalued: true
        inlined_as_list: true
  Researcher:
    class_uri: schema:Person
    attributes:
      id:
        identifier: true
      name:
        required: true
  Sample:
    attributes:
      id:
        identifier: true
      label:
        required: true
      collected_on:
        range: date
      volume_ml:
        range: float
        minimum_value: 0
      collected_by:
        range: Researcher
      status:
        range: SampleStatus

enums:
  SampleStatus:
    permissible_values:
      FRESH:
      FROZEN:
      DISCARDED:
```

Et des données conformes, dans `data.yaml` :

```yaml
researchers:
  - id: ORCID:0000-0002-1825-0097
    name: Ada Ruiz
samples:
  - id: labs:S001
    label: Serum, patient 12
    collected_on: 2026-11-30
    volume_ml: 2.5
    collected_by: ORCID:0000-0002-1825-0097
    status: FROZEN
```

### L'en-tête du schéma

- `id` est l'URI du schéma, et `name` son nom court. Les deux sont obligatoires.
- `prefixes` associent des noms courts à des URI, pour que `ORCID:0000-0002-1825-0097` représente une URI complète. `default_prefix` est le préfixe des éléments propres au schéma.
- `imports: [linkml:types]` apporte les types intégrés (`string`, `integer`, `date`…). Sans lui, `range: date` ne veut rien dire.
- `default_range` est le range de tout slot qui n'en déclare pas : ici `string`.
- `tree_root: true` marque la classe de l'objet de plus haut niveau d'un fichier de données, ici la collection qui contient les listes. Une seule classe peut le porter.

### Installer et les premières commandes

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install linkml
linkml-validate -s labsamples.yaml data.yaml
gen-json-schema labsamples.yaml > labsamples.schema.json
gen-pydantic labsamples.yaml > labsamples.py
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
```

`linkml-validate` répond *No issues found* ou liste chaque problème avec son chemin dans les données. Les commandes `gen-*` écrivent sur la sortie standard. Les mêmes outils existent aussi sous une seule commande, `linkml`, avec des sous-commandes : `linkml generate pydantic labsamples.yaml`, `linkml validate`, `linkml lint`.

**À retenir.** Un schéma YAML est la source de vérité, et les autres formes en sont générées. Un schéma a un `id`, un `name`, des préfixes et `imports: [linkml:types]` ; les classes contiennent des slots ; une classe `tree_root` est le sommet des données ; `linkml-validate` vérifie les données par rapport au schéma.

## Partie 2 — Classes, slots et héritage

### Slots et attributs

Un **slot** se définit une fois, au premier niveau sous `slots`, et les classes qui l'utilisent le listent. Un **attribut** est un slot déclaré dans une seule classe, sous `attributes` : plus rapide à écrire, mais impossible à réutiliser. Les champs partagés comme `id`, `name` ou `description` vont au premier niveau ; un champ propre à une seule classe peut être un attribut.

```yaml
slots:
  id:
    identifier: true
  name:
    required: true
  aliases:
    multivalued: true
  serial_number:
    description: The maker's serial number
    pattern: "^[A-Z0-9-]+$"

classes:
  NamedThing:
    abstract: true
    slots:
      - id
      - name
  HasAliases:
    mixin: true
    slots:
      - aliases
  Instrument:
    is_a: NamedThing
    mixins:
      - HasAliases
    slots:
      - serial_number
    slot_usage:
      name:
        description: The name shown on the instrument's label
```

### Ce que dit un slot

| Propriété | Sens |
|---|---|
| `range` | Ce que sont les valeurs : un type, une classe ou un enum |
| `required` | Chaque instance doit avoir une valeur |
| `recommended` | Devrait avoir une valeur ; l'absence est valide, mais les outils peuvent avertir |
| `multivalued` | La valeur est une liste |
| `identifier` | Obligatoire, unique dans toutes les données, et rend la classe référençable |
| `description` | Ce que signifie le slot, pour les personnes et pour la documentation générée |

Écris une `description` pour chaque classe et chaque slot : elle aboutit dans la documentation générée, le JSON Schema, les docstrings Python et les commentaires de colonnes, et s'écrit donc une fois pour tous.

### Héritage : is_a, mixins, abstract

- `is_a` nomme **un** parent ; l'enfant hérite de tous ses slots. Les chaînes forment un arbre : `Instrument` est un `NamedThing`.
- `mixins` nomment autant de classes **mixin** (`mixin: true`) qu'on veut, qui apportent des slots à des classes sans autre lien : `HasAliases` peut servir aux instruments, aux réactifs et aux personnes.
- `abstract: true` marque une classe que les données n'instancient jamais directement : il y a des instruments, jamais un `NamedThing` tout court.

Garde `is_a` pour « est une sorte de » et les mixins pour « a aussi ». L'arbre reste lisible, et les générateurs qui ne connaissent que l'héritage simple peuvent encore le suivre.

### Affiner avec slot_usage

`slot_usage` ajuste un slot **dans une classe** sans le changer ailleurs : un range plus étroit, un motif, `required: true`, une meilleure description. L'affinement s'ajoute à ce que dit déjà le slot ; il peut resserrer, jamais contredire. Une classe qui affine un slot qu'elle n'a pas est une erreur, que le linter repère (partie 8).

### Slots induits

Les slots **induits** d'une classe sont tous ses slots une fois appliqués l'héritage, les mixins et `slot_usage` : pour `Instrument`, `id`, `name` (avec la description affinée), `aliases` et `serial_number`. Les outils les calculent pour toi (`SchemaView`, partie 8) ; le générateur `linkml` peut les écrire en clair avec `--materialize-attributes`, pour les programmes qui ne savent pas suivre l'héritage.

**À retenir.** Définis les slots partagés une fois et liste-les ; utilise des attributs pour les champs locaux. `is_a` pour un parent, les mixins pour des capacités ajoutées, `abstract` pour les classes jamais instanciées. `slot_usage` resserre un slot dans une classe. Les slots induits sont ce qu'une classe a vraiment.

## Partie 3 — Types et énumérations

### Types intégrés

| Type | Pour | Correspond à |
|---|---|---|
| `string` | Du texte | `xsd:string` |
| `integer` | Des nombres entiers | `xsd:integer` |
| `float`, `double`, `decimal` | Des nombres à décimales ; `decimal` garde les chiffres exacts | `xsd:float`, `xsd:double`, `xsd:decimal` |
| `boolean` | Vrai ou faux | `xsd:boolean` |
| `date`, `datetime`, `time` | Dates et heures, ISO 8601 | `xsd:date`, `xsd:dateTime`, `xsd:time` |
| `uri`, `uriorcurie`, `curie` | Identifiants du web, complets ou préfixés | `xsd:anyURI` |
| `objectidentifier`, `nodeidentifier` | Valeurs d'identifiants pour les références | `shex:iri`, `shex:nonLiteral` |

Ils viennent de `imports: [linkml:types]`. Choisis `decimal` pour l'argent et les mesures exactes, `float` pour les grandeurs mesurées, et `uriorcurie` pour les identifiants qui peuvent s'écrire d'une façon ou de l'autre.

### Tes propres types

Un type à toi restreint un type intégré et se réutilise comme lui :

```yaml
types:
  OrcidId:
    typeof: string
    uri: xsd:string
    pattern: "^ORCID:\\d{4}-\\d{4}-\\d{4}-\\d{3}[0-9X]$"
    description: An ORCID identifier written as a CURIE
```

`typeof` nomme le type qu'il étend, et `uri` le type XML Schema derrière. L'`id` d'un chercheur peut alors avoir `range: OrcidId`, et chaque générateur traduit le motif dans sa propre forme de vérification.

### Énumérations

Un **enum** est une liste fermée de valeurs permises. Chaque valeur peut avoir une `description` et une `meaning`, un CURIE qui la relie à un terme d'ontologie :

```yaml
prefixes:
  PATO: http://purl.obolibrary.org/obo/PATO_
enums:
  VitalStatus:
    permissible_values:
      ALIVE:
        description: The organism is living
        meaning: PATO:0001421
      DEAD:
        meaning: PATO:0001422
      UNKNOWN:
        description: Not recorded
```

Une valeur hors de la liste échoue à la validation : `status: UNDEAD` est refusé. La `meaning` ne change pas la validation, mais elle passe dans le RDF et la documentation et permet de faire correspondre deux schémas qui nomment autrement la même chose. Écris les valeurs en UPPER_SNAKE_CASE ou en snake_case, et garde-les stables : renommer une valeur casse les données existantes.

### Énumérations dynamiques

Quand les valeurs permises sont les termes d'une branche d'ontologie, les lister à la main est fastidieux et vieillit vite. Un enum **dynamique** les décrit par une requête :

```yaml
enums:
  NeuronTypeEnum:
    reachable_from:
      source_ontology: obo:cl
      source_nodes:
        - CL:0000540
      relationship_types:
        - rdfs:subClassOf
      include_self: false
```

Ici : toutes les sous-classes de *neurone* dans la Cell Ontology. `include`, `minus` et `inherits` combinent des enums. La validation simple n'interroge pas l'ontologie ; les valeurs sont **matérialisées** avec `vskit expand` de l'Ontology Access Kit (`oaklib`) avant une vérification stricte. L'outillage des enums dynamiques mûrit encore.

**À retenir.** Utilise les types intégrés de `linkml:types`, et tes propres types (`typeof`, `pattern`) pour les formats récurrents. Les enums ferment une liste de valeurs ; `meaning` relie chaque valeur à un terme d'ontologie sans changer la validation. Les enums dynamiques décrivent les valeurs par une requête sur une ontologie et doivent être matérialisés.

## Partie 4 — Contraintes et règles

### Contraintes sur les valeurs

- `pattern` : une expression régulière que la valeur doit satisfaire.
- `minimum_value` et `maximum_value` : des bornes pour les nombres, incluses.
- `equals_string` et `equals_number` : une valeur fixe, surtout utile dans `slot_usage` ou dans les règles.
- `structured_pattern` : un motif assemblé à partir de pièces nommées déclarées une fois sous `settings` :

```yaml
settings:
  row: "[A-H]"
  column: "(1[0-2]|[1-9])"
slots:
  well:
    structured_pattern:
      syntax: "{row}{column}"
      interpolated: true
```

`well` accepte `A1` à `H12`, les puits d'une plaque de 96, et les pièces se réutilisent dans d'autres motifs.

### Combien de valeurs

| Propriété | Sens |
|---|---|
| `required` | Au moins une valeur |
| `multivalued` | Une liste plutôt qu'une valeur |
| `minimum_cardinality`, `maximum_cardinality` | Bornes de la longueur d'une liste, incluses |
| `exact_cardinality` | Une longueur de liste exacte |
| `ifabsent` | Une valeur par défaut quand rien n'est donné : `string(pending)`, `int(0)`, `True`, `date("2026-01-01")` |

### Clés et identifiants

- `identifier: true` : la valeur est unique dans toutes les données, obligatoire, et d'autres objets peuvent **renvoyer** à l'objet par elle (partie 5).
- `key: true` : unique seulement dans la liste qui contient l'objet ; elle permet d'écrire une liste comme un dictionnaire indexé par elle.
- Une classe a au plus un slot identifiant ou clé.
- `unique_keys` déclarent une combinaison de slots qui doit être unique ensemble :

```yaml
classes:
  Aliquot:
    attributes:
      plate:
        required: true
      well:
        required: true
    unique_keys:
      plate_well:
        unique_key_slots:
          - plate
          - well
```

Deux aliquotes peuvent partager une plaque ou un puits, jamais les deux.

### Expressions booléennes

`any_of`, `all_of`, `exactly_one_of` et `none_of` combinent des expressions sur un slot ou une classe. Le cas classique est une valeur qui est soit une mesure, soit une raison explicite de son absence :

```yaml
classes:
  Any:
    class_uri: linkml:Any
slots:
  dose_mg:
    range: Any
    any_of:
      - range: float
        minimum_value: 0
      - range: MissingValueReason
```

Le `range` propre du slot vaut `Any`, une classe dont la `class_uri` est `linkml:Any`, pour que les alternatives décident. `MissingValueReason` serait un enum comme `NOT_COLLECTED`, `BELOW_DETECTION`.

### Règles et expressions

`rules` expriment une logique si-alors sur une classe : quand les `preconditions` sont remplies, les `postconditions` doivent l'être aussi.

```yaml
classes:
  Sample:
    rules:
      - preconditions:
          slot_conditions:
            status:
              equals_string: FROZEN
        postconditions:
          slot_conditions:
            freezer:
              required: true
```

`equals_expression` dérive une valeur d'autres, par exemple `"{volume_ml} * 1000"` pour un volume en microlitres, et `string_serialization` en construit une à partir d'un gabarit comme `"{plate}:{well}"`. Règles et expressions sont marquées expérimentales : leur prise en charge diffère selon les validateurs et les générateurs, donc vérifie que le tien les applique avant de compter dessus.

**À retenir.** `pattern`, les bornes et `structured_pattern` contraignent les valeurs ; `required`, les cardinalités et `ifabsent` règlent combien et la valeur par défaut. `identifier` est global et permet les références, `key` est local, `unique_keys` combinent des slots. `any_of` et ses semblables combinent des alternatives ; les règles ajoutent des vérifications si-alors mais restent expérimentales.

## Partie 5 — Données, inlining et validation

### Fichiers de données

Les mêmes données peuvent s'écrire en YAML, en JSON ou, pour les classes plates, en TSV et CSV. Un fichier contient en général un objet de la classe `tree_root`, ici une `SampleCollection` avec ses listes. Les données LinkML sont simples : pas de syntaxe spéciale, n'importe quel programme peut les lire, et le schéma dit ce qu'elles signifient.

### Objets imbriqués ou références

Quand le range d'un slot est une classe, la valeur est soit **l'objet entier**, imbriqué (*inlined*), soit une **référence**, l'identifiant de l'objet :

- Une classe **sans** identifiant est toujours imbriquée : une adresse dans une personne, par exemple.
- Une classe **avec** identifiant est référencée par défaut : `collected_by: ORCID:0000-0002-1825-0097` renvoie à un chercheur décrit ailleurs dans le fichier.
- `inlined: true` l'imbrique quand même. Pour un slot multivalué, `inlined_as_list: true` donne une liste d'objets, chacun avec son `id` ; sinon une liste imbriquée avec une clé ou un identifiant devient un **dictionnaire** indexé par elle :

```yaml
samples:
  labs:S001:
    label: Serum, patient 12
    status: FROZEN
  labs:S002:
    label: Plasma, patient 12
    status: FRESH
```

Le choix change la forme du JSON, donc le JSON Schema et le code qui le lit : décide-le délibérément pour chaque slot dont la valeur est une classe. En RDF et en SQL, une référence reste une référence ; l'inlining ne concerne que les formats en arbre.

### Valider

```sh
linkml-validate -s labsamples.yaml data.yaml
linkml-validate -s labsamples.yaml --target-class Sample samples.tsv
linkml-validate --config validation.yaml
```

Par défaut, les données sont vérifiées par un JSON Schema généré depuis le schéma, qui signale les champs inconnus, les valeurs obligatoires manquantes, les mauvais types, les valeurs hors d'un enum et les motifs non respectés, chacun avec son chemin, comme `/samples/0/volume_ml`. Un fichier de configuration choisit le schéma, la classe cible, les sources de données et les **plugins** :

```yaml
schema: labsamples.yaml
target_class: SampleCollection
data_sources:
  - data.yaml
plugins:
  JsonschemaValidationPlugin:
    closed: true
  RecommendedSlotsPlugin:
```

`closed: true` refuse les champs que le schéma ne déclare pas ; `RecommendedSlotsPlugin` signale les valeurs `recommended` manquantes ; `PydanticValidationPlugin` valide par les classes Pydantic générées. En Python :

```python
from linkml.validator import validate

report = validate({"id": "labs:S002", "label": "Plasma", "volume_ml": -1}, "labsamples.yaml", "Sample")
for result in report.results:
    print(result.message)
```

### Convertir

`linkml-convert` lit des données dans un format et les écrit dans un autre, guidé par le schéma : YAML vers JSON, JSON vers RDF Turtle, TSV vers YAML. Le format de sortie vient de `-t` ou de l'extension de `-o`. La conversion en RDF est le moment où les préfixes et les URI (partie 7) commencent à compter : chaque identifiant devient une URI.

**À retenir.** Les données sont du YAML, du JSON ou du TSV simples sous un objet `tree_root`. Les classes avec identifiant sont référencées sauf si elles sont imbriquées ; les listes imbriquées sont des listes d'objets ou des dictionnaires par clé. `linkml-validate` vérifie par JSON Schema par défaut, les plugins ajoutent des vérifications, `closed: true` refuse les champs inconnus ; `linkml-convert` change de format.

## Partie 6 — Générateurs

### Un schéma, beaucoup d'artefacts

| Commande | Écrit | Pour |
|---|---|---|
| `gen-json-schema` | JSON Schema | Contrats d'API, générateurs de formulaires, tout validateur JSON |
| `gen-pydantic` | Classes Pydantic | Services Python qui valident leurs entrées |
| `gen-python` | Dataclasses Python | Programmes qui utilisent le runtime LinkML |
| `gen-typescript` | Interfaces TypeScript | Interfaces web |
| `gen-sqltables` | Instructions SQL `CREATE TABLE` | Bases de données relationnelles |
| `gen-owl` | Une ontologie OWL | Raisonnement, outils d'ontologie |
| `gen-shacl`, `gen-shex` | Formes SHACL ou ShEx | Valider des graphes RDF |
| `gen-jsonld-context` | Un contexte JSON-LD | Lire du JSON comme des données liées |
| `gen-doc` | Pages Markdown, une par élément | Un site de documentation |
| `gen-erdiagram`, `gen-plantuml` | Diagrammes Mermaid ou PlantUML | Revues de conception |

Il y en a d'autres (Java, Go, Rust, Protobuf, GraphQL, SQLAlchemy, modèles Excel…). Chaque générateur prend en charge l'essentiel du langage mais pas tout : la documentation tient un tableau des fonctions rendues par chacun, à consulter avant de dépendre, par exemple, des règles dans le JSON Schema.

### Pydantic et Python

```sh
gen-pydantic labsamples.yaml > labsamples.py
```

```python
from labsamples import Sample

sample = Sample(id="labs:S003", label="Saliva", volume_ml=-1)
```

La dernière ligne lève une erreur de validation : `minimum_value: 0` est devenu une borne inférieure du champ, `required` un champ obligatoire, un enum un enum Python, `multivalued` une liste. Le code généré ne se **modifie jamais à la main** : change le schéma et génère à nouveau, idéalement dans le build (partie 8).

### Bases de données

`gen-sqltables` écrit des instructions `CREATE TABLE` : une table par classe, une colonne par slot à valeur unique, des clés étrangères pour les références, et des tables de liaison pour les slots multivalués. C'est un bon premier jet de schéma relationnel, à ajuster ensuite pour les index et les performances. `gen-sqla` écrit des modèles SQLAlchemy pour Python.

### Documentation et diagrammes

`gen-doc` écrit une page Markdown par classe, slot, enum et type, prête pour MkDocs ; les descriptions de la partie 2 en deviennent le texte. `gen-erdiagram` dessine les classes et leurs relations en Mermaid, que GitHub et beaucoup de wikis affichent directement. Publier les deux à chaque version fait lire le même modèle aux personnes et au code.

**À retenir.** Génère, n'écris pas à la main, le JSON Schema, les classes, le SQL et la documentation ; régénère à chaque changement du schéma et ne modifie jamais la sortie. Les classes Pydantic portent les contraintes dans Python. Consulte le tableau des fonctions avant de compter sur une construction avancée dans un générateur donné.

## Partie 7 — URI, correspondances et RDF

### Préfixes et CURIE

Un **CURIE** est un nom préfixé : `schema:Person` représente `http://schema.org/Person` une fois le préfixe `schema` déclaré. Déclare chaque préfixe utilisé, avec l'expansion qu'emploie la communauté (des registres comme Bioregistry les listent) ; une mauvaise expansion crée en silence des identifiants que personne d'autre ne reconnaît.

### Ce que signifie chaque élément

Chaque classe, slot et enum a une URI. Si tu n'en donnes pas, elle se construit à partir de `default_prefix` et du nom : `Sample` devient `labs:Sample`, soit `https://example.org/labsamples/Sample`. Pour réutiliser un sens existant, dis-le :

```yaml
prefixes:
  foaf: http://xmlns.com/foaf/0.1/
classes:
  Researcher:
    class_uri: schema:Person
    exact_mappings:
      - foaf:Person
slots:
  name:
    slot_uri: schema:name
```

`class_uri` et `slot_uri` disent ce qu'**est** l'élément : en RDF, un chercheur devient une `schema:Person` avec un `schema:name`. Les correspondances disent comment il se **relie** à des termes ailleurs, avec la précision de SKOS :

| Correspondance | Signifie |
|---|---|
| `exact_mappings` | Le même concept |
| `close_mappings` | Presque le même ; utilisable dans la plupart des cas |
| `broad_mappings` | L'autre terme est plus large |
| `narrow_mappings` | L'autre terme est plus étroit |
| `related_mappings` | Lié, sans hiérarchie |

`id_prefixes` liste les préfixes acceptés pour les identifiants d'une classe, par ordre de préférence : `ORCID` pour les chercheurs, par exemple.

### Les données comme données liées

```sh
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
gen-jsonld-context labsamples.yaml > labsamples.context.jsonld
gen-owl labsamples.yaml > labsamples.owl.ttl
gen-shacl labsamples.yaml > labsamples.shacl.ttl
```

La première ligne transforme les données en triplets RDF, avec les URI ci-dessus ; le contexte JSON-LD permet de lire des données JSON ordinaires comme du RDF sans les changer. `gen-owl` exprime le schéma lui-même comme une ontologie, et `gen-shacl` comme des formes SHACL, qui vérifient des graphes RDF comme `linkml-validate` vérifie du YAML. Le même schéma sert ainsi les personnes qui ne touchent jamais au RDF et celles qui s'intègrent à un graphe de connaissances.

**À retenir.** Déclare les préfixes avec les expansions de leur communauté ; les éléments reçoivent des URI à partir de `default_prefix`, sauf si `class_uri`, `slot_uri` ou `enum_uri` réutilisent un terme existant ; les correspondances indiquent des liens exacts, proches, plus larges, plus étroits ou apparentés. `linkml-convert`, `gen-jsonld-context`, `gen-owl` et `gen-shacl` mènent le même schéma au RDF.

## Partie 8 — Projets et outils

### Un projet de schéma

```sh
copier copy --trust https://github.com/linkml/linkml-project-copier my-schema
cd my-schema
just setup
just test
```

Le **modèle de projet** (Copier, avec `uv` pour Python et `just` pour les tâches) range le schéma sous `src/`, avec des exemples et des tests, la génération de la documentation et un workflow GitHub Actions qui valide et publie à chaque changement. Il a remplacé l'ancien modèle Cookiecutter, et `copier update` apporte les améliorations ultérieures du modèle à un projet existant.

### Le linter

```sh
linkml-lint src/my_schema/schema/my_schema.yaml
```

Un `.linkmllint.yaml` dans le projet choisit les règles :

```yaml
extends: recommended
rules:
  tree_root_class:
    level: error
  recommended:
    level: disabled
```

L'ensemble recommandé vérifie le nommage (classes et enums en `CamelCase`, slots en `snake_case`), les préfixes par rapport aux registres connus, les `slot_usage` sur des slots qu'une classe n'a pas, et les descriptions manquantes. La commande sort avec 2 sur une erreur et 1 sur des avertissements seulement, pour pouvoir faire échouer un job de CI.

### Des schémas depuis des tableurs et des données

- **schemasheets** permet aux experts du domaine d'écrire le schéma dans un tableur (Google Sheets ou TSV), une ligne par classe ou slot, une ligne de description qui relie les colonnes aux propriétés LinkML ; `sheets2linkml` le transforme en YAML et `linkml2sheets` fait le chemin inverse.
- **schema-automator** ébauche un schéma à partir de l'existant : `schemauto generalize-tsv` depuis un tableau, `schemauto import-json-schema` depuis un JSON Schema, et `schemauto annotate-schema` pour proposer des correspondances d'ontologie. Une ébauche, à relire et corriger.
- **DataHarmonizer** est un outil de saisie et de validation de données, façon tableur, piloté par un schéma LinkML, utilisé notamment en santé publique.

### SchemaView en Python

```python
from linkml_runtime.utils.schemaview import SchemaView

sv = SchemaView("labsamples.yaml")
for slot in sv.class_induced_slots("Sample"):
    print(slot.name, slot.range, slot.required)
print(sv.class_ancestors("Sample"))
```

`SchemaView` lit un schéma avec ses imports et répond aux questions à son sujet : toutes les classes, les slots induits d'une classe avec héritage et `slot_usage` appliqués, les ancêtres et les descendants. Écris tes outils au-dessus de lui plutôt que d'analyser le YAML toi-même.

### Faire grandir et évoluer un schéma

- **Modules** : découpe un grand schéma en fichiers reliés par `imports`, avec un fichier de tête d'où partent les générateurs.
- **Versions** : donne au schéma une `version` et suis le versionnage sémantique : un nouveau slot facultatif est mineur, un slot retiré ou un range resserré est majeur.
- **Dépréciation** : marque un élément `deprecated` avec une raison et, s'il en existe un, `deprecated_element_has_exact_replacement`, avant de le retirer dans une version majeure ultérieure.
- **Transformations** : **linkml-map** décrit, en YAML, comment les données d'un schéma deviennent celles d'un autre, pour les migrations entre versions ou entre standards.

**À retenir.** Pars du modèle Copier et laisse la CI valider, linter et publier. `linkml-lint` avec `extends: recommended` garde un schéma cohérent. schemasheets et schema-automator ébauchent des schémas depuis des tableurs et des données ; `SchemaView` est l'API des outils. Versionne le schéma, déprécie avant de retirer, et fais passer les données d'une version à l'autre avec linkml-map.

## Exercices

1. Écris l'en-tête d'un schéma `fieldnotes` avec l'id `https://example.org/fieldnotes`, un préfixe à lui comme préfixe par défaut, les types intégrés et `string` comme range par défaut.
2. `Observation` et `Specimen` ont tous deux `id`, `name` et `aliases`. Organise classes et slots pour que rien ne soit écrit deux fois, avec `aliases` utilisable aussi par `Site`.
3. Ajoute un enum `PreservationMethod` à trois valeurs, dont une reliée à un terme d'ontologie, et utilise-le pour un slot de `Specimen`.
4. `Specimen.tube` doit ressembler à `T-` suivi de six chiffres, et la paire `box`, `position` doit être unique. Écris les contraintes.
5. `Observation.observer` renvoie à une `Person` qui a un `id`. Écris les données d'une observation avec l'observateur référencé, puis le changement de slot qui imbrique la personne à la place.
6. Ton équipe a besoin de classes Pydantic et de tables SQL tirées du schéma, tenues à jour. Quelles commandes, et quelle règle pour la sortie ?
7. Fais que `Person` signifie `schema:Person` en RDF, note qu'elle correspond à `foaf:Person`, et écris la commande qui produit du Turtle depuis `data.yaml`.
8. Monte un nouveau projet de schéma dont la CI échoue quand une classe n'est pas en CamelCase. Quels outils et quel fichier ?

### Réponses

1. `id: https://example.org/fieldnotes`, `name: fieldnotes`, des `prefixes` avec `linkml: https://w3id.org/linkml/` et `fieldnotes: https://example.org/fieldnotes/`, `default_prefix: fieldnotes`, `imports: [linkml:types]`, `default_range: string`.
2. Déclare `id`, `name` et `aliases` sous `slots` ; un `NamedThing` abstrait avec `id` et `name` ; un mixin `HasAliases` avec `aliases` ; `Observation` et `Specimen` avec `is_a: NamedThing` et `mixins: [HasAliases]` ; `Site` avec `mixins: [HasAliases]`.
3. Sous `enums`, `PreservationMethod` avec des `permissible_values` comme `FROZEN`, `ETHANOL`, `DRIED`, l'une avec une `meaning` en CURIE dont le préfixe est déclaré ; sur `Specimen`, un slot `preservation` avec `range: PreservationMethod`.
4. `tube` avec `pattern: "^T-\\d{6}$"` ; sur `Specimen`, des `unique_keys` avec une entrée dont les `unique_key_slots` sont `box` et `position`.
5. Référencé : `observer: ORCID:0000-0002-1825-0097`, la personne étant décrite ailleurs dans le fichier. Imbriqué : `inlined: true` sur `observer`, et les données contiennent alors les champs de la personne sous `observer`.
6. `gen-pydantic` et `gen-sqltables` (ou `linkml generate pydantic`), lancés dans le build ou la CI à chaque changement ; la sortie ne se modifie jamais à la main.
7. `class_uri: schema:Person` et `exact_mappings: [foaf:Person]` sur `Person`, avec les deux préfixes déclarés ; `linkml-convert -s schema.yaml data.yaml -o data.ttl`.
8. `copier copy --trust https://github.com/linkml/linkml-project-copier` pour le projet ; un `.linkmllint.yaml` avec `extends: recommended` et `standard_naming` à `level: error` ; `linkml-lint` dans le workflow de CI.

## Sources

| Partie | Sources |
|---|---|
| 1 | [Tutoriel, partie 1](https://linkml.io/linkml/intro/tutorial01.html) · [Tutoriel, partie 2](https://linkml.io/linkml/intro/tutorial02.html) · [linkml sur PyPI](https://pypi.org/project/linkml/) · [LinkML: An Open Data Modeling Framework](https://arxiv.org/abs/2511.16935v2) |
| 2 | [Héritage](https://linkml.io/linkml/schemas/inheritance) · [Slots](https://linkml.io/linkml/schemas/slots.html) |
| 3 | [Types de base](https://linkml.io/linkml-model/linkml_model/model/schema/types.yaml) · [Tutoriel, partie 6](https://linkml.io/linkml/intro/tutorial06.html) · [Énumérations sémantiques](https://linkml.io/linkml/schemas/enums.html) |
| 4 | [Contraintes et règles](https://linkml.io/linkml/schemas/constraints.html) · [Fonctions avancées](https://linkml.io/linkml/schemas/advanced.html) · [Tutoriel, partie 3](https://linkml.io/linkml/intro/tutorial03.html) |
| 5 | [Imbriquer des objets](https://linkml.io/linkml/schemas/inlining.html) · [Validation des données](https://linkml.io/linkml/data/validating-data) |
| 6 | [Générateurs](https://linkml.io/linkml/generators/index.html) · [Générateur Pydantic](https://linkml.io/linkml/generators/pydantic.html) · [LinkML pour les logiciels scientifiques](https://cu-dbmi.github.io/set-website/2026/05/06/linkml-for-scientific-software-schema-workflows.html) |
| 7 | [URI et correspondances](https://linkml.io/linkml/schemas/uris-and-mappings.html) · [Tutoriel, partie 4](https://linkml.io/linkml/intro/tutorial04.html) |
| 8 | [Modèle de projet](https://linkml.io/linkml/howtos/linkml-project-copier.html) · [Linter de schémas](https://linkml.io/linkml/schemas/linter.html) · [schemasheets](https://linkml.io/schemasheets/intro/basics/) · [schema-automator](https://www.github.com/linkml/schema-automator) · [SchemaView](https://linkml.io/linkml/developers/schemaview.html) · [linkml-map](https://linkml.io/linkml-map/) |

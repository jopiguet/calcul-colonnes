# LinkML — a complete course

## How to use this course

This course teaches LinkML, the Linked Data Modeling Language: how to describe data in a schema written in YAML, check data against it, and generate from that one schema the JSON Schema, Python and Pydantic classes, SQL tables, documentation, diagrams and RDF that projects otherwise write by hand and let drift apart. It describes the tools as they are in late 2026 (the `linkml` package 1.12, Python 3.10 or later) and favours what will still hold when they change.

**Who it is for.** Anyone who has to agree with others on the shape of data: researchers sharing datasets, engineers designing an API or a database, curators of a standard. You should be at ease with YAML or JSON and with a terminal; Python helps for Parts 6 and 8, and a first idea of what an ontology is helps for Part 7.

**How it is organised.** Eight parts in two blocks:

| Block | Parts | What you can do after it |
|---|---|---|
| Writing a schema | 1 First schema · 2 Classes, slots and inheritance · 3 Types and enumerations · 4 Constraints and rules | Describe a domain precisely, with reusable pieces and checkable rules |
| Using it | 5 Data, inlining and validation · 6 Generators · 7 URIs, mappings and RDF · 8 Projects and tooling | Validate real data, generate code and documents, connect to ontologies and run a schema project like software |

Each part ends with what to remember. The exercises at the end give one task per part, with answers.

**With Luma.** The *🔗 LinkML* test in Luma's *Informatique* group follows the same topics at four levels (Débutant to Expert), with 128 written questions; a wrong answer links to its part.

**What you need.** Python 3.10 or later and a terminal. The examples build one schema throughout, for a small laboratory's samples; type them in and run the commands as you go.

## Part 1 — What LinkML is and a first schema

### Why a modelling language

A dataset shared without a description is guessed at: is `date` the collection date or the analysis date, is `volume` in millilitres, may `status` be anything? Teams then write the answer several times, in a JSON Schema for the API, Python classes for the code, SQL for the database and a wiki page for people, and the copies drift apart.

LinkML puts the answer in **one schema**, written in YAML, from which the other forms are **generated**. It is object-oriented (classes, inheritance) and semantic: every class, slot and value can point to a term of an ontology through a URI, so that data from different projects can be joined. It began in biomedical research (the Biolink Model, NMDC and many data standards are written in it) and is used well beyond.

The vocabulary is small:

| Element | What it is | Example |
|---|---|---|
| Schema | The whole model, with its id, prefixes and imports | `labsamples` |
| Class | A kind of thing | `Sample`, `Researcher` |
| Slot | A field, defined once and used by classes | `label`, `collected_on` |
| Type | A kind of literal value | `string`, `date`, `float` |
| Enum | A closed list of permitted values | `SampleStatus` |

### A first schema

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

And data that conforms to it, in `data.yaml`:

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

### The schema header

- `id` is the schema's URI, and `name` its short name. Both are required.
- `prefixes` map short names to URIs, so that `ORCID:0000-0002-1825-0097` stands for a full URI. `default_prefix` is the prefix for the schema's own elements.
- `imports: [linkml:types]` brings in the built-in types (`string`, `integer`, `date`…). Without it, `range: date` means nothing.
- `default_range` is the range of every slot that does not declare one: here `string`.
- `tree_root: true` marks the class of the top-level object of a data file, here the collection that holds the lists. Only one class may carry it.

### Installing and the first commands

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install linkml
linkml-validate -s labsamples.yaml data.yaml
gen-json-schema labsamples.yaml > labsamples.schema.json
gen-pydantic labsamples.yaml > labsamples.py
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
```

`linkml-validate` answers *No issues found* or lists each problem with its path in the data. The `gen-*` commands write to standard output. The same tools also exist under one command, `linkml`, with subcommands: `linkml generate pydantic labsamples.yaml`, `linkml validate`, `linkml lint`.

**What to remember.** One YAML schema is the source of truth, and the other forms are generated from it. A schema has an `id`, a `name`, prefixes and `imports: [linkml:types]`; classes hold slots; a `tree_root` class is the top of the data; `linkml-validate` checks data against the schema.

## Part 2 — Classes, slots and inheritance

### Slots and attributes

A **slot** is defined once, at the top level under `slots`, and listed by the classes that use it. An **attribute** is a slot declared inside one class, under `attributes`: quicker to write, but it cannot be reused. Shared fields such as `id`, `name` or `description` belong at the top level; a field that only one class has can be an attribute.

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

### What a slot says

| Property | Meaning |
|---|---|
| `range` | What values are: a type, a class or an enum |
| `required` | Every instance must have a value |
| `recommended` | Should have a value; missing is valid, but tools may warn |
| `multivalued` | The value is a list |
| `identifier` | Required, unique across all data, and makes the class referable |
| `description` | What the slot means, for people and for generated documentation |

Write a `description` for every class and slot: it ends up in the generated documentation, the JSON Schema, the Python docstrings and the column comments, so it is written once for all of them.

### Inheritance: is_a, mixins, abstract

- `is_a` names **one** parent; the child inherits all its slots. Chains form a tree: `Instrument` is a `NamedThing`.
- `mixins` name any number of **mixin** classes (`mixin: true`), which bring slots to classes that are not otherwise related: `HasAliases` can serve instruments, reagents and people alike.
- `abstract: true` marks a class that data never instantiates directly: there are instruments, never a bare `NamedThing`.

Keep `is_a` for "is a kind of" and mixins for "also has". The tree stays readable, and generators that only know single inheritance can still follow it.

### Refining with slot_usage

`slot_usage` adjusts a slot **within one class** without changing it elsewhere: a narrower range, a pattern, `required: true`, a better description. The refinement adds to what the slot already says; it may tighten, never contradict. A class that refines a slot it does not have is an error, which the linter catches (Part 8).

### Induced slots

The **induced** slots of a class are all its slots once inheritance, mixins and `slot_usage` are applied: for `Instrument`, `id`, `name` (with the refined description), `aliases` and `serial_number`. Tools compute them for you (`SchemaView`, Part 8); the `linkml` generator can write them out with `--materialize-attributes`, for programs that cannot follow inheritance.

**What to remember.** Define shared slots once and list them; use attributes for local fields. `is_a` for one parent, mixins for added capabilities, `abstract` for classes never instantiated. `slot_usage` tightens a slot in one class. The induced slots are what a class really has.

## Part 3 — Types and enumerations

### Built-in types

| Type | For | Maps to |
|---|---|---|
| `string` | Text | `xsd:string` |
| `integer` | Whole numbers | `xsd:integer` |
| `float`, `double`, `decimal` | Numbers with decimals; `decimal` keeps exact digits | `xsd:float`, `xsd:double`, `xsd:decimal` |
| `boolean` | True or false | `xsd:boolean` |
| `date`, `datetime`, `time` | Dates and times, ISO 8601 | `xsd:date`, `xsd:dateTime`, `xsd:time` |
| `uri`, `uriorcurie`, `curie` | Identifiers on the web, full or prefixed | `xsd:anyURI` |
| `objectidentifier`, `nodeidentifier` | Identifier values for references | `shex:iri`, `shex:nonLiteral` |

They come from `imports: [linkml:types]`. Pick `decimal` for money and exact measurements, `float` for measured quantities, and `uriorcurie` for identifiers that may be written either way.

### Your own types

A type of your own narrows a built-in one and is reused like it:

```yaml
types:
  OrcidId:
    typeof: string
    uri: xsd:string
    pattern: "^ORCID:\\d{4}-\\d{4}-\\d{4}-\\d{3}[0-9X]$"
    description: An ORCID identifier written as a CURIE
```

`typeof` names the type it extends, and `uri` the XML Schema type behind it. A researcher's `id` can then have `range: OrcidId`, and every generator turns the pattern into its own form of check.

### Enumerations

An **enum** is a closed list of permitted values. Each value may have a `description` and a `meaning`, a CURIE that ties it to a term of an ontology:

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

A value outside the list fails validation, so `status: UNDEAD` is rejected. The `meaning` does not change validation, but it travels into RDF and documentation and lets two schemas that call the same thing differently be matched. Write values in UPPER_SNAKE_CASE or snake_case, and keep them stable: renaming a value breaks existing data.

### Dynamic enumerations

When the permitted values are the terms of an ontology branch, listing them by hand is tedious and goes stale. A **dynamic** enum describes them by a query:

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

Here: every subclass of *neuron* in the Cell Ontology. `include`, `minus` and `inherits` combine enums. Plain validation does not query the ontology; the values are **materialized** with `vskit expand` from the Ontology Access Kit (`oaklib`) before strict checking. Tooling for dynamic enums is still maturing.

**What to remember.** Use the built-in types from `linkml:types`, and your own types (`typeof`, `pattern`) for recurring formats. Enums close a list of values; `meaning` ties each value to an ontology term without changing validation. Dynamic enums describe values by an ontology query and need materializing.

## Part 4 — Constraints and rules

### Constraints on values

- `pattern`: a regular expression the value must match.
- `minimum_value` and `maximum_value`: bounds for numbers, inclusive.
- `equals_string` and `equals_number`: a fixed value, mostly useful inside `slot_usage` or rules.
- `structured_pattern`: a pattern assembled from named pieces declared once under `settings`:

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

`well` accepts `A1` to `H12`, the wells of a 96-well plate, and the pieces can be reused in other patterns.

### How many values

| Property | Meaning |
|---|---|
| `required` | At least one value |
| `multivalued` | A list rather than one value |
| `minimum_cardinality`, `maximum_cardinality` | Bounds on the length of a list, inclusive |
| `exact_cardinality` | An exact list length |
| `ifabsent` | A default when no value is given: `string(pending)`, `int(0)`, `True`, `date("2026-01-01")` |

### Keys and identifiers

- `identifier: true`: the value is unique across all data, required, and other objects can **refer** to the object by it (Part 5).
- `key: true`: unique only within the list that contains the object; it lets a list be written as a dictionary keyed by it.
- A class has at most one identifier or key slot.
- `unique_keys` declare a combination of slots that must be unique together:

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

Two aliquots may share a plate or a well, never both.

### Boolean expressions

`any_of`, `all_of`, `exactly_one_of` and `none_of` combine expressions on a slot or a class. The classic case is a value that is either a measurement or an explicit reason for its absence:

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

The slot's own `range` is set to `Any`, a class whose `class_uri` is `linkml:Any`, so that the alternatives decide. `MissingValueReason` would be an enum such as `NOT_COLLECTED`, `BELOW_DETECTION`.

### Rules and expressions

`rules` express if-then logic on a class: when the `preconditions` hold, the `postconditions` must hold too.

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

`equals_expression` derives a value from others, for example `"{volume_ml} * 1000"` for a volume in microlitres, and `string_serialization` builds one from a template such as `"{plate}:{well}"`. Rules and expressions are marked experimental: support differs between validators and generators, so test that yours enforces them before relying on them.

**What to remember.** `pattern`, bounds and `structured_pattern` constrain values; `required`, cardinalities and `ifabsent` control how many and the default. `identifier` is global and allows references, `key` is local, `unique_keys` combine slots. `any_of` and friends combine alternatives; rules add if-then checks but remain experimental.

## Part 5 — Data, inlining and validation

### Data files

The same data can be written in YAML, JSON or, for flat classes, TSV and CSV. A file usually holds one object of the `tree_root` class, here a `SampleCollection` with its lists. LinkML data is plain: no special syntax, so any program can read it, and the schema says what it means.

### Nested objects or references

When a slot's range is a class, the value is either the **whole object**, nested (*inlined*), or a **reference**, the object's identifier:

- A class **without** an identifier is always inlined: an address inside a person, for instance.
- A class **with** an identifier is referenced by default: `collected_by: ORCID:0000-0002-1825-0097` points to a researcher described elsewhere in the file.
- `inlined: true` nests it anyway. For a multivalued slot, `inlined_as_list: true` gives a list of objects, each with its `id`; otherwise a list inlined with a key or identifier becomes a **dictionary** keyed by it:

```yaml
samples:
  labs:S001:
    label: Serum, patient 12
    status: FROZEN
  labs:S002:
    label: Plasma, patient 12
    status: FRESH
```

The choice changes the shape of the JSON, and so the JSON Schema and the code that reads it: decide it deliberately for every class-valued slot. In RDF and SQL a reference is always a reference; inlining only concerns tree formats.

### Validating

```sh
linkml-validate -s labsamples.yaml data.yaml
linkml-validate -s labsamples.yaml --target-class Sample samples.tsv
linkml-validate --config validation.yaml
```

By default the data is checked through a JSON Schema generated from the schema, which reports unknown fields, missing required values, wrong types, values outside an enum and failed patterns, each with its path, such as `/samples/0/volume_ml`. A configuration file chooses the schema, the target class, the data sources and the **plugins**:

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

`closed: true` rejects fields the schema does not declare; `RecommendedSlotsPlugin` reports missing `recommended` values; `PydanticValidationPlugin` validates through the generated Pydantic classes. In Python:

```python
from linkml.validator import validate

report = validate({"id": "labs:S002", "label": "Plasma", "volume_ml": -1}, "labsamples.yaml", "Sample")
for result in report.results:
    print(result.message)
```

### Converting

`linkml-convert` reads data in one format and writes it in another, guided by the schema: YAML to JSON, JSON to RDF Turtle, TSV to YAML. The output format comes from `-t` or from the extension of `-o`. Converting to RDF is where prefixes and URIs (Part 7) start to matter: every identifier becomes a URI.

**What to remember.** Data is plain YAML, JSON or TSV under a `tree_root` object. Classes with an identifier are referenced unless inlined; inlined lists are lists of objects or dictionaries by key. `linkml-validate` checks through JSON Schema by default, plugins add checks, `closed: true` refuses unknown fields; `linkml-convert` changes formats.

## Part 6 — Generators

### One schema, many artefacts

| Command | Writes | For |
|---|---|---|
| `gen-json-schema` | JSON Schema | API contracts, form builders, any JSON validator |
| `gen-pydantic` | Pydantic classes | Python services that validate input |
| `gen-python` | Python dataclasses | Programs using the LinkML runtime |
| `gen-typescript` | TypeScript interfaces | Web front ends |
| `gen-sqltables` | SQL `CREATE TABLE` statements | Relational databases |
| `gen-owl` | An OWL ontology | Reasoning, ontology tools |
| `gen-shacl`, `gen-shex` | SHACL or ShEx shapes | Validating RDF graphs |
| `gen-jsonld-context` | A JSON-LD context | Reading JSON as linked data |
| `gen-doc` | Markdown pages, one per element | A documentation website |
| `gen-erdiagram`, `gen-plantuml` | Mermaid or PlantUML diagrams | Design reviews |

There are more (Java, Go, Rust, Protobuf, GraphQL, SQLAlchemy, Excel templates…). Each generator supports most of the language but not all of it: the documentation keeps a table of which feature each one renders, worth checking before you depend on, say, rules in JSON Schema.

### Pydantic and Python

```sh
gen-pydantic labsamples.yaml > labsamples.py
```

```python
from labsamples import Sample

sample = Sample(id="labs:S003", label="Saliva", volume_ml=-1)
```

The last line raises a validation error: `minimum_value: 0` became a lower bound on the field, `required` a required field, an enum a Python enum, `multivalued` a list. Generated code is **never edited by hand**: change the schema and generate again, ideally in the build (Part 8).

### Databases

`gen-sqltables` writes `CREATE TABLE` statements: a table per class, a column per single-valued slot, foreign keys for references, and link tables for multivalued slots. It is a sound first draft of a relational schema, which you then adjust for indexes and performance. `gen-sqla` writes SQLAlchemy models for Python.

### Documentation and diagrams

`gen-doc` writes one Markdown page per class, slot, enum and type, ready for MkDocs; the descriptions of Part 2 become its text. `gen-erdiagram` draws classes and their relations in Mermaid, which GitHub and many wikis render directly. Publishing both with each release keeps people and code reading the same model.

**What to remember.** Generate, do not hand-write, the JSON Schema, classes, SQL and documentation; regenerate on every schema change and never edit the output. Pydantic classes carry the constraints into Python. Check the feature table before relying on an advanced construct in a given generator.

## Part 7 — URIs, mappings and RDF

### Prefixes and CURIEs

A **CURIE** is a prefixed name: `schema:Person` stands for `http://schema.org/Person` once the prefix `schema` is declared. Declare every prefix you use, with the expansion used by the community (registries such as Bioregistry list them); a wrong expansion silently creates identifiers nobody else recognizes.

### What each element means

Every class, slot and enum has a URI. If you give none, it is built from `default_prefix` and the name: `Sample` becomes `labs:Sample`, that is `https://example.org/labsamples/Sample`. To reuse an existing meaning, say so:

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

`class_uri` and `slot_uri` say what the element **is**: in RDF, a researcher becomes a `schema:Person` with a `schema:name`. Mappings say how it **relates** to terms elsewhere, with SKOS precision:

| Mapping | Means |
|---|---|
| `exact_mappings` | The same concept |
| `close_mappings` | Nearly the same; usable in most cases |
| `broad_mappings` | The other term is broader |
| `narrow_mappings` | The other term is narrower |
| `related_mappings` | Related, without a hierarchy |

`id_prefixes` lists the prefixes accepted for a class's identifiers, in order of preference: `ORCID` for researchers, for instance.

### Data as linked data

```sh
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
gen-jsonld-context labsamples.yaml > labsamples.context.jsonld
gen-owl labsamples.yaml > labsamples.owl.ttl
gen-shacl labsamples.yaml > labsamples.shacl.ttl
```

The first line turns the data into RDF triples, using the URIs above; the JSON-LD context lets plain JSON data be read as RDF without changing it. `gen-owl` expresses the schema itself as an ontology, and `gen-shacl` as SHACL shapes, which check RDF graphs the way `linkml-validate` checks YAML. The same schema thus serves people who never touch RDF and those who integrate with a knowledge graph.

**What to remember.** Declare prefixes with their community expansions; elements get URIs from `default_prefix` unless `class_uri`, `slot_uri` or `enum_uri` reuse an existing term; mappings state exact, close, broad, narrow or related links. `linkml-convert`, `gen-jsonld-context`, `gen-owl` and `gen-shacl` take the same schema to RDF.

## Part 8 — Projects and tooling

### A schema project

```sh
copier copy --trust https://github.com/linkml/linkml-project-copier my-schema
cd my-schema
just setup
just test
```

The **project template** (Copier, with `uv` for Python and `just` for tasks) lays out the schema under `src/`, examples and tests, documentation generation and a GitHub Actions workflow that validates and publishes on every change. It replaced the older Cookiecutter template, and `copier update` brings later improvements of the template into an existing project.

### The linter

```sh
linkml-lint src/my_schema/schema/my_schema.yaml
```

A `.linkmllint.yaml` in the project chooses the rules:

```yaml
extends: recommended
rules:
  tree_root_class:
    level: error
  recommended:
    level: disabled
```

The recommended set checks naming (`CamelCase` classes and enums, `snake_case` slots), prefixes against known registries, `slot_usage` on slots a class does not have, and missing descriptions. The command exits with 2 on an error and 1 on warnings only, so it can fail a CI job.

### Schemas from spreadsheets and data

- **schemasheets** lets domain experts write the schema in a spreadsheet (Google Sheets or TSV), one row per class or slot, a descriptor row mapping columns to LinkML properties; `sheets2linkml` turns it into YAML and `linkml2sheets` goes back.
- **schema-automator** drafts a schema from what exists: `schemauto generalize-tsv` from a table, `schemauto import-json-schema` from a JSON Schema, and `schemauto annotate-schema` to suggest ontology mappings. A draft, to be read and corrected.
- **DataHarmonizer** is a spreadsheet-like data-entry and validation tool driven by a LinkML schema, used notably in public health.

### SchemaView in Python

```python
from linkml_runtime.utils.schemaview import SchemaView

sv = SchemaView("labsamples.yaml")
for slot in sv.class_induced_slots("Sample"):
    print(slot.name, slot.range, slot.required)
print(sv.class_ancestors("Sample"))
```

`SchemaView` reads a schema with its imports and answers questions about it: all classes, the induced slots of a class with inheritance and `slot_usage` applied, ancestors and descendants. Write tools against it rather than parsing the YAML yourself.

### Growing and evolving a schema

- **Modules**: split a large schema into files joined by `imports`, with one top-level file that generators start from.
- **Versions**: give the schema a `version` and follow semantic versioning: a new optional slot is minor, a removed slot or a narrowed range is major.
- **Deprecation**: mark an element `deprecated` with a reason and, where one exists, `deprecated_element_has_exact_replacement`, before removing it in a later major version.
- **Transformations**: **linkml-map** describes, in YAML, how data of one schema becomes data of another, for migrations between versions or between standards.

**What to remember.** Start from the Copier template and let CI validate, lint and publish. `linkml-lint` with `extends: recommended` keeps a schema consistent. schemasheets and schema-automator draft schemas from spreadsheets and data; `SchemaView` is the API for tools. Version the schema, deprecate before removing, and map data between versions with linkml-map.

## Exercises

1. Write the header of a schema `fieldnotes` with the id `https://example.org/fieldnotes`, a prefix of its own as default, the built-in types and `string` as the default range.
2. `Observation` and `Specimen` both have `id`, `name` and `aliases`. Organize the classes and slots so that nothing is written twice, with `aliases` also usable by `Site`.
3. Add a `PreservationMethod` enum with three values, one of them mapped to an ontology term, and use it for a slot of `Specimen`.
4. `Specimen.tube` must look like `T-` followed by six digits, and the pair `box`, `position` must be unique. Write the constraints.
5. `Observation.observer` points to a `Person` with an `id`. Write the data for one observation with the observer referenced, then the slot change that nests the person instead.
6. Your team needs Pydantic classes and SQL tables from the schema, kept up to date. Which commands, and what rule about the output?
7. Make `Person` mean `schema:Person` in RDF, record that it matches `foaf:Person`, and write the command that produces Turtle from `data.yaml`.
8. Set up a new schema project whose CI fails when a class is not in CamelCase. Which tools and which file?

### Answers

1. `id: https://example.org/fieldnotes`, `name: fieldnotes`, `prefixes` with `linkml: https://w3id.org/linkml/` and `fieldnotes: https://example.org/fieldnotes/`, `default_prefix: fieldnotes`, `imports: [linkml:types]`, `default_range: string`.
2. Declare `id`, `name` and `aliases` under `slots`; an abstract `NamedThing` with `id` and `name`; a mixin `HasAliases` with `aliases`; `Observation` and `Specimen` with `is_a: NamedThing` and `mixins: [HasAliases]`; `Site` with `mixins: [HasAliases]`.
3. Under `enums`, `PreservationMethod` with `permissible_values` such as `FROZEN`, `ETHANOL`, `DRIED`, one with a `meaning` CURIE whose prefix is declared; on `Specimen`, a slot `preservation` with `range: PreservationMethod`.
4. `tube` with `pattern: "^T-\\d{6}$"`; on `Specimen`, `unique_keys` with an entry whose `unique_key_slots` are `box` and `position`.
5. Referenced: `observer: ORCID:0000-0002-1825-0097`, with the person described elsewhere in the file. Nested: `inlined: true` on `observer`, and the data then holds the person's fields under `observer`.
6. `gen-pydantic` and `gen-sqltables` (or `linkml generate pydantic`), run in the build or CI on every change; the output is never edited by hand.
7. `class_uri: schema:Person` and `exact_mappings: [foaf:Person]` on `Person`, with both prefixes declared; `linkml-convert -s schema.yaml data.yaml -o data.ttl`.
8. `copier copy --trust https://github.com/linkml/linkml-project-copier` for the project; a `.linkmllint.yaml` with `extends: recommended` and `standard_naming` at `level: error`; `linkml-lint` in the CI workflow.

## Sources

| Part | Sources |
|---|---|
| 1 | [Tutorial part 1](https://linkml.io/linkml/intro/tutorial01.html) · [Tutorial part 2](https://linkml.io/linkml/intro/tutorial02.html) · [linkml on PyPI](https://pypi.org/project/linkml/) · [LinkML: An Open Data Modeling Framework](https://arxiv.org/abs/2511.16935v2) |
| 2 | [Inheritance](https://linkml.io/linkml/schemas/inheritance) · [Slots](https://linkml.io/linkml/schemas/slots.html) |
| 3 | [Core types](https://linkml.io/linkml-model/linkml_model/model/schema/types.yaml) · [Tutorial part 6](https://linkml.io/linkml/intro/tutorial06.html) · [Semantic enumerations](https://linkml.io/linkml/schemas/enums.html) |
| 4 | [Constraints and rules](https://linkml.io/linkml/schemas/constraints.html) · [Advanced features](https://linkml.io/linkml/schemas/advanced.html) · [Tutorial part 3](https://linkml.io/linkml/intro/tutorial03.html) |
| 5 | [Inlining objects](https://linkml.io/linkml/schemas/inlining.html) · [Data validation](https://linkml.io/linkml/data/validating-data) |
| 6 | [Generators](https://linkml.io/linkml/generators/index.html) · [Pydantic generator](https://linkml.io/linkml/generators/pydantic.html) · [LinkML for scientific software](https://cu-dbmi.github.io/set-website/2026/05/06/linkml-for-scientific-software-schema-workflows.html) |
| 7 | [URIs and mappings](https://linkml.io/linkml/schemas/uris-and-mappings.html) · [Tutorial part 4](https://linkml.io/linkml/intro/tutorial04.html) |
| 8 | [Project template](https://linkml.io/linkml/howtos/linkml-project-copier.html) · [Schema linter](https://linkml.io/linkml/schemas/linter.html) · [schemasheets](https://linkml.io/schemasheets/intro/basics/) · [schema-automator](https://www.github.com/linkml/schema-automator) · [SchemaView](https://linkml.io/linkml/developers/schemaview.html) · [linkml-map](https://linkml.io/linkml-map/) |

# LinkML — un curso completo

## Cómo usar este curso

Este curso enseña LinkML, el Linked Data Modeling Language: describir datos en un esquema escrito en YAML, comprobar datos con él y generar a partir de ese único esquema el JSON Schema, las clases Python y Pydantic, las tablas SQL, la documentación, los diagramas y el RDF que los proyectos escriben si no a mano y dejan divergir. Describe las herramientas tal como están a finales de 2026 (el paquete `linkml` 1.12, Python 3.10 o posterior) y prioriza lo que seguirá valiendo cuando cambien.

**Para quién.** Cualquiera que deba ponerse de acuerdo con otros sobre la forma de los datos: investigadores que comparten conjuntos de datos, ingenieros que diseñan una API o una base de datos, responsables de un estándar. Hay que manejarse con YAML o JSON y con una terminal; Python ayuda para las partes 6 y 8, y una primera idea de lo que es una ontología ayuda para la parte 7.

**Organización.** Ocho partes en dos bloques:

| Bloque | Partes | Qué sabes hacer después |
|---|---|---|
| Escribir un esquema | 1 Primer esquema · 2 Clases, slots y herencia · 3 Tipos y enumeraciones · 4 Restricciones y reglas | Describir un dominio con precisión, con piezas reutilizables y reglas comprobables |
| Usarlo | 5 Datos, inlining y validación · 6 Generadores · 7 URI, correspondencias y RDF · 8 Proyectos y herramientas | Validar datos reales, generar código y documentos, enlazar con ontologías y llevar un proyecto de esquema como software |

Cada parte termina con lo que hay que recordar. Los ejercicios del final dan una tarea por parte, con las respuestas.

**Con Luma.** El test *🔗 LinkML* del grupo *Informatique* de Luma sigue los mismos temas en cuatro niveles (Débutant a Expert), con 128 preguntas redactadas; una respuesta errónea lleva a su parte.

**Qué necesitas.** Python 3.10 o posterior y una terminal. Los ejemplos construyen un solo esquema de principio a fin, para las muestras de un pequeño laboratorio; escríbelos y ejecuta los comandos sobre la marcha.

## Parte 1 — Qué es LinkML y un primer esquema

### Por qué un lenguaje de modelado

Un conjunto de datos compartido sin descripción se adivina: ¿`date` es la fecha de recogida o la de análisis, `volume` está en mililitros, puede `status` valer cualquier cosa? Los equipos escriben entonces la respuesta varias veces, en un JSON Schema para la API, clases Python para el código, SQL para la base de datos y una página de wiki para las personas, y las copias divergen.

LinkML pone la respuesta en **un solo esquema**, escrito en YAML, del que se **generan** las otras formas. Es orientado a objetos (clases, herencia) y semántico: cada clase, slot y valor puede apuntar a un término de una ontología mediante una URI, para que los datos de proyectos distintos se puedan unir. Nació en la investigación biomédica (el Biolink Model, NMDC y muchos estándares de datos están escritos con él) y se usa mucho más allá.

El vocabulario es reducido:

| Elemento | Qué es | Ejemplo |
|---|---|---|
| Esquema | El modelo entero, con su id, sus prefijos y sus imports | `labsamples` |
| Clase | Un tipo de cosa | `Sample`, `Researcher` |
| Slot | Un campo, definido una vez y usado por las clases | `label`, `collected_on` |
| Tipo | Un tipo de valor literal | `string`, `date`, `float` |
| Enum | Una lista cerrada de valores permitidos | `SampleStatus` |

### Un primer esquema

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

Y datos conformes, en `data.yaml`:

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

### La cabecera del esquema

- `id` es la URI del esquema, y `name` su nombre corto. Los dos son obligatorios.
- `prefixes` asocian nombres cortos a URI, para que `ORCID:0000-0002-1825-0097` represente una URI completa. `default_prefix` es el prefijo de los elementos propios del esquema.
- `imports: [linkml:types]` trae los tipos integrados (`string`, `integer`, `date`…). Sin él, `range: date` no significa nada.
- `default_range` es el range de todo slot que no declara uno: aquí `string`.
- `tree_root: true` marca la clase del objeto de nivel superior de un archivo de datos, aquí la colección que contiene las listas. Solo una clase puede llevarlo.

### Instalar y los primeros comandos

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install linkml
linkml-validate -s labsamples.yaml data.yaml
gen-json-schema labsamples.yaml > labsamples.schema.json
gen-pydantic labsamples.yaml > labsamples.py
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
```

`linkml-validate` responde *No issues found* o enumera cada problema con su ruta en los datos. Los comandos `gen-*` escriben en la salida estándar. Las mismas herramientas existen también bajo un solo comando, `linkml`, con subcomandos: `linkml generate pydantic labsamples.yaml`, `linkml validate`, `linkml lint`.

**Para recordar.** Un esquema YAML es la fuente de verdad, y las otras formas se generan a partir de él. Un esquema tiene un `id`, un `name`, prefijos e `imports: [linkml:types]`; las clases contienen slots; una clase `tree_root` es la cima de los datos; `linkml-validate` comprueba los datos con el esquema.

## Parte 2 — Clases, slots y herencia

### Slots y atributos

Un **slot** se define una vez, en el nivel superior bajo `slots`, y las clases que lo usan lo enumeran. Un **atributo** es un slot declarado dentro de una sola clase, bajo `attributes`: más rápido de escribir, pero no se puede reutilizar. Los campos compartidos como `id`, `name` o `description` van en el nivel superior; un campo que solo tiene una clase puede ser un atributo.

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

### Lo que dice un slot

| Propiedad | Significado |
|---|---|
| `range` | Qué son los valores: un tipo, una clase o un enum |
| `required` | Cada instancia debe tener un valor |
| `recommended` | Debería tener un valor; la ausencia es válida, pero las herramientas pueden avisar |
| `multivalued` | El valor es una lista |
| `identifier` | Obligatorio, único en todos los datos, y hace la clase referenciable |
| `description` | Qué significa el slot, para las personas y para la documentación generada |

Escribe una `description` para cada clase y cada slot: acaba en la documentación generada, el JSON Schema, los docstrings de Python y los comentarios de las columnas, así que se escribe una vez para todos.

### Herencia: is_a, mixins, abstract

- `is_a` nombra **un** padre; el hijo hereda todos sus slots. Las cadenas forman un árbol: `Instrument` es un `NamedThing`.
- `mixins` nombran tantas clases **mixin** (`mixin: true`) como se quiera, que aportan slots a clases sin otra relación: `HasAliases` sirve para instrumentos, reactivos y personas.
- `abstract: true` marca una clase que los datos nunca instancian directamente: hay instrumentos, nunca un `NamedThing` a secas.

Reserva `is_a` para «es un tipo de» y los mixins para «también tiene». El árbol sigue legible, y los generadores que solo conocen la herencia simple aún pueden seguirlo.

### Refinar con slot_usage

`slot_usage` ajusta un slot **dentro de una clase** sin cambiarlo en otra parte: un range más estrecho, un patrón, `required: true`, una descripción mejor. El refinamiento se suma a lo que ya dice el slot; puede endurecer, nunca contradecir. Una clase que refina un slot que no tiene es un error, que el linter detecta (parte 8).

### Slots inducidos

Los slots **inducidos** de una clase son todos sus slots una vez aplicados la herencia, los mixins y `slot_usage`: para `Instrument`, `id`, `name` (con la descripción refinada), `aliases` y `serial_number`. Las herramientas los calculan por ti (`SchemaView`, parte 8); el generador `linkml` puede escribirlos explícitamente con `--materialize-attributes`, para los programas que no saben seguir la herencia.

**Para recordar.** Define los slots compartidos una vez y enuméralos; usa atributos para los campos locales. `is_a` para un padre, los mixins para capacidades añadidas, `abstract` para las clases que nunca se instancian. `slot_usage` endurece un slot en una clase. Los slots inducidos son lo que una clase tiene de verdad.

## Parte 3 — Tipos y enumeraciones

### Tipos integrados

| Tipo | Para | Corresponde a |
|---|---|---|
| `string` | Texto | `xsd:string` |
| `integer` | Números enteros | `xsd:integer` |
| `float`, `double`, `decimal` | Números con decimales; `decimal` conserva los dígitos exactos | `xsd:float`, `xsd:double`, `xsd:decimal` |
| `boolean` | Verdadero o falso | `xsd:boolean` |
| `date`, `datetime`, `time` | Fechas y horas, ISO 8601 | `xsd:date`, `xsd:dateTime`, `xsd:time` |
| `uri`, `uriorcurie`, `curie` | Identificadores de la web, completos o con prefijo | `xsd:anyURI` |
| `objectidentifier`, `nodeidentifier` | Valores de identificadores para las referencias | `shex:iri`, `shex:nonLiteral` |

Vienen de `imports: [linkml:types]`. Elige `decimal` para el dinero y las medidas exactas, `float` para las magnitudes medidas, y `uriorcurie` para los identificadores que pueden escribirse de una forma u otra.

### Tus propios tipos

Un tipo propio restringe uno integrado y se reutiliza como él:

```yaml
types:
  OrcidId:
    typeof: string
    uri: xsd:string
    pattern: "^ORCID:\\d{4}-\\d{4}-\\d{4}-\\d{3}[0-9X]$"
    description: An ORCID identifier written as a CURIE
```

`typeof` nombra el tipo que extiende, y `uri` el tipo XML Schema que hay detrás. El `id` de un investigador puede entonces tener `range: OrcidId`, y cada generador traduce el patrón a su propia forma de comprobación.

### Enumeraciones

Un **enum** es una lista cerrada de valores permitidos. Cada valor puede tener una `description` y una `meaning`, un CURIE que lo vincula a un término de una ontología:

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

Un valor fuera de la lista falla la validación: `status: UNDEAD` se rechaza. La `meaning` no cambia la validación, pero pasa al RDF y a la documentación y permite hacer corresponder dos esquemas que llaman distinto a lo mismo. Escribe los valores en UPPER_SNAKE_CASE o en snake_case, y mantenlos estables: renombrar un valor rompe los datos existentes.

### Enumeraciones dinámicas

Cuando los valores permitidos son los términos de una rama de una ontología, enumerarlos a mano es tedioso y envejece pronto. Un enum **dinámico** los describe con una consulta:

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

Aquí: todas las subclases de *neurona* en la Cell Ontology. `include`, `minus` e `inherits` combinan enums. La validación simple no consulta la ontología; los valores se **materializan** con `vskit expand` del Ontology Access Kit (`oaklib`) antes de una comprobación estricta. Las herramientas para enums dinámicos aún están madurando.

**Para recordar.** Usa los tipos integrados de `linkml:types`, y tus propios tipos (`typeof`, `pattern`) para los formatos recurrentes. Los enums cierran una lista de valores; `meaning` vincula cada valor a un término de ontología sin cambiar la validación. Los enums dinámicos describen los valores con una consulta a una ontología y hay que materializarlos.

## Parte 4 — Restricciones y reglas

### Restricciones sobre los valores

- `pattern`: una expresión regular que el valor debe cumplir.
- `minimum_value` y `maximum_value`: límites para los números, incluidos.
- `equals_string` y `equals_number`: un valor fijo, útil sobre todo dentro de `slot_usage` o de las reglas.
- `structured_pattern`: un patrón montado con piezas con nombre declaradas una vez bajo `settings`:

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

`well` acepta de `A1` a `H12`, los pocillos de una placa de 96, y las piezas se reutilizan en otros patrones.

### Cuántos valores

| Propiedad | Significado |
|---|---|
| `required` | Al menos un valor |
| `multivalued` | Una lista en lugar de un valor |
| `minimum_cardinality`, `maximum_cardinality` | Límites de la longitud de una lista, incluidos |
| `exact_cardinality` | Una longitud de lista exacta |
| `ifabsent` | Un valor por defecto cuando no se da ninguno: `string(pending)`, `int(0)`, `True`, `date("2026-01-01")` |

### Claves e identificadores

- `identifier: true`: el valor es único en todos los datos, obligatorio, y otros objetos pueden **remitir** al objeto con él (parte 5).
- `key: true`: único solo dentro de la lista que contiene el objeto; permite escribir una lista como un diccionario indexado por él.
- Una clase tiene como máximo un slot identificador o clave.
- `unique_keys` declaran una combinación de slots que debe ser única en conjunto:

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

Dos alícuotas pueden compartir una placa o un pocillo, nunca las dos cosas.

### Expresiones booleanas

`any_of`, `all_of`, `exactly_one_of` y `none_of` combinan expresiones sobre un slot o una clase. El caso clásico es un valor que es una medida o un motivo explícito de su ausencia:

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

El `range` propio del slot es `Any`, una clase cuya `class_uri` es `linkml:Any`, para que decidan las alternativas. `MissingValueReason` sería un enum como `NOT_COLLECTED`, `BELOW_DETECTION`.

### Reglas y expresiones

`rules` expresan lógica si-entonces sobre una clase: cuando se cumplen las `preconditions`, deben cumplirse también las `postconditions`.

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

`equals_expression` deriva un valor de otros, por ejemplo `"{volume_ml} * 1000"` para un volumen en microlitros, y `string_serialization` construye uno a partir de una plantilla como `"{plate}:{well}"`. Las reglas y expresiones están marcadas como experimentales: su soporte varía entre validadores y generadores, así que comprueba que el tuyo las aplica antes de contar con ellas.

**Para recordar.** `pattern`, los límites y `structured_pattern` restringen los valores; `required`, las cardinalidades e `ifabsent` fijan cuántos y el valor por defecto. `identifier` es global y permite referencias, `key` es local, `unique_keys` combinan slots. `any_of` y compañía combinan alternativas; las reglas añaden comprobaciones si-entonces pero siguen siendo experimentales.

## Parte 5 — Datos, inlining y validación

### Archivos de datos

Los mismos datos pueden escribirse en YAML, en JSON o, para las clases planas, en TSV y CSV. Un archivo suele contener un objeto de la clase `tree_root`, aquí una `SampleCollection` con sus listas. Los datos LinkML son sencillos: sin sintaxis especial, cualquier programa puede leerlos, y el esquema dice qué significan.

### Objetos anidados o referencias

Cuando el range de un slot es una clase, el valor es o bien **el objeto entero**, anidado (*inlined*), o bien una **referencia**, el identificador del objeto:

- Una clase **sin** identificador siempre se anida: una dirección dentro de una persona, por ejemplo.
- Una clase **con** identificador se referencia por defecto: `collected_by: ORCID:0000-0002-1825-0097` remite a un investigador descrito en otra parte del archivo.
- `inlined: true` la anida de todos modos. Para un slot multivaluado, `inlined_as_list: true` da una lista de objetos, cada uno con su `id`; si no, una lista anidada con clave o identificador se convierte en un **diccionario** indexado por él:

```yaml
samples:
  labs:S001:
    label: Serum, patient 12
    status: FROZEN
  labs:S002:
    label: Plasma, patient 12
    status: FRESH
```

La elección cambia la forma del JSON, y por tanto el JSON Schema y el código que lo lee: decídela a propósito para cada slot cuyo valor es una clase. En RDF y en SQL una referencia es siempre una referencia; el inlining solo afecta a los formatos en árbol.

### Validar

```sh
linkml-validate -s labsamples.yaml data.yaml
linkml-validate -s labsamples.yaml --target-class Sample samples.tsv
linkml-validate --config validation.yaml
```

Por defecto, los datos se comprueban mediante un JSON Schema generado a partir del esquema, que señala los campos desconocidos, los valores obligatorios que faltan, los tipos erróneos, los valores fuera de un enum y los patrones no cumplidos, cada uno con su ruta, como `/samples/0/volume_ml`. Un archivo de configuración elige el esquema, la clase objetivo, las fuentes de datos y los **plugins**:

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

`closed: true` rechaza los campos que el esquema no declara; `RecommendedSlotsPlugin` señala los valores `recommended` que faltan; `PydanticValidationPlugin` valida mediante las clases Pydantic generadas. En Python:

```python
from linkml.validator import validate

report = validate({"id": "labs:S002", "label": "Plasma", "volume_ml": -1}, "labsamples.yaml", "Sample")
for result in report.results:
    print(result.message)
```

### Convertir

`linkml-convert` lee datos en un formato y los escribe en otro, guiado por el esquema: de YAML a JSON, de JSON a RDF Turtle, de TSV a YAML. El formato de salida viene de `-t` o de la extensión de `-o`. Convertir a RDF es donde los prefijos y las URI (parte 7) empiezan a importar: cada identificador se convierte en una URI.

**Para recordar.** Los datos son YAML, JSON o TSV sencillos bajo un objeto `tree_root`. Las clases con identificador se referencian salvo que se anidan; las listas anidadas son listas de objetos o diccionarios por clave. `linkml-validate` comprueba con JSON Schema por defecto, los plugins añaden comprobaciones, `closed: true` rechaza los campos desconocidos; `linkml-convert` cambia de formato.

## Parte 6 — Generadores

### Un esquema, muchos artefactos

| Comando | Escribe | Para |
|---|---|---|
| `gen-json-schema` | JSON Schema | Contratos de API, constructores de formularios, cualquier validador JSON |
| `gen-pydantic` | Clases Pydantic | Servicios Python que validan su entrada |
| `gen-python` | Dataclasses de Python | Programas que usan el runtime de LinkML |
| `gen-typescript` | Interfaces TypeScript | Interfaces web |
| `gen-sqltables` | Sentencias SQL `CREATE TABLE` | Bases de datos relacionales |
| `gen-owl` | Una ontología OWL | Razonamiento, herramientas de ontologías |
| `gen-shacl`, `gen-shex` | Formas SHACL o ShEx | Validar grafos RDF |
| `gen-jsonld-context` | Un contexto JSON-LD | Leer JSON como datos enlazados |
| `gen-doc` | Páginas Markdown, una por elemento | Un sitio de documentación |
| `gen-erdiagram`, `gen-plantuml` | Diagramas Mermaid o PlantUML | Revisiones de diseño |

Hay más (Java, Go, Rust, Protobuf, GraphQL, SQLAlchemy, plantillas de Excel…). Cada generador cubre casi todo el lenguaje pero no todo: la documentación mantiene una tabla de las funciones que representa cada uno, que conviene mirar antes de depender, por ejemplo, de las reglas en JSON Schema.

### Pydantic y Python

```sh
gen-pydantic labsamples.yaml > labsamples.py
```

```python
from labsamples import Sample

sample = Sample(id="labs:S003", label="Saliva", volume_ml=-1)
```

La última línea lanza un error de validación: `minimum_value: 0` se convirtió en un límite inferior del campo, `required` en un campo obligatorio, un enum en un enum de Python, `multivalued` en una lista. El código generado **nunca se edita a mano**: cambia el esquema y vuelve a generar, idealmente en el build (parte 8).

### Bases de datos

`gen-sqltables` escribe sentencias `CREATE TABLE`: una tabla por clase, una columna por slot de valor único, claves foráneas para las referencias y tablas de enlace para los slots multivaluados. Es un buen primer borrador de esquema relacional, que luego se ajusta para índices y rendimiento. `gen-sqla` escribe modelos SQLAlchemy para Python.

### Documentación y diagramas

`gen-doc` escribe una página Markdown por clase, slot, enum y tipo, lista para MkDocs; las descripciones de la parte 2 se convierten en su texto. `gen-erdiagram` dibuja las clases y sus relaciones en Mermaid, que GitHub y muchas wikis muestran directamente. Publicar ambos con cada versión hace que personas y código lean el mismo modelo.

**Para recordar.** Genera, no escribas a mano, el JSON Schema, las clases, el SQL y la documentación; regenera con cada cambio del esquema y nunca edites la salida. Las clases Pydantic llevan las restricciones a Python. Mira la tabla de funciones antes de contar con una construcción avanzada en un generador concreto.

## Parte 7 — URI, correspondencias y RDF

### Prefijos y CURIE

Un **CURIE** es un nombre con prefijo: `schema:Person` representa `http://schema.org/Person` una vez declarado el prefijo `schema`. Declara cada prefijo que uses, con la expansión que emplea la comunidad (registros como Bioregistry los recogen); una expansión errónea crea en silencio identificadores que nadie más reconoce.

### Qué significa cada elemento

Cada clase, slot y enum tiene una URI. Si no das ninguna, se construye a partir de `default_prefix` y del nombre: `Sample` se convierte en `labs:Sample`, es decir `https://example.org/labsamples/Sample`. Para reutilizar un significado existente, dilo:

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

`class_uri` y `slot_uri` dicen qué **es** el elemento: en RDF, un investigador se convierte en una `schema:Person` con un `schema:name`. Las correspondencias dicen cómo se **relaciona** con términos de otros lugares, con la precisión de SKOS:

| Correspondencia | Significa |
|---|---|
| `exact_mappings` | El mismo concepto |
| `close_mappings` | Casi el mismo; utilizable en la mayoría de los casos |
| `broad_mappings` | El otro término es más amplio |
| `narrow_mappings` | El otro término es más estrecho |
| `related_mappings` | Relacionado, sin jerarquía |

`id_prefixes` enumera los prefijos aceptados para los identificadores de una clase, por orden de preferencia: `ORCID` para los investigadores, por ejemplo.

### Los datos como datos enlazados

```sh
linkml-convert -s labsamples.yaml data.yaml -o data.ttl
gen-jsonld-context labsamples.yaml > labsamples.context.jsonld
gen-owl labsamples.yaml > labsamples.owl.ttl
gen-shacl labsamples.yaml > labsamples.shacl.ttl
```

La primera línea convierte los datos en tripletas RDF, con las URI de arriba; el contexto JSON-LD permite leer datos JSON corrientes como RDF sin cambiarlos. `gen-owl` expresa el propio esquema como una ontología, y `gen-shacl` como formas SHACL, que comprueban grafos RDF como `linkml-validate` comprueba YAML. Así el mismo esquema sirve a quien nunca toca RDF y a quien se integra con un grafo de conocimiento.

**Para recordar.** Declara los prefijos con las expansiones de su comunidad; los elementos reciben URI a partir de `default_prefix`, salvo que `class_uri`, `slot_uri` o `enum_uri` reutilicen un término existente; las correspondencias indican vínculos exactos, cercanos, más amplios, más estrechos o relacionados. `linkml-convert`, `gen-jsonld-context`, `gen-owl` y `gen-shacl` llevan el mismo esquema a RDF.

## Parte 8 — Proyectos y herramientas

### Un proyecto de esquema

```sh
copier copy --trust https://github.com/linkml/linkml-project-copier my-schema
cd my-schema
just setup
just test
```

La **plantilla de proyecto** (Copier, con `uv` para Python y `just` para las tareas) coloca el esquema bajo `src/`, con ejemplos y pruebas, la generación de la documentación y un workflow de GitHub Actions que valida y publica con cada cambio. Sustituyó a la antigua plantilla Cookiecutter, y `copier update` trae las mejoras posteriores de la plantilla a un proyecto existente.

### El linter

```sh
linkml-lint src/my_schema/schema/my_schema.yaml
```

Un `.linkmllint.yaml` en el proyecto elige las reglas:

```yaml
extends: recommended
rules:
  tree_root_class:
    level: error
  recommended:
    level: disabled
```

El conjunto recomendado comprueba la nomenclatura (clases y enums en `CamelCase`, slots en `snake_case`), los prefijos frente a los registros conocidos, los `slot_usage` sobre slots que una clase no tiene y las descripciones que faltan. El comando sale con 2 ante un error y con 1 si solo hay avisos, para poder hacer fallar un job de CI.

### Esquemas a partir de hojas de cálculo y datos

- **schemasheets** permite a los expertos del dominio escribir el esquema en una hoja de cálculo (Google Sheets o TSV), una fila por clase o slot, con una fila descriptora que vincula las columnas a las propiedades de LinkML; `sheets2linkml` lo convierte en YAML y `linkml2sheets` hace el camino inverso.
- **schema-automator** esboza un esquema a partir de lo que existe: `schemauto generalize-tsv` desde una tabla, `schemauto import-json-schema` desde un JSON Schema, y `schemauto annotate-schema` para proponer correspondencias con ontologías. Un borrador, para leer y corregir.
- **DataHarmonizer** es una herramienta de introducción y validación de datos, al estilo de una hoja de cálculo, guiada por un esquema LinkML, usada sobre todo en salud pública.

### SchemaView en Python

```python
from linkml_runtime.utils.schemaview import SchemaView

sv = SchemaView("labsamples.yaml")
for slot in sv.class_induced_slots("Sample"):
    print(slot.name, slot.range, slot.required)
print(sv.class_ancestors("Sample"))
```

`SchemaView` lee un esquema con sus imports y responde a preguntas sobre él: todas las clases, los slots inducidos de una clase con la herencia y `slot_usage` aplicados, los ancestros y los descendientes. Escribe las herramientas sobre él en lugar de analizar el YAML por tu cuenta.

### Hacer crecer y evolucionar un esquema

- **Módulos**: divide un esquema grande en archivos unidos por `imports`, con un archivo principal del que parten los generadores.
- **Versiones**: da al esquema una `version` y sigue el versionado semántico: un slot opcional nuevo es menor, un slot eliminado o un range más estrecho es mayor.
- **Obsolescencia**: marca un elemento `deprecated` con un motivo y, si existe, `deprecated_element_has_exact_replacement`, antes de eliminarlo en una versión mayor posterior.
- **Transformaciones**: **linkml-map** describe, en YAML, cómo los datos de un esquema se convierten en datos de otro, para migraciones entre versiones o entre estándares.

**Para recordar.** Parte de la plantilla de Copier y deja que la CI valide, pase el linter y publique. `linkml-lint` con `extends: recommended` mantiene un esquema coherente. schemasheets y schema-automator esbozan esquemas a partir de hojas de cálculo y datos; `SchemaView` es la API para herramientas. Versiona el esquema, marca como obsoleto antes de eliminar, y lleva los datos de una versión a otra con linkml-map.

## Ejercicios

1. Escribe la cabecera de un esquema `fieldnotes` con el id `https://example.org/fieldnotes`, un prefijo propio como prefijo por defecto, los tipos integrados y `string` como range por defecto.
2. `Observation` y `Specimen` tienen ambos `id`, `name` y `aliases`. Organiza clases y slots para no escribir nada dos veces, con `aliases` utilizable también por `Site`.
3. Añade un enum `PreservationMethod` con tres valores, uno de ellos vinculado a un término de ontología, y úsalo para un slot de `Specimen`.
4. `Specimen.tube` debe tener la forma `T-` seguida de seis cifras, y el par `box`, `position` debe ser único. Escribe las restricciones.
5. `Observation.observer` remite a una `Person` con un `id`. Escribe los datos de una observación con el observador referenciado, y luego el cambio de slot que anida la persona en su lugar.
6. Tu equipo necesita clases Pydantic y tablas SQL sacadas del esquema, siempre al día. ¿Qué comandos, y qué regla para la salida?
7. Haz que `Person` signifique `schema:Person` en RDF, anota que corresponde a `foaf:Person` y escribe el comando que produce Turtle a partir de `data.yaml`.
8. Monta un proyecto de esquema nuevo cuya CI falle cuando una clase no está en CamelCase. ¿Qué herramientas y qué archivo?

### Respuestas

1. `id: https://example.org/fieldnotes`, `name: fieldnotes`, `prefixes` con `linkml: https://w3id.org/linkml/` y `fieldnotes: https://example.org/fieldnotes/`, `default_prefix: fieldnotes`, `imports: [linkml:types]`, `default_range: string`.
2. Declara `id`, `name` y `aliases` bajo `slots`; un `NamedThing` abstracto con `id` y `name`; un mixin `HasAliases` con `aliases`; `Observation` y `Specimen` con `is_a: NamedThing` y `mixins: [HasAliases]`; `Site` con `mixins: [HasAliases]`.
3. Bajo `enums`, `PreservationMethod` con `permissible_values` como `FROZEN`, `ETHANOL`, `DRIED`, uno con una `meaning` en CURIE cuyo prefijo está declarado; en `Specimen`, un slot `preservation` con `range: PreservationMethod`.
4. `tube` con `pattern: "^T-\\d{6}$"`; en `Specimen`, `unique_keys` con una entrada cuyos `unique_key_slots` son `box` y `position`.
5. Referenciado: `observer: ORCID:0000-0002-1825-0097`, con la persona descrita en otra parte del archivo. Anidado: `inlined: true` en `observer`, y los datos contienen entonces los campos de la persona bajo `observer`.
6. `gen-pydantic` y `gen-sqltables` (o `linkml generate pydantic`), ejecutados en el build o la CI con cada cambio; la salida nunca se edita a mano.
7. `class_uri: schema:Person` y `exact_mappings: [foaf:Person]` en `Person`, con los dos prefijos declarados; `linkml-convert -s schema.yaml data.yaml -o data.ttl`.
8. `copier copy --trust https://github.com/linkml/linkml-project-copier` para el proyecto; un `.linkmllint.yaml` con `extends: recommended` y `standard_naming` en `level: error`; `linkml-lint` en el workflow de CI.

## Fuentes

| Parte | Fuentes |
|---|---|
| 1 | [Tutorial, parte 1](https://linkml.io/linkml/intro/tutorial01.html) · [Tutorial, parte 2](https://linkml.io/linkml/intro/tutorial02.html) · [linkml en PyPI](https://pypi.org/project/linkml/) · [LinkML: An Open Data Modeling Framework](https://arxiv.org/abs/2511.16935v2) |
| 2 | [Herencia](https://linkml.io/linkml/schemas/inheritance) · [Slots](https://linkml.io/linkml/schemas/slots.html) |
| 3 | [Tipos básicos](https://linkml.io/linkml-model/linkml_model/model/schema/types.yaml) · [Tutorial, parte 6](https://linkml.io/linkml/intro/tutorial06.html) · [Enumeraciones semánticas](https://linkml.io/linkml/schemas/enums.html) |
| 4 | [Restricciones y reglas](https://linkml.io/linkml/schemas/constraints.html) · [Funciones avanzadas](https://linkml.io/linkml/schemas/advanced.html) · [Tutorial, parte 3](https://linkml.io/linkml/intro/tutorial03.html) |
| 5 | [Anidar objetos](https://linkml.io/linkml/schemas/inlining.html) · [Validación de datos](https://linkml.io/linkml/data/validating-data) |
| 6 | [Generadores](https://linkml.io/linkml/generators/index.html) · [Generador Pydantic](https://linkml.io/linkml/generators/pydantic.html) · [LinkML para software científico](https://cu-dbmi.github.io/set-website/2026/05/06/linkml-for-scientific-software-schema-workflows.html) |
| 7 | [URI y correspondencias](https://linkml.io/linkml/schemas/uris-and-mappings.html) · [Tutorial, parte 4](https://linkml.io/linkml/intro/tutorial04.html) |
| 8 | [Plantilla de proyecto](https://linkml.io/linkml/howtos/linkml-project-copier.html) · [Linter de esquemas](https://linkml.io/linkml/schemas/linter.html) · [schemasheets](https://linkml.io/schemasheets/intro/basics/) · [schema-automator](https://www.github.com/linkml/schema-automator) · [SchemaView](https://linkml.io/linkml/developers/schemaview.html) · [linkml-map](https://linkml.io/linkml-map/) |

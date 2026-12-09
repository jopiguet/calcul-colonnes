# Historical demographic and macroeconomic data acquisition

## Purpose and scope

This workstream expands the empirical record around OASI without imposing a
causal model or an inherited subsystem structure. It collects observations
that may later be compared with the OASI accounts. It does not assume that any
one demographic or economic variable is an explanatory driver.

## Official sources identified

| ID | Dataset | Coverage stated by source | Access |
|---|---|---:|---|
| D01 | Permanent resident population by sex and age | 1860–2025 | BFS PXWeb |
| D02 | Live births and fertility | 1803–2025 | BFS PXWeb |
| D03 | Deaths and mortality | 1803–2025 | BFS PXWeb |
| D04 | Demographic balance by age | 1971–2025 | BFS PXWeb |
| L01 | Persons employed, domestic concept | Historical series claimed since 1900; portal metadata also shows 1991 onward | BFS XLSX/CSV |
| E01 | GDP long time series | 1948–2025 | BFS CSV/XLSX |
| E02 | Main national accounts indicators | 1995–2025 | BFS CSV/XLSX |
| E03 | Nominal wages, consumer prices and real wages | 1939–2025 | BFS CSV/XLSX |
| E04 | CPI, all index bases | 1914 onward, monthly | BFS XLSX |
| F01 | Interest rates, yields and exchange rates | Instrument-dependent | SNB Data Portal/API |

The source register in `data/metadata/macro_demographic_source_register.csv`
records identifiers, coverage claims, access routes and caveats.

## Verified source-specific qualifications

### Population

BFS table `px-x-0102030000_101` provides annual permanent resident
population by sex and age from 1860 to 2025, at 31 December. The BFS metadata
identifies distinct source regimes: census-based estimates for 1860–1980,
ESPOP for 1981–2010, and STATPOP from 2011. These regimes must remain visible
in any derived series.

### Births and fertility

BFS table `px-x-0102020204_111` covers 1803–2025. It contains monthly live
births and annual indicators including natural change, births per 1,000
population, average age of mothers and total fertility rate. The monthly and
annual measures must not be mixed.

### Deaths and mortality

BFS table `px-x-0102020206_111` covers 1803–2025. It includes monthly deaths
and annual indicators including deaths per 1,000 population, infant mortality,
life expectancy at birth and at age 65 by sex. The historic source lineage
includes the Chronos historical statistics and annual vital-statistics
publications; source definitions should be retained. The current dataset page
reports coverage through 2025, but the inspected API metadata snapshot exposed
years only through 2024. The live schema must be checked during extraction.

### Demographic balance

BFS table `px-x-0102020000_103` covers 1971–2025 and includes population,
births, deaths, natural change, immigration, emigration, net migration,
population-type changes, acquisitions of Swiss citizenship and population
change by citizenship, sex and age. This is the best identified source for
disaggregated migration flows in the modern period. It does not fill earlier
migration gaps.

### GDP and national accounts

The BFS GDP long series covers 1948–2025. The BFS explicitly warns that
pre-1995 values are retropolated using growth rates estimated from older
accounting systems (OECD 1952, ESA 1979 and ESA 1995), and that conceptual and
methodological consistency cannot be ensured over the full period. Keep a
pre-1995 regime marker; do not treat the whole series as homogeneous.

The main national accounts indicators table covers 1995–2025. It provides a
more modern set of indicators, but the variable definitions and revision
metadata must be captured with the file.

### Wages and prices

The BFS nominal/real wage and consumer-price dataset covers 1939–2025 and
reports wage indices on base 1939=100, by sex, together with changes in
consumer prices. Preserve index levels separately from annual percentage
changes.

The CPI all-bases table begins in 1914 and provides monthly and annual index
values and rates of change across historical index bases. Do not splice index
bases without following BFS metadata and linking conventions.

### Employment

The BFS employment source describes a long historical series since 1900, but
the portal's observation-period metadata shows 1991 onward for the modern
annual employment series. This apparent mismatch is deliberately flagged in
the source register. The actual downloadable workbook must be inspected to
establish which pre-1991 observations it contains and how they are defined.
Do not claim a 1900–present continuous series until verified.

### Financial environment

The SNB data portal provides downloadable series and a REST API. It covers
interest rates, yields on bond issues, foreign-exchange rates and other
economic and financial data. Series must be selected individually. Instrument,
frequency, observation convention, currency and revisions must be retained.
No generic blended "interest rate" series should be constructed.

## Download and capture status

The source identities and official metadata have been researched. BFS PXWeb
metadata schemas for D01–D04 were inspected through the official API. However,
the actual data responses and direct-download binaries could not be retrieved
in this execution environment because outbound DNS/network access is
unavailable. Therefore this release contains no fabricated or manually
transcribed demographic or macroeconomic observations.

The scripts are prepared for execution in a network-enabled environment:

```bash
python scripts/download_bfs_pxweb.py --source all
python scripts/download_bfs_assets.py --source all
```

The PXWeb script captures JSON-stat2 responses and metadata. The asset script
captures direct BFS CSV/XLSX assets. The original response and checksum are
retained; no values are silently harmonised. SNB series should be selected
from the portal, and the API URL/query supplied by the SNB API menu should be
stored with each download.

## Data processing stages

1. **Source capture:** immutable original file/response, retrieval date, URL,
   query, checksum and licence.
2. **Raw staging:** preserve all source dimensions, labels, units and missing
   value markers.
3. **Definition metadata:** record reference date, frequency, population
   concept, age definition, sex, citizenship, geography, accounting basis,
   index base and survey regime.
4. **Curated observations:** only after inspecting the source structure.
5. **Break register:** explicitly mark source-regime changes, revisions,
   rebasing and methodological discontinuities.
6. **Cross-source comparison:** compare overlapping observations without
   silently replacing either series.
7. **Descriptive analysis:** inspect distributions, trends, coverage and
   relationships only after provenance is secure.

## Initial descriptive priorities

- Population by single year of age and sex; age-group totals can be derived
  later with transparent aggregation.
- Births, fertility, deaths and life expectancy as distinct observations.
- Migration flows and net migration with explicit coverage gaps.
- Employment and wage indices, with source-regime indicators.
- GDP levels and growth, retaining the pre-1995 retropolation warning.
- CPI levels and inflation rates, preserving historical index bases.
- Selected SNB yields and rates as separate instrument series.

No causal interpretation, parameter estimation, stochastic projection or
composite "economic conditions" index is part of this acquisition release.


## PXWeb download troubleshooting (v0.8.1)

The first downloader version submitted all years and all categories for every
dimension in one POST. This can create an unnecessarily large request for
high-dimensional tables such as demographic balance. The downloader now
submits one year per request by default and stores each JSON-stat2 response
separately, with a SHA-256 entry in `download_manifest.json`.

Run the demographic-balance table alone first:

```bash
python scripts/download_bfs_pxweb.py --source D04 --year-chunk-size 1 --delay 2
```

If it succeeds, run the other tables:

```bash
python scripts/download_bfs_pxweb.py --source all --year-chunk-size 1 --delay 2
```

HTTP 429 and transient 5xx responses are retried with backoff. HTTP 403 is
reported with the response body and is not automatically retried. If 403
persists for a single-year request, check whether BFS is blocking the client
IP, whether the table has moved to the Swiss Stats Explorer, or whether the
endpoint's current access policy has changed. Do not attempt to bypass access
controls. The BFS documentation describes the PXWeb API as a POST query
against the detailed table URL; the server's 403 response should be treated as
an access-policy signal, not as evidence that the data are absent.


## v0.11.0 capture status

L01, E01–E04 and three SNB charts were downloaded manually and uploaded
unmodified on 2026-12-02. They are extracted and checked; see
`macro-source-ingestion-and-consistency.md`. Two statements above are
superseded: L01 is census points for 1900–1941 plus annual values from 1948,
not a continuous series from 1900; and E03 begins in 1942 (base 1939 = 100),
not 1939.

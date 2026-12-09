# Research note: boundary-outcome thresholds

- **Status:** fixed in v0.17.0, before any forecast or boundary computation exists.
  Changes are logged at the end of this note with their reason; results computed
  before a change are reported under both versions.
- **Required by:** ADR 0005 (boundary events), scaffold rule that thresholds and
  scenarios are justified in a research note before implementation.
- **Data anchors:** `data/reference/oasi_joint_indicators_1948_2025.csv` (capital and
  expenditure, BFS/BSV accounts).

## 1. Purpose

Boundary outcomes are reporting anchors for the simulations. They define which
simulated paths are examined in the reverse stress tests and scenario discovery, and
against which policy timing is measured. They are not judgements that a given level
is "safe" or "unsafe". Each threshold states what it is anchored to.

## 2. Measured quantity

- **Reserve ratio R(t):** OASI capital at year end divided by OASI expenditure of the
  same year, in %. This is the quantity the law refers to.
- **Liquid reserve ratio R_liq(t):** the same without the claim on the disability
  insurance (IV). In 2023 the two differ by about 21 points (BSV: 100% and 79%).
  Every lower threshold is reported for both. Until the IV claim is captured as a
  series, R_liq is computed only where BSV publishes it, and flagged otherwise.

## 3. Historical anchors (1948–2025)

| Anchor | Value |
|---|---|
| Lowest R since 1948 | 79.1% (1999) |
| Highest R since 1980 | 122.0% (2007) |
| End of 2025 | 113.2% |
| Years below 100% since 1975 | 28 of 51 |
| Largest one-year fall since 1975 | −26.1 points (1975) |
| Worst cumulative deficit run | 35% of one year's expenditure (1975–80) |

The fund has been below the legal norm more often than above it since 1975, without a
payment failure. The norm therefore anchors a legal reference, not a danger level.

## 4. Lower boundaries

| ID | Definition | Anchor and justification |
|---|---|---|
| L1 | R < 100% | Legal norm: the fund should as a rule equal one year's expenditure (Art. 107 para. 3 AHVG). Reported as the share of years and the first year below. Breaching it is common historically (§3), so L1 measures legal tension, not distress. |
| L2 | R < 79.1% | Below the lowest level ever observed (1999). Paths beyond L2 leave the range the system has experienced; behaviour there, including political reaction, is extrapolated. |
| L3 | R < 50% | Half a year of expenditure. Chosen as the level at which one more shock of the size of the worst historical deficit run (35 points) plus one market fall of the 2008/2022 size (9–11 points) would bring the fund near 0 within a few years. |
| L4 | R_liq < 25% | About three months of benefits in liquid form. **Provisional:** the operating liquidity need depends on compenswiss liquidity policy and intra-year cash flows (December payment of the 13th pension), not yet documented in the repository. To be revised when the Ausgleichsfonds reports arrive. |
| L5 | capital ≤ 0 | Depletion. Reported as the distribution of the first year of depletion; no legal mechanism takes over automatically. |

Lower boundaries are evaluated on the "no further policy" reference path and on the
reactive path (ADR 0004). The difference is part of the result.

## 5. Upper boundary: idle capital

A fixed upper level would be arbitrary. Two definitions are used, one tied to the
protection function and one to cost.

| ID | Definition | Justification |
|---|---|---|
| U1 | R above the level R*(α, h) needed to keep the probability of reaching L3 within h years below α, under the reactive path | Capital beyond what the protection function needs at a stated risk level. Primary α = 10% ("very unlikely"), h = 10 years; sensitivities α ∈ {5%, 33%}, h ∈ {5, 15}. R* is an output of the model, not an input. |
| U2 | Carrying cost of capital above R*: (g − r) × (capital − R* × expenditure), where g is wage-bill growth and r the fund return | Positive only when the fund earns less than the pay-as-you-go implicit return. Historically close to zero: r 2.3% vs g about 2.6% (2000–2025), r 2.4% vs g about 2.1% (2010–2025). |

Under these definitions the question "protection or waste" becomes measurable: the
probability of lower-boundary outcomes with and without a given reserve level,
against U2.

## 6. Horizons and probability levels

- **Horizons:** near term 2026–2035, medium term 2036–2050, long term 2051–2070.
  Long-term results are shown but labelled as conditional on structural assumptions.
- **Probability language:** IPCC bands (ADR 0005).
- **Policy timing value:** the latest year in which a lever keeps the probability of
  L1 within the following decade below 33% ("unlikely"), and of L3 below 10%
  ("very unlikely").

## 7. What would change these thresholds

- Documentation of compenswiss liquidity policy (L4).
- A legal change to Art. 107 AHVG (L1).
- Evidence that political reaction depends on a specific reserve level (would add a
  threshold at that level, estimated, not chosen).

## Change log

- v0.17.0: initial version.

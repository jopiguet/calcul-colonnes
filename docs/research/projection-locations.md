# Where the official OASI projections are

Status 3 December 2026. Register: `data/metadata/projection_vintages.csv`. Use under
ADR 0006: records of what decision-makers were shown, never ground truth.

## 1. Captured in the repository

| What | Location |
|---|---|
| 28 original XLSX files, 19 annual BSV vintages 2008–2026 | `data/raw/bsv_projection_vintages/` (Git LFS) |
| Checksums | `data/metadata/bsv_projection_vintages_manifest.csv` |
| Extracted current-law reference, one row per vintage × year | `data/reference/projections/bsv_vintages_long.csv` |
| One row per vintage with checks E1/E2 | `data/reference/projections/bsv_vintages_summary.csv` |
| Revision messages PV1976, PV1990, PV2000, PV2005 (PDF) | `data/raw/revision_messages/`; extracted to `data/reference/projections/revision_message_vintages_long.csv` |
| Downloader (run locally) | `scripts/download_bsv_projection_vintages.py` |
| Source page (archive "Finanzperspektiven der AHV YYYY") | https://www.bsv.admin.ch/de/finanzen-ahv |

## 2. Before 2008: revision messages (manual download)

Captured: PV1976, PV2000, PV2005 (v0.22.0); PV1990 (v0.23.0, from Swissvotes while the Federal Archives' Amtsdruckschriften site was down). Still to download: the rows below without "captured".

Fedlex and the Federal Archives refuse automated access; open the links in a browser
and save the PDFs to `data/raw/revision_messages/` with the vintage id as file name.

| Vintage id | Message | Reference | Where |
|---|---|---|---|
| PV2005 (captured) | New 11th revision, 21 Dec 2005 | BBl 2006 1957 | https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/fga/2006/191/de/pdf-a/fedlex-data-admin-ch-eli-fga-2006-191-de-pdf-a.pdf |
| PV2000 (captured) | 11th revision, 2 Feb 2000 | BBl 2000 1865 | https://fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/fga/2000/417/de/pdf-a/fedlex-data-admin-ch-eli-fga-2000-417-de-pdf-a.pdf |
| PV1990 (captured) | 10th revision, 5 Mar 1990 | BBl 1990 I 1 (header of the document; earlier entries had II) | https://swissvotes.ch/vote/422.00/botschaft-de.pdf (tables in the appendix, Tabellen 1a–9) |
| PV1976 (captured) | 9th revision, 7 Jul 1976 | BBl 1976 III 1 | https://swissvotes.ch/vote/280.00/botschaft-de.pdf (financial tables IIa/IIb in the second half of the scan) |
| PV1971 | 8th revision, 11 Oct 1971 | BBl 1971 II 1057 | Digitale Amtsdruckschriften |
| PV1968 | 7th revision, 4 Mar 1968 | BBl 1968 I 602 | Digitale Amtsdruckschriften |
| PV1963 | 6th revision, 16 Sep 1963 | BBl 1963 II 517 | Digitale Amtsdruckschriften |
| PV1958 | Adjustment revision | BBl 1958 II 1137 | Digitale Amtsdruckschriften |
| PV1956 | 4th revision | BBl 1956 I 1429 | Digitale Amtsdruckschriften |
| PV1955 | 3rd revision | BBl 1955 II 1088 | Digitale Amtsdruckschriften |
| PV1953 | 2nd revision, 5 May 1953 | BBl 1953 II 81 | Digitale Amtsdruckschriften |

For revisions that went to a popular vote, Swissvotes keeps the message as a PDF under
`https://swissvotes.ch/vote/<number>.00/` (verified for 280 and 422; for 507 (11th revision, 2004) likely but not checked).
Revisions 1953–1971 never went to a popular vote, so Swissvotes has no copy of those
messages. Candidates there that may carry projections of that period: the 1972 vote on
the three-pillar article (message of 1971) and the 1947 vote on the AHV law (not checked).

## 3. Other located projections (not yet extracted)

| Vintage id | Document | Location |
|---|---|---|
| PV2008 | Federal Council report on postulate 07.3396 (28 Jan 2009), annual tables to 2025, 2008 prices, accounts 2007 | https://www.newsd.admin.ch/newsd/message/attachments/14767.pdf |
| PV2013 | Gesamtsicht Finanzperspektiven bis 2035 (Nov 2013), five-year steps | https://www.bsv.admin.ch/dam/it/sd-web/HrFVIGVkRxIP/20131120_Bericht_Gesamtsicht-Finanzperspektiven_bis2035.pdf |
| PV2011 | Fact sheet 4 May 2011 (financing gap only; series in graphs) | https://www.newsd.admin.ch/newsd/message/attachments/22938.pdf |

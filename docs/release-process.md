# Release and versioning process

The project uses Semantic Versioning (`MAJOR.MINOR.PATCH`) while it remains
below version 1.0.0. Versions in this phase communicate research and software
milestones; they do not imply scientific validation.

## Version rules before 1.0.0

- **PATCH**: corrections, documentation fixes, data corrections that do not
  change the intended research design, and backward-compatible maintenance.
- **MINOR**: a new research capability, dataset, analysis layer, or material
  methodological decision that remains compatible with the project's
  developing interfaces.
- **MAJOR**: reserved for the first stable 1.0.0 release. After 1.0.0,
  conventional SemVer compatibility rules apply.

A version increment is not a claim that the model is empirically validated,
predictively accurate, or scientifically complete.

## Required steps for each versioned change

1. Decide the version increment based on the scope of the change.
2. Add a dated entry to `CHANGELOG.md`, describing user-visible changes.
3. Update `project.version` in `pyproject.toml`.
4. Update `oasi_model.__version__` in `src/oasi_model/__init__.py` to match.
5. Run the test suite and relevant quality checks.
6. Review the diff, including data provenance and documentation links.
7. For a release, create a Git tag named `vX.Y.Z` pointing to the release commit.

Do not create a release tag before the corresponding changes have been
committed and tests have passed. Do not silently rewrite released history.

## Research-status discipline

Software versioning and scientific evidence are separate. A release may
represent a methodological or infrastructure milestone without endorsing an
explanatory model. Changelog entries must not describe a hypothesis as
established merely because code implementing it has been added.

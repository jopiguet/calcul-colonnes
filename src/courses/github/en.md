# GitHub — a complete course

## How to use this course

This course takes you from your first repository to running a team on GitHub: collaboration, review, automation with Actions, and keeping the code and its dependencies safe. It describes GitHub as it works in late 2026; settings move in the interface from time to time, so the course names features rather than menu paths.

**Who it is for.** Developers who have used Git on their own and want to work well with others on GitHub, and team leads who set up repositories, rules and pipelines. Basic Git (commit, branch, merge) is enough to start.

**How it is organised.** Ten parts in three blocks:

| Block | Parts | What you can do after it |
|---|---|---|
| Working together | 1 Repositories · 2 Issues and Projects · 3 Pull requests · 4 Organisations and process | Run a project where changes are proposed, reviewed and tracked |
| Automation and safety | 5 Branch protection and rulesets · 6 Actions · 7 Securing workflows · 8 The supply chain | Guarantee quality on `main`, automate tests and deploys, and keep secrets and dependencies under control |
| Tools and platform | 9 Apps you can install · 10 Around the code: Pages, Packages, Codespaces, Copilot | Pick the right client for each task, install and build apps safely, publish sites and packages, and work with Copilot under the same rules as people |

Each part ends with what to remember. The exercises at the end give one task per part, with answers.

**With Luma.** The *🐙 GitHub* test in Luma's *Informatique* group follows the same ten parts at four levels (Débutant to Expert), with 160 written questions. Read a part, then take the test on it: the review of mistakes points back to the part you need.

**What you need.** A GitHub account, Git installed, and ideally the GitHub CLI (`gh`). A personal repository is enough for Parts 1 to 3 and 5 to 10; Part 4 is easier with a free organization.

## Part 1 — Repositories

A repository is a project's files plus their whole history. GitHub hosts the repository and adds everything around it: issues, pull requests, Actions, security features and permissions.

### Commits, branches and history

A **commit** is a snapshot of the whole tree of files, with an author, a date, a message and a link to its parent commit. Git identifies each commit by a hash (its SHA) computed from all of that, so changing anything in an old commit changes every descendant's SHA. That is why rewriting published history is disruptive: everyone else still has the old commits.

A **branch** is just a movable name pointing at a commit. Creating one is instant, so work happens on short-lived branches and reaches `main` through a pull request. A **tag** is a name that does not move, used for versions (`v1.4.0`); a GitHub **release** is a page built on a tag, with notes and downloadable files.

### Clone, fork and remotes

- `git clone` copies a repository and its history to your machine.
- A **fork** is a copy on GitHub, under your account. You fork a project you cannot write to, push a branch to your fork, and open a pull request back to the original.

By convention, in a clone of your fork, `origin` is your fork and `upstream` is the original:

```sh
git clone git@github.com:you/project.git
cd project
git remote add upstream git@github.com:acme/project.git
git fetch upstream
git switch -c fix-typo upstream/main
```

The Sync fork button, or `gh repo sync`, brings your fork's `main` up to date. Keep your own commits off your fork's `main`, so syncing never conflicts.

### The files every repository should have

| File | Purpose |
|---|---|
| `README.md` | What the project is, how to install and use it |
| `LICENSE` | Who may use the code and how; without one, nobody may legally reuse it |
| `.gitignore` | Files Git must not track: build output, dependencies, `.env` |
| `CONTRIBUTING.md` | How to propose a change: setup, tests, style, pull requests |
| `SECURITY.md` | How to report a vulnerability privately |
| `CODE_OF_CONDUCT.md` | How people are expected to behave |

An organization can provide defaults for the community files in a repository named `.github`. A **template repository** gives new repositories its files with a fresh history.

### Rewriting history safely

On your own branch, `git rebase` and `git commit --amend` rewrite commits; the remote then needs a forced push. Use the careful form:

```sh
git push --force-with-lease
```

It refuses if someone else pushed in the meantime, instead of erasing their commits. Never rewrite a shared branch.

A secret committed by mistake stays in history even after a new commit deletes it. Revoke the credential first; then, if needed, rewrite history with `git filter-repo`, force-push every branch and tag, and have collaborators clone again.

### Large files, signatures and big repositories

- **Git LFS** stores large binaries outside Git, leaving small pointers in the repository; GitHub refuses files over 100 MB in plain Git.
- **Signed commits** (GPG, SSH or S/MIME keys) get a Verified badge: the author field alone proves nothing.
- **Shallow and partial clones** make CI fast: `actions/checkout` fetches only the commit being built unless you set `fetch-depth: 0`.

### Tags, releases and immutability

A release bundles a tag, notes and files. **Generated release notes** list the pull requests merged and the new contributors since the previous tag. From the command line:

```sh
git tag -s v1.4.0 -m "v1.4.0"
git push origin v1.4.0
gh release create v1.4.0 --generate-notes dist/app.tar.gz
```

With **immutable releases** (generally available since October 2025), the tag and files of a published release can no longer be changed or deleted, and GitHub records a release attestation that `gh release verify` checks. Turn it on for anything other people download: a moved tag or a swapped file is exactly what an attacker wants.

**What to remember.** A commit is an immutable snapshot named by a hash; branches are cheap names; forks are server-side copies; never rewrite shared history, and treat any committed secret as leaked.

## Part 2 — Issues and Projects

Issues are the project's to-do list; Projects plan across many of them; Discussions host the conversations that are not work yet.

### Issues

An issue has a title, a description, labels, assignees, an optional milestone and a conversation. A few habits make them useful:

- **Labels** sort and filter: `bug`, `docs`, `good first issue`, `help wanted`. The last two are shown to newcomers.
- **Mentions** (`@lea`, `@acme/backend`) notify people and subscribe them.
- **Closing keywords** in a pull request (`Fixes #42`, `Closes #42`, `Resolves #42`) link the issue and close it when the pull request is merged into the default branch.
- A good bug report gives steps to reproduce, expected and actual behaviour, and the version.

### Templates and forms

Files in `.github/ISSUE_TEMPLATE/` shape new issues. Issue forms are YAML with real fields:

```yaml
name: Bug report
description: Something does not work
labels: [bug]
body:
  - type: textarea
    id: steps
    attributes:
      label: Steps to reproduce
    validations:
      required: true
  - type: input
    id: version
    attributes:
      label: Version
```

A `config.yml` in the same folder can turn off blank issues and point questions to Discussions.

### Projects

A Project is a table, board or roadmap over issues and pull requests from any repositories of its owner. Items are the real issues, with extra fields: Status, Priority, Iteration, Estimate. Built-in workflows add items automatically and set Status when an item is added, closed or merged; anything more specific can be scripted with the GraphQL API.

**Sub-issues** turn a feature into a parent with child issues, even across repositories, and **issue types** (bug, feature, task), defined by the organization, complement labels.

### Search and triage

Search qualifiers combine: `is:issue is:open label:bug no:assignee` lists unowned bugs. Saved as a Project view, such a query becomes the triage list. Iterations do not move unfinished items on their own: moving them is a planning decision.

### Moderation

Maintainers can lock a conversation, hide off-topic or abusive comments, transfer an issue to another repository of the same owner, and set temporary interaction limits on a public repository flooded with spam. A code of conduct gives the rules to point to.

### Notifications and Markdown

- **Watching** a repository sends you all its activity; *Participating and @mentions* is the quiet setting, and custom watching picks events, such as releases only. The inbox filters by reason (`reason:review-requested`), and GitHub Mobile brings it to your phone (Part 9).
- GitHub's Markdown adds **task lists** (`- [ ]`), tables, collapsed sections, alerts such as `> [!WARNING]`, Mermaid diagrams and links to lines of code: press `y` on a file to get a URL fixed to its commit.
- **Saved replies** answer frequent questions in two clicks, and a **pinned comment** keeps the current status or workaround at the top of a long issue.

**What to remember.** One issue, one piece of work; labels and forms make triage fast; Projects plan across repositories with fields and views; Discussions keep the issue list actionable.

## Part 3 — Pull requests

A pull request proposes merging one branch (head) into another (base), shows the diff, runs the checks and gathers the review.

### Opening and reviewing

- Open early as a **draft** to get feedback on direction; mark it ready when it is.
- Keep it **small and focused**: a few hundred lines get a real review, thousands get a skim. Separate refactors and reformatting from behaviour changes.
- Describe **why** and **how to test**, and link the issue.

A review is Comment, Approve or Request changes. Reviewers can write **suggested changes** that the author commits with one click. An author cannot approve their own pull request.

### The three merge methods

| Method | Result on the base branch | Good for |
|---|---|---|
| Create a merge commit | Every commit of the branch, plus a merge commit | Keeping the exact history of the branch |
| Squash and merge | One commit per pull request | A clean history where each commit is a reviewed change |
| Rebase and merge | Each commit replayed, no merge commit | A linear history with the individual commits |

Squash merging makes reverting and backporting easy (one commit per change) and helps `git bisect`, since every commit on `main` passed the checks.

### CODEOWNERS

A `CODEOWNERS` file (in `.github/`, the root or `docs/`) maps paths to owners:

```text
*            @acme/maintainers
*.js         @acme/web
/api/        @acme/backend
/docs/       @acme/writers @lea
```

Owners are requested for review automatically; with branch protection's code owner review, one owner's approval per touched path is required. For each file only the **last matching line** counts: `/api/server.js` above belongs to `@acme/backend` alone. Put general patterns first, specific ones after. Owners need write access; the file grants none.

### Conflicts, reverts and backports

A conflict means both branches changed the same lines; merge or rebase the base into your branch, resolve, and push. To undo a merged pull request, use the **Revert** button: it opens a new pull request with a commit that undoes it, which goes through review like any change. To bring a fix to a maintained release branch, cherry-pick it onto a branch from that release and open a backport pull request.

### Merge queues, auto-merge and stacks

- A **merge queue** tests each pull request together with those ahead of it on the latest base, and merges only what passes. Required workflows must also run `on: merge_group`.
- **Auto-merge** merges as soon as every requirement is met.
- **Stacked pull requests** split a large change into a chain, each based on the previous branch, so each step is reviewed on its own.

### Reviewing well

- Read the **description and the tests first**, then the diff file by file; mark files as *Viewed* to keep your place, and comment on a range of lines when a problem spans them.
- **Batch your comments** in one review (*Start a review*): the author gets one notification and a clear verdict, not twenty pings.
- A **pull request template** (`.github/pull_request_template.md`) asks for the why, the test plan and screenshots.
- **Copilot code review** can be requested like a person. It leaves comments, never an approval, so it never satisfies a required review.

**What to remember.** Small pull requests with a clear why; squash for a history of reviewed changes; the last matching `CODEOWNERS` line wins; revert through a pull request, never by rewriting `main`.

## Part 4 — Organisations and process

### Accounts, organisations and roles

People keep personal accounts and join **organizations**, which own repositories, so nothing is lost when someone leaves. Access to a repository comes from five roles:

| Role | Adds |
|---|---|
| Read | View, clone, open issues, comment |
| Triage | Manage issues and pull requests: labels, assignees, closing |
| Write | Push, merge pull requests |
| Maintain | Manage the repository's settings, except destructive ones |
| Admin | Everything, including access, deletion and security settings |

Give access through **teams** (`@acme/backend`), not person by person: membership then drives every repository at once. Child teams inherit their parent's access. The organization's **base permission** applies to every member on every repository; outside collaborators see only the repositories they are added to. Enterprises add SAML single sign-on, SCIM provisioning, custom repository roles and an audit log.

### Branching models

| Model | Shape | Fits |
|---|---|---|
| GitHub flow | `main` plus short feature branches, merged after review, then deployed | Web services deployed continuously |
| Trunk-based development | Very short branches merged at least daily, unfinished work behind feature flags | Teams practising continuous deployment |
| Git flow | `develop`, release and hotfix branches beside `main` | Software shipped in versions, with maintained releases |

Release trains combine trunk-based work with a fixed schedule: a release branch is cut on the date, and what is not ready waits for the next train.

### Versions and commit messages

**Semantic versioning** reads MAJOR.MINOR.PATCH: a breaking change bumps the major, a compatible feature the minor, a compatible fix the patch; from `2.3.1`, a new feature gives `2.4.0`. **Conventional Commits** write `type(scope): description`, such as `fix(parser): handle empty input` or `feat!: drop Node 18`, so tools can derive the next version and the changelog.

### A healthy review culture

- Review is part of the work: agree on a first response within a working day.
- Request review from a team rather than one person; `CODEOWNERS` spreads the load.
- Comment on the code, not the person; separate must-fix from suggestions.
- **Inner source**: let any team read and propose changes to another team's repositories, with good READMEs and contribution guides.

### Account security

- **Two-factor authentication** is required of everyone who contributes code on GitHub.com. Prefer **passkeys** or a security key to SMS, and keep the recovery codes somewhere safe.
- Git over HTTPS uses a token, never your password; over SSH, a key added to your account. A **deploy key** is an SSH key for one repository, for a server that only pulls.
- **Personal access tokens**: a fine-grained token is limited to chosen repositories and permissions and has an expiry; a classic token grants broad scopes such as `repo` on every repository you can reach. Organizations can require approval of fine-grained tokens and refuse classic ones.
- Automation that must outlive a person's job uses a **GitHub App** (Part 9), never someone's token.

**What to remember.** Organizations own the code, teams carry the access, roles follow least privilege; pick a branching model that matches how you ship; version and describe changes so machines and people can read them.

## Part 5 — Branch protection and rulesets

Rules turn good habits into guarantees on the branches that matter.

### What to require on `main`

- **A pull request before merging**, with at least one approval, and code owner review where owners exist.
- **Dismiss stale approvals** when new commits are pushed, and require approval of the most recent push, so nobody merges unreviewed code.
- **Required status checks**: named checks (for example `test`) must pass. Requiring the branch to be **up to date** makes the checks run on what the merge will produce; a merge queue gives the same guarantee without manual updates.
- **Linear history** (only squash or rebase merges), **signed commits**, **conversation resolution**.
- **No force-pushes and no deletion.**

### Rulesets

Rulesets are the newer form of rules. Compared with classic branch protection:

- Several rulesets can target the same branch, and they **aggregate**: for a rule present in several, the most restrictive setting applies. An organization ruleset requiring one approval and a repository ruleset requiring two give two.
- They target branches, **tags** and, for private and internal repositories, **pushes** (file paths, extensions, sizes), across many repositories at once.
- A **bypass list** names the roles, teams or apps allowed to skip them; keep it short and prefer apps.
- **Evaluate mode** (on Enterprise plans) reports what would be blocked before enforcing.
- Anyone with read access can see which rules apply.

A tag ruleset on `v*` that only a release app can bypass ensures that version tags come from the release pipeline.

### Making checks trustworthy

A required check is matched by name, so set its **expected source** (for example GitHub Actions) or a look-alike from another app or workflow could satisfy it. Required workflows in rulesets go further: a central workflow that each repository must pass and cannot edit.

### Environments as gates

Deployments use **environments** with their own rules: required reviewers, wait timers, allowed branches or tags, and custom deployment protection rules where an external app approves or rejects the job (for example, no deploys during an incident).

### Actions policies

Rules protect branches; **Actions policies** protect the workflows themselves. Set at repository, organization or enterprise level, **workflow execution protections** list who may trigger workflows (users, roles, apps, Copilot, Dependabot) and which events may start them. Since 2 December 2026, public repositories without such a policy block `pull_request_target` by default (Part 7). The **allowed actions** setting, on every plan since February 2026, limits which actions and reusable workflows may run at all: for example GitHub's own, those of verified creators and a short list of your choice.

**What to remember.** Require reviewed, checked, up-to-date pull requests on `main`; prefer rulesets, which layer with the strictest setting winning; keep bypass lists tiny; pin the source of required checks.

## Part 6 — Actions

GitHub Actions runs workflows: YAML files in `.github/workflows/`, triggered by events.

### Anatomy of a workflow

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node: [22, 24]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: ${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
```

- **Events** (`on:`) start runs: `push`, `pull_request`, `schedule`, `workflow_dispatch` (manual, with inputs), `release`, `merge_group` and many more.
- **Jobs** run on separate, fresh runners, in parallel unless `needs:` orders them.
- **Steps** run in order inside a job and share its workspace; `uses:` runs an action, `run:` runs shell commands.
- A **matrix** runs the job once per combination: two Node versions times two systems is four jobs.

### Passing data and saving time

- **Artifacts** (`actions/upload-artifact`) keep files of a run for download or for later jobs.
- **Caches** (`actions/cache`, or the `cache:` option of setup actions) restore dependencies by a key such as the lockfile's hash; a miss must still work.
- **Outputs**: a step appends `name=value` to the file named by `GITHUB_OUTPUT`; later steps read `steps.<id>.outputs.name`, and other jobs read the job's outputs through `needs`.
- **Schedules** use cron syntax in UTC, run from the default branch, and may start late at busy times.

### Conditions

A step without `if:` runs only if everything before succeeded. The status functions change that:

| Condition | Runs when |
|---|---|
| `success()` (implied) | Every previous step succeeded |
| `failure()` | A previous step failed |
| `always()` | Always, even after cancellation |
| `!cancelled()` | After success or failure, but not after a cancel |

### Reuse and control

- **Reusable workflows** (`on: workflow_call`) are called as whole jobs, with inputs and secrets; **composite actions** bundle steps used inside a job.
- **Concurrency groups** run one at a time; a newer pending run replaces an older pending one, and `cancel-in-progress` also cancels the running one (good for pull requests, risky for deploys).
- **Dynamic matrices**: a first job outputs a JSON array, read with `fromJSON` by the next job's matrix.
- **Self-hosted runners** suit special hardware or private networks, but must be kept clean and never serve public repositories.

### Traps worth knowing

- Events caused by the `GITHUB_TOKEN` (a push, a tag) do not start new workflow runs, to avoid loops; use a GitHub App token when a workflow must trigger another.
- Scheduled workflows in public repositories are disabled after 60 days without activity.
- A matrix is limited to 256 jobs, and an empty matrix fails.

### Runners, minutes and debugging

| Runner | Label | Notes |
|---|---|---|
| Linux x64 | `ubuntu-latest` | The default, and the cheapest minute |
| Linux Arm64 | `ubuntu-24.04-arm` | Native Arm builds; free in public repositories |
| Windows | `windows-latest` | Costs more per minute than Linux |
| macOS | `macos-latest` | Costs the most per minute; needed for Apple platforms |
| Larger runners | A name you choose | More cores, GPUs or a fixed IP range; always billed |

Public repositories use the standard runners for free. Private ones draw on a monthly allowance (2,000 minutes on Free, 3,000 on Pro and Team, 50,000 on Enterprise Cloud), then pay by the minute: set a budget so that a runaway loop cannot surprise you.

When a run fails, read the failing step's log, re-run the failed jobs with **debug logging**, and leave a summary in Markdown by appending to the file named by `GITHUB_STEP_SUMMARY`. **Service containers** (`services:`) start a database beside the job. The **contexts** (`github`, `env`, `vars`, `secrets`, `matrix`, `needs`) say where each value comes from; configuration that is not secret goes in `vars`.

**What to remember.** Workflows are code in the repository: events start jobs, jobs run steps on fresh runners; cache inputs, keep outputs as artifacts; know what `if:` really means; reuse with reusable workflows and composite actions.

## Part 7 — Securing workflows

A workflow runs code with credentials. Treat it like production.

### Secrets and the token

- Store credentials as **secrets** (repository, environment or organization) and read them as `secrets.NAME`. Never commit them; a committed secret must be revoked.
- Logs mask exact secret values, not transformed ones; never print secrets.
- The **`GITHUB_TOKEN`** is created for each run, limited to the repository, and expires at the end of the job. Set its scopes with `permissions:`; once the key is present, every scope not listed is `none`. Start from `contents: read` and grant more per job.

### Forks, Dependabot and environments

- `pull_request` runs from **forks** get no secrets and a read-only token; first-time contributors' runs can require approval.
- Runs triggered by **Dependabot** are treated the same way and only see Dependabot secrets.
- **Environments** keep production secrets out of every other job: a job that names `environment: production` waits for its required reviewers, and only then receives the environment's secrets.

### OIDC instead of keys

A job with `id-token: write` can ask GitHub for a signed OIDC token describing the run. Google Cloud's Workload Identity Federation (or AWS and Azure equivalents) trusts that issuer and exchanges the token for short-lived credentials. No long-lived key exists to leak. Restrict the trust condition to the repository and environment, through the token's `sub` claim (for example `repo:acme/shop:environment:production`), never to a whole organization.

### Supply chain of the workflow itself

- **Pin third-party actions to a full commit SHA**, with the version in a comment; tags can be moved. In March 2025 the tags of `tj-actions/changed-files` were moved to a commit that dumped secrets into logs; SHA-pinned workflows were unaffected. Let Dependabot update the SHAs.
- **Script injection**: values such as an issue title are pasted into the script before it runs. Pass them through an environment variable:

```yaml
- name: Greet
  env:
    TITLE: ${{ github.event.issue.title }}
  run: echo "New issue: $TITLE"
```

- **`pull_request_target`** runs with the base repository's secrets; never check out and build the pull request's code in it. Since 2026 `actions/checkout` refuses to check out a fork's code there unless you set `allow-unsafe-pr-checkout`, and since 2 December 2026 public repositories block the trigger altogether unless an Actions policy allows it (Part 5). Prefer `pull_request`, with a separate `workflow_run` workflow when results must be posted back.
- **Caches** created on the default branch are visible to all branches; keep low-trust jobs from writing caches that release builds restore. Low-trust triggers now get a read-only cache by default, and `cache-mode` (`read`, `write`, `write-only`, `none`) sets it per workflow or job.
- **Artifact attestations** (`actions/attest-build-provenance`) sign where and how a file was built; `gh attestation verify` checks it.

**What to remember.** Least-privilege token, secrets only where needed, OIDC instead of keys with a narrow trust condition, actions pinned by SHA, untrusted text through environment variables, and no untrusted code in privileged triggers.

## Part 8 — The supply chain: Dependabot, code scanning, secret scanning

### Dependabot

- **Alerts**: the dependency graph (from manifests and lockfiles) is matched against the GitHub Advisory Database.
- **Security updates**: pull requests that move a vulnerable dependency to the first fixed version.
- **Version updates**: pull requests that keep dependencies current, configured in `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      minor-and-patch:
        update-types: [minor, patch]
    cooldown:
      default-days: 5
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

Groups bundle related updates into one pull request; `ignore` skips some; `cooldown` waits a few days after a release before proposing it, so a poisoned version has time to be caught (security updates are not delayed). Commit lockfiles so installs are reproducible and indirect dependencies are visible.

Auto-merge is reasonable for patch (and perhaps minor) updates, once the required tests pass: a workflow reads `dependabot/fetch-metadata` and runs `gh pr merge --auto --squash` for those. Major versions deserve a human.

### Code scanning and secret scanning

- **Code scanning with CodeQL** finds vulnerability patterns (injection, path traversal…). Default setup needs no file; advanced setup is a workflow for custom builds and queries. Results appear as alerts on pull requests.
- **Secret scanning** finds credentials in the whole history and notifies many providers; **push protection** blocks a push containing a recognized secret, unless the pusher records a reason to bypass.
- The **dependency review action** shows the dependencies a pull request adds and can fail on known vulnerabilities or disallowed licences.

Public repositories get these features free; private ones on Team and Enterprise plans buy **GitHub Secret Protection** and **GitHub Code Security** separately.

### Inventory and disclosure

- The dependency graph exports an **SBOM** in SPDX format.
- **Private vulnerability reporting** and **repository security advisories** let maintainers prepare a fix in private, request a CVE, and publish; Dependabot then alerts every dependent repository.

### Triage

Severity describes the package, not your use of it. A vulnerable development dependency that never ships is usually lower risk, though one running in CI with secrets can matter. Dismiss with a stated reason, so the decision is recorded.

### Newer helpers

- **Reachability analysis** (October 2026) marks the Dependabot alerts whose vulnerable code your project actually uses, so they go first.
- **Copilot Autofix** proposes a fix for a code scanning alert, as a suggestion on the pull request; review it like any change.
- **Security campaigns** and the security overview let a security team follow alerts across every repository of an organization.

**What to remember.** Lockfiles, grouped and cooled-down Dependabot updates including Actions, CodeQL and push protection on, dependency review as a required check, and private, coordinated disclosure.

## Part 9 — Apps you can install

"App" means two things on GitHub: programs you install on your computer or phone to work with GitHub, and apps you install *on* GitHub, on an account or an organization, so that they can act on its repositories.

### On your computer and phone

| App | Runs on | Best for |
|---|---|---|
| GitHub Desktop | macOS, Windows | Committing, branching and resolving conflicts with a visual diff; worktrees and Copilot-written commit messages since version 3.6 |
| GitHub CLI (`gh`) | macOS, Windows, Linux | Pull requests, issues, runs, releases and the API, from the terminal and in scripts |
| GitHub Mobile | iOS, Android | Notifications, reviewing and merging, approving deployments, following Actions runs |
| Your editor | VS Code, JetBrains, Visual Studio | The GitHub Pull Requests extension reviews and checks out pull requests inside the editor |
| github.dev | Any browser | Press `.` on a repository to edit it in a browser editor: nothing to install, no compute |

Learn the CLI first: everything it does can also be scripted.

```sh
gh auth login
gh repo clone acme/shop
gh pr create --fill --draft
gh pr checks --watch
gh pr merge --squash --auto
gh run view --log-failed
gh api repos/acme/shop/releases/latest
```

`gh auth login` keeps its token in the system's keychain, and `gh extension install` adds commands written by others.

### Apps you install on GitHub

Integrations (CI services, chat notifications, code quality, planning tools) connect as **GitHub Apps** or as older **OAuth apps**:

| Aspect | GitHub App | OAuth app |
|---|---|---|
| Permissions | Fine-grained, chosen area by area: contents, issues, checks… | Broad scopes, such as `repo` |
| Repositories | Only those chosen at installation: all, or a selection | Every repository the authorizing user can reach |
| Acts as | Itself (a bot), or a user who signed in through it | Always the user |
| Tokens | Short-lived: 1 hour for the installation, 8 hours for a user | Valid until revoked |
| Webhooks | One for all its installations | Set up repository by repository |
| Rate limit | 5,000 requests an hour, growing with repositories and users up to 12,500 | The user's 5,000 |

Prefer GitHub Apps; OAuth apps remain for older integrations.

### Installing and reviewing apps

- Find apps in **GitHub Marketplace** or on the vendor's site: both lead to the same installation screen, which lists the permissions requested. Read it: an app asking to write code needs a good reason.
- **Organization owners** install apps on an organization. A repository admin can install one only on repositories they administer, and only if it asks for no organization permission. Members can **request** an app, which an owner then approves.
- Choose **Only select repositories** unless the app really needs them all.
- When a new version asks for **more permissions**, the owner must accept them; until then the app keeps the old ones.
- Review installations regularly (*GitHub Apps* and *Authorized OAuth apps* in the settings), **suspend** one during an incident, uninstall what nobody uses, and restrict OAuth app access for the organization.
- The app manager role lets someone manage the settings of the organization's own apps; it does not let them install apps.

### Authenticating as an app

1. The app signs a **JWT** with its private key: RS256, `iss` set to its client ID, valid at most 10 minutes.
2. With the JWT it asks for an **installation access token** with `POST /app/installations/{id}/access_tokens`, optionally narrowed to some repositories and permissions. The token lasts **one hour**.
3. To act for a person, it uses the web or device flow to get a **user access token**: 8 hours, renewable with a refresh token valid 6 months, and limited to what both the app and the user may do.

Since October 2026 installation tokens are **stateless**: they still start with `ghs_`, but are about 520 characters long instead of 40. Code, database columns and log filters that expect 40 characters must accept the longer form.

### An app token in a workflow

When the `GITHUB_TOKEN` is not enough (a push that must start other workflows, access to another repository, a tag ruleset that only the release app may bypass), create a token from an app:

```yaml
- uses: actions/create-github-app-token@v3
  id: app-token
  with:
    client-id: ${{ vars.RELEASE_APP_CLIENT_ID }}
    private-key: ${{ secrets.RELEASE_APP_PRIVATE_KEY }}
    permission-contents: write
- run: gh release create "$TAG" --generate-notes
  env:
    GH_TOKEN: ${{ steps.app-token.outputs.token }}
    TAG: ${{ github.ref_name }}
```

The token belongs to the app: its pushes start workflows, the history shows the app, and it expires within the hour. In production, pin the action by SHA (Part 7).

### Building your own

- Register the app in your account or organization settings, or from a **manifest** that fills the settings in; ask for the fewest permissions and events.
- Keep the **private key** in a secret store and rotate it: an app can hold several keys while you switch.
- Check every webhook's `X-Hub-Signature-256` against the webhook secret before trusting it, answer within 10 seconds, and do the work from a queue.
- Watch the `x-ratelimit-remaining` header; after a secondary rate limit, wait as long as `retry-after` says.

**What to remember.** Learn `gh`; install GitHub Apps on selected repositories with the fewest permissions, and review them; app tokens are short-lived and act as the app; `actions/create-github-app-token` does what the `GITHUB_TOKEN` cannot; never assume a token's length.

## Part 10 — Around the code: Pages, Packages, Codespaces, Copilot

### GitHub Pages

Pages publishes a static site from a repository, at `<owner>.github.io/<repository>` or on your own domain with HTTPS. Two ways to publish:

- From a **branch** (`main`, or its `docs/` folder), built with Jekyll.
- From a **workflow** that runs any site generator and deploys with `actions/upload-pages-artifact` and `actions/deploy-pages`, which need `pages: write` and `id-token: write`.

Limits: a published site of at most 1 GB, a soft 100 GB of bandwidth a month and 10 branch builds an hour. Verify your custom domain in the account or organization settings, so that nobody else can claim it while your DNS still points to GitHub. Pages is not for commerce or passwords.

### Packages and the container registry

GitHub Packages hosts npm, Maven, Gradle, NuGet and RubyGems packages and container images (`ghcr.io`), next to the code. A workflow publishes with the `GITHUB_TOKEN` and `packages: write`:

```yaml
- name: Publish the image
  env:
    TOKEN: ${{ secrets.GITHUB_TOKEN }}
    ACTOR: ${{ github.actor }}
  run: |
    echo "$TOKEN" | docker login ghcr.io -u "$ACTOR" --password-stdin
    docker build -t "ghcr.io/acme/shop:$GITHUB_SHA" .
    docker push "ghcr.io/acme/shop:$GITHUB_SHA"
```

Connect a package to its repository so that it takes the repository's access, and choose its visibility. Public packages are free; private ones count against the plan's storage (500 MB on Free, 2 GB on Pro and Team, 50 GB on Enterprise Cloud) and transfer.

### Codespaces

A codespace is a development container in the cloud, opened in VS Code or in the browser. `.devcontainer/devcontainer.json` describes it (image, tools, extensions, ports, setup commands), so a newcomer is coding within minutes:

```json
{
  "image": "mcr.microsoft.com/devcontainers/typescript-node:22",
  "postCreateCommand": "npm ci",
  "customizations": { "vscode": { "extensions": ["dbaeumer.vscode-eslint"] } }
}
```

Personal accounts get 120 core hours and 15 GB of storage a month on Free, 180 core hours and 20 GB on Pro. A 2-core machine uses 2 core hours an hour: 60 hours of work on Free. A codespace stops after 30 idle minutes by default; delete those you no longer need, since storage counts while they exist. **Prebuilds** prepare codespaces in advance for big repositories, and organizations pay for their members' codespaces, under a budget.

### Copilot

| Plan | Price a month | For |
|---|---|---|
| Free | 0 USD | Trying it: limited completions and chat |
| Pro | 10 USD | One developer: agents and a monthly allowance of AI credits |
| Pro+ and Max | 39 and 100 USD | Heavy use of premium models |
| Business and Enterprise | 19 and 39 USD a seat | Organizations: policies, pooled credits, audit |

Since June 2026 use is counted in **AI credits**: inline suggestions are unlimited on paid plans, while chat and agent work draw on the plan's monthly credits.

- **Copilot cloud agent** takes an issue assigned to Copilot, or a task from chat, works in an environment powered by Actions, and opens a pull request. Its workflows wait until someone clicks *Approve and run workflows*, unless the repository allows otherwise, and the approval of the person who asked does not count towards required reviews: someone else must approve.
- **Copilot code review** comments on pull requests (Part 3), and **Autofix** proposes fixes for code scanning alerts (Part 8).
- **Custom instructions** in `.github/copilot-instructions.md` give Copilot the project's conventions and its build and test commands.

The rules of Part 5 apply to Copilot as to anyone: branch protection, required checks, code owners.

**What to remember.** Pages for static sites, deployed by a workflow; packages and images next to the code, published with the `GITHUB_TOKEN`; a dev container turns onboarding into minutes; Copilot's pull requests are reviewed and approved by someone else, like any contributor's.

## Exercises

1. Fork a public project, add `upstream`, and create a branch from `upstream/main`. Which remote do you push to?
2. Write an issue form with a required Steps to reproduce field and a Version field. Where does the file go?
3. `CODEOWNERS` has `*.ts @acme/web` and later `/server/ @acme/api`. Who owns `/server/app.ts`, and how would both teams own it?
4. Your team ships a web service several times a day. Which branching model and merge method fit, and why?
5. An organization ruleset requires one approval and a repository ruleset requires two, with a code owner. What applies to a pull request on `main`?
6. Write a workflow that tests on Node 22 and 24 on pull requests and pushes to `main`, with read-only permissions and npm caching.
7. A deploy job uses a JSON service account key stored as a secret. Describe the change to OIDC and the trust condition you would set.
8. Write a `dependabot.yml` that updates npm and GitHub Actions weekly, groups minor and patch updates, and waits five days after releases.
9. A release workflow must push a version tag that only the release app may create, and the tag must start the deploy workflow. Why does the `GITHUB_TOKEN` not work, and what do you use instead?
10. Your documentation is built by a static-site generator. How do you publish it on GitHub Pages without committing the built files?

### Answers

1. To `origin`, your fork; the pull request then goes from your fork's branch to upstream's `main`.
2. In `.github/ISSUE_TEMPLATE/`, as a `.yml` file with `body` fields and `validations: required: true` on the steps.
3. `@acme/api`: the last matching line wins. Put both on one line: `/server/ @acme/api @acme/web`.
4. GitHub flow or trunk-based development with squash merges: short branches, a reviewed commit per change on `main`, easy reverts.
5. Two approvals including a code owner: rulesets aggregate and the strictest setting of each rule applies.
6. See the workflow in Part 6: `on: pull_request` and `push` on `main`, `permissions: contents: read`, a matrix on `node`, `cache: npm`.
7. Delete the key; grant `id-token: write` to the job; create a workload identity pool and provider trusting GitHub's issuer; allow only `sub` equal to `repo:<owner>/<repo>:environment:production` to impersonate the deploy service account; use the auth action with the provider instead of the key.
8. See the file in Part 8, with `interval: weekly`, a group of `update-types: [minor, patch]` and `cooldown: default-days: 5`.
9. Events made with the `GITHUB_TOKEN` start no workflow, and the tag ruleset lets only the app bypass it. Create a token with `actions/create-github-app-token` from the release app's client ID and private key, and push the tag with it.
10. Build in a workflow, upload the output with `actions/upload-pages-artifact` and deploy it with `actions/deploy-pages`, granting `pages: write` and `id-token: write`; set the Pages source to GitHub Actions.

## Sources

Reference pages for each part. Features and plans change: check the page before relying on a detail.

| Part | Pages |
|---|---|
| 1 | [About Git](https://docs.github.com/en/get-started/using-git/about-git) · [Git LFS](https://git-lfs.com/) · [git filter-repo](https://github.com/newren/git-filter-repo) · [Immutable releases](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases) |
| 2 | [About Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) · [Transferring an issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/transferring-an-issue-to-another-repository) |
| 3 | [About pull request merges](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges) · [About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) |
| 4 | [Repository roles for an organization](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) · [Semantic Versioning](https://semver.org/) · [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) |
| 5 | [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [About Actions policies](https://docs.github.com/en/actions/concepts/about-actions-policies) |
| 6 | [GitHub Actions documentation](https://docs.github.com/en/actions) |
| 7 | [Preventing pwn requests](https://securitylab.github.com/resources/github-actions-preventing-pwn-requests/) · [Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation) · [Securely using pull_request_target](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) |
| 8 | [Dependabot options](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuration-options-for-the-dependabot.yml-file) · [SLSA](https://slsa.dev/) |
| 9 | [Deciding when to build a GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app) · [Installation access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) · [Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) · [GitHub CLI manual](https://cli.github.com/manual/) |
| 10 | [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [Included usage per plan](https://docs.github.com/en/billing/reference/product-usage-included) · [Copilot plans](https://docs.github.com/en/copilot/get-started/plans) · [Reviewing Copilot's pull requests](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/review-copilot-prs) |

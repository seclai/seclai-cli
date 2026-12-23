---
name: seclai-cli
description: >-
  Manage Seclai agents, knowledge bases, sources, memory banks, evaluations,
  solutions, governance, alerts, agent email, cloud drives, and models via the CLI. Use when
  working with the Seclai platform or when the user mentions Seclai CLI commands.
---

# Seclai CLI

The Seclai CLI (`seclai` / `npx @seclai/cli`) manages agents, knowledge bases,
sources, memory banks, evaluations, solutions, governance, alerts, agent email,
cloud drives, and models from the terminal.

Every command writes JSON to stdout. Pipe into `jq` for filtering. Errors go to
stderr and set a non-zero exit code, so `set -e` scripts fail as expected.

**Find the commands for a task in the map below, then read that reference file.**
Only this page is loaded up front; the references are read on demand.

## Quick start

```bash
export SECLAI_API_KEY="sk-..."

seclai agents create --json '{"name":"My Agent","description":"QA chatbot"}'
seclai agents ai gen-steps <agentId> --user-input "Build a QA chatbot that uses a knowledge base"
seclai agents ai mark <agentId> <conversationId> --json '{"accepted":true}'
seclai agents run <agentId> --json '{"input":"How do I reset my password?"}' --stream
seclai agents runs list <agentId>
```

## Command map

| Group | What it covers | Reference |
| --- | --- | --- |
| `agents` | Agents, runs, definitions, versions, export/import, input uploads, triggers, the agent gallery, agent AI | [references/agents.md](references/agents.md) |
| `sources` `contents` `kb` `memory` | Sources and uploads, indexing status, exports, embedding migration, indexed content, knowledge bases, memory banks | [references/knowledge.md](references/knowledge.md) |
| `evals` | Evaluation criteria, results, runs, agent-level summaries | [references/evaluations.md](references/evaluations.md) |
| `solutions` `governance` | Solutions, resource links, conversations, solution and governance AI | [references/solutions.md](references/solutions.md) |
| `alerts` | Alerts, alert configurations, organization preferences | [references/alerts.md](references/alerts.md) |
| `email` | Agent email: sending domains, inbound blocklist, inbound health, opt-outs | [references/email.md](references/email.md) |
| `cloud-drives` | Cloud-drive connections: providers, rename and re-point, dependent agents, skipped files, disconnect and delete | [references/cloud-drives.md](references/cloud-drives.md) |
| `models` | Model catalog, embedders and rerankers, generation tiers, model alerts, recommendations, playground experiments | [references/models.md](references/models.md) |
| `auth` `configure` `api-version` `mcp` `skills` `completion` | Authentication, profiles, API version pinning, editor integration | [references/setup.md](references/setup.md) |
| `ai` | Top-level AI assistant for knowledge bases, sources, solutions and memory | [references/ai-assistant.md](references/ai-assistant.md) |
| `search` `docs` `me` | Search across resources, search the documentation, show the authenticated account | below, under [Search and account](#search-and-account) |

Cross-cutting topics: [streaming and event modes](references/streaming.md),
[file uploads](references/uploads.md).

## Authentication

Two modes:

1. **API key** — set `SECLAI_API_KEY`, or pass `--api-key <key>`.
2. **SSO** — `seclai auth login` for browser-based OAuth2/PKCE. Tokens are cached
   locally and refreshed automatically.

With SSO, the API host is the profile's `api_url` (set by `seclai configure sso`),
else `https://api.seclai.com`; an API key goes to `https://api.seclai.com`.
`SECLAI_API_URL` overrides both.

## Global options

```bash
--api-key <key>              # or set SECLAI_API_KEY
--profile <name>             # SSO profile (or SECLAI_PROFILE, default 'default')
--account-id <id>            # multi-org targeting (X-Account-Id header)
--config-dir <path>          # or SECLAI_CONFIG_DIR, default ~/.seclai
--api-version <date>         # or SECLAI_API_VERSION; see below
--allow-unknown-api-version  # send a version this CLI was not built against
--compact                    # single-line JSON
-V, --version
```

## API versions

The API is versioned by date, and a version can change a response's shape — a
bare array becoming `{data, pagination}`, for instance. **The CLI sends no
version header by default**, so upgrading it never changes what a command
prints. Opt in per invocation, or pin the account:

```bash
seclai api-version get                        # what does a request resolve to?
seclai --api-version 2026-07-27 alerts list   # this invocation only
seclai api-version set 2026-07-27             # every client on the account
seclai api-version clear
```

An `--api-version` this CLI was not built against is rejected, because a newer
version can reshape a response the CLI would then misread. Pass
`--allow-unknown-api-version` to send it anyway. `api-version set` takes a
`YYYY-MM-DD` date and rejects anything else, because the pin applies to every
client on the account.

Each version includes the changes of the ones before it:

| Version | What it changes |
| --- | --- |
| `2026-07-01` | The baseline, applied when no version is sent and the account is not pinned |
| `2026-07-27` | List responses move to `{data, pagination}`, and a query parameter the endpoint does not declare is rejected with a 422 |
| `2026-08-03` | `memory create` and `memory update` reject a non-zero `max_age_days`, which reads as `null`; an omitted `retention_days` on create resolves per bank type |
| `2026-08-21` | `sources create` rejects an embedding dimension its embedder does not support — `models embedders` reports the supported ones |
| `2026-09-28` | Agent-definition writes such as `agents def update` use the current file-list grammar for a step's `attachments` |
| `2026-09-30` | A run's and a step's `output`, and a step's `input`, are the text rather than a JSON manifest. Files are in `attachments` on every version |
| `2026-10-03` | A new LLM step written without `attachments` takes its parent's files |
| `2026-10-05` | An item held for review by a governance policy reports `content_status` `completed` instead of `failed`; read `held_for_review` to find holds |
| `2026-10-13` | `sources create` and `sources update` reject a `media_types` value other than `images` or `video`, or any value on a source that is not a website or RSS feed, with a 400 where it was dropped |
| `2026-10-16` | An upload of any type is `ready` at once, and its extracted text is no longer written into a run's `input` |
| `2026-10-18` | A source's `document_images` defaults to `true` on a text-only embedder |
| `2026-10-19` | `sources create` rejects `polling_max_items` on any source but an RSS feed with a 400 where it was stored |
| `2026-10-21` | An evaluation result whose evaluator returned no verdict (`status` `error`) is left out of the failed counts, rates and average scores, and `evals test-draft` returns its `score` and `passed` as `null` instead of 0.5 and `false` |
| `2026-10-28` | An `if_else` or `switch` step's `output` is the result of the arm it took instead of a `{"branch": ...}` marker naming the arm. Read the arm from the step's `decision`, which is set on every version |
| `2026-11-02` | `agents def update`, and `agents update` when it sets `sampling_config`, refuse a definition or sampling rule that references a metadata key no trigger declares, with a 400 and a 422 respectively, where older versions declare the key as optional. Declare it first with `agents triggers metadata-keys set` |
| `2026-11-04` | `evals results create` rejects `retry_triggered: true`, `agents update` rejects `evaluation_mode` `eval_and_retry`, and `evals criteria create` and `evals criteria update` reject a `step_id` that does not name the step carrying `run_result`, each with a 400 |
| `2026-11-08` | A run cancelled with `agents runs cancel` or `email inbound cancel-queued` ends with status `cancelled` instead of `failed` |
| `2026-11-09` | `agents examples list` reads `--query` as a description of what the agent should do and ranks entries by how well they match it, best first, where older versions return only entries containing every word |
| `2026-11-14` | `agents run` is refused with a 409, and no run is created, for an agent whose definition fails to validate, where older versions return the run already failed with the validation error as its cause |
| `2026-11-19` | `alerts configs create` accepts the agent alert type `step_failure_continued` |
| `2026-12-04` | `evals non-manual-summary` rejects a `--start-date` after `--end-date`, or after today (UTC) when `--end-date` is omitted, with a 400 where it returned an all-zero summary |
| `2026-12-05` | `agents def update`, and `agents create`, `agents update` or `agents preview-import` with an `agent_definition` that carries no `exported_at`, refuse a definition that newly enables provider tools, media generation or a cloud drive on a `prompt_call` whose model has no tool use, where older versions save it; and `models list` and `models get` list no tools for such a model |

To find a run's files, read `.attachments` rather than parsing `.output`: it is
present on every version, and `.output` stops being JSON at `2026-09-30`.

`--api-key`, `--profile`, `--account-id` and `--config-dir` reject an empty
value. A shell expanding an unset variable passes `""`, which the SDK's
credential chain discards, so each would silently resolve elsewhere — a
different identity, another account's cached tokens, or the default org. Guard
the flag rather than the value: `seclai ${KEY:+--api-key "$KEY"} agents list`.

An empty `--api-version` is accepted with a warning, since it costs only the
version header; a future release will reject it too.

## Common patterns

**JSON input.** Most create/update commands take `--json '{"key":"value"}'` or
`--json-file path.json`. Use `-` as the value to read from stdin.

**AI shorthand.** AI generation commands accept `--user-input <text>` in place of
`--json '{"user_input":"<text>"}'`.

**Pagination.** List commands take `--page <n>` and `--limit <n>`; some add
`--sort <field>` and `--order asc|desc` (anything else is refused). A few endpoints paginate by offset
instead and take `--limit` / `--offset`.

**Downloads.** `sources exports download`, `agents runs download-attachment`
and `contents attachments download` all behave the same way:

- Without `--output`, or with `--output -`, the file's exact bytes go to stdout as they arrive, and
  nothing else is printed. Redirect or pipe them; don't let them hit the
  terminal. A transfer that fails partway has already written what it received;
  the error goes to stderr and the exit code is 1.
- With `--output <path>`, the bytes are written to `<path>` as they arrive,
  and `{"saved": "<path>", "bytes": N}` is printed, `N` being the bytes
  written (use `./-` for a file named `-`). A transfer that fails
  can leave a partial file at `<path>`; the error goes to stderr and the exit
  code is 1.
- Neither way holds the file in memory, so a large export is fine.

**Blank values.** A positional `<…Id>` and a filter such as `--status` or
`--agent-id` refuse an empty or whitespace-only value, since a shell expanding
an unset variable passes `""`, and an empty filter would widen the results or
an empty ID would fetch the whole list. Guard the flag rather than the value:
`seclai alerts list ${STATUS:+--status "$STATUS"}`.

**Uploads.** Upload commands take `--file <path>`, plus optional `--title`,
`--metadata '{"k":"v"}'`, `--metadata-file`, `--file-name` and `--mime-type`.
The file name defaults to the name of `--file`, and the file is typed by that
name's extension, so keep the extension when renaming with `--file-name`, and
pass `--mime-type` only for an extension that is not recognized.

## Search and account

```bash
seclai search --query "deployment guide" [--limit N] [--entity-type <type>]
seclai docs search --query "memory banks" [--mode keyword|semantic] [--limit N]
seclai me   # account ID and organization memberships
```

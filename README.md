# Seclai CLI

Full-featured command-line interface for the [Seclai](https://seclai.com) platform.
Manage agents, knowledge bases, sources, memory banks, evaluations, solutions, governance, and more — all from the terminal.

All commands return JSON to stdout, so you can pipe into `jq` or other tools.

## Install

```bash
npm i -g @seclai/cli
```

Or run directly via npx (no install needed):

```bash
npx @seclai/cli agents list
```

### Setup Skills and MCP

If you are using an AI coding agent like Claude Code, you can also install the skill individually with:

```sh
seclai skills install
```

This installs skills into all detected coding editors by default. Use `--tool <tool>` to scope it to one editor.

To install the Seclai MCP server into your editors (Cursor, Claude Code, VS Code, etc.):

```sh
seclai mcp configure --key "$SECLAI_API_KEY"
```

Or directly via npx:

```sh
npx skills add seclai/seclai-cli --full-depth --global --all
npx add-mcp https://api.seclai.com/mcp --header "X-API-Key: $SECLAI_API_KEY" --name Seclai
```

## Documentation

Command reference (latest): https://seclai.github.io/seclai-cli/latest/

## Authentication

The CLI supports two authentication methods:

### API Key

Set the `SECLAI_API_KEY` environment variable, or pass `--api-key` per-command:

```bash
export SECLAI_API_KEY="sk-..."

# or inline
seclai --api-key "$SECLAI_API_KEY" agents list
```

### SSO (OAuth2 Bearer Token)

SSO works out of the box with built-in production defaults — no configuration needed:

```bash
# Authenticate via browser (Authorization Code + PKCE)
seclai auth login

# Check authentication status
seclai auth status

# Refresh tokens manually
seclai auth refresh

# Log out (clears cached tokens)
seclai auth logout
```

For custom SSO settings (e.g. staging environment), use `seclai configure sso`
or set environment variables:

| Variable | Description | Default |
|---|---|---|
| `SECLAI_SSO_DOMAIN` | Cognito domain | `auth.seclai.com` |
| `SECLAI_SSO_CLIENT_ID` | Cognito app client ID | `4bgf8v9qmc5puivbaqon9n5lmr` |
| `SECLAI_SSO_REGION` | AWS region | `us-west-2` |

Set profiles up interactively, and list the ones you have:

```bash
# Prompts for domain, client ID, region, account ID, and API URL
seclai configure sso [--profile-name <name>]

# Show every configured profile
seclai configure list
```

Use a named profile with `--profile`:

```bash
seclai --profile staging agents list
```

A profile's tokens are only valid for the API of the same environment, so a
profile for another environment records that API as `api_url`.
`seclai configure sso` asks for it; in `~/.seclai/config` it looks like this:

```ini
[profile staging]
sso_domain = staging.seclai.com
api_url = https://api.staging.seclai.com
```

Commands that sign in with the profile's SSO token call its `api_url`, unless
`SECLAI_API_URL` is set. An API key is not tied to a profile, so it goes to
`SECLAI_API_URL` or `https://api.seclai.com`. A named profile with a section of
its own inherits the keys it leaves unset, `api_url` included, from `[default]`.
When the API rejects an SSO token with a 401, the error names the profile's SSO
domain and the API URL it called.

Tokens are cached in `~/.seclai/sso/cache/` and auto-refreshed when expired.

## Environment Variables

| Variable | Description |
|---|---|
| `SECLAI_API_KEY` | Default API key (alternative to `--api-key`) |
| `SECLAI_API_URL` | Override API base URL (default: with SSO, the profile's `api_url`, else `https://api.seclai.com`) |
| `SECLAI_PROFILE` | Default SSO profile name (default: `default`) |
| `SECLAI_CONFIG_DIR` | Config directory path (default: `~/.seclai`) |
| `SECLAI_API_VERSION` | Dated API version (alternative to `--api-version`) |
| `SECLAI_SSO_DOMAIN` | Override SSO domain (default: `auth.seclai.com`) |
| `SECLAI_SSO_CLIENT_ID` | Override SSO client ID (default: `4bgf8v9qmc5puivbaqon9n5lmr`) |
| `SECLAI_SSO_REGION` | Override SSO region (default: `us-west-2`) |

## Global Options

| Flag | Description |
|---|---|
| `--api-key <key>` | Seclai API key |
| `--profile <name>` | SSO profile name |
| `--account-id <id>` | Account ID (`X-Account-Id` header) |
| `--config-dir <path>` | Config directory path |
| `--api-version <date>` | Opt into dated API changes released on or before this `YYYY-MM-DD` |
| `--allow-unknown-api-version` | Send an `--api-version` this CLI was not built against |
| `--compact` | Output compact (single-line) JSON |
| `-V, --version` | Print version |

### Downloads

`sources exports download`, `agents runs download-attachment` and
`contents attachments download` all behave the same way:

- Without `--output`, or with `--output -`, the file's exact bytes go to stdout as they arrive, and
  nothing else is printed. A transfer that fails partway has already written
  what it received; the error goes to stderr and the exit code is 1.
- With `--output <path>`, the bytes are written to `<path>` as they arrive,
  and `{"saved": "<path>", "bytes": N}` is printed, `N` being the bytes
  written (use `./-` for a file named `-`). A transfer that fails
  can leave a partial file at `<path>`; the error goes to stderr and the exit
  code is 1.
- Neither way holds the file in memory.

### Blank values

A positional `<…Id>` and a filter such as `--status` or `--agent-id` refuse an
empty or whitespace-only value. A shell expanding an unset variable passes
`""`: an empty ID would fetch the whole list (`agents get ""` requests
`GET /agents/`), and an empty filter would widen the results. Guard the flag
rather than the value: `seclai alerts list ${STATUS:+--status "$STATUS"}`.

---

## API Versions

The API is versioned by date. Responses can change shape between versions — a
bare array becoming a `{data, pagination}` envelope, for instance — so the CLI
sends **no version header by default**. Upgrading the CLI on its own never
changes what a command prints.

```bash
# See which version a request resolves to
seclai api-version get

# Opt one invocation into the changes released up to a date
seclai --api-version 2026-07-27 alerts list

# Or for every client on the account, not just this CLI
seclai api-version set 2026-07-27
seclai api-version clear    # revert to the default
```

An `--api-version` this CLI was not built against is rejected, because a newer
version can reshape a response the CLI would then misread. Pass
`--allow-unknown-api-version` to send it anyway. `api-version set` is held to
the same standard — it rejects a version this release was not built against,
with the same override — because the pin applies to every client on the account
and nothing re-checks it afterwards.

Each version includes the changes of the ones before it. `seclai api-version --help`
prints the same list.

| Version | What it changes |
|---|---|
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

`2026-09-30` changes what `agents run` and `agents runs get` print: a script
that parses `.output` as JSON to find a run's files should read `.attachments`
instead, which is present whichever version is in effect.

`--api-key`, `--profile`, `--account-id` and `--config-dir` reject an empty
value. A shell expanding an unset variable passes `""`, which the SDK discards,
so `--api-key "$KEY"` with `KEY` unset would fall back to `SECLAI_API_KEY` or a
cached SSO session and run as a different identity — and `--account-id ""` would
act on the default org rather than the one you named. Guard the flag instead of
the value:

```bash
seclai ${KEY:+--api-key "$KEY"} agents list
```

An empty `--api-version` is still accepted, with a warning: it costs only the
version header. A future release will reject that too.

---

## Commands

### Agents

```bash
seclai agents list [--page N] [--limit N]
seclai agents create --json '{"name":"My Agent"}'
seclai agents get <agentId>
seclai agents update <agentId> --json '{"name":"Renamed"}'
seclai agents delete <agentId>

# Pause an agent across every trigger path, then resume it
seclai agents disable <agentId>
seclai agents enable <agentId>

# Which live agents call this one via a call_agent step?
seclai agents callers <agentId>
```

#### Triggers

```bash
# Alias, sender allowlist, and inbound-handling flags for an EMAIL_RECEIVED trigger
seclai agents triggers email-config <agentId> <triggerId> --json '{"alias":"support"}'

# Named input attachments a dynamic_input, email_received or slack_command trigger accepts.
# Steps reference them as {{agent.attachments.<name>}}; min defaults to 0.
seclai agents triggers accepted-attachments <agentId> <triggerId> \
  --json '{"accepted_attachments":[{"name":"invoice","content_types":["application/pdf"],"min":1,"max":1}]}'

# Slack connection, alias (the name people type after /seclai), form, channels,
# activation, reply visibility and conversation settings for a SLACK_COMMAND
# trigger. Omitted fields are left unchanged. The API ignores input: a Slack
# run's input is the text after /seclai <alias>, or the message the shortcut
# was used on.
seclai agents triggers slack-config <agentId> <triggerId> \
  --json '{"mcp_client_id":"<slackClientId>","alias":"support","scope":"selected_channels","channel_ids":["C0123"],"visibility":"private"}'

# Run metadata keys a trigger declares; steps reference them as {{metadata.<key>}}.
# origin is system, source or custom; required defaults to false. set replaces
# the whole declaration, so a key left out is no longer declared.
seclai agents triggers metadata-keys get <agentId> <triggerId>
seclai agents triggers metadata-keys set <agentId> <triggerId> \
  --json '{"metadata_keys":[{"key":"customer_id","origin":"custom","required":true}]}'
```

A run whose `metadata` sends a custom key the trigger does not declare, or lacks
a required one, is refused with a 400 on every API version. Declare the keys
with `seclai agents triggers metadata-keys set` before sending them.

#### Agent gallery

```bash
# Ready-made agents. Search, then create one from an entry's key; its
# resources list the slots to bind in resource_bindings.
seclai agents examples list [--query "invoice"] [--use-case <useCase>] [--page N] [--limit N]
seclai agents create --json '{"name":"Invoices","agent_template":"<key>","create_missing_resources":true}'
```

#### Running Agents

Four modes: basic, streaming (SSE wait), events (NDJSON), and polling.

```bash
# Basic run (returns final result)
seclai agents run <agentId> --json '{"input":"Hello"}'
seclai agents run <agentId> --json-file ./run.json
cat run.json | seclai agents run <agentId> --json-file -

# SSE streaming (waits for done event or timeout)
seclai agents run <agentId> --json '{"input":"Hi"}' --stream --timeout-ms 60000

# NDJSON event stream (outputs every SSE event as a JSON line)
seclai agents run <agentId> --json '{"input":"Hi"}' --events
seclai agents run <agentId> --json '{"input":"Hi"}' --events --event-filter init,done
seclai agents run <agentId> --json '{"input":"Hi"}' --events --output data
seclai agents run <agentId> --json '{"input":"Hi","include_reasoning":true}' --events   # adds stream_reasoning events

# Polling (submit then poll until complete)
seclai agents run <agentId> --json '{"input":"Hi"}' --poll --poll-interval-ms 2000

# Return as soon as the answer is in output, without waiting for later steps
seclai agents run <agentId> --json '{"input":"Hi"}' --poll --return-on-result
seclai agents run <agentId> --json '{"input":"Hi"}' --stream --return-on-result

# Exit with an error instead of printing a run that has not finished, when the
# stream ends before the run is done or the server answers with plain JSON for
# an unfinished run (a broken stream exits with an error either way, unless
# its done event, or with --return-on-result its result event, had already
# arrived)
seclai agents run <agentId> --json '{"input":"Hi"}' --stream --throw-on-incomplete
```

With `--return-on-result` the run may still be in progress, and can still fail:
check `result_reported_at`, not `status`, to tell that the answer is in. It
applies to `--poll` and `--stream`, and `--throw-on-incomplete` to `--stream`;
like `--poll-interval-ms` and `--include-step-outputs`, they are ignored in the
other modes.

When `--stream` or `--poll` gives up, for example on `--timeout-ms` or with
`--throw-on-incomplete`, the command exits 1 and prints nothing on stdout. The
error line goes to stderr, followed by the latest snapshot of the run as JSON,
when there is one; its `output` may already hold the answer.

#### Agent Runs

```bash
seclai agents runs list <agentId> [--page N] [--limit N] [--status <status>] [--version-id <id>]
seclai agents runs get <runId> [--include-step-outputs]
seclai agents runs cancel <runId>
seclai agents runs delete <runId>   # deprecated alias for `runs cancel`
seclai agents runs search --json '{"query":"...","version_id":"<versionId>"}'   # version_id is optional
seclai agents runs eval-results <agentId> <runId> [--page N] [--limit N] [--paged]
# Download a file of a run, or one byte range of it (zero-based; --range-end is
# inclusive). attachmentId is the id of an attachments entry that `runs get`
# lists, or the storage key that webhook and email links carry. A range that
# starts at or past the end of a non-empty file fails with 416 and prints
# content-range.
seclai agents runs download-attachment <runId> <attachmentId> [--download-name <name>] [--range-start N [--range-end N] | --range-suffix N] [--output <path>]
```

#### Agent Definition

```bash
# A version ID, a version tag, live or latest; without --version-id, the latest
seclai agents def get <agentId> [--version-id <version>]
# expected_change_id is the latest_change_id that `def get` returned
seclai agents def update <agentId> --json '{"definition":{...},"expected_change_id":"<latest_change_id>"}'
```

#### Agent Versions

```bash
# Newest first: which is live, which is latest, and the tags on each
seclai agents versions list <agentId> [--page N] [--limit N]

# Save a draft without making it live, run it, then make it live
seclai agents def get <agentId> > def.json
jq '{definition, expected_change_id: .latest_change_id, auto_promote: false}' def.json \
  | seclai agents def update <agentId> --json-file -        # change_id is the new version
seclai agents run <agentId> --json '{"input":"Hello","version_id":"<versionId>"}'
seclai agents versions promote <agentId> <versionId>

# Name a version with a tag, and run by the tag
seclai agents versions tags set <agentId> staging <versionId>
seclai agents run <agentId> --json '{"input":"Hello","version_id":"staging"}'
seclai agents versions tags remove <agentId> staging
seclai agents versions tags list                             # names used across the account

# Every move of the live version and of tags, newest first
seclai agents versions history <agentId> [--page N] [--limit N]
```

These commands, naming a version other than `live` to run or read, and
`auto_promote: false` need a plan with agent versioning; without one the API
answers 403. The `--version-id` filters on `agents runs list`, `alerts list`,
`evals results list`, `evals agent-results` and `evals agent-runs` do not. They
take a version ID, not a tag.

A version holds the workflow, the trigger settings a run reads and the model
upgrade and rollback settings. `auto_promote: false` also works in the body of
`agents update` and of `agents triggers slack-config`, `accepted-attachments` and
`metadata-keys set`, where it needs `expected_change_id`. Other fields, such as
an agent's name or a Slack trigger's `alias`, take effect at once either way.

#### Agent Export / Import

```bash
seclai agents export <agentId>
seclai agents export <agentId> --no-download

# Validate an agent_definition payload without creating an agent.
# Reports counts and any unresolved_refs you'll need to map with entity_remap
# when calling `agents create` or `agents update`.
# The body shape is `{ "agent_definition": <export payload> }`.
seclai agents preview-import --json-file ./preview-body.json
seclai agents export <agentId> \
  | jq '{agent_definition: .}' \
  | seclai agents preview-import --json-file -
```

#### Agent Input Upload

```bash
# Discover which files (if any) the agent expects before staging uploads.
seclai agents attachment-references <agentId>
seclai agents upload-input <agentId> --file ./data.csv [--file-name data.csv] [--mime-type text/csv]
seclai agents input-status <agentId> <uploadId>
```

#### Agent AI Assistant

```bash
seclai agents ai gen-steps <agentId> --user-input "Build a QA chatbot"
seclai agents ai step-config <agentId> --user-input "Configure the search step"
# --step-type is required: the API rejects the request without it.
seclai agents ai history <agentId> --step-type llm [--step-id <id>] [--limit N] [--offset N]
seclai agents ai mark <agentId> <conversationId> --json '{"accepted":true}'
```

### Sources

```bash
seclai sources list [--page N] [--limit N] [--sort <field>] [--order asc|desc]
seclai sources create --json '{"name":"Docs","type":"manual"}'
seclai sources get <sourceId>
seclai sources update <sourceId> --json '{"name":"Renamed"}'
seclai sources delete <sourceId>
```

`source` is an alias for `sources` (e.g. `seclai source list`).

#### Upload

```bash
seclai sources upload <sourceId> --file ./doc.pdf [--title "Doc"] [--mime-type application/pdf] [--metadata '{}']
seclai sources upload-text <sourceId> --json '{"title":"Note","text":"Hello world"}'
```

#### Content Status

Whether what you uploaded has finished indexing. Both uploads return a
`content_version_id`; pass it back to poll.

```bash
seclai sources contents list <sourceId> [--page N] [--limit N] [--sort created_at|title|status] [--order asc|desc]
seclai sources contents list <sourceId> --status failed
seclai sources contents list <sourceId> --content-version-id <id> --content-version-id <id>
seclai sources contents status <sourceId> <contentVersionId>
```

`list` prints `{data, pagination}` on every API version. Repeat
`--content-version-id` to poll a batch in one request, and keep a request to
about 100 ids: they travel in the URL, and one over 8,192 bytes is rejected with
a 414. An empty id is refused rather than dropped, so an unset shell variable
cannot widen the listing.

#### Email sources

```bash
# Mail an email source refused: sender and reason, never subject or body
seclai sources email-rejections <sourceId> [--page N] [--limit N]
```

To accept a refused sender, add its address or domain to the source's
`email_allowed_senders` with `sources update` — which only helps when the
rejection says `authenticated` is true.

#### Exports

```bash
seclai sources exports list <sourceId> [--page N] [--limit N]
seclai sources exports create <sourceId>
seclai sources exports get <sourceId> <exportId>
seclai sources exports cancel <sourceId> <exportId>
seclai sources exports delete <sourceId> <exportId>
seclai sources exports download <sourceId> <exportId> [--output <path>]
seclai sources exports estimate <sourceId>
```

#### Embedding Migration

```bash
seclai sources migration get <sourceId>
seclai sources migration start <sourceId>
seclai sources migration cancel <sourceId>
```

### Contents

```bash
seclai contents get <contentVersionId> [--start N] [--end N]
seclai contents delete <contentVersionId>
seclai contents embeddings <contentVersionId> [--page N] [--limit N]
```

#### Attachments

Files attached to a content item — email attachments, RSS enclosures from
`feed_attachments`, web page media, the images inside a document — each with
whether it is indexed and, when indexing failed, why.

```bash
seclai contents attachments list <contentVersionId> [--page N] [--limit N]
seclai contents attachments get <contentVersionId> <attachmentId> [--start N] [--end N]
seclai contents attachments embeddings <contentVersionId> <attachmentId> [--page N] [--limit N]
seclai contents attachments download <contentVersionId> <attachmentId> [--output <path>]
```

`download` answers 403 for a file withheld by a governance policy or still
being indexed; `get` reports `file_withheld` first.

#### Upload / Replace

```bash
seclai contents upload <contentVersionId> --file ./updated.pdf [--metadata '{}']
seclai contents replace <contentVersionId> --file ./updated.pdf   # alias
seclai contents replace-text <contentVersionId> --json '{"title":"Note","text":"Updated content"}'
```

### Knowledge Bases

```bash
seclai kb list [--page N] [--limit N] [--sort <field>] [--order asc|desc]
seclai kb create --json '{"name":"Support KB"}'
seclai kb get <kbId>
seclai kb update <kbId> --json '{"name":"Renamed"}'
seclai kb delete <kbId>

# Item-metadata keys the KB's content carries, with item counts and top values
# for all time and the last 30 and 7 days
seclai kb metadata-key-stats <kbId>
```

### Memory Banks

```bash
seclai memory list [--page N] [--limit N] [--type conversation|general]
seclai memory create --json '{"name":"Chat Memory","type":"conversation"}'
seclai memory get <memoryBankId>
seclai memory update <memoryBankId> --json '{"name":"Renamed"}'
seclai memory delete <memoryBankId>
seclai memory stats <memoryBankId> [--days N | --start-date YYYY-MM-DD --end-date YYYY-MM-DD]
seclai memory agents <memoryBankId>
seclai memory compact <memoryBankId>
seclai memory delete-source <memoryBankId>
seclai memory templates
seclai memory test-compaction <memoryBankId> [--json '...']
seclai memory test-compaction-standalone [--json '...']
```

#### Memory AI Assistant

```bash
seclai memory ai generate --user-input "Configure compaction"
seclai memory ai last [--limit N] [--offset N]
seclai memory ai accept <conversationId> --json '{"accepted":true}'
```

### Evaluations

#### Criteria

```bash
seclai evals criteria list <agentId> [--page N] [--limit N] [--paged]
seclai evals criteria create <agentId> --json '{"name":"Quality"}'
seclai evals criteria get <criteriaId>
seclai evals criteria update <criteriaId> --json '{"name":"Renamed"}'
seclai evals criteria delete <criteriaId>
seclai evals criteria summary <criteriaId>
```

`--paged` wraps the results in `{"data": [...]}` instead of returning a bare
array, so `.data` is a stable path to read whatever `--api-version` is in
effect. The same flag is on `alerts configs list`, `models alerts list` and
`agents runs eval-results`, whose top-level keys (`configs`, `alerts`) also
become `data` from `2026-07-27`. Nothing is invented: the `pagination` block appears only once the API
sends one, from `--api-version 2026-07-27`. Migrate scripts to `.data` first,
then opt in to get `.pagination`.

#### Results

```bash
seclai evals results list <criteriaId> [--page N] [--limit N] [--status S] [--flagged-only] [--version-id <id>] [--time-from ISO] [--time-to ISO]
seclai evals results create <criteriaId> --json '{"run_id":"...","score":0.9}'
```

#### Agent-level

```bash
seclai evals compatible-runs <criteriaId> [--page N] [--limit N] [--started-after ISO]
seclai evals test-draft <agentId> --json '{"criteria":{...}}'
seclai evals agent-results <agentId> [--page N] [--limit N] [--status S] [--flagged-only] [--step <stepId>] [--version-id <id>] [--time-from ISO] [--time-to ISO]
seclai evals agent-runs <agentId> [--page N] [--limit N] [--status S] [--step <stepId>] [--version-id <id>] [--time-from ISO] [--time-to ISO]
seclai evals non-manual-summary [agentId] [--days N | --start-date YYYY-MM-DD [--end-date YYYY-MM-DD]]   # omit agentId for the whole account
```

### Solutions

```bash
seclai solutions list [--page N] [--limit N] [--search <text>]
seclai solutions create --json '{"name":"My Solution"}'
seclai solutions get <solutionId>
seclai solutions update <solutionId> --json '{"name":"Renamed"}'
seclai solutions delete <solutionId>
```

#### Link / Unlink Resources

```bash
seclai solutions link <solutionId> --agents '["id1","id2"]' --kb '["id3"]' --sources '["id4"]'
seclai solutions unlink <solutionId> --agents '["id1"]'
```

#### Conversations

```bash
seclai solutions convos list <solutionId>
seclai solutions convos add <solutionId> --json '{"user_input":"Add a source"}'
seclai solutions convos mark <solutionId> <conversationId> --json '{"accepted":true}'
```

#### Solution AI Assistant

```bash
seclai solutions ai generate <solutionId> --user-input "Add a FAQ source"
seclai solutions ai kb <solutionId> --user-input "Create a knowledge base"
seclai solutions ai source <solutionId> --user-input "Create a file source"
seclai solutions ai accept <solutionId> <conversationId>
seclai solutions ai decline <solutionId> <conversationId>
```

### Governance

```bash
seclai governance ai generate --user-input "Create a content safety policy"
seclai governance ai list [--limit N]
seclai governance ai accept <conversationId>
seclai governance ai decline <conversationId>
```

### Alerts

```bash
seclai alerts list [--page N] [--limit N] [--status open] [--agent-id <id>] [--source-connection-id <id>] [--version-id <id>] [--time-from ISO] [--time-to ISO]
seclai alerts get <alertId>
seclai alerts status <alertId> --json '{"status":"resolved"}'
seclai alerts comment <alertId> --json '{"comment":"Investigating"}'
seclai alerts subscribe <alertId>
seclai alerts unsubscribe <alertId>
```

There is no `--severity`: `GET /alerts` declares no such filter, so it never
filtered — it returned unfiltered rows that looked filtered. Filter client-side:
`seclai alerts list | jq '[.data[] | select(.severity == "high")]'`.

#### Alert Configurations

```bash
seclai alerts configs list [--page N] [--limit N] [--agent-id <id>] [--source-connection-id <id>] [--scope source]
seclai alerts configs create --json '{"name":"Critical Alerts","type":"email"}'
seclai alerts configs get <configId>
seclai alerts configs update <configId> --json '{"name":"Renamed"}'
seclai alerts configs delete <configId>
```

#### Organization Alert Preferences

```bash
seclai alerts prefs list [--organization-id <id>] [--include-defaults]
seclai alerts prefs update <organizationId> <alertType> --json '{"enabled":true}'
```

### Models

```bash
seclai models list [--provider <name>] [--supports-tool-use] [--supports-thinking]
seclai models list --supports-input-media image --supports-output-media video
seclai models get <modelId>

# Each media-generation modality and tier, with its model and cost
seclai models tiers

# Embedding models a source can index with, and rerankers a knowledge base can use
seclai models embedders [--supports-input-media text|image|video|audio] [--paged]
seclai models rerankers [--paged]
```

`embedders` and `rerankers` print the list under `models`, with the defaults and
pricing beside it, on every API version. `--paged` prints it under `data`
instead, plus the `pagination` block once the API sends one.

#### Model Alerts

```bash
seclai models alerts list [--page N] [--limit N] [--agent-id <id>] [--unread-only]
seclai models alerts mark-read <alertId>
seclai models alerts mark-all-read
seclai models alerts unread-count
```

#### Recommendations

```bash
seclai models recommendations <modelId> [--require-tool-use] [--require-structured-output] [--require-thinking] [--min-context-tokens N] [--min-output-tokens N]
```

#### Model Playground Experiments

```bash
# --start-date and --end-date (YYYY-MM-DD) go together and replace --days;
# a lone date, or both dates with --days, is refused because the API ignores it.
seclai models experiments list [--days N | --start-date <date> --end-date <date>] [--limit N] [--offset N]
seclai models experiments create --json '{"model_ids":["gpt-4o"],"prompt":"Compare responses"}'
seclai models experiments get <experimentId>
seclai models experiments cancel <experimentId>
seclai models experiments delete <experimentId>   # soft-delete, preserves audit history
```

### Search

```bash
seclai search --query "deployment guide" [--limit N] [--entity-type agent|source|kb]

# Search the Seclai documentation
seclai docs search --query "memory banks" [--mode keyword|semantic] [--limit N]
```

### Account

```bash
# The authenticated user's account ID and organization memberships
seclai me
```

### Email

Agent email: the domains agents send from, the inbound blocklist, inbound
health, and recipient opt-outs.

#### Domains

```bash
seclai email domains list
seclai email domains add --kind custom --value mail.example.com [--delegated]
seclai email domains verify <domainId>        # check DNS now
seclai email domains set-primary <domainId>
seclai email domains test-email <domainId>    # send a test to the account owner
seclai email domains dmarc <domainId> [--days N] [--top-sources N]
seclai email domains remove <domainId>
seclai email domains use-shared               # revert to agent.seclai.com
```

`add` returns the DNS records to publish. Use `--delegated` when the domain's
DNS is delegated to Seclai, so those records are published for you.

#### Blocked Senders

```bash
seclai email blocked list [--limit N] [--offset N]
seclai email blocked add --sender-email spam@example.com [--note "phishing"]
seclai email blocked add --sender-email example.com --match-type domain
seclai email blocked remove <blockedId>
seclai email blocked auto-block-mode disabled|input|input_and_output
```

#### Inbound Health

```bash
seclai email inbound status                   # quota, pause state, queued runs
seclai email inbound rejections [--agent-id <id>] [--limit N]
seclai email inbound cancel-queued            # cancel all over-quota parked runs
seclai email inbound resume                   # lift the account-wide pause
```

#### Opt-outs

```bash
seclai email optouts list [--agent-id <id>] [--limit N] [--offset N]
seclai email optouts remove <optoutId>
```

### Cloud Drives

The cloud-drive connections that file triggers, drive steps and `cloud_drive`
sources read from. Connecting a drive happens in the app; these commands inspect
and maintain the connections that exist.

```bash
seclai cloud-drives providers                 # providers that can be connected
seclai cloud-drives list
seclai cloud-drives get <connectionId>
seclai cloud-drives update <connectionId> [--name <name>] [--folder-path <path>]
seclai cloud-drives update <connectionId> --whole-drive
seclai cloud-drives agents <connectionId>     # agents using the connection
seclai cloud-drives rejections <connectionId> [--limit N]   # skipped files, newest first
seclai cloud-drives disconnect <connectionId> # clear the stored tokens (the grant at the provider is not revoked), keep the connection
seclai cloud-drives delete <connectionId>
```

The listings print a plain array on every API version.

`update` changes only what you pass. Changing the folder resets the sync cursor,
so files already in the new folder do not fire triggers. An empty
`--folder-path` is refused, because the API reads it as the whole drive — say
`--whole-drive` when that is what you mean.

`delete` is refused with a 409 while an agent trigger or a content source still
depends on the connection. `agents` does not list content sources, so an empty
result does not mean the delete will go through.

`rejections` is where to look when an agent did not run for a file: a skipped
file fires no trigger. `--limit` takes 1 to 200 and defaults to 50.

### AI Assistant

Top-level AI assistant for multi-domain operations.

```bash
seclai ai feedback --json '{"conversation_id":"...","feedback":"helpful"}'
seclai ai kb --user-input "Create a support knowledge base"
seclai ai source --user-input "Create a documentation source"
seclai ai solution --user-input "Build a customer support solution"
seclai ai memory --user-input "Create a conversation memory bank"
seclai ai memory-history [--limit N] [--offset N]
seclai ai accept <conversationId> [--json '...']
seclai ai decline <conversationId>
seclai ai memory-accept <conversationId> [--json '...']
```

### Skills

Install Seclai skill files for AI coding tools (Copilot, Claude Code, Cursor, Windsurf, Codex, Kiro, Cline, Roo Code, Gemini, Antigravity).

```bash
# Auto-detect tools from workspace directory structure
seclai skills install

# Target a specific tool
seclai skills install --tool copilot
seclai skills install --tool claude
seclai skills install --tool cursor
seclai skills install --tool kiro
seclai skills install --tool cline

# Install for all supported tools
seclai skills install --tool all

# Specify a custom directory
seclai skills install --tool copilot --dir /path/to/project

# Via npx (no install required)
npx @seclai/cli skills install
```

Skills follow the [Agent Skills specification](https://agentskills.io/specification). Each tool gets a `seclai-cli/` directory containing a `SKILL.md` with YAML frontmatter and a `references/` subdirectory for progressive disclosure:

| Tool | Directory |
|---|---|
| Copilot | `.github/copilot/seclai-cli/` |
| Claude Code | `.claude/skills/seclai-cli/` |
| Cursor | `.cursor/skills/seclai-cli/` |
| Windsurf | `.windsurf/skills/seclai-cli/` |
| Codex | `.codex/skills/seclai-cli/` |
| Kiro | `.kiro/steering/seclai-cli/` |
| Cline | `.clinerules/seclai-cli/` |
| Roo Code | `.roo/rules/seclai-cli/` |
| Gemini | `.gemini/seclai-cli/` |
| Antigravity | `.antigravity/seclai-cli/` |

You can also install skills using the [skills CLI](https://github.com/vercel-labs/skills):

```bash
npx skills add seclai/seclai-cli
```

### MCP Server

Configure the [Seclai MCP server](https://github.com/seclai/seclai-mcp) for AI coding tools:

```bash
# Auto-detect tools and write MCP config
seclai mcp configure --key YOUR_API_KEY

# Target a specific tool
seclai mcp configure --key YOUR_API_KEY --target claude-code
seclai mcp configure --key YOUR_API_KEY --target cursor
seclai mcp configure --key YOUR_API_KEY --target claude-desktop
seclai mcp configure --key YOUR_API_KEY --target windsurf

# Configure all known targets
seclai mcp configure --key YOUR_API_KEY --target all

# Show the MCP config snippet (for manual setup)
seclai mcp show
seclai mcp show --key YOUR_API_KEY
```

| Target | Config File | Scope |
|---|---|---|
| claude-code | `.mcp.json` | Project |
| cursor | `.cursor/mcp.json` | Project |
| claude-desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` | Global |
| windsurf | `~/.codeium/windsurf/mcp_config.json` | Global |

The command merges into existing config files — it won't overwrite other MCP servers.

### Shell Completion

Generate shell completion scripts for tab-completion of commands:

```bash
# Bash — add to ~/.bashrc
eval "$(seclai completion bash)"

# Zsh — add to ~/.zshrc
eval "$(seclai completion zsh)"

# Fish — save to completions directory
seclai completion fish > ~/.config/fish/completions/seclai.fish
```

---

## Development

### Install dependencies

```bash
npm install
```

### Type checking

```bash
npm run typecheck
```

### Build

```bash
npm run build
```

### Run locally

```bash
npm run dev -- --help
```

### Test

```bash
npm test
```

### Test global install locally

```bash
npm run build
npm link
seclai --help
```

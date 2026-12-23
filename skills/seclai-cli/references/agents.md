# Agents

Agents, their runs, definitions, versions, export/import, input uploads, triggers, and the
agent AI assistant.

## CRUD and lifecycle

```bash
seclai agents list [--page N] [--limit N]
seclai agents create --json '{"name":"My Agent","description":"..."}'
seclai agents get <agentId>
seclai agents update <agentId> --json '{"name":"Renamed"}'
seclai agents delete <agentId>

# pause across every trigger path (API, schedule, email, sub-agent calls)
seclai agents disable <agentId>
seclai agents enable <agentId>

# which live agents call this one via a call_agent step?
seclai agents callers <agentId>
```

## Triggers

```bash
# alias, sender allowlist and inbound-handling flags for an EMAIL_RECEIVED trigger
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

## Agent gallery

```bash
# Ready-made agents. Search, then create one from an entry's key; its
# resources list the slots to bind in resource_bindings.
seclai agents examples list [--query "invoice"] [--use-case <useCase>] [--page N] [--limit N]
seclai agents create --json '{"name":"Invoices","agent_template":"<key>","create_missing_resources":true}'
```

## Running agents

Four modes: basic, streaming, NDJSON events, and polling. See
[streaming.md](streaming.md) for event shapes and filtering.

```bash
# simple run — returns the final result
seclai agents run <agentId> --json '{"input":"Hello"}'

# stream — wait for completion via SSE, print the final result
seclai agents run <agentId> --json '{"input":"Hello"}' --stream [--timeout-ms 60000]

# events — every SSE event as an NDJSON line
# --output: full (entire event), data (event data only), status (one line per event: its name, plus the run's status, an error's message or the start of streamed text)
# --event-filter: comma-separated event names, such as init, status, stream_token, result, done, error or timeout
seclai agents run <agentId> --json '{"input":"Hello"}' --events [--output full|data|status] [--event-filter "init,done"]

# poll — submit, then poll until complete
seclai agents run <agentId> --json '{"input":"Hello"}' --poll [--poll-interval-ms 2000] [--include-step-outputs]

# return once the answer is in output (--poll or --stream); error out on an
# unfinished run instead of printing it (--stream)
seclai agents run <agentId> --json '{"input":"Hello"}' --stream --return-on-result --throw-on-incomplete
```

With `--return-on-result` the run may still be in progress, and can still fail:
check `result_reported_at`, not `status`.

## Runs

```bash
seclai agents runs list <agentId> [--page N] [--limit N] [--status <status>] [--version-id <id>]
seclai agents runs get <runId> [--include-step-outputs]
seclai agents runs cancel <runId>
seclai agents runs delete <runId>  # deprecated alias for `runs cancel`; the API has no delete-a-run operation
seclai agents runs search --json '{"query":"...","version_id":"<versionId>"}'   # version_id is optional
seclai agents runs eval-results <agentId> <runId> [--page N] [--limit N]

# Download a file of a run, or one byte range of it (zero-based; --range-end is
# inclusive). attachmentId is the id of an attachments entry that `runs get`
# lists, or the storage key that webhook and email links carry.
seclai agents runs download-attachment <runId> <attachmentId> [--download-name <name>] [--range-start N [--range-end N] | --range-suffix N] [--output <path>]
```

Downloads write to stdout or `--output` the same way for every download
command; see "Downloads" in [SKILL.md](../SKILL.md).

## Definitions

```bash
# A version ID, a version tag, live or latest; without --version-id, the latest
seclai agents def get <agentId> [--version-id <version>]
# expected_change_id is the latest_change_id that `def get` returned
seclai agents def update <agentId> --json '{"definition":{...},"expected_change_id":"<latest_change_id>"}'
```

## Versions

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

## Export and import

```bash
# portable JSON snapshot of an agent definition
seclai agents export <agentId> [--no-download]

# Validate an agent_definition payload before importing — no writes.
# Reports counts and any unresolved_refs (knowledge bases, memory banks, source
# connections or sub-agents that do not exist in this account).
seclai agents export <agentId> \
  | jq '{agent_definition: .}' \
  | seclai agents preview-import --json-file -

# Import via `agents create` (or `agents update`) with agent_definition set to
# the export payload, and entity_remap mapping unresolved source UUIDs to target
# UUIDs taken from preview-import's unresolved_refs[*].alternatives.
seclai agents create --json '{"name":"Imported","trigger_type":"dynamic_input","agent_definition":{},"entity_remap":{}}'
```

## Input uploads

```bash
# What files (if any) does this agent expect? requires_uploads reports whether it
# accepts files; the agent block lists the names, indexes and patterns a run-time
# batch must satisfy. Call this before staging uploads.
seclai agents attachment-references <agentId>

seclai agents upload-input <agentId> --file ./input.pdf [--file-name name] [--mime-type type]
seclai agents input-status <agentId> <uploadId>
```

## Agent AI assistant

```bash
seclai agents ai gen-steps <agentId> --user-input "Build a QA chatbot"
seclai agents ai step-config <agentId> --json '{"step_type":"llm","user_input":"Configure the LLM step"}'

# --step-type is required; the API rejects the request without it
seclai agents ai history <agentId> --step-type llm [--step-id <id>] [--limit N] [--offset N]

seclai agents ai mark <agentId> <conversationId> --json '{"accepted":true}'
```

## Example: knowledge-base-backed agent

```bash
seclai kb create --json '{"name":"Support KB","description":"Customer support articles"}'
seclai agents create --json '{"name":"Support Bot","description":"Answers customer questions"}'
seclai agents ai gen-steps <agentId> --user-input "Build a QA chatbot that searches the Support KB"
seclai agents ai mark <agentId> <conversationId> --json '{"accepted":true}'
seclai agents run <agentId> --json '{"input":"How do I reset my password?"}' --stream
```

## Example: memory-powered agent

```bash
seclai memory create --json '{"name":"User Preferences","type":"general"}'
seclai agents create --json '{"name":"Personal Assistant","description":"Remembers user preferences"}'
seclai agents ai gen-steps <agentId> --user-input "Build a chat agent that remembers user preferences. Use general memory bank <memoryBankId>"
seclai agents ai mark <agentId> <conversationId> --json '{"accepted":true}'
```

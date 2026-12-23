# Changelog

## [1.11.0] - 2026-12-22

### Changed

- Require `@seclai/sdk` 1.12.0
- Say in the help of `agents runs cancel` that an API key bound to an organization member who is not an owner or administrator can cancel only the runs that member started. The `@seclai/sdk` 1.12.0 CHANGELOG lists this and the other API changes that apply on every API version, including the SDK methods, each behind a command here, that now refuse such a key

### Added

- Add `agents versions list`, `agents versions history` and `agents versions promote` to list an agent's versions, list the moves of its live version and tags, and make a version live, and `agents versions tags set`, `remove` and `list` to name a version with a tag. They need a plan with agent versioning
- Add `--version-id` to `agents def get`, to read a version by its ID, a tag, `live` or `latest`, and to `agents runs list`, `alerts list`, `evals results list`, `evals agent-results` and `evals agent-runs`, to keep only what belongs to one version, by its ID
- Describe `version_id` in the body of `agents run` and `agents runs search`, to run a version ID, a tag or `latest`, or search the runs of one version ID, and `auto_promote` and `expected_change_id` in the bodies of `agents update`, `agents def update` and `agents triggers slack-config`, `accepted-attachments` and `metadata-keys set`, to save a change without making it live
- Accept `2026-12-04` and `2026-12-05` for `--api-version`, `SECLAI_API_VERSION` and `api-version set`. `api-version --help` and the README list what each version changes: `evals non-manual-summary` rejects a `--start-date` after `--end-date` with a 400; and an agent definition that newly enables tools its model cannot use is refused

### Fixed

- Show the body `agents def update` takes, `definition` and `expected_change_id`, in the README and the bundled skill, which showed `steps`
- Say in the help of `cloud-drives disconnect`, the README and the bundled skill that it clears the stored tokens and does not revoke the grant at the provider. They said it revoked the tokens
- Stop listing `--page` and `--limit` for `agents runs search` in the README, which the command does not take, and name `slack_command` among the triggers `agents triggers accepted-attachments` applies to

## [1.10.1] - 2026-11-29

### Added

- Add `api_url` to a profile in `~/.seclai/config`, which `seclai configure sso` asks for. Commands that sign in with the profile's SSO token call that API, unless `SECLAI_API_URL` is set. A profile for another environment sent its SSO token to `https://api.seclai.com` unless `SECLAI_API_URL` was set in the shell, and every call failed with a 401 ([#23](https://github.com/seclai/seclai-cli/issues/23))

### Fixed

- Name the profile's SSO domain and the API URL it called, and where that URL came from, when the API rejects an SSO token with a 401, after a command or during `seclai auth login` ([#23](https://github.com/seclai/seclai-cli/issues/23))
- Write every key of a named profile in `seclai configure sso`, so the profile keeps the values it was given when `[default]` differs or changes, and rewrite `[default]` when every answer is a built-in default but it has keys other than `sso_account_id`. A key set to a built-in default was left out, so the profile took `[default]`'s value, and `[default]` kept the keys it had, while both printed the built-in values. A named profile given no account ID now has none, rather than `[default]`'s, until `seclai auth login` resolves it ([#23](https://github.com/seclai/seclai-cli/issues/23))
- Use the `[default]` profile's SSO settings when `SECLAI_PROFILE` is empty, as `seclai auth login` does. Other commands used the built-in production SSO settings ([#23](https://github.com/seclai/seclai-cli/issues/23))

## [1.10.0] - 2026-11-27

### Changed

- Require `@seclai/sdk` 1.11.0
- Write a download to stdout as it arrives, in `sources exports download`, `agents runs download-attachment` and `contents attachments download`, rather than reading the whole file into memory first ([#15](https://github.com/seclai/seclai-cli/issues/15))
- Say in the `--output` help of the download commands, the README and the bundled skill that a transfer that fails can leave a partial file at the path ([#15](https://github.com/seclai/seclai-cli/issues/15))
- Say in the help of every `--json` and `--json-file` option that `-` reads the body from stdin ([#17](https://github.com/seclai/seclai-cli/issues/17))

### Added

- Add `--output <path>` to `sources exports download`, which prints `{saved, bytes}` like the other download commands ([#15](https://github.com/seclai/seclai-cli/issues/15))

### Fixed

- Refuse an empty or whitespace-only positional ID, in every command that takes one (`<agentId>`, `<runId>`, `<sourceId>` and the rest), before any request is sent. `agents get ""` requested `GET /agents/`, which the API answers with every agent and status 200, and `sources get`, `kb get`, `memory get`, `solutions get`, `alerts get` and `cloud-drives get` did the same. Whitespace around an ID is trimmed ([#17](https://github.com/seclai/seclai-cli/issues/17))
- Refuse an empty or whitespace-only value for `--status` on `alerts list`, `agents runs list` and `sources contents list`, `--agent-id` on `email inbound rejections` and `email optouts list`, `--provider`, `--supports-input-media` and `--supports-output-media` on `models list`, `--supports-input-media` on `models embedders`, `--entity-type` on `search`, `--step-id` on `agents ai history`, and `--event-filter` on `agents run`, which also refuses a list of only commas. Each was dropped or sent empty, which returned unfiltered results that looked filtered, or, for `--provider` and `--step-id`, no results. Values are trimmed ([#17](https://github.com/seclai/seclai-cli/issues/17))
- Take `--start-date` and `--end-date` of `models experiments list` as `YYYY-MM-DD`, and refuse either one alone, or both with `--days`, because the API reads the dates only as a pair and then ignores `--days` ([#17](https://github.com/seclai/seclai-cli/issues/17))
- Refuse an `--order` other than `asc` or `desc` on `kb list`, `memory list`, `solutions list`, `sources list` and `sources contents list`, and an `agents run --output` other than `full`, `data` or `status`, which became `full` ([#17](https://github.com/seclai/seclai-cli/issues/17))
- Write the exact bytes of an export in `sources exports download`. The response was decoded as UTF-8 text, which replaced every invalid byte sequence and corrupted `parquet` and `zip` exports ([#15](https://github.com/seclai/seclai-cli/issues/15))
- Print one line per event from the fields events have with `agents run --events --output status`: the event name, then the run's status for `init`, `status`, `result` and `done` (`done: completed`), the message for `error`, or the first 60 characters of the text of `stream_token`, `stream_reasoning` and `stream_commentary`, as JSON. Every line read `event: ` followed by the event's data as JSON, because it read fields no event has ([#17](https://github.com/seclai/seclai-cli/issues/17))
- Write the bytes to stdout for `--output -` in `sources exports download`, `agents runs download-attachment` and `contents attachments download`, as without `--output`, matching `-` for stdin in `--json` and `--json-file`. It wrote a file named `-` in the current directory and printed `{"saved": "-", ...}` ([#22](https://github.com/seclai/seclai-cli/issues/22))
- Report in the `bytes` of the `--output` summary the bytes written, in `sources exports download`, `agents runs download-attachment` and `contents attachments download`. It gave the target's size after the write, so `/dev/null`, a pipe, or a symbolic link to `/dev/stdout` reported 0 or another wrong count ([#21](https://github.com/seclai/seclai-cli/pull/21))
- Exit 1 from `agents run --stream` when the server reports an `error` or `timeout` event, with the error on stderr, followed by the latest snapshot of the run when there is one. Without `--throw-on-incomplete`, it printed that snapshot as the result and exited 0 when the run's status was not `pending` ([#21](https://github.com/seclai/seclai-cli/pull/21))
- Stop the polling of `agents run --poll` at `--timeout-ms`, as `@seclai/sdk` 1.11.0 `runAgentAndPoll()` does (its CHANGELOG has the details). It could overshoot by up to one `--poll-interval-ms`. A run that ends during the last interval now times out, and a `--timeout-ms` no greater than `--poll-interval-ms` (whose default is 2000) now sends no poll ([#21](https://github.com/seclai/seclai-cli/pull/21))
- Read a final line with no trailing newline in `agents run --stream` and `--events`, and keep an event read in full before the stream broke or timed out: `--events` prints it before the error, and `--stream` prints a `done` run read so, or with `--return-on-result` a `result` run ([#21](https://github.com/seclai/seclai-cli/pull/21))
- Keep the named events with `agents run --events --event-filter`. The filter read a field no event has, so it printed nothing at all ([#17](https://github.com/seclai/seclai-cli/issues/17))

## [1.9.1] - 2026-11-27

### Changed

- Require `@seclai/sdk` 1.10.0
- Describe what `agents runs cancel` cancels on every API version: a run that has not ended (`queued`, `pending`, `processing`, `waiting_human` or `waiting_scheduled`), and, when another agent's `call_agent` step is still waiting for the run, also the outermost calling run and every run below it that has not reported its result. `email inbound cancel-queued` now says it cancels the queued runs, which end `cancelled` from `2026-11-08` and `failed` below it
- Describe the `attachmentId` of `agents runs download-attachment` as the `id` of an entry in a run's or step's `attachments`, or the storage key that webhook and email links carry, rather than a key from run output manifests, which exist only below `2026-09-30`
- Say in `api-version --help` and the README that from `2026-11-04` `evals criteria create` and `update` need a `step_id` naming the step carrying `run_result`, as the API reference now does, in place of a `display_result` or `streaming_result` step
- Describe `--query` of `agents examples list` as what the agent should do, ranked by match, and as words every entry must contain only below `2026-11-09`
- Give `processing` rather than `running`, which no run has, as an example in `agents runs list --status --help`

### Added

- Add `--range-start`, `--range-end` and `--range-suffix` to `agents runs download-attachment`, to download one byte range of a file: `--range-start` alone reads to the end, with `--range-end` (inclusive) it reads that span, and `--range-suffix` alone reads the last that many bytes. With `--output`, the summary printed also gives the response `status`, 206 for a range or 200 for the whole file of an empty one, and its `content_range`. A range starting at or past the end of a non-empty file fails with HTTP status 416 and exit code 1
- Print the `content-range` header after an API error other than a 422 that carries one, such as a 416 from a ranged download, whose `bytes */<size>` gives the file's size
- Accept `2026-11-08`, `2026-11-09`, `2026-11-14` and `2026-11-19` for `--api-version`, `SECLAI_API_VERSION` and `api-version set`. `api-version --help` and the README list what each version changes: `agents runs cancel` and `email inbound cancel-queued` end runs `cancelled` instead of `failed`; `agents examples list` ranks entries by how well they match `--query`; `agents run` is refused with a 409 for an agent whose definition fails to validate; and `alerts configs create` accepts the alert type `step_failure_continued`

## [1.9.0] - 2026-11-06

### Changed

- Require `@seclai/sdk` 1.9.0
- Return from `agents run --poll` at once when the run has already ended in the start response, instead of waiting one poll interval first. When `--timeout-ms` elapses during the start request and that run has already ended (or, with `--return-on-result`, has reported its result), it is printed instead of an error
- Describe `alias` in `agents triggers slack-config --help`, the name people type after `/seclai` to run the agent, and say that the API ignores `input`: a Slack run's input is the text after `/seclai <alias>`, or the message the shortcut was used on

### Added

- Add `agents triggers metadata-keys get` and `set` to read and replace the run metadata keys a trigger declares, which steps reference as `{{metadata.<key>}}`. `set` replaces the whole declaration. A run whose `metadata` sends a custom key the trigger does not declare, or lacks a required one, is refused with a 400 on every API version, so declare custom keys before sending them
- Add `kb metadata-key-stats` to see which item-metadata keys a knowledge base's content carries, with item counts and top values for all time and the last 30 and 7 days
- Add `--return-on-result` to `agents run --poll` and `--stream`, to print the run as soon as its answer is in `output`, without waiting for later steps. The run may still be in progress and can still fail, so check `result_reported_at`, not `status`
- Add `--throw-on-incomplete` to `agents run --stream`, to exit with an error instead of printing a run that has not finished when the stream ends before the run is done or the server answers with plain JSON for an unfinished run. A broken stream exits with an error either way
- Print the latest snapshot of the run as JSON to stderr, after the error line, when `agents run --stream` or `--poll` gives up, for example on `--timeout-ms` or with `--throw-on-incomplete`, so an answer already in its `output` is not lost. Stdout stays empty and the exit code is 1
- Accept `2026-11-02` and `2026-11-04` for `--api-version`, `SECLAI_API_VERSION` and `api-version set`. `api-version --help` and the README list what each version changes

## [1.8.1] - 2026-11-04

### Changed

- Describe the `attachmentId` of `agents runs download-attachment` as the file `id` that `agents runs get` lists, which is the value a user has. The `storage_key` from run output manifests and webhooks still works ([#19](https://github.com/seclai/seclai-cli/pull/19))

### Fixed

- Name an upload after the `--file` it reads when `--file-name` is not given, in `agents upload-input`, `sources upload` and `contents upload`. The file was sent as `upload`, so the server could not type it by its extension and read it as `application/octet-stream`, which an agent that declares the file types it accepts rejected ([#19](https://github.com/seclai/seclai-cli/pull/19))
- Trim `--file-name` and `--mime-type` on the upload commands, and refuse an empty value, or a `--mime-type` with a character outside printable ASCII. An unset shell variable passed as `--mime-type "$TYPE"`, a trailing newline from `$(cat type.txt)`, or a tab or `ñ` in the type each dropped the type without an error, and the file went up as `application/octet-stream` ([#19](https://github.com/seclai/seclai-cli/pull/19))

## [1.8.0] - 2026-10-31

### Changed

- Require `@seclai/sdk` 1.8.0
- Let `evals non-manual-summary` omit the agent ID for the account-wide summary, and take `--days`, `--start-date` and `--end-date`. `--end-date` without `--start-date`, and `--days` with `--start-date`, are refused, because the API ignores them

### Added

- Add `contents attachments list`, `get`, `embeddings` and `download` for the files attached to a content item — email attachments, feed enclosures, web page media and the images inside a document — with whether each is indexed and, when indexing failed, why. `get` takes `--start` and `--end` to page through an attachment's text, and `download` writes to stdout or to `--output`
- Add `agents triggers accepted-attachments` to declare the named input attachments a trigger accepts
- Add `agents examples list` for the agent gallery, searchable with `--query` and filterable by `--use-case`. Pass an entry's `key` as `agent_template` to `agents create`, with `resource_bindings` or `create_missing_resources` for the resources it lists
- Add `agents triggers slack-config` to configure a `SLACK_COMMAND` trigger: its Slack connection, form, channels, activation, reply visibility and conversation settings
- Add the filters the API declares to the listings that lacked them: `--status`, `--flagged-only`, `--time-from` and `--time-to` on `evals results list` and `evals agent-results`, which also takes `--step`; `--status`, `--step`, `--time-from` and `--time-to` on `evals agent-runs`; `--started-after` on `evals compatible-runs`; `--agent-id`, `--source-connection-id`, `--time-from` and `--time-to` on `alerts list`; `--agent-id`, `--source-connection-id` and `--scope` on `alerts configs list`; `--organization-id` and `--include-defaults` on `alerts prefs list`; `--agent-id` and `--unread-only` on `models alerts list`; `--type` on `memory list`; and `--search` on `solutions list`. A blank value for one of these flags is refused rather than dropped, so it cannot widen a listing
- Add `--days`, or `--start-date` with `--end-date`, to `memory stats`. One date on its own is refused, because the API ignores it, and so are the dates with `--days`, because the API then ignores `--days`
- Add `--limit` and `--offset` to `memory ai last` and `ai memory-history`, and `--limit` to `governance ai list`
- Add `--require-tool-use`, `--require-structured-output`, `--require-thinking`, `--min-context-tokens` and `--min-output-tokens` to `models recommendations`
- Add `sources email-rejections` to list the mail an email source refused, with the sender and the reason
- Accept `2026-10-05`, `2026-10-13`, `2026-10-16`, `2026-10-18`, `2026-10-19`, `2026-10-21` and `2026-10-28` for `--api-version`, `SECLAI_API_VERSION` and `api-version set`. `api-version --help` and the README list what each version changes

### Fixed

- Reject an empty `--output` on `agents runs download-attachment` before downloading. An unset shell variable passed as `--output "$OUT"` wrote the raw bytes to the terminal instead of failing

## [1.7.0] - 2026-10-05

_No functional changes since 1.6.1, which added commands and should have been published as a minor version._

## [1.6.1] - 2026-10-04

### Changed

- Require `@seclai/sdk` 1.6.1
- Print a list in its usual place when `--api-version` is `2026-07-27` or later. The commands whose output is an array, such as `models list` and `agents callers`, print that array again rather than a `{data, pagination}` object, and listings keyed by resource, such as `alerts configs list` and `kb list`, print their usual key and counters beside `data` and `pagination`. A script that opted in and reads `.data` from one of the array commands must read the array itself. Output without `--api-version` is unchanged

### Added

- Add the `cloud-drives` command group for cloud-drive connections: `providers`, `list`, `get`, `update`, `agents`, `rejections`, `disconnect` and `delete`. The listings print a plain array on every API version. `update` takes `--name`, `--folder-path` or `--whole-drive` and refuses an empty `--folder-path`, which the API would read as the whole drive. `rejections` lists the files a connection skipped and why, which is where to look when an agent did not run for a file
- Add `sources contents list` and `sources contents status` to read whether a source's content has finished indexing. `list` filters with `--status` and a repeatable `--content-version-id`, which polls a batch of uploads in one request; an empty id is refused rather than dropped, so it cannot widen the listing
- Add `models embedders` and `models rerankers`, listing the embedding models a source can index with — and the dimensions each supports — and the rerankers a knowledge base can use. Both print the list under `models` on every API version, and `--paged` prints it under `data`
- Accept `2026-08-03`, `2026-08-21`, `2026-09-28`, `2026-09-30` and `2026-10-03` for `--api-version`, `SECLAI_API_VERSION` and `api-version set`. `api-version --help` and the README list what each version changes

## [1.6.0] - 2026-08-06

### Changed

- Reject a `--page`, `--limit` or `--offset` that is not a non-negative whole number at parse time. 1.5.0 rejected only a non-numeric value, so hex and exponent literals were still read as numbers: `--limit 0x10` meant 16
- Reject a version this release was not built against in `api-version set`, unless `--allow-unknown-api-version` is given. It accepted any `YYYY-MM-DD` date; the pin applies to every client on the account and nothing re-checks it afterwards
- Reject an empty `--api-key`, `--profile`, `--account-id` or `--config-dir` only when a command builds a client, rather than for every command — `completion`, `skills install`, `mcp show` and `configure` resolve no identity and are unaffected
- Generate the shell completion scripts from the command tree rather than three hand-maintained copies, so every command is offered at every depth in bash, zsh and fish

### Added

- Add `--paged` to `alerts configs list`, `models alerts list` and `agents runs eval-results`, as `evals criteria list` already had. It wraps the results in `{data: [...]}` so `.data` reads the same whatever `--api-version` is in effect

### Removed

- **Breaking:** Remove `--severity` from `alerts list`. `GET /alerts` declares no such filter, so it never filtered; 1.5.0 warned and stopped sending it, and the flag is now an unknown option. Filter client-side: `seclai alerts list | jq '[.data[] | select(.severity == "high")]'`

## [1.5.0] - 2026-07-31

### Changed

- Require `--step-type` on `agents ai history`. The API marks the parameter required and the command had no way to supply it, so every call answered 422 — the command could not succeed before and the requirement breaks nothing. `--step-id`, `--limit` and `--offset` are now accepted as well
- Deprecate `agents runs delete`. It never deleted anything — the endpoint it calls is the cancel endpoint, and the API has no delete-a-run operation — so it now warns on stderr and cancels. stdout stays `{"ok": true}`; use `agents runs cancel`, which prints the cancelled run
- Warn on an empty `--api-version` and ignore it as before. Unlike the four above it costs only the version header, so it keeps working; a future release will reject it
- Warn on a `--severity` passed to `alerts list` and stop sending it. `GET /alerts` declares no such filter, so it never filtered, and sending it becomes a 422 once `--api-version` is `2026-07-27` or later. The flag still parses and a future release will remove it
- Reject a non-numeric `--page`, `--limit` or `--offset` at parse time instead of sending `NaN` and reporting the server's 422
- Require `@seclai/sdk` 1.5.0

### Added

- Add an `--api-version <date>` global option, sent as the `Seclai-Version` header, opting into dated API changes released on or before that date. Omitted by default, so upgrading the CLI alone never changes a command's output. `SECLAI_API_VERSION` sets it for a shell, and `--allow-unknown-api-version` permits a date this release was not built against
- Add `api-version get`, `api-version set <date>` and `api-version clear` to read the version a request resolves to and to pin or clear the account's version. `set` rejects anything that is not a `YYYY-MM-DD` date, since the pin applies to every client on the account and nothing re-checks it afterwards
- Add the `email` command group covering agent email: `domains` (list, add, remove, verify, set-primary, use-shared, test-email, dmarc), `blocked` (list, add, remove, auto-block-mode), `inbound` (status, rejections, cancel-queued, resume) and `optouts` (list, remove)
- Add `agents disable` and `agents enable` to pause and resume an agent across every trigger path, and `agents callers` to list the live agents that call it via a `call_agent` step
- Add `agents triggers email-config` to set the alias, sender allowlist and inbound-handling flags on an `EMAIL_RECEIVED` trigger
- Add `me`, reporting the authenticated user's account ID and organization memberships
- Add `docs search` for keyword or semantic search over the Seclai documentation. `--mode` accepts `keyword` or `semantic` and rejects anything else at parse time
- Add `models tiers`, mapping each media-generation modality and tier to its model and cost
- Add `--supports-input-media` and `--supports-output-media` filters to `models list`
- Add `--paged` to `evals criteria list`, wrapping the results in `{data: [...]}` instead of a bare array so `.data` reads the same whatever `--api-version` is in effect. The `pagination` block appears only once the API sends one, from `2026-07-27`

### Fixed

- Reject an empty `--api-key`, `--profile`, `--account-id` or `--config-dir` instead of acting as an identity the caller never named. A shell expanding an unset variable passes `""`, which the SDK's credential chain discards, so each silently resolved elsewhere: `--api-key` to `SECLAI_API_KEY` and then a cached SSO session, `--config-dir` to another account's cached tokens, `--account-id` to the default org, `--profile` to the built-in SSO defaults. The command then exited 0, having read or written somewhere other than where it was pointed. Guard the flag rather than the value — `seclai ${KEY:+--api-key "$KEY"} …`
- Ship current skill content from `skills install`. The files it writes are string constants compiled into the CLI, regenerated by a script that nothing ran, so since March it had been installing a skill that documented a since-removed flag and none of the commands added after 1.1.0
- Split the installed skill into a short index plus per-domain references, so an agent loads a command map rather than every command. `skills install` now writes 12 files instead of 4, and the set is discovered from disk rather than hard-coded
- Complete the `auth` and `configure` groups and their subcommands, and `models list` / `models get`, in bash, zsh and fish. All were reachable but absent from the generated completion scripts — including `configure sso`, the first command a new user runs
- Offer `--profile`, `--account-id` and `--config-dir` in the zsh and fish completions. They have been accepted as global options since 1.2.0 but were never suggested
- Cancel a run. `agents runs cancel` posted to a path the API has never exposed, so it failed in every release since 1.0.4 — including for callers following this release's advice to use it instead of `agents runs delete`
- Return results from `agents runs eval-results`, which decoded a shape the endpoint does not send and so returned nothing
- Paginate `models alerts list`. It sent a page parameter the endpoint does not accept, so every page after the first repeated page 1

## [1.4.0] - 2026-06-05

### Added

- Add `agents attachment-references` to read an agent's static attachment-reference contract before staging uploads ([#9](https://github.com/seclai/seclai-cli/pull/9))
- Add `agents runs download-attachment` for a file emitted by a run step, writing to `--output` or streaming raw bytes to stdout ([#9](https://github.com/seclai/seclai-cli/pull/9))
- Add `models experiments delete` to soft-delete a model playground experiment ([#9](https://github.com/seclai/seclai-cli/pull/9))

## [1.3.0] - 2026-05-22

### Added

- Add `agents preview-import` to validate an agent definition without creating anything, reporting step, schedule, alert, criteria and policy counts plus any unresolved entity refs ([#8](https://github.com/seclai/seclai-cli/pull/8))

## [1.2.2] - 2026-04-24

### Added

- Add `models list` and `models get` for the model catalog ([#7](https://github.com/seclai/seclai-cli/pull/7))
- Add model playground commands `models experiments list`, `create`, `get` and `cancel` ([#7](https://github.com/seclai/seclai-cli/pull/7))

## [1.2.1] - 2026-04-02

### Added

- Add `agents export`, returning a portable JSON snapshot of an agent definition ([#6](https://github.com/seclai/seclai-cli/pull/6))

## [1.2.0] - 2026-03-27

### Added

- Add `auth login`, `logout`, `status` and `refresh` for browser-based OAuth2/PKCE SSO, with tokens cached locally and refreshed automatically. `login` takes `--no-browser` and `--port` ([#5](https://github.com/seclai/seclai-cli/pull/5))
- Add `configure sso` and `configure list` to create and inspect `~/.seclai/config` profiles ([#5](https://github.com/seclai/seclai-cli/pull/5))
- Add `--profile` and `--config-dir` global options, selecting the SSO profile and config directory ([#5](https://github.com/seclai/seclai-cli/pull/5))

## [1.1.1] - 2026-03-24

### Added

- Add `mcp configure` to write Seclai MCP server config into AI coding tool config files, and `mcp show` to print the snippet for manual setup ([#4](https://github.com/seclai/seclai-cli/pull/4))

## [1.1.0] - 2026-03-24

### Added

- Expand coverage from agents, sources and contents to knowledge bases, memory banks, source exports, embedding migrations, solutions, governance, evaluations, alerts, model alerts and the AI assistants ([#3](https://github.com/seclai/seclai-cli/pull/3))
- Add `agents run --events` to stream every SSE event as newline-delimited JSON, with `--event-filter` and `--output full|data|status`, and `--poll` to submit and poll until completion ([#3](https://github.com/seclai/seclai-cli/pull/3))
- Add `search` across all resource types in an account ([#3](https://github.com/seclai/seclai-cli/pull/3))
- Add `skills install` to install Seclai CLI skill files into AI coding tool directories ([#3](https://github.com/seclai/seclai-cli/pull/3))
- Add `completion bash|zsh|fish` to generate shell completion scripts ([#3](https://github.com/seclai/seclai-cli/pull/3))

## [1.0.6] - 2026-01-30

### Added

- Add `contents upload` to replace existing content with a file upload, taking `--title` and `--mime-type`
- Add `--metadata` and `--metadata-file` to the upload commands

### Removed

- **Breaking:** Remove the `<agentId>` argument from the run-scoped commands. The API stopped requiring it in 1.0.4, where it was retained and ignored; pass the run ID alone

## [1.0.5] - 2026-01-30

_Documentation only. Every command and option gained help text; there are no functional changes._

## [1.0.4] - 2026-01-27

### Added

- Accept a run ID alone in `agents runs get` and `agents runs cancel`. The agent ID argument is still accepted, and is removed in 1.0.6

## [1.0.3] - 2026-01-20

### Added

- Accept `source` as an alias for the `sources` command

### Fixed

- Send requests to `https://api.seclai.com` by default rather than relying on the SDK's default, and honour `SECLAI_API_URL` when set
- Resolve the entrypoint through symlinks, so a globally installed `seclai` runs instead of exiting silently
- Report SDK errors with status, URL and response body instead of a bare message

## [1.0.2] - 2026-01-13

### Changed

- Require `@seclai/sdk` 1.0.3

## [1.0.1] - 2026-01-13

### Added

- Add `agents run --stream` to wait for a streaming run to complete and print the final result

## [1.0.0] - 2026-01-12

_Stable release. No functional changes since 0.0.2._

## [0.0.2] - 2026-01-12

### Fixed

- Report the published version in the generated documentation instead of `0.0.0`

## [0.0.1] - 2026-01-12

_Initial release._

[1.11.0]: https://github.com/seclai/seclai-cli/releases/tag/1.11.0
[1.10.1]: https://github.com/seclai/seclai-cli/releases/tag/1.10.1
[1.10.0]: https://github.com/seclai/seclai-cli/releases/tag/1.10.0
[1.9.1]: https://github.com/seclai/seclai-cli/releases/tag/1.9.1
[1.9.0]: https://github.com/seclai/seclai-cli/releases/tag/1.9.0
[1.8.1]: https://github.com/seclai/seclai-cli/releases/tag/1.8.1
[1.8.0]: https://github.com/seclai/seclai-cli/releases/tag/1.8.0
[1.7.0]: https://github.com/seclai/seclai-cli/releases/tag/1.7.0
[1.6.1]: https://github.com/seclai/seclai-cli/releases/tag/1.6.1
[1.6.0]: https://github.com/seclai/seclai-cli/releases/tag/1.6.0
[1.5.0]: https://github.com/seclai/seclai-cli/releases/tag/1.5.0
[1.4.0]: https://github.com/seclai/seclai-cli/releases/tag/1.4.0
[1.3.0]: https://github.com/seclai/seclai-cli/releases/tag/1.3.0
[1.2.2]: https://github.com/seclai/seclai-cli/releases/tag/1.2.2
[1.2.1]: https://github.com/seclai/seclai-cli/releases/tag/1.2.1
[1.2.0]: https://github.com/seclai/seclai-cli/releases/tag/1.2.0
[1.1.1]: https://github.com/seclai/seclai-cli/releases/tag/1.1.1
[1.1.0]: https://github.com/seclai/seclai-cli/releases/tag/1.1.0
[1.0.6]: https://github.com/seclai/seclai-cli/releases/tag/1.0.6
[1.0.5]: https://github.com/seclai/seclai-cli/releases/tag/1.0.5
[1.0.4]: https://github.com/seclai/seclai-cli/releases/tag/1.0.4
[1.0.3]: https://github.com/seclai/seclai-cli/releases/tag/1.0.3
[1.0.2]: https://github.com/seclai/seclai-cli/releases/tag/1.0.2
[1.0.1]: https://github.com/seclai/seclai-cli/releases/tag/1.0.1
[1.0.0]: https://github.com/seclai/seclai-cli/releases/tag/1.0.0
[0.0.2]: https://github.com/seclai/seclai-cli/releases/tag/0.0.2
[0.0.1]: https://github.com/seclai/seclai-cli/releases/tag/0.0.1

import { Command, InvalidArgumentError, Option } from "commander";
import type { AgentRunEvent } from "@seclai/sdk";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  DOWNLOAD_OUTPUT_HELP,
  FILE_NAME_HELP,
  MIME_TYPE_HELP,
  assertOutputPath,
  buildUploadOpts,
  createClient,
  parseFilter,
  parseId,
  parseNumber,
  pickDefined,
  printJson,
  readAiInput,
  readJsonInput,
  readJsonObjectInput,
  run,
  toPagedEnvelope,
  warnDeprecated,
  withAiInputOptions,
  withJsonInputOptions,
  withOffsetListOptions,
  withPageListOptions,
  writeDownload,
} from "../helpers.js";

/** The events whose data carries the run's `status`. */
const STATUS_EVENTS = new Set(["init", "status", "result", "done"]);

/** The streamed-text events, and the data field that holds their text. */
const TEXT_FIELDS: Readonly<Record<string, string>> = {
  stream_token: "token",
  stream_reasoning: "text",
  stream_commentary: "text",
};

/**
 * One line for `agents run --events --output status`: the event's name, then
 * the run's status for `init`, `status`, `result` and `done`, the message for
 * `error`, or the first 60 characters of the text, as JSON, for `stream_token`,
 * `stream_reasoning` and `stream_commentary`. Any other event prints its name.
 */
export function eventStatusLine(event: AgentRunEvent): string {
  const data =
    typeof event.data === "object" && event.data !== null ? (event.data as Record<string, unknown>) : {};
  const textField = TEXT_FIELDS[event.event];
  const text = textField !== undefined ? data[textField] : undefined;
  let detail: string | undefined;
  if (STATUS_EVENTS.has(event.event) && typeof data.status === "string") {
    detail = data.status;
  } else if (event.event === "error" && typeof data.error === "string") {
    detail = data.error;
  } else if (typeof text === "string") {
    // Cut by code point, so an emoji or other astral character is never split.
    const chars = Array.from(text);
    detail = JSON.stringify(chars.length > 60 ? `${chars.slice(0, 60).join("")}…` : text);
  }
  return detail === undefined ? event.event : `${event.event}: ${detail}`;
}

/**
 * Argument parser for `--event-filter`: a comma-separated list of event names.
 * Blank entries are dropped, and a list with no name left is refused, since it
 * would match no event and print nothing.
 */
function parseEventNames(value: string): string[] {
  const names = value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (names.length === 0) {
    throw new InvalidArgumentError("Expected one or more event names, separated by commas.");
  }
  return names;
}

/**
 * Argument parser for `<tag>`. The SDK refuses `.` and `..` too, but as a
 * configuration error, whose hint is about the API key.
 */
function parseTag(value: string): string {
  const tag = parseFilter(value);
  if (tag === "." || tag === "..") {
    throw new InvalidArgumentError("A tag starts with a letter or digit.");
  }
  return tag;
}

/** Register `agents` commands: CRUD, run (basic/stream/events/poll), runs, definition, export, input uploads, AI assistant. */
export function register(program: Command, rt: CliRuntime): void {
  const agents = program
    .command("agents")
    .description("Manage agents, runs, definitions, export, and AI assistance.");

  // --- CRUD ---

  withPageListOptions(agents
    .command("list")
    .description("List agents."))
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listAgents(pickDefined(opts, "page", "limit")));
      });
    });

  withJsonInputOptions(agents
    .command("create")
    .description(
      "Create a new agent. To start from the gallery, pass an entry's key from 'agents examples list' " +
        "as agent_template, with resource_bindings or create_missing_resources for the resources it needs.",
    ))
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createAgent(body as Parameters<typeof client.createAgent>[0]));
      });
    });

  agents
    .command("get")
    .description("Get an agent by ID.")
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgent(agentId));
      });
    });

  withJsonInputOptions(agents
    .command("update")
    .description(
      "Update an agent. A change to the workflow (agent_definition) or the prompt_model_auto_* settings saves a " +
        "version; auto_promote: false keeps it from going live, and needs expected_change_id. Other fields, such as " +
        "name and the run limits, take effect at once either way.",
    )
    .argument("<agentId>", "Agent ID.", parseId))
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateAgent(agentId, body as Parameters<typeof client.updateAgent>[1]));
      });
    });

  agents
    .command("delete")
    .description("Delete an agent.")
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteAgent(agentId);
        printJson(rt, { ok: true });
      });
    });

  agents
    .command("disable")
    .description("Pause an agent across every trigger path (API, schedule, email, sub-agent calls).")
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.disableAgent(agentId));
      });
    });

  agents
    .command("enable")
    .description("Resume a paused agent.")
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.enableAgent(agentId));
      });
    });

  agents
    .command("callers")
    .description("List the live agents that call this agent via a call_agent step.")
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgentCallers(agentId));
      });
    });

  // --- Gallery ---

  const examples = agents.command("examples").description("The agent gallery: ready-made agents to create from.");

  withPageListOptions(examples
    .command("list")
    .description(
      "List agent gallery entries. Pass an entry's key as agent_template to 'agents create'; " +
        "its resources say what to bind in resource_bindings.",
    ))
    .option(
      "--query <text>",
      "What the agent should do; entries are ranked by how well they match it. Below API version 2026-11-09, words every matching entry must contain.",
      parseFilter,
    )
    .option("--use-case <useCase>", "Only entries for this use case.", parseFilter)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listAgentExamples(pickDefined(opts, "page", "limit", "query", "useCase")));
      });
    });

  // --- Triggers ---

  const triggers = agents.command("triggers").description("Agent trigger configuration.");

  withJsonInputOptions(triggers
    .command("email-config")
    .description("Set the alias, sender allowlist, and inbound-handling flags on an EMAIL_RECEIVED trigger.")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<triggerId>", "Trigger ID.", parseId), "Config body")
    .action(async (agentId: string, triggerId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(
          rt,
          await client.setEmailTriggerConfig(
            agentId,
            triggerId,
            body as Parameters<typeof client.setEmailTriggerConfig>[2],
          ),
        );
      });
    });

  withJsonInputOptions(triggers
    .command("slack-config")
    .description(
      "Configure a SLACK_COMMAND trigger: mcp_client_id (the Slack connection), alias (the name people type after " +
        "/seclai), form, scope, channel_ids, activation, allow_dms, visibility, and the turns_* conversation settings. " +
        "Omitted fields are left unchanged. input is ignored by the API: a Slack run's input is the text after " +
        "/seclai <alias>, or the message the shortcut was used on. auto_promote: false, which needs " +
        "expected_change_id, saves form, visibility, include_invoker_email and notify_failure_after_answer as a " +
        "version that is not live; the other fields take effect at once either way.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<triggerId>", "Trigger ID, as 'agents get' returns it.", parseId), "Config body")
    .action(async (agentId: string, triggerId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonObjectInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(
          rt,
          await client.setSlackTriggerConfig(
            agentId,
            triggerId,
            body as Parameters<typeof client.setSlackTriggerConfig>[2],
          ),
        );
      });
    });

  withJsonInputOptions(triggers
    .command("accepted-attachments")
    .description(
      "Replace the named input attachments a dynamic_input, email_received or slack_command trigger accepts. " +
        "Each slot in accepted_attachments takes name, label, content_types, min (default 0) and max; " +
        "set accepted_attachments to null to accept any files. auto_promote: false, which needs " +
        "expected_change_id, saves the change as a version that is not live.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<triggerId>", "Trigger ID, as 'agents get' returns it.", parseId), "Accepted attachments")
    .action(async (agentId: string, triggerId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(
          rt,
          await client.setAcceptedAttachments(
            agentId,
            triggerId,
            body as Parameters<typeof client.setAcceptedAttachments>[2],
          ),
        );
      });
    });

  const metadataKeys = triggers
    .command("metadata-keys")
    .description("The run metadata keys a trigger declares, which steps reference as {{metadata.<key>}}.");

  metadataKeys
    .command("get")
    .description("Get the run metadata keys a trigger declares.")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<triggerId>", "Trigger ID, as 'agents get' returns it.", parseId)
    .action(async (agentId: string, triggerId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getMetadataKeys(agentId, triggerId));
      });
    });

  withJsonInputOptions(metadataKeys
    .command("set")
    .description(
      "Replace the run metadata keys a trigger declares. The body is {\"metadata_keys\": [{key, origin, required}]}; " +
        "required defaults to false. It replaces the whole declaration, so a key left out is no longer declared. " +
        "A run whose metadata sends a custom key the trigger does not declare, or lacks a required one, is refused. " +
        "auto_promote: false, which needs expected_change_id, saves the change as a version that is not live.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<triggerId>", "Trigger ID, as 'agents get' returns it.", parseId), "Metadata keys")
    .action(async (agentId: string, triggerId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonObjectInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(
          rt,
          await client.setMetadataKeys(
            agentId,
            triggerId,
            body as Parameters<typeof client.setMetadataKeys>[2],
          ),
        );
      });
    });

  // --- Run ---

  withJsonInputOptions(agents
    .command("run")
    .description(
      "Run an agent. Use --stream/--events/--poll for different modes. Set version_id in the body to run a " +
        "version ID, a version tag or latest instead of the live version.",
    )
    .argument("<agentId>", "Agent ID.", parseId))
    .option("--stream", "Stream and print final result when done.")
    .option("--events", "Stream SSE events as newline-delimited JSON.")
    .option("--event-filter <types>", "Comma-separated event names to show (with --events).", parseEventNames)
    .addOption(
      new Option(
        "--output <mode>",
        "Output mode: 'full' prints entire event, 'data' prints only the data field, 'status' prints one line per event: its name, then the run's status, an error's message or the start of streamed text.",
      )
        .choices(["full", "data", "status"])
        .default("full"),
    )
    .option("--poll", "Poll until completion instead of streaming.")
    .option("--poll-interval-ms <n>", "Poll interval in ms (with --poll; default 2000).", parseNumber)
    .option(
      "--timeout-ms <n>",
      "Client-side timeout in ms (default 60000 with --stream and --events, 300000 with --poll). With --poll, " +
        "no poll is sent at or after it, so a value no greater than --poll-interval-ms sends none.",
      parseNumber,
    )
    .option("--include-step-outputs", "Include step outputs (with --poll).")
    .option(
      "--return-on-result",
      "Return as soon as the run's answer is in output, without waiting for later steps (with --poll or --stream). " +
        "The run may still be in progress and can still fail: check result_reported_at, not status.",
    )
    .option(
      "--throw-on-incomplete",
      "Exit with an error instead of printing a run that has not finished, when the stream ends before the run " +
        "is done or the server answers with plain JSON for an unfinished run (with --stream). A broken stream " +
        "exits with an error either way, unless its done event, or with --return-on-result its result event, had " +
        "already arrived.",
    )
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });

        if (opts.events) {
          // Stream SSE events as NDJSON
          const filterSet = opts.eventFilter !== undefined ? new Set<string>(opts.eventFilter) : undefined;

          const stream = client.runStreamingAgent(
            agentId,
            body as Parameters<typeof client.runStreamingAgent>[1],
            pickDefined(opts, "timeoutMs"),
          );

          for await (const event of stream) {
            // The SDK names an event's type `event`. This read `type`, which no
            // event has, so any --event-filter dropped every event.
            if (filterSet && !filterSet.has(event.event)) continue;

            if (opts.output === "data") {
              rt.writeOut(JSON.stringify(event.data ?? event) + "\n");
            } else if (opts.output === "status") {
              rt.writeOut(`${eventStatusLine(event)}\n`);
            } else {
              rt.writeOut(JSON.stringify(event) + "\n");
            }
          }
          return;
        }

        if (opts.poll) {
          const pollOpts: Parameters<typeof client.runAgentAndPoll>[2] = pickDefined(
            opts,
            "pollIntervalMs",
            "timeoutMs",
            "includeStepOutputs",
            "returnOnResult",
          );
          printJson(
            rt,
            await client.runAgentAndPoll(agentId, body as Parameters<typeof client.runAgentAndPoll>[1], pollOpts),
          );
          return;
        }

        if (opts.stream) {
          const streamOpts: Parameters<typeof client.runStreamingAgentAndWait>[2] = pickDefined(
            opts,
            "timeoutMs",
            "returnOnResult",
            "throwOnIncomplete",
          );
          printJson(
            rt,
            await client.runStreamingAgentAndWait(
              agentId,
              body as Parameters<typeof client.runStreamingAgentAndWait>[1],
              streamOpts,
            ),
          );
          return;
        }

        printJson(rt, await client.runAgent(agentId, body as Parameters<typeof client.runAgent>[1]));
      });
    });

  // --- Runs ---

  const runs = agents.command("runs").description("Manage agent runs.");

  withPageListOptions(runs
    .command("list")
    .description("List runs for an agent.")
    .argument("<agentId>", "Agent ID.", parseId))
    .option(
      "--status <status>",
      "Filter by run status (e.g. queued, processing, completed, failed, cancelled).",
      parseFilter,
    )
    .option("--version-id <id>", "Keep only runs that started on this agent version (a version ID, not a tag).", parseFilter)
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listAgentRuns(agentId, pickDefined(opts, "page", "limit", "status", "versionId")));
      });
    });

  runs
    .command("get")
    .description("Get a specific run.")
    .argument("<runId>", "Run ID.", parseId)
    .option("--include-step-outputs", "Include step-level outputs.")
    .action(async (runId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          await client.getAgentRun(runId, opts.includeStepOutputs ? { includeStepOutputs: true } : undefined)
        );
      });
    });

  runs
    .command("delete")
    .description("Deprecated alias for 'runs cancel'. The API has no delete-a-run operation.")
    .argument("<runId>", "Run ID.", parseId)
    .action(async (runId: string) => {
      await run(rt, async () => {
        // This never deleted anything: it called the cancel endpoint all along,
        // so it is routed to the method that says what it does.
        //
        // stdout stays `{"ok": true}` as it was through 1.4.0. `runs cancel`
        // prints the cancelled run, and switching this command to match would
        // break every script piping it into `jq`, which is the opposite of what
        // keeping a deprecated alias is for.
        warnDeprecated(
          rt,
          "'agents runs delete' is deprecated and cancels the run rather than deleting it — " +
            "the API has no delete-a-run operation. Use 'agents runs cancel', which also " +
            "prints the cancelled run instead of {\"ok\": true}.",
          // Kept, not scheduled for removal — the whole point of the alias is
          // that existing scripts keep working.
          "kept",
        );
        const client = createClient(program.opts<GlobalOptions>());
        await client.cancelAgentRun(runId);
        printJson(rt, { ok: true });
      });
    });

  runs
    .command("cancel")
    .description("Cancel an agent run that has not ended: queued, pending, processing, waiting_human or waiting_scheduled. Cancelling a run that another agent's call_agent step is still waiting for also ends the outermost calling run, and every run below it that has not reported its result. An API key bound to an organization member who is not an owner or administrator can cancel only the runs that member started.")
    .argument("<runId>", "Run ID.", parseId)
    .action(async (runId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.cancelAgentRun(runId));
      });
    });

  withJsonInputOptions(runs
    .command("search")
    .description("Search agent runs. Set version_id in the body to keep only runs that started on one agent version."), "Search body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.searchAgentRuns(body as Parameters<typeof client.searchAgentRuns>[0]));
      });
    });

  runs
    .command("download-attachment")
    .description(
      "Download a file of an agent run, or one byte range of it. " +
        "The attachmentId is the id of an entry in the run's or a step's attachments (`agents runs get`), " +
        "or the URL-safe-base64 storage key that webhook and email links carry. " +
        "Offsets are zero-based: --range-start alone reads to the end of the file, with --range-end (inclusive) " +
        "it reads that span, and --range-suffix alone reads the last that many bytes. A range of an empty file " +
        "returns the whole (empty) file; a range starting at or past the end of a non-empty file fails with " +
        "status 416, and the error's content-range line (bytes */<size>) gives the file's size.",
    )
    .argument("<runId>", "Run ID.", parseId)
    .argument("<attachmentId>", "Attachment ID: an attachments entry's id, or the storage key.", parseId)
    .option("--download-name <name>", "Filename hint for the download disposition.")
    .option("--range-start <n>", "First byte to download (zero-based).", parseNumber)
    .option("--range-end <n>", "Last byte to download, inclusive (with --range-start).", parseNumber)
    .option("--range-suffix <n>", "Download the last N bytes of the file.", parseNumber)
    .option(
      "--output <path>",
      `${DOWNLOAD_OUTPUT_HELP} ` +
        "With a range and a path, the summary printed also gives the response status (206 for a range of a non-empty file, 200 with the whole file when it is empty) " +
        "and its content_range.",
    )
    .action(async (runId: string, attachmentId: string, opts) => {
      await run(rt, async () => {
        assertOutputPath(opts.output);
        const client = createClient(program.opts<GlobalOptions>());
        const dlOpts: NonNullable<Parameters<typeof client.downloadAgentRunAttachment>[2]> = pickDefined(
          opts,
          "rangeStart",
          "rangeEnd",
          "rangeSuffix",
        );
        // Truthiness kept as released: an empty hint only means no hint.
        if (opts.downloadName) dlOpts.downloadName = opts.downloadName;
        const ranged =
          opts.rangeStart !== undefined || opts.rangeEnd !== undefined || opts.rangeSuffix !== undefined;
        const res = await client.downloadAgentRunAttachment(runId, attachmentId, dlOpts);
        await writeDownload(
          rt,
          res,
          opts.output,
          ranged ? { status: res.status, content_range: res.headers.get("content-range") } : undefined,
        );
      });
    });

  // --- Definition ---

  const def = agents.command("def").description("Agent definition (step workflow).");

  def
    .command("get")
    .description("Get agent definition: the latest version, or the one --version-id names.")
    .argument("<agentId>", "Agent ID.", parseId)
    .option("--version-id <version>", "Version to read: a version ID, a version tag, live or latest.", parseFilter)
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgentDefinition(agentId, pickDefined(opts, "versionId")));
      });
    });

  withJsonInputOptions(def
    .command("update")
    .description(
      "Update agent definition. The body takes definition and expected_change_id, the latest_change_id from " +
        "'agents def get'; the update is refused with a 409 when a newer version exists. auto_promote: false " +
        "saves the version without making it live.",
    )
    .argument("<agentId>", "Agent ID.", parseId), "Definition body")
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateAgentDefinition(agentId, body as Parameters<typeof client.updateAgentDefinition>[1]));
      });
    });

  // --- Versions ---

  const versions = agents
    .command("versions")
    .description("Agent versions: list, promote and tag them. Needs a plan with agent versioning.");

  withPageListOptions(versions
    .command("list")
    .description("List an agent's versions, newest first, saying which is live, which is latest, and the tags on each.")
    .argument("<agentId>", "Agent ID.", parseId))
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listAgentVersions(agentId, pickDefined(opts, "page", "limit")));
      });
    });

  withPageListOptions(versions
    .command("history")
    .description("List every recorded move of an agent's live version and of its version tags, newest first.")
    .argument("<agentId>", "Agent ID.", parseId))
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listAgentVersionHistory(agentId, pickDefined(opts, "page", "limit")));
      });
    });

  versions
    .command("promote")
    .description(
      "Make a version live: every run that names no version then runs it. Runs in flight keep theirs. " +
        "warnings in the result lists what the version leaves uncovered or broken.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<versionId>", "Version ID, as 'agents versions list' returns it (not a tag).", parseId)
    .action(async (agentId: string, versionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.promoteAgentVersion(agentId, versionId));
      });
    });

  const versionTags = versions.command("tags").description("Version tags: names, such as staging, for a version of an agent.");

  withPageListOptions(versionTags
    .command("list")
    .description(
      "List the tag names used across the account's agents. For the tags of one agent, use 'agents versions list'.",
    ))
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listVersionTagNames(pickDefined(opts, "page", "limit")));
      });
    });

  versionTags
    .command("set")
    .description(
      "Put a tag on a version, moving it there if another version of the agent has it. Runs that name the tag " +
        "then run this version; the live version does not change.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .argument(
      "<tag>",
      "Tag: 1-64 letters, digits, '.', '_' and '-', starting with a letter or digit, stored lowercase. " +
        "live, latest and version IDs are refused.",
      parseTag,
    )
    .argument("<versionId>", "Version ID, as 'agents versions list' returns it (not a tag).", parseId)
    .action(async (agentId: string, tag: string, versionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.setAgentVersionTag(agentId, tag, versionId));
      });
    });

  versionTags
    .command("remove")
    .description("Remove a tag from an agent. The version it was on stays; runs that name the tag are then refused.")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<tag>", "Tag.", parseTag)
    .action(async (agentId: string, tag: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.removeAgentVersionTag(agentId, tag));
      });
    });

  // --- Export / Import ---

  agents
    .command("export")
    .description("Export an agent definition as a portable JSON snapshot.")
    .argument("<agentId>", "Agent ID.", parseId)
    .option("--no-download", "Omit Content-Disposition header (inline response).")
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.exportAgent(agentId, opts.download as boolean));
      });
    });

  withJsonInputOptions(agents
    .command("preview-import")
    .description(
      "Validate an agent_definition payload without creating any agent. " +
        "Reports step/schedule/alert/criteria/policy counts and any unresolved_refs " +
        "(workflow refs to KBs, memory banks, source connections, or sub-agents " +
        "that don't exist in this account).",
    ), "Import body ({ agent_definition: ... })")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.previewImportAgent(body as Parameters<typeof client.previewImportAgent>[0]));
      });
    });

  // --- Input uploads ---

  agents
    .command("upload-input")
    .description("Upload a file as agent input.")
    .argument("<agentId>", "Agent ID.", parseId)
    .requiredOption("--file <path>", "File to upload.")
    .option("--file-name <name>", FILE_NAME_HELP, parseFilter)
    .option("--mime-type <type>", MIME_TYPE_HELP, parseFilter)
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        // upload-input has no --title or --metadata, so these opts carry neither.
        printJson(rt, await client.uploadAgentInput(agentId, await buildUploadOpts(rt, opts)));
      });
    });

  agents
    .command("input-status")
    .description("Check agent input upload status.")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<uploadId>", "Upload ID.", parseId)
    .action(async (agentId: string, uploadId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgentInputUploadStatus(agentId, uploadId));
      });
    });

  agents
    .command("attachment-references")
    .description(
      "Show which files (if any) an agent's templates expect on a run. " +
        "Call before staging uploads: requires_uploads reports whether the agent accepts files, " +
        "and the agent block lists the exact names / indexes / patterns a run-time batch must satisfy.",
    )
    .argument("<agentId>", "Agent ID.", parseId)
    .action(async (agentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgentAttachmentReferences(agentId));
      });
    });

  // --- AI Assistant ---

  const ai = agents.command("ai").description("Agent AI assistant.");

  withAiInputOptions(
    ai.command("gen-steps")
      .description("Generate agent steps via AI.")
      .argument("<agentId>", "Agent ID.", parseId)
  ).action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateAgentSteps(agentId, body as Parameters<typeof client.generateAgentSteps>[1]));
      });
    });

  withAiInputOptions(
    ai.command("step-config")
      .description("Generate step config via AI.")
      .argument("<agentId>", "Agent ID.", parseId)
  ).action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateStepConfig(agentId, body as Parameters<typeof client.generateStepConfig>[1]));
      });
    });

  withOffsetListOptions(
    ai
      .command("history")
      .description("Get agent AI conversation history for one step type.")
      .argument("<agentId>", "Agent ID.", parseId)
      .requiredOption(
        "--step-type <type>",
        "Step type to read history for (e.g. llm). Required by the API.",
      )
      .option("--step-id <id>", "Restrict to a single step.", parseFilter),
  ).action(async (agentId: string, opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      const o: Parameters<typeof client.getAgentAiConversationHistory>[1] = {
        ...pickDefined(opts, "limit", "offset", "stepId"),
        stepType: opts.stepType,
      };
      printJson(rt, await client.getAgentAiConversationHistory(agentId, o));
    });
  });

  withJsonInputOptions(ai.command("mark")
    .description("Mark an AI suggestion (accept/reject).")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<conversationId>", "Conversation ID.", parseId), "Mark body")
    .action(async (agentId: string, conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        await client.markAgentAiSuggestion(agentId, conversationId, body as Parameters<typeof client.markAgentAiSuggestion>[2]);
        printJson(rt, { ok: true });
      });
    });

  // --- Run eval results (under runs) ---

  withPageListOptions(runs
    .command("eval-results")
    .description("List evaluation results for a run.")
    .argument("<agentId>", "Agent ID.", parseId)
    .argument("<runId>", "Run ID.", parseId))
    .option(
      "--paged",
      "Wrap the results in {data: [...]}, the shape this endpoint moves to from --api-version 2026-07-27.",
    )
    .action(async (agentId: string, runId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const res = await client.listRunEvaluationResults(agentId, runId, pickDefined(opts, "page", "limit"));
        printJson(rt, opts.paged ? toPagedEnvelope(res) : res);
      });
    });
}

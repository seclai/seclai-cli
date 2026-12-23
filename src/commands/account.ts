import { Command } from "commander";
import { SeclaiApiVersion } from "@seclai/sdk";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import { run, createClient, printJson } from "../helpers.js";

/**
 * What each dated API version changes, in CLI terms. Keyed by every version the
 * SDK accepts — a drift test fails when the SDK gains one this map lacks.
 */
export const API_VERSION_NOTES: Record<string, string> = {
  "2026-07-01": "The baseline, applied when no version is sent and the account is not pinned.",
  "2026-07-27":
    "List responses move to {data, pagination}, and a query parameter the endpoint does not declare is rejected with a 422.",
  "2026-08-03":
    "`memory create` and `memory update` reject a non-zero max_age_days, which reads as null; an omitted retention_days on create resolves per bank type.",
  "2026-08-21":
    "`sources create` rejects an embedding dimension its embedder does not support. `models embedders` reports the supported ones.",
  "2026-09-28":
    "Agent-definition writes such as `agents def update` use the current file-list grammar for a step's attachments.",
  "2026-09-30":
    "A run's and a step's output, and a step's input, are the text rather than a JSON manifest. Files are in attachments on every version.",
  "2026-10-03": "A new LLM step written without attachments takes its parent's files.",
  "2026-10-05":
    "An item held for review by a governance policy reports content_status completed instead of failed; read held_for_review to find holds.",
  "2026-10-13":
    "`sources create` and `sources update` reject a media_types value other than images or video, or any value on a source that is not a website or RSS feed, with a 400 where it was dropped.",
  "2026-10-16":
    "An upload of any type is ready at once, and its extracted text is no longer written into a run's input.",
  "2026-10-18": "A source's document_images defaults to true on a text-only embedder.",
  "2026-10-19":
    "`sources create` rejects polling_max_items on any source but an RSS feed with a 400 where it was stored.",
  "2026-10-21":
    "An evaluation result whose evaluator returned no verdict (status error) is left out of the failed counts, rates and average scores, and `evals test-draft` returns its score and passed as null instead of 0.5 and false.",
  "2026-10-28":
    "An if_else or switch step's output is the result of the arm it took instead of a {branch} marker; read the arm from the step's decision, which is set on every version.",
  "2026-11-02":
    "`agents def update`, and `agents update` when it sets sampling_config, refuse a definition or sampling rule that references a metadata key no trigger declares, with a 400 and a 422 respectively, where older versions declare the key as optional. Declare it first with `agents triggers metadata-keys set`.",
  "2026-11-04":
    "`evals results create` rejects retry_triggered true, `agents update` rejects evaluation_mode eval_and_retry, and `evals criteria create` and `evals criteria update` reject a step_id that does not name the step carrying run_result, each with a 400.",
  "2026-11-08":
    "A run cancelled with `agents runs cancel` or `email inbound cancel-queued` ends with status cancelled instead of failed.",
  "2026-11-09":
    "`agents examples list` reads --query as a description of what the agent should do and ranks entries by how well they match it, best first, where older versions return only entries containing every word.",
  "2026-11-14":
    "`agents run` is refused with a 409, and no run is created, for an agent whose definition fails to validate, where older versions return the run already failed with the validation error as its cause.",
  "2026-11-19": "`alerts configs create` accepts the agent alert type step_failure_continued.",
  "2026-12-04":
    "`evals non-manual-summary` rejects a --start-date after --end-date, or after today (UTC) when --end-date is omitted, with a 400 where it returned an all-zero summary.",
  "2026-12-05":
    "`agents def update`, and `agents create`, `agents update` or `agents preview-import` with an agent_definition that carries no exported_at, refuse a definition that newly enables provider tools, media generation or a cloud drive on a prompt_call whose model has no tool use, where older versions save it; and `models list` and `models get` list no tools for such a model.",
};

/** The versions and their notes as a help block, oldest first. */
function apiVersionHelp(): string {
  const rows = Object.keys(API_VERSION_NOTES)
    .sort()
    .map((v) => `  ${v}  ${API_VERSION_NOTES[v]}`);
  return `\nVersions (each includes the changes of the ones before it):\n${rows.join("\n")}\n`;
}

/** Register account-level commands: `me` and the dated API version pin. */
export function register(program: Command, rt: CliRuntime): void {
  program
    .command("me")
    .description("Show the authenticated user's account ID and organization memberships.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getMe());
      });
    });

  const version = program
    .command("api-version")
    .description("Read or pin the account's dated API version.")
    .addHelpText("after", apiVersionHelp());

  version
    .command("get")
    .description(
      "Show the version a request resolves to. Reflects --api-version when passed, " +
        "otherwise the account pin, otherwise the default.",
    )
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getApiVersion());
      });
    });

  version
    .command("set")
    .description("Pin the account to a dated API version. Affects every client, not just this CLI.")
    .argument("<date>", "API version as YYYY-MM-DD.")
    .action(async (date: string) => {
      await run(rt, async () => {
        // The pin is account-wide and persistent, and nothing re-checks it
        // afterwards: the CLI sends no version header of its own, so the SDK's
        // unknown-version guard — which only inspects the header it sends —
        // never sees it.
        //
        // A shape check alone let the likeliest typo through: `2026-27-07`
        // matches `\d{4}-\d{2}-\d{2}` and pins every client on the account to a
        // version that does not exist. The single-invocation `--api-version` is
        // checked against the SDK's known set, so this — the far more dangerous
        // path — is held to the same standard, with the same escape hatch.
        const known = Object.values(SeclaiApiVersion) as string[];
        if (!known.includes(date) && !program.opts<GlobalOptions>().allowUnknownApiVersion) {
          throw new Error(
            `Unknown API version "${date}". This release knows ${[...new Set(known)].sort().join(", ")}. ` +
              `Pass --allow-unknown-api-version to pin it anyway.`,
          );
        }
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.updateApiVersion(date));
      });
    });

  version
    .command("clear")
    .description("Remove the account's version pin, reverting to the default version.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.updateApiVersion(null));
      });
    });
}

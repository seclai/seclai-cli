import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  assertPairedDateRange,
  createClient,
  parseFilter,
  parseId,
  parseNumber,
  pickDefined,
  printJson,
  readJsonInput,
  run,
  toPagedEnvelope,
  withDateRangeOptions,
  withJsonInputOptions,
  withOffsetListOptions,
  withPageListOptions,
} from "../helpers.js";

/**
 * Shape an embedder/reranker listing so it reads the same on every API version.
 *
 * From 2026-07-27 the API adds `data` and `pagination` beside the `models` the
 * SDK always fills. The default drops both; `--paged` moves the list to `data`.
 */
function modelListOutput(res: unknown, paged: boolean): unknown {
  if (res === null || typeof res !== "object" || Array.isArray(res)) return res;
  const { models, data, pagination, ...rest } = res as Record<string, unknown>;
  const list = models ?? data;
  if (!paged) return { models: list, ...rest };
  return { data: list, ...(pagination !== undefined ? { pagination } : {}), ...rest };
}

/** Register `models` commands: catalog, embedders, rerankers, alerts, recommendations, experiments. */
export function register(program: Command, rt: CliRuntime): void {
  const models = program.command("models").description("Models, model alerts, recommendations, and playground experiments.");

  models
    .command("list")
    .description("List models grouped by provider.")
    .option("--provider <provider>", "Filter by provider name.", parseFilter)
    .option("--supports-tool-use", "Only models that support tool use.")
    .option("--supports-thinking", "Only models that support thinking.")
    .option(
      "--supports-input-media <media>",
      "Only models accepting this input modality (e.g. image, audio).",
      parseFilter,
    )
    .option(
      "--supports-output-media <media>",
      "Only models producing this output modality (e.g. image, video).",
      parseFilter,
    )
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          await client.listModels(
            pickDefined(
              opts,
              "provider",
              "supportsToolUse",
              "supportsThinking",
              "supportsInputMedia",
              "supportsOutputMedia",
            ),
          ),
        );
      });
    });

  models
    .command("tiers")
    .description("Show each media-generation modality and tier with its model and cost.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getGenerationTiers());
      });
    });

  const pagedHelp =
    "Print the list under `data` instead of `models`, with the pagination block when the API sends one.";

  models
    .command("embedders")
    .description(
      "List the embedding models a source can index with, their supported dimensions and pricing.",
    )
    .option(
      "--supports-input-media <media>",
      "Only embedders that can index this input: text, image, video, audio, or a full MIME type.",
      parseFilter,
    )
    .option("--paged", pagedHelp)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          modelListOutput(
            await client.listEmbeddingModels(pickDefined(opts, "supportsInputMedia")),
            Boolean(opts.paged),
          ),
        );
      });
    });

  models
    .command("rerankers")
    .description("List the reranker models a knowledge base can use, and their pricing.")
    .option("--paged", pagedHelp)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, modelListOutput(await client.listRerankerModels(), Boolean(opts.paged)));
      });
    });

  models
    .command("get")
    .description("Get full details for a specific model.")
    .argument("<modelId>", "Model ID.", parseId)
    .action(async (modelId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getModel(modelId));
      });
    });

  const alerts = models.command("alerts").description("Model alerts.");

  withPageListOptions(alerts
    .command("list")
    .description("List model alerts."))
    .option("--agent-id <id>", "Keep only alerts for this agent.", parseFilter)
    .option("--unread-only", "Keep only unread alerts.")
    .option(
      "--paged",
      "Wrap the results in {data: [...]}, the shape this endpoint moves to from --api-version 2026-07-27.",
    )
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const res = await client.listModelAlerts(pickDefined(opts, "page", "limit", "agentId", "unreadOnly"));
        printJson(rt, opts.paged ? toPagedEnvelope(res, "alerts") : res);
      });
    });

  alerts
    .command("mark-read")
    .description("Mark a model alert as read.")
    .argument("<alertId>", "Alert ID.", parseId)
    .action(async (alertId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.markModelAlertRead(alertId);
        printJson(rt, { ok: true });
      });
    });

  alerts
    .command("mark-all-read")
    .description("Mark all model alerts as read.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.markAllModelAlertsRead();
        printJson(rt, { ok: true });
      });
    });

  alerts
    .command("unread-count")
    .description("Get unread model alert count.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getUnreadModelAlertCount());
      });
    });

  models
    .command("recommendations")
    .description("Get model recommendations.")
    .argument("<modelId>", "Model ID.", parseId)
    .option("--require-tool-use", "Only models that support tool use.")
    .option("--require-structured-output", "Only models that support structured output.")
    .option("--require-thinking", "Only models that support thinking.")
    .option("--min-context-tokens <n>", "Smallest acceptable context window, in tokens.", parseNumber)
    .option("--min-output-tokens <n>", "Smallest acceptable output limit, in tokens.", parseNumber)
    .action(async (modelId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          await client.getModelRecommendations(
            modelId,
            pickDefined(
              opts,
              "requireToolUse",
              "requireStructuredOutput",
              "requireThinking",
              "minContextTokens",
              "minOutputTokens",
            ),
          ),
        );
      });
    });

  // ── Playground Experiments ──────────────────────────────────────────────

  const experiments = models.command("experiments").description("Model playground experiments.");

  withDateRangeOptions(
    withOffsetListOptions(
      experiments
        .command("list")
        .description(
          "List model playground experiments. --start-date and --end-date together replace --days; " +
            "either one alone is refused, because the API would ignore it, and so are both with --days, " +
            "because the API would ignore --days.",
        ),
    ),
  ).action(async (opts) => {
    await run(rt, async () => {
      // The API reads the dates only as a pair, and then ignores `days`.
      assertPairedDateRange(opts);
      const client = createClient(program.opts<GlobalOptions>());
      printJson(rt, await client.listExperiments(pickDefined(opts, "limit", "offset", "days", "startDate", "endDate")));
    });
  });

  withJsonInputOptions(experiments
    .command("create")
    .description("Create a model playground experiment."))
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createExperiment(body as Parameters<typeof client.createExperiment>[0]));
      });
    });

  experiments
    .command("get")
    .description("Get a model playground experiment by ID.")
    .argument("<experimentId>", "Experiment ID.", parseId)
    .action(async (experimentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getExperiment(experimentId));
      });
    });

  experiments
    .command("cancel")
    .description("Cancel a running model playground experiment.")
    .argument("<experimentId>", "Experiment ID.", parseId)
    .action(async (experimentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.cancelExperiment(experimentId));
      });
    });

  experiments
    .command("delete")
    .description("Soft-delete a model playground experiment (preserves audit history).")
    .argument("<experimentId>", "Experiment ID.", parseId)
    .action(async (experimentId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteExperiment(experimentId);
        printJson(rt, { ok: true });
      });
    });
}

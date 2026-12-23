import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  createClient,
  parseFilter,
  parseId,
  pickDefined,
  printJson,
  readJsonInput,
  run,
  withDateRangeOptions,
  withJsonInputOptions,
  withPageListOptions,
  withTimeRangeOptions,
} from "../helpers.js";

/** Register `evals` commands: criteria CRUD, results, compatible-runs, test-draft, agent-level summaries. */
export function register(program: Command, rt: CliRuntime): void {
  const evals = program.command("evals").description("Manage evaluations.");

  // --- Criteria ---

  const criteria = evals.command("criteria").description("Evaluation criteria.");

  withPageListOptions(criteria
    .command("list")
    .description("List evaluation criteria for an agent.")
    .argument("<agentId>", "Agent ID.", parseId))
    .option(
      "--paged",
      "Wrap the results in {data: [...]} instead of returning a bare array. The pagination block is included once the API sends one, from --api-version 2026-07-27.",
    )
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        // The endpoint answers with a bare array by default and the envelope
        // once the account opts in. --paged normalises the array into {data},
        // so `.data` is a stable path to read either way — but nothing is
        // invented: `pagination` appears only when the API actually sent it.
        printJson(
          rt,
          opts.paged
            ? await client.listEvaluationCriteriaPage(agentId, pickDefined(opts, "page", "limit"))
            : await client.listEvaluationCriteria(agentId, pickDefined(opts, "page", "limit")),
        );
      });
    });

  withJsonInputOptions(criteria
    .command("create")
    .description("Create evaluation criteria.")
    .argument("<agentId>", "Agent ID.", parseId), "Criteria body")
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createEvaluationCriteria(agentId, body as Parameters<typeof client.createEvaluationCriteria>[1]));
      });
    });

  criteria
    .command("get")
    .description("Get evaluation criteria.")
    .argument("<criteriaId>", "Criteria ID.", parseId)
    .action(async (criteriaId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getEvaluationCriteria(criteriaId));
      });
    });

  withJsonInputOptions(criteria
    .command("update")
    .description("Update evaluation criteria.")
    .argument("<criteriaId>", "Criteria ID.", parseId), "Update body")
    .action(async (criteriaId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateEvaluationCriteria(criteriaId, body as Parameters<typeof client.updateEvaluationCriteria>[1]));
      });
    });

  criteria
    .command("delete")
    .description("Delete evaluation criteria.")
    .argument("<criteriaId>", "Criteria ID.", parseId)
    .action(async (criteriaId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteEvaluationCriteria(criteriaId);
        printJson(rt, { ok: true });
      });
    });

  criteria
    .command("summary")
    .description("Get criteria evaluation summary.")
    .argument("<criteriaId>", "Criteria ID.", parseId)
    .action(async (criteriaId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getEvaluationCriteriaSummary(criteriaId));
      });
    });

  // --- Results ---

  const results = evals.command("results").description("Evaluation results.");

  withTimeRangeOptions(
    withPageListOptions(results
      .command("list")
      .description("List results for criteria.")
      .argument("<criteriaId>", "Criteria ID.", parseId))
      .option("--status <status>", "Keep only one result status.", parseFilter)
      .option("--flagged-only", "Keep only flagged results.")
      .option("--version-id <id>", "Keep only results from runs that started on this agent version (a version ID, not a tag).", parseFilter),
  ).action(async (criteriaId: string, opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.listEvaluationResults(
          criteriaId,
          pickDefined(opts, "page", "limit", "timeFrom", "timeTo", "status", "flaggedOnly", "versionId"),
        ),
      );
    });
  });

  withJsonInputOptions(results
    .command("create")
    .description("Create an evaluation result.")
    .argument("<criteriaId>", "Criteria ID.", parseId), "Result body")
    .action(async (criteriaId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createEvaluationResult(criteriaId, body as Parameters<typeof client.createEvaluationResult>[1]));
      });
    });

  // --- Misc ---

  withPageListOptions(evals
    .command("compatible-runs")
    .description("List runs compatible with criteria.")
    .argument("<criteriaId>", "Criteria ID.", parseId))
    .option("--started-after <time>", "Only runs started after this time, ISO 8601.", parseFilter)
    .action(async (criteriaId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listCompatibleRuns(criteriaId, pickDefined(opts, "page", "limit", "startedAfter")));
      });
    });

  withJsonInputOptions(evals
    .command("test-draft")
    .description("Test a draft evaluation.")
    .argument("<agentId>", "Agent ID.", parseId), "Test body")
    .action(async (agentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.testDraftEvaluation(agentId, body as Parameters<typeof client.testDraftEvaluation>[1]));
      });
    });

  withTimeRangeOptions(
    withPageListOptions(evals
      .command("agent-results")
      .description("List all evaluation results for an agent.")
      .argument("<agentId>", "Agent ID.", parseId))
      .option("--status <status>", "Keep only one result status.", parseFilter)
      .option("--flagged-only", "Keep only flagged results.")
      .option("--step <stepId>", "Keep only results for this agent step.", parseFilter)
      .option("--version-id <id>", "Keep only results from runs that started on this agent version (a version ID, not a tag).", parseFilter),
  ).action(async (agentId: string, opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.listAgentEvaluationResults(
          agentId,
          pickDefined(opts, "page", "limit", "timeFrom", "timeTo", "status", "flaggedOnly", "step", "versionId"),
        ),
      );
    });
  });

  withTimeRangeOptions(
    withPageListOptions(evals
      .command("agent-runs")
      .description("List evaluation run summaries for an agent.")
      .argument("<agentId>", "Agent ID.", parseId))
      .option("--status <status>", "Keep only one result status.", parseFilter)
      .option("--step <stepId>", "Keep only runs for this agent step.", parseFilter)
      .option("--version-id <id>", "Keep only summaries from runs that started on this agent version (a version ID, not a tag).", parseFilter),
  ).action(async (agentId: string, opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.listEvaluationRuns(agentId, pickDefined(opts, "page", "limit", "timeFrom", "timeTo", "status", "step", "versionId")),
      );
    });
  });

  withDateRangeOptions(
    evals
      .command("non-manual-summary")
      .description(
        "Get the non-manual evaluation summary for an agent, or for the whole account when no agent is given. " +
          "--start-date with --end-date sets the range; --start-date alone runs through today; " +
          "otherwise the last --days days apply. --end-date alone, and --days with --start-date, are refused, " +
          "because the API would ignore them.",
      )
      .argument("[agentId]", "Agent ID. Omit for the account-wide summary.", parseId),
  ).action(async (agentId: string | undefined, opts) => {
    await run(rt, async () => {
      if (opts.endDate !== undefined && opts.startDate === undefined) {
        throw new Error("--end-date needs --start-date: the API ignores an end date on its own.");
      }
      if (opts.days !== undefined && opts.startDate !== undefined) {
        throw new Error("Pass --days or --start-date, not both: the API ignores --days when a start date is given.");
      }
      // Date order is left to the API; see #17.
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.getNonManualEvaluationSummary(agentId, pickDefined(opts, "days", "startDate", "endDate")),
      );
    });
  });
}

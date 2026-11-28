import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  createClient,
  orderOption,
  parseFilter,
  parseId,
  pickDefined,
  printJson,
  readAiInput,
  readJsonInput,
  run,
  withAiInputOptions,
  withJsonInputOptions,
  withPageListOptions,
} from "../helpers.js";

/** Register `solutions` commands: CRUD, link/unlink, conversations, AI assistant. */
export function register(program: Command, rt: CliRuntime): void {
  const solutions = program.command("solutions").description("Manage solutions.");

  // --- CRUD ---

  withPageListOptions(solutions
    .command("list")
    .description("List solutions."))
    .option("--sort <field>", "Sort field.")
    .addOption(orderOption())
    .option("--search <text>", "Keep solutions whose name contains this text (case-insensitive).", parseFilter)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listSolutions(pickDefined(opts, "page", "limit", "sort", "order", "search")));
      });
    });

  withJsonInputOptions(solutions
    .command("create")
    .description("Create a solution."), "Body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createSolution(body as Parameters<typeof client.createSolution>[0]));
      });
    });

  solutions
    .command("get")
    .description("Get a solution.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .action(async (solutionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getSolution(solutionId));
      });
    });

  withJsonInputOptions(solutions
    .command("update")
    .description("Update a solution.")
    .argument("<solutionId>", "Solution ID.", parseId), "Update body")
    .action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateSolution(solutionId, body as Parameters<typeof client.updateSolution>[1]));
      });
    });

  solutions
    .command("delete")
    .description("Delete a solution.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .action(async (solutionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteSolution(solutionId);
        printJson(rt, { ok: true });
      });
    });

  // --- Link / Unlink ---

  solutions
    .command("link")
    .description("Link resources to a solution. Use --agents, --kb, or --sources with JSON array of IDs.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .option("--agents <json>", "Link agents (JSON body).")
    .option("--kb <json>", "Link knowledge bases (JSON body).")
    .option("--sources <json>", "Link sources (JSON body).")
    .action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        if (!opts.agents && !opts.kb && !opts.sources) {
          rt.writeErr("Provide at least one of --agents, --kb, or --sources.\n");
          rt.setExitCode(1);
          return;
        }
        const client = createClient(program.opts<GlobalOptions>());
        const results: Record<string, unknown> = {};
        if (opts.agents) {
          results.agents = await client.linkAgentsToSolution(solutionId, JSON.parse(opts.agents));
        }
        if (opts.kb) {
          results.knowledgeBases = await client.linkKnowledgeBasesToSolution(solutionId, JSON.parse(opts.kb));
        }
        if (opts.sources) {
          results.sources = await client.linkSourceConnectionsToSolution(solutionId, JSON.parse(opts.sources));
        }
        printJson(rt, results);
      });
    });

  solutions
    .command("unlink")
    .description("Unlink resources from a solution. Use --agents, --kb, or --sources with JSON array of IDs.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .option("--agents <json>", "Unlink agents (JSON body).")
    .option("--kb <json>", "Unlink knowledge bases (JSON body).")
    .option("--sources <json>", "Unlink sources (JSON body).")
    .action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        if (!opts.agents && !opts.kb && !opts.sources) {
          rt.writeErr("Provide at least one of --agents, --kb, or --sources.\n");
          rt.setExitCode(1);
          return;
        }
        const client = createClient(program.opts<GlobalOptions>());
        const results: Record<string, unknown> = {};
        if (opts.agents) {
          results.agents = await client.unlinkAgentsFromSolution(solutionId, JSON.parse(opts.agents));
        }
        if (opts.kb) {
          results.knowledgeBases = await client.unlinkKnowledgeBasesFromSolution(solutionId, JSON.parse(opts.kb));
        }
        if (opts.sources) {
          results.sources = await client.unlinkSourceConnectionsFromSolution(solutionId, JSON.parse(opts.sources));
        }
        printJson(rt, results);
      });
    });

  // --- Conversations ---

  const convos = solutions.command("convos").description("Solution conversations.");

  convos
    .command("list")
    .description("List conversations for a solution.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .action(async (solutionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listSolutionConversations(solutionId));
      });
    });

  withJsonInputOptions(convos
    .command("add")
    .description("Add a conversation turn.")
    .argument("<solutionId>", "Solution ID.", parseId), "Turn body")
    .action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.addSolutionConversationTurn(solutionId, body as Parameters<typeof client.addSolutionConversationTurn>[1]));
      });
    });

  withJsonInputOptions(convos
    .command("mark")
    .description("Mark a conversation turn.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .argument("<conversationId>", "Conversation ID.", parseId), "Mark body")
    .action(async (solutionId: string, conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        await client.markSolutionConversationTurn(solutionId, conversationId, body as Parameters<typeof client.markSolutionConversationTurn>[2]);
        printJson(rt, { ok: true });
      });
    });

  // --- AI ---

  const ai = solutions.command("ai").description("Solution AI assistant.");

  withAiInputOptions(
    ai.command("generate")
      .description("Generate a solution AI plan.")
      .argument("<solutionId>", "Solution ID.", parseId)
  ).action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateSolutionAiPlan(solutionId, body as Parameters<typeof client.generateSolutionAiPlan>[1]));
      });
    });

  withAiInputOptions(
    ai.command("kb")
      .description("Generate a KB plan via solution AI.")
      .argument("<solutionId>", "Solution ID.", parseId)
  ).action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateSolutionAiKnowledgeBase(solutionId, body as Parameters<typeof client.generateSolutionAiKnowledgeBase>[1]));
      });
    });

  withAiInputOptions(
    ai.command("source")
      .description("Generate a source plan via solution AI.")
      .argument("<solutionId>", "Solution ID.", parseId)
  ).action(async (solutionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateSolutionAiSource(solutionId, body as Parameters<typeof client.generateSolutionAiSource>[1]));
      });
    });

  withJsonInputOptions(ai.command("accept")
    .description("Accept a solution AI plan.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .argument("<conversationId>", "Conversation ID.", parseId), "Accept body")
    .action(async (solutionId: string, conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.acceptSolutionAiPlan(solutionId, conversationId, body as Parameters<typeof client.acceptSolutionAiPlan>[2]));
      });
    });

  ai.command("decline")
    .description("Decline a solution AI plan.")
    .argument("<solutionId>", "Solution ID.", parseId)
    .argument("<conversationId>", "Conversation ID.", parseId)
    .action(async (solutionId: string, conversationId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.declineSolutionAiPlan(solutionId, conversationId);
        printJson(rt, { ok: true });
      });
    });
}

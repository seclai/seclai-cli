import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  assertPairedDateRange,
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
  withDateRangeOptions,
  withJsonInputOptions,
  withOffsetListOptions,
  withPageListOptions,
} from "../helpers.js";

/** Register `memory` commands: CRUD, stats, utilities, test-compaction, AI assistant. */
export function register(program: Command, rt: CliRuntime): void {
  const memory = program.command("memory").description("Manage memory banks.");

  // --- CRUD ---

  withPageListOptions(memory
    .command("list")
    .description("List memory banks."))
    .option("--sort <field>", "Sort field.")
    .addOption(orderOption())
    .option("--type <type>", "Keep only one bank type: conversation or general.", parseFilter)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listMemoryBanks(pickDefined(opts, "page", "limit", "sort", "order", "type")));
      });
    });

  withJsonInputOptions(memory
    .command("create")
    .description("Create a memory bank."), "Body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createMemoryBank(body as Parameters<typeof client.createMemoryBank>[0]));
      });
    });

  memory
    .command("get")
    .description("Get a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId)
    .action(async (memoryBankId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getMemoryBank(memoryBankId));
      });
    });

  withJsonInputOptions(memory
    .command("update")
    .description("Update a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId), "Update body")
    .action(async (memoryBankId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateMemoryBank(memoryBankId, body as Parameters<typeof client.updateMemoryBank>[1]));
      });
    });

  memory
    .command("delete")
    .description("Delete a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId)
    .action(async (memoryBankId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteMemoryBank(memoryBankId);
        printJson(rt, { ok: true });
      });
    });

  // --- Stats & utilities ---

  withDateRangeOptions(
    memory
      .command("stats")
      .description(
        "Get memory bank statistics. --start-date and --end-date together replace --days; " +
          "either one alone is refused, because the API would ignore it, and so are both with --days, " +
          "because the API would ignore --days.",
      )
      .argument("<memoryBankId>", "Memory bank ID.", parseId),
  ).action(async (memoryBankId: string, opts) => {
    await run(rt, async () => {
      // The API ignores a lone start or end date and falls back to the last
      // `days` days, which would print a summary for a range nobody asked for.
      assertPairedDateRange(opts);
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.getMemoryBankStats(memoryBankId, pickDefined(opts, "days", "startDate", "endDate")),
      );
    });
  });

  memory
    .command("agents")
    .description("List agents using a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId)
    .action(async (memoryBankId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAgentsUsingMemoryBank(memoryBankId));
      });
    });

  memory
    .command("compact")
    .description("Compact a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId)
    .action(async (memoryBankId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.compactMemoryBank(memoryBankId);
        printJson(rt, { ok: true });
      });
    });

  memory
    .command("delete-source")
    .description("Delete a memory bank's source data.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId)
    .action(async (memoryBankId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteMemoryBankSource(memoryBankId);
        printJson(rt, { ok: true });
      });
    });

  memory
    .command("templates")
    .description("List memory bank templates.")
    .action(async () => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listMemoryBankTemplates());
      });
    });

  withJsonInputOptions(memory
    .command("test-compaction")
    .description("Test compaction on a memory bank.")
    .argument("<memoryBankId>", "Memory bank ID.", parseId), "Test config")
    .action(async (memoryBankId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.testMemoryBankCompaction(memoryBankId, body as Parameters<typeof client.testMemoryBankCompaction>[1]));
      });
    });

  withJsonInputOptions(memory
    .command("test-compaction-standalone")
    .description("Test compaction prompt standalone (no memory bank required)."), "Test config")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.testCompactionPromptStandalone(body as Parameters<typeof client.testCompactionPromptStandalone>[0]));
      });
    });

  // --- AI ---

  const ai = memory.command("ai").description("Memory bank AI assistant.");

  withAiInputOptions(
    ai.command("generate")
      .description("Generate memory bank config via AI.")
  ).action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.generateMemoryBankConfig(body as Parameters<typeof client.generateMemoryBankConfig>[0]));
      });
    });

  withOffsetListOptions(
    ai.command("last").description(
      "Get last memory bank AI conversation. --limit is the turns to return (server default 5); " +
        "--offset skips the most recent turns.",
    ),
  ).action(async (opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(rt, await client.getMemoryBankAiLastConversation(pickDefined(opts, "limit", "offset")));
    });
  });

  withJsonInputOptions(ai.command("accept")
    .description("Accept a memory bank AI suggestion.")
    .argument("<conversationId>", "Conversation ID.", parseId), "Accept body")
    .action(async (conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.acceptMemoryBankAiSuggestion(conversationId, body as Parameters<typeof client.acceptMemoryBankAiSuggestion>[1]));
      });
    });
}

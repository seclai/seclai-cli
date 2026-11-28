import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  createClient,
  parseId,
  pickDefined,
  printJson,
  readAiInput,
  readJsonInput,
  run,
  withAiInputOptions,
  withJsonInputOptions,
  withOffsetListOptions,
} from "../helpers.js";

/** Register top-level `ai` commands: feedback, domain assistants (kb/source/solution/memory), accept/decline. */
export function register(program: Command, rt: CliRuntime): void {
  const ai = program.command("ai").description("Top-level AI assistant.");

  withJsonInputOptions(ai.command("feedback")
    .description("Submit AI feedback."), "Feedback body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.submitAiFeedback(body as Parameters<typeof client.submitAiFeedback>[0]));
      });
    });

  withAiInputOptions(
    ai.command("kb")
      .description("AI assistant for knowledge bases.")
  ).action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.aiAssistantKnowledgeBase(body as Parameters<typeof client.aiAssistantKnowledgeBase>[0]));
      });
    });

  withAiInputOptions(
    ai.command("source")
      .description("AI assistant for sources.")
  ).action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.aiAssistantSource(body as Parameters<typeof client.aiAssistantSource>[0]));
      });
    });

  withAiInputOptions(
    ai.command("solution")
      .description("AI assistant for solutions.")
  ).action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.aiAssistantSolution(body as Parameters<typeof client.aiAssistantSolution>[0]));
      });
    });

  withAiInputOptions(
    ai.command("memory")
      .description("AI assistant for memory banks.")
  ).action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readAiInput(rt, opts);
        printJson(rt, await client.aiAssistantMemoryBank(body as Parameters<typeof client.aiAssistantMemoryBank>[0]));
      });
    });

  withOffsetListOptions(
    ai.command("memory-history").description(
      "Get AI assistant memory bank conversation history. --limit is the turns to return (server default 5); " +
        "--offset skips the most recent turns.",
    ),
  ).action(async (opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(rt, await client.getAiAssistantMemoryBankHistory(pickDefined(opts, "limit", "offset")));
    });
  });

  withJsonInputOptions(ai.command("accept")
    .description("Accept an AI assistant plan.")
    .argument("<conversationId>", "Conversation ID.", parseId), "Accept body")
    .action(async (conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.acceptAiAssistantPlan(conversationId, body as Parameters<typeof client.acceptAiAssistantPlan>[1]));
      });
    });

  ai.command("decline")
    .description("Decline an AI assistant plan.")
    .argument("<conversationId>", "Conversation ID.", parseId)
    .action(async (conversationId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.declineAiAssistantPlan(conversationId);
        printJson(rt, { ok: true });
      });
    });

  withJsonInputOptions(ai.command("memory-accept")
    .description("Accept an AI memory bank suggestion.")
    .argument("<conversationId>", "Conversation ID.", parseId), "Accept body")
    .action(async (conversationId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.acceptAiMemoryBankSuggestion(conversationId, body as Parameters<typeof client.acceptAiMemoryBankSuggestion>[1]));
      });
    });
}

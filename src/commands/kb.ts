import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  createClient,
  orderOption,
  parseId,
  pickDefined,
  printJson,
  readJsonInput,
  run,
  withJsonInputOptions,
  withPageListOptions,
} from "../helpers.js";

/** Register `kb` (knowledge base) commands: list, create, get, update, delete, metadata-key-stats. */
export function register(program: Command, rt: CliRuntime): void {
  const kb = program.command("kb").description("Manage knowledge bases.");

  withPageListOptions(kb.command("list")
    .description("List knowledge bases."))
    .option("--sort <field>", "Sort field.")
    .addOption(orderOption())
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listKnowledgeBases(pickDefined(opts, "page", "limit", "sort", "order")));
      });
    });

  withJsonInputOptions(kb.command("create")
    .description("Create a knowledge base."), "Body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createKnowledgeBase(body as Parameters<typeof client.createKnowledgeBase>[0]));
      });
    });

  kb.command("get")
    .description("Get a knowledge base.")
    .argument("<kbId>", "Knowledge base ID.", parseId)
    .action(async (kbId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getKnowledgeBase(kbId));
      });
    });

  withJsonInputOptions(kb.command("update")
    .description("Update a knowledge base.")
    .argument("<kbId>", "Knowledge base ID.", parseId), "Update body")
    .action(async (kbId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateKnowledgeBase(kbId, body as Parameters<typeof client.updateKnowledgeBase>[1]));
      });
    });

  kb.command("delete")
    .description("Delete a knowledge base.")
    .argument("<kbId>", "Knowledge base ID.", parseId)
    .action(async (kbId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteKnowledgeBase(kbId);
        printJson(rt, { ok: true });
      });
    });

  kb.command("metadata-key-stats")
    .description(
      "Show which item-metadata keys a knowledge base's content carries, with item counts and top values " +
        "for all time and the last 30 and 7 days.",
    )
    .argument("<kbId>", "Knowledge base ID.", parseId)
    .action(async (kbId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getKnowledgeBaseMetadataKeyStats(kbId));
      });
    });
}

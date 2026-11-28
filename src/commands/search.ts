import { Command, Option } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  createClient,
  parseFilter,
  parseNumber,
  pickDefined,
  printJson,
  run,
} from "../helpers.js";

/** Register the `search` command for querying across Seclai resources, and `docs search`. */
export function register(program: Command, rt: CliRuntime): void {
  program
    .command("search")
    .description("Search across Seclai resources.")
    .requiredOption("--query <text>", "Search query text.")
    .option("--limit <n>", "Max results.", parseNumber)
    .option(
      "--entity-type <type>",
      "Filter by entity type (e.g. agent, source, knowledge_base, memory_bank).",
      parseFilter,
    )
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        // A blank --entity-type is refused by parseFilter: the API reads
        // `entity_type=` as no filter and returns every entity type.
        printJson(rt, await client.search({ query: opts.query, ...pickDefined(opts, "limit", "entityType") }));
      });
    });

  const docs = program.command("docs").description("Seclai documentation.");

  docs
    .command("search")
    .description("Search the Seclai documentation.")
    .requiredOption("--query <text>", "Search query text.")
    // The SDK types this as a closed union, so an unrecognised mode can only
    // ever be a 422. Fail the parse with the accepted values instead.
    .addOption(new Option("--mode <mode>", "Search mode.").choices(["keyword", "semantic"]))
    .option("--limit <n>", "Max results.", parseNumber)
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.searchDocs({ query: opts.query, ...pickDefined(opts, "mode", "limit") }));
      });
    });
}

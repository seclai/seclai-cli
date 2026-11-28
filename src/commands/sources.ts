import { Command, InvalidArgumentError } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  DOWNLOAD_OUTPUT_HELP,
  assertOutputPath,
  buildUploadOpts,
  createClient,
  orderOption,
  parseFilter,
  parseId,
  pickDefined,
  printJson,
  readJsonInput,
  run,
  withFileUploadOptions,
  withJsonInputOptions,
  withPageListOptions,
  writeDownload,
} from "../helpers.js";

/**
 * Collect a repeatable `--content-version-id`, refusing a blank value: dropping
 * one would turn a filtered listing into a wider one, or into every item.
 */
function collectContentVersionId(value: string, previous: string[] | undefined): string[] {
  const id = value.trim();
  if (id.length === 0) {
    throw new InvalidArgumentError("Expected a content version ID, not an empty value.");
  }
  return [...(previous ?? []), id];
}

/** Register `sources` commands: CRUD, file/text upload, content status, exports, embedding migration. */
export function register(program: Command, rt: CliRuntime): void {
  const sources = program
    .command("sources")
    .alias("source")
    .description("Manage content sources.");

  // --- CRUD ---

  withPageListOptions(sources
    .command("list")
    .description("List sources."))
    .option("--sort <field>", "Sort field.")
    .addOption(orderOption())
    .option("--account-id <id>", "Filter by account ID.")
    .action(async (opts) => {
      await run(rt, async () => {
        const globalOpts = program.opts<GlobalOptions>();
        const client = createClient(globalOpts);
        const o: Parameters<typeof client.listSources>[0] = pickDefined(opts, "page", "limit", "sort", "order");
        const acctId = opts.accountId || globalOpts.accountId;
        if (acctId) o.accountId = acctId;
        printJson(rt, await client.listSources(o));
      });
    });

  withJsonInputOptions(sources
    .command("create")
    .description("Create a source."), "Source body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createSource(body as Parameters<typeof client.createSource>[0]));
      });
    });

  sources
    .command("get")
    .description("Get a source by ID.")
    .argument("<sourceId>", "Source ID.", parseId)
    .action(async (sourceId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getSource(sourceId));
      });
    });

  withJsonInputOptions(sources
    .command("update")
    .description("Update a source.")
    .argument("<sourceId>", "Source ID.", parseId), "Update body")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateSource(sourceId, body as Parameters<typeof client.updateSource>[1]));
      });
    });

  sources
    .command("delete")
    .description("Delete a source.")
    .argument("<sourceId>", "Source ID.", parseId)
    .action(async (sourceId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteSource(sourceId);
        printJson(rt, { ok: true });
      });
    });

  // --- Upload ---

  const uploadCmd = sources.command("upload").description("Upload a file to a source.");
  withFileUploadOptions(uploadCmd)
    .argument("<sourceId>", "Source ID.", parseId)
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const uploadOpts = await buildUploadOpts(rt, opts);
        printJson(rt, await client.uploadFileToSource(sourceId, uploadOpts));
      });
    });

  withJsonInputOptions(sources
    .command("upload-text")
    .description("Upload inline text to a source.")
    .argument("<sourceId>", "Source ID.", parseId), "Inline text body")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.uploadInlineTextToSource(sourceId, body as Parameters<typeof client.uploadInlineTextToSource>[1]));
      });
    });

  // --- Content indexing status ---

  const contents = sources
    .command("contents")
    .description("Indexing status of a source's content items.");

  withPageListOptions(contents
    .command("list")
    .description("List a source's content items and their indexing status.")
    .argument("<sourceId>", "Source ID.", parseId), "Page size (1-100, default 20).")
    .option("--sort <field>", "Sort field: created_at, title or status.")
    .addOption(orderOption())
    .option(
      "--status <status>",
      "Only items in one status: pending, fetching, transcribing, scanning, indexing, completed or failed.",
      parseFilter,
    )
    .option(
      "--content-version-id <id>",
      "Only this item, by the content_version_id an upload returned. Repeat to poll a batch; " +
        "keep one request to about 100 ids, because they travel in the URL and one over 8,192 bytes is rejected with a 414.",
      collectContentVersionId,
    )
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const o: Parameters<typeof client.listSourceContents>[1] = pickDefined(opts, "page", "limit", "sort", "order", "status");
        if (opts.contentVersionId !== undefined) o.contentVersionIds = opts.contentVersionId;
        printJson(rt, await client.listSourceContents(sourceId, o));
      });
    });

  contents
    .command("status")
    .description("Get one content item's indexing status.")
    .argument("<sourceId>", "Source ID.", parseId)
    .argument("<contentVersionId>", "The content_version_id an upload returned.", parseId)
    .action(async (sourceId: string, contentVersionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getSourceContentStatus(sourceId, contentVersionId));
      });
    });

  // --- Exports ---

  const exports_ = sources.command("exports").description("Manage source exports.");

  withPageListOptions(exports_
    .command("list")
    .description("List exports for a source.")
    .argument("<sourceId>", "Source ID.", parseId))
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listSourceExports(sourceId, pickDefined(opts, "page", "limit")));
      });
    });

  withJsonInputOptions(exports_
    .command("create")
    .description("Create an export.")
    .argument("<sourceId>", "Source ID.", parseId), "Export body")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createSourceExport(sourceId, body as Parameters<typeof client.createSourceExport>[1]));
      });
    });

  exports_
    .command("get")
    .description("Get an export.")
    .argument("<sourceId>", "Source ID.", parseId)
    .argument("<exportId>", "Export ID.", parseId)
    .action(async (sourceId: string, exportId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getSourceExport(sourceId, exportId));
      });
    });

  exports_
    .command("cancel")
    .description("Cancel an export.")
    .argument("<sourceId>", "Source ID.", parseId)
    .argument("<exportId>", "Export ID.", parseId)
    .action(async (sourceId: string, exportId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.cancelSourceExport(sourceId, exportId));
      });
    });

  exports_
    .command("delete")
    .description("Delete an export.")
    .argument("<sourceId>", "Source ID.", parseId)
    .argument("<exportId>", "Export ID.", parseId)
    .action(async (sourceId: string, exportId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteSourceExport(sourceId, exportId);
        printJson(rt, { ok: true });
      });
    });

  exports_
    .command("download")
    .description("Download an export file, byte for byte.")
    .argument("<sourceId>", "Source ID.", parseId)
    .argument("<exportId>", "Export ID.", parseId)
    .option("--output <path>", DOWNLOAD_OUTPUT_HELP)
    .action(async (sourceId: string, exportId: string, opts) => {
      await run(rt, async () => {
        assertOutputPath(opts.output);
        const client = createClient(program.opts<GlobalOptions>());
        // Raw bytes, not `res.text()`: decoding as UTF-8 replaced every invalid
        // sequence, which corrupted parquet and zip exports.
        await writeDownload(rt, await client.downloadSourceExport(sourceId, exportId), opts.output);
      });
    });

  withJsonInputOptions(exports_
    .command("estimate")
    .description("Estimate an export.")
    .argument("<sourceId>", "Source ID.", parseId), "Estimate body")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.estimateSourceExport(sourceId, body as Parameters<typeof client.estimateSourceExport>[1]));
      });
    });

  // --- Email ---

  withPageListOptions(sources
    .command("email-rejections")
    .description(
      "List mail an email source refused, newest first: sender and reason, never subject or body. " +
        "To accept an authenticated sender, add it to the source's email_allowed_senders. " +
        "Requires an account owner or administrator.",
    )
    .argument("<sourceId>", "Email source ID.", parseId), "Page size (1-100).")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listEmailSourceRejections(sourceId, pickDefined(opts, "page", "limit")));
      });
    });

  // --- Embedding Migration ---

  const migration = sources.command("migration").description("Source embedding migrations.");

  migration
    .command("get")
    .description("Get migration status.")
    .argument("<sourceId>", "Source ID.", parseId)
    .action(async (sourceId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getSourceEmbeddingMigration(sourceId));
      });
    });

  withJsonInputOptions(migration
    .command("start")
    .description("Start an embedding migration.")
    .argument("<sourceId>", "Source ID.", parseId), "Migration config")
    .action(async (sourceId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.startSourceEmbeddingMigration(sourceId, body as Parameters<typeof client.startSourceEmbeddingMigration>[1]));
      });
    });

  migration
    .command("cancel")
    .description("Cancel an embedding migration.")
    .argument("<sourceId>", "Source ID.", parseId)
    .action(async (sourceId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.cancelSourceEmbeddingMigration(sourceId));
      });
    });
}

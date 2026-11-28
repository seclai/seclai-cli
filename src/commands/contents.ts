import { Command } from "commander";
import type { CliRuntime, GlobalOptions } from "../helpers.js";
import {
  DOWNLOAD_OUTPUT_HELP,
  assertOutputPath,
  buildUploadOpts,
  createClient,
  parseId,
  parseNumber,
  pickDefined,
  printJson,
  readJsonInput,
  run,
  withFileUploadOptions,
  withJsonInputOptions,
  withPageListOptions,
  writeDownload,
} from "../helpers.js";

/** Register `contents` commands: get, delete, upload/replace, replace-text, embeddings, attachments. */
export function register(program: Command, rt: CliRuntime): void {
  const contents = program
    .command("contents")
    .description("Manage indexed content and embeddings.");

  contents
    .command("get")
    .description("Get content version details.")
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .option("--start <n>", "Text start offset (0-based).", parseNumber)
    .option("--end <n>", "Text end offset (exclusive).", parseNumber)
    .action(async (contentVersionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getContentDetail(contentVersionId, pickDefined(opts, "start", "end")));
      });
    });

  contents
    .command("delete")
    .description("Delete a content version.")
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .action(async (contentVersionId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteContent(contentVersionId);
        printJson(rt, { ok: true });
      });
    });

  const uploadCmd = contents.command("upload").alias("replace").description("Upload/replace content file.");
  withFileUploadOptions(uploadCmd)
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .action(async (contentVersionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const uploadOpts = await buildUploadOpts(rt, opts);
        printJson(rt, await client.uploadFileToContent(contentVersionId, uploadOpts));
      });
    });

  withJsonInputOptions(contents
    .command("replace-text")
    .description("Replace content with inline text.")
    .argument("<contentVersionId>", "Content version ID.", parseId), "Inline text body")
    .action(async (contentVersionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.replaceContentWithInlineText(contentVersionId, body as Parameters<typeof client.replaceContentWithInlineText>[1]));
      });
    });

  withPageListOptions(contents
    .command("embeddings")
    .description("List embeddings for a content version.")
    .argument("<contentVersionId>", "Content version ID.", parseId))
    .action(async (contentVersionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listContentEmbeddings(contentVersionId, pickDefined(opts, "page", "limit")));
      });
    });

  // --- Attachments ---

  const attachments = contents
    .command("attachments")
    .description("Files attached to a content item: email attachments, feed enclosures, page media, document images.");

  withPageListOptions(attachments
    .command("list")
    .description("List a content item's attachments with their indexing status.")
    .argument("<contentVersionId>", "Content version ID.", parseId))
    .action(async (contentVersionId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.listContentAttachments(contentVersionId, pickDefined(opts, "page", "limit")));
      });
    });

  attachments
    .command("get")
    .description("Get one attachment: its status, metadata, and the text it is indexed by.")
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .argument("<attachmentId>", "Attachment ID, from 'contents attachments list'.", parseId)
    .option("--start <n>", "Text start offset (0-based, server default 0).", parseNumber)
    .option("--end <n>", "Text end offset (exclusive, server default 5000; 0 returns no text).", parseNumber)
    .action(async (contentVersionId: string, attachmentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getContentAttachment(contentVersionId, attachmentId, pickDefined(opts, "start", "end")));
      });
    });

  withPageListOptions(attachments
    .command("embeddings")
    .description("List the embeddings an attachment is indexed by.")
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .argument("<attachmentId>", "Attachment ID.", parseId), "Page size (1-100).")
    .action(async (contentVersionId: string, attachmentId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          await client.listContentAttachmentEmbeddings(contentVersionId, attachmentId, pickDefined(opts, "page", "limit")),
        );
      });
    });

  attachments
    .command("download")
    .description(
      "Download an attachment's bytes. The API answers 403 for a file withheld by governance " +
        "or still being indexed; the attachment's file_withheld field says which.",
    )
    .argument("<contentVersionId>", "Content version ID.", parseId)
    .argument("<attachmentId>", "Attachment ID.", parseId)
    .option("--output <path>", DOWNLOAD_OUTPUT_HELP)
    .action(async (contentVersionId: string, attachmentId: string, opts) => {
      await run(rt, async () => {
        assertOutputPath(opts.output);
        const client = createClient(program.opts<GlobalOptions>());
        const res = await client.downloadContentAttachment(contentVersionId, attachmentId);
        await writeDownload(rt, res, opts.output);
      });
    });
}

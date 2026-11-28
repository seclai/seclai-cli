import { Command, InvalidArgumentError, Option } from "commander";
import { lstat, open, readFile, rename, rm, stat, type FileHandle } from "node:fs/promises";
import { createWriteStream, readFileSync } from "node:fs";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import process from "node:process";

import {
  Seclai,
  SeclaiAPIStatusError,
  SeclaiAPIValidationError,
  SeclaiConfigurationError,
  SeclaiStreamingError,
} from "@seclai/sdk";

/**
 * Global CLI options parsed from top-level flags (--api-key, --compact,
 * --profile, --account-id, --config-dir, --api-version).
 *
 * The `?: T | undefined` spelling is deliberate. This repo sets
 * `exactOptionalPropertyTypes`, which distinguishes an absent property from one
 * present with the value `undefined` — a distinction that is meaningful for
 * data we construct, and meaningless for a bag of CLI flags. Commander hands
 * these over with unset flags either missing or `undefined` depending on how
 * the option was declared, and every consumer here tests `!== undefined`, so
 * both spellings already behave identically. Widening the input types says so,
 * and lets callers spread a partial without a confusing assignability error.
 *
 * Values we build and hand onwards keep the strict `?: T` form, so the compiler
 * flag still does its job where the distinction carries meaning.
 */
export type GlobalOptions = {
  apiKey?: string | undefined;
  compact?: boolean | undefined;
  profile?: string | undefined;
  accountId?: string | undefined;
  configDir?: string | undefined;
  apiVersion?: string | undefined;
  allowUnknownApiVersion?: boolean | undefined;
};

/** Runtime abstraction that decouples the CLI from Node globals, enabling testability. */
export type CliRuntime = {
  stdin: NodeJS.ReadableStream;
  writeOut: (text: string) => void;
  /**
   * Write raw bytes to stdout (e.g. binary downloads). Routed through the runtime for testability.
   * A download awaits the returned promise before reading the next chunk, so a slow reader
   * holds the transfer back instead of the CLI buffering the file in memory.
   */
  writeOutBytes: (bytes: Uint8Array) => void | Promise<void>;
  writeErr: (text: string) => void;
  setExitCode: (code: number) => void;
  compact?: boolean;
};

/** Create a {@link CliRuntime} wired to process stdin/stdout/stderr. */
export function defaultRuntime(): CliRuntime {
  return {
    stdin: process.stdin,
    writeOut: (text) => {
      process.stdout.write(text);
    },
    writeOutBytes: async (bytes) => {
      // Wait for the pipe to drain rather than queue the whole file in memory.
      // `once` rejects if stdout errors first, e.g. EPIPE from `| head`.
      if (!process.stdout.write(bytes)) await once(process.stdout, "drain");
    },
    writeErr: (text) => {
      process.stderr.write(text);
    },
    setExitCode: (code) => {
      process.exitCode = code;
    },
  };
}

/** Read all of stdin as a UTF-8 string. */
export async function readStdinText(rt: CliRuntime): Promise<string> {
  return await new Promise((resolve, reject) => {
    let data = "";
    rt.stdin.setEncoding("utf8");
    rt.stdin.on("data", (chunk: string) => (data += chunk));
    rt.stdin.on("end", () => resolve(data));
    rt.stdin.on("error", reject);
  });
}

/**
 * Resolve JSON input from `--json` or `--json-file` options.
 * Pass `"-"` as the value to read from stdin.
 * @throws If neither option is provided, or both are.
 */
export async function readJsonInput(
  rt: CliRuntime,
  opts: { json?: string | undefined; jsonFile?: string | undefined }
): Promise<unknown> {
  if (opts.json !== undefined && opts.jsonFile !== undefined) {
    throw new Error("Provide only one of --json or --json-file");
  }

  if (opts.jsonFile !== undefined) {
    const text =
      opts.jsonFile === "-" ? await readStdinText(rt) : await readFile(opts.jsonFile, "utf8");
    return JSON.parse(text);
  }

  if (opts.json !== undefined) {
    const text = opts.json === "-" ? await readStdinText(rt) : opts.json;
    return JSON.parse(text);
  }

  throw new Error("Missing JSON input. Provide --json or --json-file.");
}

/**
 * Like {@link readJsonInput} but validates the result is a plain object.
 * @throws If the parsed value is not a JSON object.
 */
export async function readJsonObjectInput(
  rt: CliRuntime,
  opts: { json?: string | undefined; jsonFile?: string | undefined }
): Promise<Record<string, unknown>> {
  const value = await readJsonInput(rt, opts);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Expected a JSON object.");
  }
  return value as Record<string, unknown>;
}

/** Read the CLI version from the nearest package.json. Returns `"0.0.0"` on failure. */
export function getCliVersion(): string {
  try {
    const packageJsonPath = new URL("../package.json", import.meta.url);
    const raw = readFileSync(packageJsonPath, "utf8");
    const parsed = JSON.parse(raw) as { version?: unknown };
    return typeof parsed.version === "string" ? parsed.version : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

/** Create a {@link Seclai} SDK client from global CLI options and environment variables. */
export function createClient(opts: GlobalOptions): Seclai {
  const seclaiOpts: {
    apiKey?: string;
    baseUrl?: string;
    profile?: string;
    configDir?: string;
    accountId?: string;
    apiVersion?: string;
    allowUnknownApiVersion?: boolean;
  } = {};

  // Rejected here rather than in a Commander hook, because this is where an
  // identity is actually resolved: a hook fired for every command, including
  // `completion`, `skills install` and `mcp show`, which never build a client.
  //
  // A shell expanding an unset variable hands us `""`, not an absent flag, and
  // the SDK's credential chain tests truthiness — so each of these silently
  // resolves to something else, and none has a legitimate empty meaning:
  //
  //   --api-key      falls back to SECLAI_API_KEY, then SSO — a different identity
  //   --config-dir   falls back to ~/.seclai — another account's cached tokens
  //   --account-id   drops the X-Account-Id header — targets the default org
  //   --profile      misses its config section — built-in SSO defaults
  const identityFlags: ReadonlyArray<[keyof GlobalOptions, string, string]> = [
    ["apiKey", "--api-key", "Pass a key, or omit the flag to use SECLAI_API_KEY or SSO."],
    ["profile", "--profile", "Pass a profile name, or omit the flag to use the default profile."],
    ["accountId", "--account-id", "Pass an account ID, or omit the flag to use the default org."],
    ["configDir", "--config-dir", "Pass a directory, or omit the flag to use ~/.seclai."],
  ];
  for (const [key, flag, hint] of identityFlags) {
    const value = opts[key];
    if (typeof value === "string" && value.trim().length === 0) {
      throw new Error(`${flag} was given an empty value. ${hint}`);
    }
  }

  if (opts.apiKey !== undefined) seclaiOpts.apiKey = opts.apiKey;
  if (opts.profile !== undefined) seclaiOpts.profile = opts.profile;
  if (opts.configDir !== undefined) seclaiOpts.configDir = opts.configDir;
  if (opts.accountId !== undefined) seclaiOpts.accountId = opts.accountId;

  // Omitted by default, so upgrading the CLI never changes a response shape;
  // passing --api-version opts into the dated changes released up to that date.
  //
  // An empty --api-version is rejected before we get here, by the global
  // empty-value guard in cli.ts: the SDK tests the option for truthiness, so ""
  // would send no header and skip the unknown-version guard. An empty
  // SECLAI_API_VERSION is treated as unset, which is the ordinary convention
  // for an environment variable.
  // An explicitly empty --api-version means "no version", not "fall back to the
  // environment": cli.ts has already warned that the flag is being ignored, and
  // quietly adopting SECLAI_API_VERSION would make that warning false. Note
  // `??` alone is not enough — it only falls through on null/undefined — so the
  // empty case is handled before it.
  const envVersion = process.env.SECLAI_API_VERSION;
  const blank = (v: string | undefined) => v === undefined || v.trim().length === 0;
  const version = blank(opts.apiVersion)
    ? opts.apiVersion !== undefined
      ? undefined // explicitly blank: no version at all, not the environment's
      : blank(envVersion)
        ? undefined
        : envVersion
    : opts.apiVersion;
  if (version !== undefined) seclaiOpts.apiVersion = version;
  if (opts.allowUnknownApiVersion) seclaiOpts.allowUnknownApiVersion = true;

  const envUrl = process.env.SECLAI_API_URL;
  seclaiOpts.baseUrl = envUrl && envUrl.length > 0 ? envUrl : "https://api.seclai.com";

  return new Seclai(seclaiOpts);
}

/** Serialize `value` as JSON to stdout. Respects `rt.compact` for indentation. */
export function printJson(rt: CliRuntime, value: unknown): void {
  const indent = rt.compact ? undefined : 2;
  rt.writeOut(`${JSON.stringify(value, null, indent)}\n`);
}

/**
 * Warn on stderr about input that is accepted today and will stop being
 * accepted later.
 *
 * Rejecting bad input outright is the better end state, but doing it in a
 * single release breaks whatever was quietly relying on the old handling. These
 * warnings are the deprecation period: the command still behaves exactly as it
 * did, and the operator gets told what will change. stdout stays clean, so
 * anything piping into `jq` is unaffected.
 */
export function warnDeprecated(
  rt: CliRuntime,
  message: string,
  fate: "rejected" | "removed" | "kept" = "rejected",
): void {
  // The consequence is a parameter because it genuinely differs. `--severity`
  // will be *removed*; an empty global value will be *rejected*; and
  // `agents runs delete` is a permanent alias that is going nowhere — telling
  // its users to migrate against a deadline nobody set would be a lie, and one
  // the tests would then pin in place.
  const suffix =
    fate === "kept"
      ? ""
      : fate === "removed"
        ? " This will be removed in a future release."
        : " This will be rejected in a future release.";
  rt.writeErr(`warning: ${message}${suffix}\n`);
}

/** Print a human-readable error to stderr. Shows extra detail for SDK error types. */
export function printError(rt: CliRuntime, err: unknown): void {
  if (err instanceof SeclaiAPIValidationError) {
    rt.writeErr(`${err.name}: ${err.message}\n`);
    rt.writeErr(`status: ${err.statusCode}\n`);
    rt.writeErr(`url: ${err.url}\n`);
    if (err.responseText) rt.writeErr(`response: ${err.responseText}\n`);
    if (err.validationError) printJson(rt, { validationError: err.validationError });
    return;
  }

  if (err instanceof SeclaiAPIStatusError) {
    rt.writeErr(`${err.name}: ${err.message}\n`);
    rt.writeErr(`status: ${err.statusCode}\n`);
    rt.writeErr(`url: ${err.url}\n`);
    if (err.responseText) rt.writeErr(`response: ${err.responseText}\n`);
    // A 416 from a ranged download carries the file's size here (bytes */<size>).
    const contentRange = err.headers?.get("content-range");
    if (contentRange) rt.writeErr(`content-range: ${contentRange}\n`);
    return;
  }

  if (err instanceof SeclaiConfigurationError) {
    rt.writeErr(`${err.name}: ${err.message}\n`);
    // The hint has to match the failure. This error covers missing
    // credentials, an unknown API version and an invalid byte range, and the
    // version case used to be answered with "set your API key" — advice for a
    // problem the caller does not have. The SDK also names its own options
    // (`allowUnknownApiVersion`, `rangeStart`), which are not something you
    // can type at a terminal, so the hints name the flags.
    if (/api version/i.test(err.message)) {
      rt.writeErr(`hint: Pass --allow-unknown-api-version to send it anyway.\n`);
    } else if (/byte range/i.test(err.message)) {
      rt.writeErr(
        `hint: --range-end needs --range-start and must not be less than it; --range-suffix goes alone and must be at least 1; ` +
          `no value may exceed ${Number.MAX_SAFE_INTEGER}.\n`,
      );
    } else {
      rt.writeErr(`hint: Set the SECLAI_API_KEY environment variable or pass --api-key.\n`);
    }
    return;
  }

  if (err instanceof SeclaiStreamingError) {
    // `--stream` and `--poll` give up with the latest snapshot of the run, whose
    // `output` may already hold the answer. It goes to stderr, after the error
    // line, so stdout stays empty for a script that reads it.
    rt.writeErr(`${err.name}: ${err.message}\n`);
    if (err.run !== undefined) {
      rt.writeErr(`${JSON.stringify(err.run, null, rt.compact ? undefined : 2)}\n`);
    }
    return;
  }

  if (err instanceof Error) {
    rt.writeErr(`${err.name}: ${err.message}\n`);
    return;
  }

  rt.writeErr(String(err));
  rt.writeErr("\n");
}

/** Execute `main`, catching errors and routing them to {@link printError}. */
export async function run(rt: CliRuntime, main: () => Promise<void>): Promise<void> {
  try {
    await main();
  } catch (err) {
    printError(rt, err);
    rt.setExitCode(1);
  }
}

/**
 * Argument parser for an option that takes a number, failing the parse instead
 * of forwarding garbage. A bare `Number(v)` turns `--limit abc` into `NaN` and
 * `--limit ""` into `0`, and the SDK stringifies whatever it is handed — so the
 * request left as `?limit=NaN` and came back a server 422 naming nothing.
 *
 * Commander wraps an {@link InvalidArgumentError} with the offending flag and
 * value, so the message here only has to say what was expected.
 */
export function parseNumber(value: string): number {
  // Matched against the literal text rather than `Number()`'s result, because
  // `Number` is far more permissive than these parameters are: it reads hex
  // (`0x10` -> 16), exponents (`1e3` -> 1000), fractions and negatives, and
  // `Number.isInteger` waves the first two through. Every consumer here is a
  // page, limit or offset, all of which the API constrains to non-negative
  // integers — and `--limit 0x10` quietly returning 16 rows is worse than the
  // NaN this function replaced, because it looks like it worked.
  if (!/^\d+$/.test(value.trim())) {
    throw new InvalidArgumentError("Expected a non-negative whole number.");
  }
  return Number(value.trim());
}

/**
 * The `--limit` declaration shared by the pagination helpers, and by the
 * commands that take a limit without a page or offset.
 */
export function withLimitOption(cmd: Command, description = "Page size."): Command {
  return cmd.option("--limit <n>", description, parseNumber);
}

/**
 * Add limit/offset options, for the endpoints that paginate by offset rather
 * than by page number.
 */
export function withOffsetListOptions(cmd: Command): Command {
  return withLimitOption(cmd).option("--offset <n>", "Number of items to skip.", parseNumber);
}

/** The `--order` option of the sortable listings, refusing anything but `asc` or `desc`. */
export function orderOption(): Option {
  return new Option("--order <asc|desc>", "Sort direction.").choices(["asc", "desc"]);
}

/** Add `--page` and `--limit`, for the endpoints that paginate by page number. */
export function withPageListOptions(cmd: Command, limitDescription = "Page size."): Command {
  return withLimitOption(cmd.option("--page <n>", "Page number.", parseNumber), limitDescription);
}

/**
 * Copy the named keys of `opts` whose value is not `undefined`, for passing CLI
 * options on to an SDK call. A flag that was not given is left out rather than
 * sent as `undefined`, which `exactOptionalPropertyTypes` rejects.
 */
export function pickDefined<T extends object, K extends keyof T>(
  opts: T,
  ...keys: K[]
): { [P in K]?: Exclude<T[P], undefined> } {
  const o: { [P in K]?: Exclude<T[P], undefined> } = {};
  for (const key of keys) {
    const value = opts[key];
    if (value !== undefined) o[key] = value as Exclude<T[K], undefined>;
  }
  return o;
}

/**
 * Normalise a version-gated list response to `{data, ...}`.
 *
 * Several endpoints rename their top-level array once the caller opts into
 * `--api-version 2026-07-27`: `configs` and `alerts` both become `data`, and a
 * bare array becomes `{data, pagination}`. A script reading `.configs[]` gets
 * `null` and exit 0 the day someone opts in — the silent-wrong-answer class
 * this release exists to close.
 *
 * This is what `--paged` prints. The default output is left exactly as the API
 * sent it, so opting in is still the only thing that changes a shape.
 */
export function toPagedEnvelope(res: unknown, ...legacyKeys: string[]): unknown {
  if (Array.isArray(res)) return { data: res };
  if (res === null || typeof res !== "object") return res;

  const obj = res as Record<string, unknown>;
  if (Array.isArray(obj.data)) return obj;

  for (const key of legacyKeys) {
    if (Array.isArray(obj[key])) {
      const { [key]: rows, ...rest } = obj;
      return { data: rows, ...rest };
    }
  }
  return res;
}

/**
 * Add `--json` / `--json-file`, read by {@link readJsonInput}. `what` names the
 * body in the help ("Search body" gives "Search body JSON."); both options take
 * `-` for stdin.
 */
export function withJsonInputOptions(cmd: Command, what?: string): Command {
  return cmd
    .option("--json <json>", `${what ? `${what} JSON` : "Inline JSON body"}. Use '-' to read from stdin.`)
    .option("--json-file <path>", `${what ? `${what} JSON file` : "Path to JSON file"}. Use '-' to read from stdin.`);
}

/** Help for the --file-name option of every upload command. */
export const FILE_NAME_HELP =
  "Filename sent to the API. Defaults to the name of --file. " +
  "The file is typed by its extension, so keep the extension when you rename it.";
/** Help for the --mime-type option of every upload command. */
export const MIME_TYPE_HELP =
  "MIME type sent to the API. Without it, the type comes from the file name's extension.";

/** Add file upload options */
export function withFileUploadOptions(cmd: Command): Command {
  return cmd
    .requiredOption("--file <path>", "Path to a local file to upload.")
    .option("--title <title>", "Optional title.")
    .option("--metadata <json>", "Metadata JSON object. Use '-' for stdin.")
    .option("--metadata-file <path>", "Path to metadata JSON file. Use '-' for stdin.")
    .option("--file-name <name>", FILE_NAME_HELP, parseFilter)
    .option("--mime-type <type>", MIME_TYPE_HELP, parseFilter);
}

/** Build upload opts from CLI flags */
export async function buildUploadOpts(
  rt: CliRuntime,
  opts: {
    file: string;
    title?: string | undefined;
    metadata?: string | undefined;
    metadataFile?: string | undefined;
    fileName?: string | undefined;
    mimeType?: string | undefined;
  }
  // The returned object is ours to construct, so it keeps the strict form.
): Promise<{
  file: Uint8Array;
  title?: string;
  metadata?: Record<string, unknown>;
  fileName?: string;
  mimeType?: string;
}> {
  // Blank values are refused, and values trimmed, by parseFilter on the option.
  // Blob silently drops a type with any character outside printable ASCII: the
  // part goes up as application/octet-stream, and the server, as it does for any
  // type it doesn't support, falls back to the file name's extension. The type
  // the user asked for would be lost without an error, so it is refused here.
  if (opts.mimeType !== undefined && !/^[\x20-\x7e]+$/.test(opts.mimeType)) {
    throw new Error(
      `--mime-type ${JSON.stringify(opts.mimeType)} has a character a MIME type can't hold. ` +
        "Use printable ASCII only, such as image/png.",
    );
  }
  const bytes = new Uint8Array(await readFile(opts.file));
  const result: {
    file: Uint8Array;
    title?: string;
    metadata?: Record<string, unknown>;
    fileName?: string;
    mimeType?: string;
  } = { file: bytes };
  if (opts.title !== undefined) result.title = opts.title;
  if (opts.metadata !== undefined || opts.metadataFile !== undefined) {
    const jsonArg = opts.metadata !== undefined ? { json: opts.metadata } : {};
    const jsonFileArg = opts.metadataFile !== undefined ? { jsonFile: opts.metadataFile } : {};
    result.metadata = await readJsonObjectInput(rt, { ...jsonArg, ...jsonFileArg });
  }
  // Without a name the SDK sends the file as "upload", and the server, which types
  // a file by its name's extension, can't tell what it is.
  result.fileName = opts.fileName ?? basename(opts.file);
  if (opts.mimeType !== undefined) result.mimeType = opts.mimeType;
  return result;
}

/** Signature for a command module's `register` function. */
export type RegisterFn = (program: Command, rt: CliRuntime) => void;

/** Add --user-input / --json / --json-file options for AI assistant commands */
export function withAiInputOptions(cmd: Command): Command {
  return cmd
    .option("--user-input <text>", "User input text (shorthand for --json '{\"user_input\":\"...\"}')")
    .option("--json <json>", "Full request body JSON. Use '-' to read from stdin.")
    .option("--json-file <path>", "Request body JSON file. Use '-' to read from stdin.");
}

/** Read AI assistant input: --user-input takes precedence, falls back to --json/--json-file */
export async function readAiInput(
  rt: CliRuntime,
  opts: { userInput?: string | undefined; json?: string | undefined; jsonFile?: string | undefined }
): Promise<unknown> {
  if (opts.userInput !== undefined) {
    return { user_input: opts.userInput };
  }
  const jsonArg = opts.json !== undefined ? { json: opts.json } : {};
  const jsonFileArg = opts.jsonFile !== undefined ? { jsonFile: opts.jsonFile } : {};
  return readJsonInput(rt, { ...jsonArg, ...jsonFileArg });
}

/** Help for the --output option of every download command. */
export const DOWNLOAD_OUTPUT_HELP =
  "Write the bytes to this file and print {saved, bytes}. A new or regular file is written beside it under a temporary name " +
  "and renamed into place once complete, so a transfer that fails leaves it as it was, unless the directory won't take " +
  "a new file. A symbolic link, or a target that is not a regular file, is written through directly. " +
  "If omitted, the raw bytes are written to stdout.";

/**
 * Refuse an empty `--output` before anything is downloaded. A shell expanding an
 * unset variable hands us `""`, and treating that as "no --output" would pour
 * the file onto a terminal or into a pipe that expected the JSON summary.
 */
export function assertOutputPath(output: string | undefined): void {
  if (output === "") {
    throw new Error("--output was given an empty value. Pass a path, or omit the flag to write to stdout.");
  }
}

/**
 * Write a download response, the same way for every download command.
 *
 * - Without `output`, the body's exact bytes go to stdout as they arrive, and
 *   nothing else is printed. A transfer that fails partway has already written
 *   what it received; the error goes to stderr and the exit code is 1.
 * - With `output`, the body streams to a temporary file beside it, which is
 *   renamed over `output` once the transfer completes, and `{saved, bytes}` is
 *   printed, followed by the fields of `summary` when given. A transfer that
 *   fails removes the temporary file, so `output` is either the whole file or
 *   untouched. A target that is a symbolic link or not a regular file, or
 *   whose directory won't take the temporary file, is written directly
 *   through its path instead, and a failed transfer can leave it partial.
 *
 * Neither path holds the file in memory.
 */
export async function writeDownload(
  rt: CliRuntime,
  res: Response,
  output?: string,
  summary?: Record<string, unknown>,
): Promise<void> {
  if (output === undefined) {
    if (!res.body) {
      // A null body (a 204, or a fetch that doesn't stream) holds what it holds.
      await rt.writeOutBytes(new Uint8Array(await res.arrayBuffer()));
      return;
    }
    const reader = res.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        await rt.writeOutBytes(value);
      }
    } catch (err) {
      // A failed write (EPIPE) must stop the transfer, not leave it running.
      await reader.cancel().catch(() => undefined);
      throw err;
    }
    return;
  }

  // Only a missing target or a regular file takes the temporary file. A
  // symbolic link (to anything: /dev/stdout is one) or any other non-regular
  // target (/dev/null, a FIFO) is written through the path, since renaming
  // over it would replace the link, device or pipe with a file. So is a target
  // whose directory won't take a temporary file. Both are how the commands
  // wrote every target through 1.9.1. lstat, not stat, so a link is seen.
  const existing = await lstat(output).catch(() => undefined);
  const handle =
    existing === undefined || existing.isFile()
      ? await openTemp(output).catch(() => undefined)
      : undefined;
  if (handle === undefined) {
    await writeBody(res, createWriteStream(output));
  } else {
    try {
      await writeBody(res, handle.file.createWriteStream());
      await rename(handle.path, output);
    } catch (err) {
      await handle.file.close().catch(() => undefined);
      await rm(handle.path, { force: true });
      throw err;
    }
  }
  const { size } = await stat(output);
  printJson(rt, { saved: output, bytes: size, ...summary });
}

/** Create a temporary file beside `output`, in the same directory so the rename is atomic. */
async function openTemp(output: string): Promise<{ path: string; file: FileHandle }> {
  const path = join(dirname(output), `.${basename(output)}.${randomBytes(6).toString("hex")}.part`);
  return { path, file: await open(path, "wx") };
}

/** Stream a response body into `dest`, which is closed when the body ends or fails. */
async function writeBody(res: Response, dest: NodeJS.WritableStream): Promise<void> {
  const body = res.body
    ? Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0])
    : Readable.from([new Uint8Array(await res.arrayBuffer())]);
  await pipeline(body, dest);
}

/**
 * Argument parser for a filter that takes an ID or a word. Refuses a blank
 * value: a shell expanding an unset variable hands us `""`, and dropping it
 * would turn a filtered listing into an unfiltered one that looks filtered.
 */
export function parseFilter(value: string): string {
  const v = value.trim();
  if (v.length === 0) {
    throw new InvalidArgumentError("Expected a value, not an empty string.");
  }
  return v;
}

/**
 * Argument parser for every positional `<…Id>`. Refuses a blank value: a shell
 * expanding an unset variable hands us `""`, and `agents get ""` would request
 * `GET /agents/`, which the API answers with the whole list and status 200.
 */
export function parseId(value: string): string {
  const v = value.trim();
  if (v.length === 0) {
    throw new InvalidArgumentError("Expected an ID, not an empty string.");
  }
  return v;
}

/** Argument parser for a calendar date, `YYYY-MM-DD`. */
export function parseDate(value: string): string {
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    throw new InvalidArgumentError("Expected a date as YYYY-MM-DD.");
  }
  return v;
}

/**
 * Add `--days`, `--start-date` and `--end-date`. Each endpoint combines them
 * its own way, so the command's description says how.
 */
export function withDateRangeOptions(cmd: Command): Command {
  return cmd
    .option("--days <n>", "Days back from today (server default 30).", parseNumber)
    .option("--start-date <date>", "First day, YYYY-MM-DD.", parseDate)
    .option("--end-date <date>", "Last day, YYYY-MM-DD.", parseDate);
}

/**
 * Refuse the date-range combinations an endpoint ignores when it reads the two
 * dates only together, and in place of `--days`: a lone date would silently
 * fall back to the last `days` days, a range nobody asked for.
 */
export function assertPairedDateRange(opts: {
  days?: number | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
}): void {
  if ((opts.startDate === undefined) !== (opts.endDate === undefined)) {
    throw new Error("Pass --start-date and --end-date together, or neither.");
  }
  if (opts.days !== undefined && opts.startDate !== undefined) {
    throw new Error("Pass --days or the two dates, not both: the API ignores --days when the dates are given.");
  }
}

/** Add `--time-from` and `--time-to`, ISO 8601 bounds. */
export function withTimeRangeOptions(cmd: Command): Command {
  return cmd
    .option("--time-from <time>", "Earliest time, ISO 8601.", parseFilter)
    .option("--time-to <time>", "Latest time, ISO 8601.", parseFilter);
}

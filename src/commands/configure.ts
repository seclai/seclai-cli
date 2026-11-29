/**
 * CLI profile configuration commands — interactive SSO profile setup.
 *
 * @module
 */
import { Command } from "commander";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { createInterface } from "node:readline";

import { type CliRuntime, type GlobalOptions, printJson, readProfileKeys, run } from "../helpers.js";
import { DEFAULT_SSO_DOMAIN, DEFAULT_SSO_CLIENT_ID, DEFAULT_SSO_REGION, SECLAI_API_URL } from "@seclai/sdk";

/**
 * Prompt the user for input with an optional default value.
 *
 * @param rt - CLI runtime for I/O.
 * @param question - Prompt text.
 * @param defaultValue - Default used when user presses Enter without typing.
 * @returns The user's answer (or the default).
 */
function prompt(rt: CliRuntime, question: string, defaultValue?: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: rt.stdin,
      output: { write: (s: string) => { rt.writeErr(s); return true; } } as unknown as NodeJS.WritableStream,
      terminal: false,
    });

    const display = defaultValue ? `${question} [${defaultValue}]: ` : `${question}: `;
    rt.writeErr(display);

    rl.once("line", (answer) => {
      rl.close();
      resolve(answer.trim() || defaultValue || "");
    });
  });
}

/**
 * Validate an API base URL typed at the prompt: http or https, stored without a
 * trailing slash so paths join onto it cleanly.
 *
 * @throws If the value is not an http(s) URL.
 */
function normalizeApiUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid API URL: ${value}. Expected an http or https URL, e.g. ${SECLAI_API_URL}.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Invalid API URL: ${value}. Expected an http or https URL, e.g. ${SECLAI_API_URL}.`);
  }
  return value.replace(/\/+$/, "");
}

/** Resolve the config directory from global options or environment. */
function resolveConfigDir(opts: GlobalOptions): string {
  if (opts.configDir) return opts.configDir;
  const env = process.env.SECLAI_CONFIG_DIR;
  if (env) return env;
  const home = process.env.HOME ?? process.env.USERPROFILE ?? "";
  return join(home, ".seclai");
}

/**
 * Register the `configure` command group on the given Commander program.
 *
 * @param program - Root Commander program.
 * @param rt - CLI runtime for I/O.
 */
export function register(program: Command, rt: CliRuntime): void {
  const group = program.command("configure").description("Configure CLI profiles and settings.");

  // ── sso ───────────────────────────────────────────────────────────────
  group
    .command("sso")
    .description("Configure an SSO profile and the API URL it belongs to. Defaults to production Seclai.")
    .option("--profile-name <name>", "Profile name to configure (default: from --profile flag)")
    .action(async (opts: { profileName?: string }) => {
      await run(rt, async () => {
        const globalOpts = program.opts<GlobalOptions>();
        const profileName = opts.profileName || globalOpts.profile || "default";
        const configDir = resolveConfigDir(globalOpts);
        const configPath = join(configDir, "config");

        rt.writeErr(`\nConfiguring SSO profile "${profileName}".\n`);
        rt.writeErr(`Defaults: domain=${DEFAULT_SSO_DOMAIN}, region=${DEFAULT_SSO_REGION}, API URL=${SECLAI_API_URL}\n`);
        rt.writeErr(`Press Enter to accept defaults.\n\n`);

        const domain = await prompt(rt, "SSO domain", DEFAULT_SSO_DOMAIN);
        const clientId = await prompt(rt, "SSO client ID", DEFAULT_SSO_CLIENT_ID);
        const region = await prompt(rt, "SSO region", DEFAULT_SSO_REGION);
        const accountId = await prompt(rt, "Account ID (optional, resolved after login)");
        // The API the SSO domain's tokens are valid for. Without it, a dev
        // profile's token goes to production unless SECLAI_API_URL is set.
        const apiUrl = normalizeApiUrl(await prompt(rt, "API URL", SECLAI_API_URL));

        // `[default]` as it stands: it keeps any keys of its own until rewritten.
        const existingDefault = readProfileKeys(configDir, "default");

        // Every answer is a built-in default: no config is needed, unless
        // [default] has keys that would otherwise stay in effect. A cached
        // sso_account_id alone is left alone; `auth login` resolves it.
        const isDefault = domain === DEFAULT_SSO_DOMAIN
          && clientId === DEFAULT_SSO_CLIENT_ID
          && region === DEFAULT_SSO_REGION
          && !accountId
          && apiUrl === SECLAI_API_URL;

        const defaultHasKeys = Object.keys(existingDefault).some((k) => k !== "sso_account_id");
        if (isDefault && profileName === "default" && !defaultHasKeys) {
          rt.writeErr(`\nUsing built-in defaults — no config file needed.\n`);
          rt.writeErr(`Run \`seclai auth login\` to authenticate.\n`);
          printJson(rt, {
            profile: profileName,
            sso_domain: domain,
            sso_client_id: clientId,
            sso_region: region,
            api_url: apiUrl,
            note: "using built-in defaults",
          });
          return;
        }

        // Read existing config or start fresh
        let content = "";
        try {
          content = await readFile(configPath, "utf-8");
        } catch {
          // file doesn't exist
        }

        // Build the section. A named profile inherits every key it leaves out
        // from [default], now and after [default] changes, so it writes them
        // all. [default] leaves out the keys that equal the built-in default.
        const omit = (value: string, builtIn: string) => profileName === "default" && value === builtIn;
        const sectionHeader = profileName === "default"
          ? "[default]"
          : `[profile ${profileName}]`;

        const lines: string[] = [];
        if (!omit(domain, DEFAULT_SSO_DOMAIN)) lines.push(`sso_domain = ${domain}`);
        if (!omit(clientId, DEFAULT_SSO_CLIENT_ID)) lines.push(`sso_client_id = ${clientId}`);
        if (!omit(region, DEFAULT_SSO_REGION)) lines.push(`sso_region = ${region}`);
        // An empty value reads as unset, and stops a named profile inheriting
        // [default]'s account, which may belong to another environment's org.
        if (accountId || profileName !== "default") lines.push(`sso_account_id = ${accountId}`.trimEnd());
        if (!omit(apiUrl, SECLAI_API_URL)) lines.push(`api_url = ${apiUrl}`);
        const sectionBody = lines.join("\n");

        // Check if section already exists and replace it: the header line and
        // every line up to the next header. Matched by line, not by the next
        // `[`, which a value such as an IPv6 api_url can contain.
        const headerPattern = profileName === "default"
          ? "\\[default\\]"
          : `\\[profile ${escapeRegExp(profileName)}\\]`;
        const sectionRegex = new RegExp(`^${headerPattern}[ \\t]*(?=\\r?\\n|$)(?:\\r?\\n(?![ \\t]*\\[).*)*\\r?\\n?`, "m");

        if (sectionRegex.test(content)) {
          content = content.replace(sectionRegex, `${sectionHeader}\n${sectionBody}\n`);
        } else {
          if (content.length > 0 && !content.endsWith("\n")) {
            content += "\n";
          }
          content += `\n${sectionHeader}\n${sectionBody}\n`;
        }

        await mkdir(configDir, { recursive: true });
        await writeFile(configPath, content, { mode: 0o600 });

        rt.writeErr(`\nProfile "${profileName}" saved to ${configPath}\n`);
        rt.writeErr(`Run \`seclai auth login --profile ${profileName}\` to authenticate.\n`);

        const result: Record<string, string> = {
          profile: profileName,
          configFile: configPath,
          sso_domain: domain,
          sso_client_id: clientId,
          sso_region: region,
          api_url: apiUrl,
        };
        if (accountId) result.sso_account_id = accountId;
        printJson(rt, result);
      });
    });

  // ── list ──────────────────────────────────────────────────────────────
  group
    .command("list")
    .description("List all configured profiles.")
    .action(async () => {
      await run(rt, async () => {
        const globalOpts = program.opts<GlobalOptions>();
        const configDir = resolveConfigDir(globalOpts);
        const configPath = join(configDir, "config");

        let content: string;
        try {
          content = await readFile(configPath, "utf-8");
        } catch {
          printJson(rt, { profiles: [], configFile: configPath });
          return;
        }

        // Parse profile names from section headers
        const profiles: string[] = [];
        for (const line of content.split("\n")) {
          const trimmed = line.trim();
          if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            const raw = trimmed.slice(1, -1).trim();
            if (raw.startsWith("profile ")) {
              profiles.push(raw.slice("profile ".length).trim());
            } else {
              profiles.push(raw);
            }
          }
        }

        printJson(rt, { profiles, configFile: configPath });
      });
    });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

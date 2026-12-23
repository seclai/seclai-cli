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
  toPagedEnvelope,
  withJsonInputOptions,
  withPageListOptions,
  withTimeRangeOptions,
} from "../helpers.js";

/** Register `alerts` commands: alert CRUD, configs, organization preferences. */
export function register(program: Command, rt: CliRuntime): void {
  const alerts = program.command("alerts").description("Manage alerts and alert configurations.");

  // --- Alert CRUD ---

  withTimeRangeOptions(
    withPageListOptions(alerts
      .command("list")
      .description("List alerts."))
      .option("--status <status>", "Filter by status.", parseFilter)
      .option("--agent-id <id>", "Keep only alerts for this agent.", parseFilter)
      .option("--source-connection-id <id>", "Keep only alerts for this source connection.", parseFilter)
      .option(
        "--version-id <id>",
        "Keep only alerts about a run that started on this agent version, or that count only its runs, including some that the list without this flag leaves out (a version ID, not a tag).",
        parseFilter,
      ),
  ).action(async (opts) => {
    await run(rt, async () => {
      const client = createClient(program.opts<GlobalOptions>());
      printJson(
        rt,
        await client.listAlerts(
          pickDefined(opts, "page", "limit", "timeFrom", "timeTo", "status", "agentId", "sourceConnectionId", "versionId"),
        ),
      );
    });
  });

  alerts
    .command("get")
    .description("Get an alert.")
    .argument("<alertId>", "Alert ID.", parseId)
    .action(async (alertId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAlert(alertId));
      });
    });

  withJsonInputOptions(alerts
    .command("status")
    .description("Change alert status.")
    .argument("<alertId>", "Alert ID.", parseId), "Status body")
    .action(async (alertId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.changeAlertStatus(alertId, body as Parameters<typeof client.changeAlertStatus>[1]));
      });
    });

  withJsonInputOptions(alerts
    .command("comment")
    .description("Add a comment to an alert.")
    .argument("<alertId>", "Alert ID.", parseId), "Comment body")
    .action(async (alertId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.addAlertComment(alertId, body as Parameters<typeof client.addAlertComment>[1]));
      });
    });

  alerts
    .command("subscribe")
    .description("Subscribe to an alert.")
    .argument("<alertId>", "Alert ID.", parseId)
    .action(async (alertId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.subscribeToAlert(alertId));
      });
    });

  alerts
    .command("unsubscribe")
    .description("Unsubscribe from an alert.")
    .argument("<alertId>", "Alert ID.", parseId)
    .action(async (alertId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.unsubscribeFromAlert(alertId));
      });
    });

  // --- Alert Configs ---

  const configs = alerts.command("configs").description("Alert configurations.");

  withPageListOptions(configs
    .command("list")
    .description("List alert configurations."))
    .option("--agent-id <id>", "Keep only configs for this agent.", parseFilter)
    .option("--source-connection-id <id>", "Keep only configs for this source connection.", parseFilter)
    .option("--scope <scope>", "'source' lists the account-level source alert configs.", parseFilter)
    .option(
      "--paged",
      "Wrap the results in {data: [...]}, the shape this endpoint moves to from --api-version 2026-07-27.",
    )
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const res = await client.listAlertConfigs(
          pickDefined(opts, "page", "limit", "agentId", "sourceConnectionId", "scope"),
        );
        printJson(rt, opts.paged ? toPagedEnvelope(res, "configs") : res);
      });
    });

  withJsonInputOptions(configs
    .command("create")
    .description("Create an alert configuration."), "Config body")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.createAlertConfig(body as Parameters<typeof client.createAlertConfig>[0]));
      });
    });

  configs
    .command("get")
    .description("Get an alert configuration.")
    .argument("<configId>", "Config ID.", parseId)
    .action(async (configId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(rt, await client.getAlertConfig(configId));
      });
    });

  withJsonInputOptions(configs
    .command("update")
    .description("Update an alert configuration.")
    .argument("<configId>", "Config ID.", parseId), "Update body")
    .action(async (configId: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateAlertConfig(configId, body as Parameters<typeof client.updateAlertConfig>[1]));
      });
    });

  configs
    .command("delete")
    .description("Delete an alert configuration.")
    .argument("<configId>", "Config ID.", parseId)
    .action(async (configId: string) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        await client.deleteAlertConfig(configId);
        printJson(rt, { ok: true });
      });
    });

  // --- Organization Alert Preferences ---

  const prefs = alerts.command("prefs").description("Organization alert preferences.");

  prefs
    .command("list")
    .description("List organization alert preferences.")
    .option("--organization-id <id>", "Keep only one organization's preferences.", parseFilter)
    .option("--include-defaults", "Also list the default subscription for every alert type.")
    .action(async (opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        printJson(
          rt,
          await client.listOrganizationAlertPreferences(pickDefined(opts, "organizationId", "includeDefaults")),
        );
      });
    });

  withJsonInputOptions(prefs
    .command("update")
    .description("Update an organization alert preference.")
    .argument("<organizationId>", "Organization ID.", parseId)
    .argument("<alertType>", "Alert type."), "Preference body")
    .action(async (organizationId: string, alertType: string, opts) => {
      await run(rt, async () => {
        const client = createClient(program.opts<GlobalOptions>());
        const body = await readJsonInput(rt, { json: opts.json, jsonFile: opts.jsonFile });
        printJson(rt, await client.updateOrganizationAlertPreference(organizationId, alertType, body as Parameters<typeof client.updateOrganizationAlertPreference>[2]));
      });
    });
}

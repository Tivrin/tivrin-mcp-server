#!/usr/bin/env node
/**
 * tivrin-mcp v1.3.2 — Official Tivrin MCP CLI, stdio-to-Streamable-HTTP bridge,
 * and 1-command client configurator for Claude Desktop, Cursor, Windsurf,
 * VS Code, Cline, Zed, Claude Code, and Gemini CLI.
 *
 * Zero external dependencies — requires Node.js 20+.
 *
 * Usage:
 *   npx tivrin-mcp                                   # Start stdio-to-HTTP MCP proxy (default)
 *   npx tivrin-mcp --url https://tivrin.com/mcp --token <oauth-token>
 *   npx tivrin-mcp init <client> [--public] [--write] [--dry-run]
 *   npx tivrin-mcp doctor                            # Verify live MCP endpoints & 9 public tools
 *   npx tivrin-mcp search <query> [--country REMOTE] [--limit 5]
 *   npx tivrin-mcp salary <role> [--country US]
 *   npx tivrin-mcp demand <role> [--country US] [--location "New York"] [--skills "TypeScript"]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const VERSION = "1.3.2";
const DEFAULT_PUBLIC_URL = "https://tivrin.com/mcp/public";
const DEFAULT_AUTH_URL = "https://tivrin.com/mcp";
const SERVER_CARD_URL = "https://tivrin.com/.well-known/mcp/server-card.json";
const EXPECTED_PUBLIC_TOOLS = [
  "search_jobs",
  "get_job",
  "list_fields",
  "salary_for_role",
  "get_market_salary_guide",
  "preview_candidate_demand",
  "draft_job_post_link",
  "sample_vetted_candidates",
  "generate_blind_shortlist_link",
];

const SUPPORTED_CLIENTS = [
  "claude-desktop",
  "cursor",
  "windsurf",
  "vscode",
  "cline",
  "zed",
  "claude-code",
  "gemini",
];

function printHelp() {
  process.stderr.write(
    [
      `tivrin-mcp v${VERSION} — Official Tivrin MCP Bridge & Client Configurator`,
      "",
      "Usage:",
      "  tivrin-mcp [--url <endpoint>] [--token <bearer-token>]   Start stdio-to-HTTP MCP proxy",
      "  tivrin-mcp init <client> [--public] [--write] [--dry-run] Generate or install client MCP config",
      "  tivrin-mcp doctor                                        Verify live Tivrin MCP connectivity & 9 public tools",
      "  tivrin-mcp search <query> [--country <code>] [--limit N] Quick live job search in terminal",
      "  tivrin-mcp salary <role> [--country <code>] [--city C]   Quick stated-pay benchmark lookup",
      "  tivrin-mcp demand <role> [--country <code>] [--location L] [--skills S] Preview aggregate verified talent availability",
      "",
      `Supported init clients: ${SUPPORTED_CLIENTS.join(", ")}, all`,
      "",
      "Options (proxy mode):",
      `  --url <url>      Remote Streamable HTTP MCP endpoint (default: ${DEFAULT_PUBLIC_URL})`,
      "  --token <token>  OAuth 2.1 bearer token (switches default endpoint to https://tivrin.com/mcp)",
      "  -v, --version    Print version",
      "  -h, --help       Show this help message",
      "",
      "Docs: https://tivrin.com/connector",
    ].join("\n") + "\n"
  );
}

function getClientConfigSpec(client, usePublic) {
  const endpoint = usePublic ? DEFAULT_PUBLIC_URL : DEFAULT_AUTH_URL;
  const home = os.homedir();
  const platform = process.platform;

  switch (client) {
    case "claude-desktop": {
      const cfgPath =
        platform === "darwin"
          ? path.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json")
          : platform === "win32"
            ? path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Claude", "claude_desktop_config.json")
            : path.join(home, ".config", "Claude", "claude_desktop_config.json");
      return {
        client,
        path: cfgPath,
        rootKey: "mcpServers",
        serverKey: "tivrin",
        entry: usePublic
          ? { command: "npx", args: ["-y", "tivrin-mcp"] }
          : { command: "npx", args: ["-y", "mcp-remote", endpoint] },
        note: "Restart Claude Desktop after saving. Or paste https://tivrin.com/mcp under Settings -> Connectors.",
      };
    }
    case "cursor": {
      return {
        client,
        path: path.join(home, ".cursor", "mcp.json"),
        rootKey: "mcpServers",
        serverKey: "tivrin",
        entry: { url: endpoint },
        note: "Also works in project-local .cursor/mcp.json.",
      };
    }
    case "windsurf": {
      return {
        client,
        path: path.join(home, ".codeium", "windsurf", "mcp_config.json"),
        rootKey: "mcpServers",
        serverKey: "tivrin",
        entry: { serverUrl: endpoint },
        note: "Reload Windsurf MCP servers from Cascade -> MCP panel.",
      };
    }
    case "vscode": {
      return {
        client,
        path: path.join(process.cwd(), ".vscode", "mcp.json"),
        rootKey: "servers",
        serverKey: "tivrin",
        entry: { type: "http", url: endpoint },
        note: "Open VS Code Copilot Chat in Agent mode to invoke Tivrin tools.",
      };
    }
    case "cline": {
      const cfgPath =
        platform === "darwin"
          ? path.join(home, "Library", "Application Support", "Code", "User", "globalStorage", "saoudrizwan.claude-dev", "settings", "cline_mcp_settings.json")
          : path.join(home, ".config", "Code", "User", "globalStorage", "saoudrizwan.claude-dev", "settings", "cline_mcp_settings.json");
      return {
        client,
        path: cfgPath,
        rootKey: "mcpServers",
        serverKey: "tivrin",
        entry: usePublic
          ? { command: "npx", args: ["-y", "tivrin-mcp"], disabled: false }
          : { url: endpoint, type: "streamableHttp", disabled: false },
        note: "Cline automatically reloads cline_mcp_settings.json.",
      };
    }
    case "zed": {
      const cfgPath = path.join(home, ".config", "zed", "settings.json");
      return {
        client,
        path: cfgPath,
        rootKey: "context_servers",
        serverKey: "tivrin",
        entry: {
          command: {
            path: "npx",
            args: usePublic ? ["-y", "tivrin-mcp"] : ["-y", "mcp-remote", endpoint],
            env: {},
          },
        },
        note: "Open Zed Agent Panel -> Settings to verify Tivrin context server.",
      };
    }
    case "claude-code": {
      return {
        client,
        path: null,
        command: `claude mcp add --transport http tivrin ${endpoint}`,
        note: "Run this command directly in your terminal, then run /mcp inside Claude Code.",
      };
    }
    case "gemini": {
      return {
        client,
        path: path.join(home, ".gemini", "settings.json"),
        rootKey: "mcpServers",
        serverKey: "tivrin",
        entry: { httpUrl: endpoint },
        note: "Restart Gemini CLI and run /mcp auth tivrin (when using OAuth endpoint).",
      };
    }
    default:
      return null;
  }
}

function handleInit(argv) {
  const target = (argv[0] || "").toLowerCase();
  const usePublic = argv.includes("--public");
  const shouldWrite = argv.includes("--write") && !argv.includes("--dry-run");

  if (!target || target === "-h" || target === "--help") {
    process.stdout.write(
      `Usage: tivrin-mcp init <${SUPPORTED_CLIENTS.join("|")}|all> [--public] [--write] [--dry-run]\n`
    );
    process.exit(0);
  }

  if (target === "all") {
    const out = {};
    for (const c of SUPPORTED_CLIENTS) {
      const spec = getClientConfigSpec(c, usePublic);
      out[c] = spec.command
        ? { command: spec.command, note: spec.note }
        : { path: spec.path, config: { [spec.rootKey]: { [spec.serverKey]: spec.entry } }, note: spec.note };
    }
    process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    process.exit(0);
  }

  const spec = getClientConfigSpec(target, usePublic);
  if (!spec) {
    process.stderr.write(`Unknown client "${target}". Supported: ${SUPPORTED_CLIENTS.join(", ")}, all\n`);
    process.exit(1);
  }

  if (spec.command) {
    process.stdout.write(`# ${spec.client}\n${spec.command}\n# ${spec.note}\n`);
    process.exit(0);
  }

  const snippet = { [spec.rootKey]: { [spec.serverKey]: spec.entry } };
  if (shouldWrite) {
    let existing = {};
    if (fs.existsSync(spec.path)) {
      const raw = fs.readFileSync(spec.path, "utf8").trim();
      if (raw) existing = JSON.parse(raw);
    }
    existing[spec.rootKey] = { ...(existing[spec.rootKey] || {}), [spec.serverKey]: spec.entry };
    fs.mkdirSync(path.dirname(spec.path), { recursive: true });
    fs.writeFileSync(spec.path, JSON.stringify(existing, null, 2) + "\n", "utf8");
    process.stdout.write(`Updated ${spec.path} with Tivrin MCP (${usePublic ? "public" : "OAuth 2.1"}).\n${spec.note}\n`);
  } else {
    process.stdout.write(`# Target file: ${spec.path}\n`);
    process.stdout.write(JSON.stringify(snippet, null, 2) + "\n");
    process.stdout.write(`# Tip: pass --write to merge automatically into ${spec.path}\n# ${spec.note}\n`);
  }
  process.exit(0);
}

async function callPublicTool(name, args) {
  const res = await fetch(DEFAULT_PUBLIC_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": `tivrin-mcp/${VERSION}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name, arguments: args },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data?.result?.structuredContent || data?.result;
}

async function doctorFetch(url, init) {
  // Retry once on a network error or timeout so a slow first connect does not fail the check.
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return { res: await fetch(url, { ...init, signal: AbortSignal.timeout(20000) }) };
    } catch (err) {
      lastErr = err;
    }
  }
  const reason = lastErr?.name === "TimeoutError" ? "timed out after 20 s (tried twice)" : String(lastErr?.cause?.code || lastErr?.message || lastErr);
  return { error: `Could not reach ${new URL(url).host}: ${reason}. Check your internet connection or try again in a minute.` };
}

async function handleDoctor() {
  const checks = [];
  const ua = { "User-Agent": `tivrin-mcp/${VERSION}` };
  const rpcHeaders = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...ua };

  const t0 = Date.now();
  const card = await doctorFetch(SERVER_CARD_URL, { headers: ua });
  const cardJson = card.res?.ok ? await card.res.json().catch(() => null) : null;
  checks.push({
    check: "MCP Server Card",
    url: SERVER_CARD_URL,
    ok: Boolean(card.res?.ok && cardJson),
    ...(card.error ? { error: card.error } : { status: card.res.status }),
    ms: Date.now() - t0,
  });

  const t1 = Date.now();
  const init = await doctorFetch(DEFAULT_PUBLIC_URL, {
    method: "POST",
    headers: rpcHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "tivrin-mcp-doctor", version: VERSION } },
    }),
  });
  const initJson = init.res?.ok ? await init.res.json().catch(() => null) : null;
  checks.push({
    check: "Public Streamable HTTP MCP",
    url: DEFAULT_PUBLIC_URL,
    ok: Boolean(init.res?.ok && initJson?.result?.serverInfo?.name === "tivrin"),
    ...(init.error ? { error: init.error } : { status: init.res.status }),
    server: initJson?.result?.serverInfo || null,
    ms: Date.now() - t1,
  });

  const t2 = Date.now();
  const list = await doctorFetch(DEFAULT_PUBLIC_URL, {
    method: "POST",
    headers: rpcHeaders,
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
  });
  const toolsJson = list.res?.ok ? await list.res.json().catch(() => null) : null;
  const tools = (toolsJson?.result?.tools || []).map((t) => t.name);
  const missingTools = EXPECTED_PUBLIC_TOOLS.filter((name) => !tools.includes(name));
  checks.push({
    check: "Public Tools Discovery",
    ok: tools.length >= 9 && missingTools.length === 0,
    ...(list.error ? { error: list.error } : {}),
    tools,
    ...(missingTools.length ? { missingTools } : {}),
    ms: Date.now() - t2,
  });

  const allOk = checks.every((c) => c.ok);
  process.stdout.write(JSON.stringify({ ok: allOk, version: VERSION, checks }, null, 2) + "\n");
  if (!allOk) process.stderr.write("tivrin-mcp doctor: some checks failed (see \"error\" above). Nothing is wrong with your install; retry in a minute.\n");
  process.exit(allOk ? 0 : 1);
}

async function handleSearch(argv) {
  let country;
  let limit = 5;
  const terms = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--country" && argv[i + 1]) country = argv[++i];
    else if (argv[i] === "--limit" && argv[i + 1]) limit = Math.min(25, Math.max(1, Number(argv[++i]) || 5));
    else if (!argv[i].startsWith("--")) terms.push(argv[i]);
  }
  const args = { limit };
  if (terms.length) args.query = terms.join(" ");
  if (country) args.country = country.toUpperCase();
  const data = await callPublicTool("search_jobs", args);
  const jobs = data?.jobs || [];
  if (!jobs.length) {
    process.stdout.write("No matching live jobs found.\n");
    process.exit(0);
  }
  for (const j of jobs) {
    process.stdout.write(`- ${j.employer} — ${j.title} (${j.location || j.country || "Global"}${j.pay ? " | " + j.pay : ""})\n  https://tivrin.com/c/ai/${j.job_id}\n`);
  }
  process.exit(0);
}

async function handleSalary(argv) {
  let country;
  let city;
  const terms = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--country" && argv[i + 1]) country = argv[++i];
    else if (argv[i] === "--city" && argv[i + 1]) city = argv[++i];
    else if (!argv[i].startsWith("--")) terms.push(argv[i]);
  }
  if (!terms.length) {
    process.stderr.write("Usage: tivrin-mcp salary <role> [--country US|IN|AE|GB] [--city Bengaluru]\n");
    process.exit(1);
  }
  const args = { role: terms.join(" ") };
  if (country) args.country = country.toUpperCase();
  if (city) args.city = city;
  const data = await callPublicTool("salary_for_role", args);
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
  process.exit(0);
}

async function handleDemand(argv) {
  let country;
  let location;
  let skills;
  const terms = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--country" && argv[i + 1]) country = argv[++i];
    else if ((argv[i] === "--location" || argv[i] === "--city") && argv[i + 1]) location = argv[++i];
    else if (argv[i] === "--skills" && argv[i + 1]) skills = argv[++i];
    else if (!argv[i].startsWith("--")) terms.push(argv[i]);
  }
  if (!terms.length) {
    process.stderr.write("Usage: tivrin-mcp demand <role> [--country US|IN|AE|GB|REMOTE] [--location City] [--skills \"TS, AWS\"]\n");
    process.exit(1);
  }
  const args = { role: terms.join(" ") };
  if (country) args.country = country.toUpperCase();
  if (location) args.location = location;
  if (skills) args.skills = skills;
  const data = await callPublicTool("preview_candidate_demand", args);
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
  process.exit(0);
}

const rawArgs = process.argv.slice(2);
const cmd = rawArgs[0];

if (cmd === "-h" || cmd === "--help") {
  printHelp();
  process.exit(0);
}
if (cmd === "-v" || cmd === "--version") {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}
if (cmd === "init") {
  handleInit(rawArgs.slice(1));
}
if (cmd === "doctor") {
  await handleDoctor();
}
if (cmd === "search") {
  await handleSearch(rawArgs.slice(1));
}
if (cmd === "salary") {
  await handleSalary(rawArgs.slice(1));
}
if (cmd === "demand") {
  await handleDemand(rawArgs.slice(1));
}

// Default: stdio-to-Streamable-HTTP proxy mode
function parseProxyArgs(argv) {
  let url = process.env.TIVRIN_MCP_URL || "";
  let token = process.env.TIVRIN_ACCESS_TOKEN || "";

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      url = argv[++i];
    } else if (arg.startsWith("--url=")) {
      url = arg.slice("--url=".length);
    } else if (arg === "--token" && argv[i + 1]) {
      token = argv[++i];
    } else if (arg.startsWith("--token=")) {
      token = arg.slice("--token=".length);
    }
  }

  if (!url) {
    url = token ? DEFAULT_AUTH_URL : DEFAULT_PUBLIC_URL;
  }

  return { url, token };
}

const { url: ENDPOINT_URL, token: ACCESS_TOKEN } = parseProxyArgs(rawArgs);
let mcpSessionId = null;

function writeMessage(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function writeError(id, code, message, data) {
  if (id === undefined || id === null) return;
  const error = { code, message };
  if (data !== undefined) error.data = data;
  writeMessage({ jsonrpc: "2.0", id, error });
}

function parseSseMessages(rawText) {
  const messages = [];
  const events = rawText.split(/\r?\n\r?\n/);
  for (const event of events) {
    const dataLines = event
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trimStart());
    if (!dataLines.length) continue;
    const payload = dataLines.join("\n").trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      messages.push(JSON.parse(payload));
    } catch {
      // Ignore non-JSON SSE keepalive comments or frames
    }
  }
  return messages;
}

async function forwardMessage(msg) {
  const isNotification = msg.id === undefined || msg.id === null;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `tivrin-mcp-stdio/${VERSION}`,
  };
  if (ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${ACCESS_TOKEN}`;
  }
  if (mcpSessionId) {
    headers["Mcp-Session-Id"] = mcpSessionId;
  }

  let res;
  try {
    res = await fetch(ENDPOINT_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(msg),
      signal: AbortSignal.timeout(45000),
    });
  } catch (err) {
    if (!isNotification) {
      writeError(msg.id, -32603, `Upstream Tivrin MCP request failed: ${err.message}`);
    }
    return;
  }

  const nextSession = res.headers.get("mcp-session-id");
  if (nextSession) {
    mcpSessionId = nextSession;
  }

  if (res.status === 202 || res.status === 204) {
    return;
  }

  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  const bodyText = await res.text();

  if (!res.ok) {
    if (!isNotification) {
      let detail = bodyText.slice(0, 400);
      try {
        const parsed = JSON.parse(bodyText);
        if (parsed?.jsonrpc === "2.0" && (parsed.error || parsed.result)) {
          writeMessage(parsed);
          return;
        }
        detail = parsed?.error_description || parsed?.error || detail;
      } catch {
        // Keep raw excerpt
      }
      writeError(msg.id, -32603, `Tivrin MCP HTTP ${res.status}`, detail);
    }
    return;
  }

  if (!bodyText.trim()) return;

  if (contentType.includes("text/event-stream")) {
    const events = parseSseMessages(bodyText);
    for (const ev of events) {
      writeMessage(ev);
    }
    return;
  }

  try {
    const parsed = JSON.parse(bodyText);
    if (Array.isArray(parsed)) {
      for (const item of parsed) writeMessage(item);
    } else {
      writeMessage(parsed);
    }
  } catch (err) {
    if (!isNotification) {
      writeError(msg.id, -32603, `Invalid JSON response from Tivrin MCP: ${err.message}`);
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

const pending = new Set();

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    writeError(null, -32700, `Parse error: ${err.message}`);
    return;
  }

  const task = forwardMessage(parsed).finally(() => pending.delete(task));
  pending.add(task);
});

rl.on("close", async () => {
  if (pending.size > 0) {
    await Promise.allSettled([...pending]);
  }
  process.exit(0);
});

process.on("SIGINT", () => process.exit(0));
process.on("SIGTERM", () => process.exit(0));

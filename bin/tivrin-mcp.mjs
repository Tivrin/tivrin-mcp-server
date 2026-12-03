#!/usr/bin/env node
/**
 * Tivrin MCP stdio-to-Streamable-HTTP proxy CLI.
 * Zero external dependencies — requires Node.js 20+.
 *
 * Bridges any stdio-only MCP client to Tivrin's live Streamable HTTP MCP endpoints:
 *   - Public read-only (no sign-in): https://tivrin.com/mcp/public
 *   - Full OAuth 2.1 endpoint:       https://tivrin.com/mcp
 *
 * Usage:
 *   tivrin-mcp
 *   tivrin-mcp --url https://tivrin.com/mcp --token <oauth-access-token>
 */

import readline from "node:readline";

const VERSION = "1.1.0";
const DEFAULT_PUBLIC_URL = "https://tivrin.com/mcp/public";
const DEFAULT_AUTH_URL = "https://tivrin.com/mcp";

function parseArgs(argv) {
  let url = process.env.TIVRIN_MCP_URL || "";
  let token = process.env.TIVRIN_ACCESS_TOKEN || "";

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      process.stderr.write(
        [
          `tivrin-mcp v${VERSION} — Tivrin Model Context Protocol stdio proxy`,
          "",
          "Usage:",
          "  tivrin-mcp [--url <endpoint>] [--token <bearer-token>]",
          "",
          "Options:",
          `  --url <url>      Remote Streamable HTTP MCP endpoint (default: ${DEFAULT_PUBLIC_URL})`,
          "  --token <token>  OAuth 2.1 bearer token (switches default endpoint to https://tivrin.com/mcp)",
          "  -v, --version    Print version",
          "  -h, --help       Show this help message",
          "",
          "Environment variables:",
          "  TIVRIN_MCP_URL        Override endpoint URL",
          "  TIVRIN_ACCESS_TOKEN   Optional OAuth 2.1 bearer token",
          "",
          "Docs: https://tivrin.com/connector",
        ].join("\n") + "\n"
      );
      process.exit(0);
    }
    if (arg === "-v" || arg === "--version") {
      process.stdout.write(`${VERSION}\n`);
      process.exit(0);
    }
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

const { url: ENDPOINT_URL, token: ACCESS_TOKEN } = parseArgs(process.argv.slice(2));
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

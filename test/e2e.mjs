#!/usr/bin/env node
/**
 * End-to-end verification suite for @tivrin/mcp-server:
 * 1. Validates server.json against official MCP Registry constraints.
 * 2. Spawns bin/tivrin-mcp.mjs over stdio and verifies live JSON-RPC calls
 *    (initialize, tools/list, list_fields, search_jobs, salary_for_role)
 *    against https://tivrin.com/mcp/public.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function validateServerJson() {
  const raw = fs.readFileSync(path.join(ROOT, "server.json"), "utf8");
  const manifest = JSON.parse(raw);
  assert.equal(manifest.name, "io.github.Tivrin/tivrin-mcp-server");
  assert.ok(manifest.description.length > 0 && manifest.description.length <= 100, "description must be 1..100 chars");
  assert.match(manifest.version, /^\d+\.\d+\.\d+/);
  assert.ok(Array.isArray(manifest.remotes) && manifest.remotes.length === 2);
  for (const r of manifest.remotes) {
    assert.equal(r.type, "streamable-http");
    assert.match(r.url, /^https:\/\/tivrin\.com\/mcp/);
  }
  console.log("PASS: server.json matches MCP Registry schema constraints");
}

async function testStdioProxy() {
  const child = spawn(process.execPath, [path.join(ROOT, "bin/tivrin-mcp.mjs")], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  let stderrBuf = "";
  child.stderr.on("data", (d) => {
    stderrBuf += d.toString();
  });

  const rl = readline.createInterface({ input: child.stdout });
  const waiters = new Map();

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const msg = JSON.parse(trimmed);
    const waiter = waiters.get(msg.id);
    if (waiter) {
      waiters.delete(msg.id);
      waiter.resolve(msg);
    }
  });

  function request(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiters.delete(id);
        reject(new Error(`Timeout waiting for ${method} (id=${id}). stderr=${stderrBuf}`));
      }, 25000);
      waiters.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  try {
    // 1. initialize
    const init = await request(1, "initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "tivrin-e2e-test", version: "1.0.0" },
    });
    assert.equal(init.result?.serverInfo?.name, "tivrin");
    assert.ok(init.result?.protocolVersion);
    console.log(`PASS: initialize -> server=${init.result.serverInfo.name} v${init.result.serverInfo.version}`);

    // Send initialized notification (no response expected)
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

    // 2. tools/list
    const toolsRes = await request(2, "tools/list", {});
    const toolNames = (toolsRes.result?.tools || []).map((t) => t.name);
    for (const expected of [
      "search_jobs",
      "get_job",
      "list_fields",
      "salary_for_role",
      "get_market_salary_guide",
    ]) {
      assert.ok(toolNames.includes(expected), `Missing expected public tool: ${expected}`);
    }
    console.log(`PASS: tools/list -> ${toolNames.length} tools (${toolNames.join(", ")})`);

    // 3. list_fields
    const fieldsRes = await request(3, "tools/call", {
      name: "list_fields",
      arguments: {},
    });
    const fields = fieldsRes.result?.structuredContent?.fields || [];
    assert.ok(fields.length >= 20, `Expected >=20 fields, got ${fields.length}`);
    console.log(`PASS: list_fields -> ${fields.length} live job fields`);

    // 4. search_jobs (global remote)
    const searchRes = await request(4, "tools/call", {
      name: "search_jobs",
      arguments: { country: "REMOTE", limit: 3 },
    });
    const jobs = searchRes.result?.structuredContent?.jobs || [];
    assert.ok(jobs.length >= 1, "Expected >=1 live remote job");
    console.log(`PASS: search_jobs (REMOTE) -> ${jobs.length} returned (${jobs[0].employer}: ${jobs[0].title})`);

    // 5. salary_for_role
    const salRes = await request(5, "tools/call", {
      name: "salary_for_role",
      arguments: { role: "software engineer", city: "Bengaluru" },
    });
    assert.ok(salRes.result?.structuredContent?.url, "Expected salary_for_role citation url");
    console.log(`PASS: salary_for_role -> ${salRes.result.structuredContent.figure?.median || "ok"}`);
  } finally {
    child.stdin.end();
    child.kill("SIGTERM");
  }
}

async function main() {
  validateServerJson();
  await testStdioProxy();
  console.log("ALL E2E CHECKS PASSED.");
}

main().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});

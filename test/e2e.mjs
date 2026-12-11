#!/usr/bin/env node
/**
 * End-to-end verification suite for tivrin-mcp (v1.3.2):
 * 1. Validates server.json against official MCP Registry constraints.
 * 2. Tests CLI subcommands: init (all 8 clients), doctor (9 tools), search, salary, demand.
 * 3. Spawns bin/tivrin-mcp.mjs over stdio and verifies live JSON-RPC calls across all
 *    9 public tools (initialize, tools/list, list_fields, search_jobs, get_job,
 *    salary_for_role, get_market_salary_guide, preview_candidate_demand, draft_job_post_link,
 *    sample_vetted_candidates, generate_blind_shortlist_link)
 *    against https://tivrin.com/mcp/public with 0% PII leakage.
 * 4. Validates n8n workflow JSON, Raycast/VS Code templates, and runs
 *    Slack/Discord bot --dry-run live.
 */

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BIN = path.join(ROOT, "bin/tivrin-mcp.mjs");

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

function validateCliInitAndTemplates() {
  const clients = ["claude-desktop", "cursor", "windsurf", "vscode", "cline", "zed", "claude-code", "gemini"];
  for (const client of clients) {
    const out = execFileSync(process.execPath, [BIN, "init", client, "--dry-run"], { encoding: "utf8" });
    assert.ok(out.includes("tivrin"), `init ${client} missing tivrin config`);
  }
  const allJson = JSON.parse(execFileSync(process.execPath, [BIN, "init", "all", "--public"], { encoding: "utf8" }));
  assert.equal(Object.keys(allJson).length, clients.length);
  console.log(`PASS: tivrin-mcp init validated across all ${clients.length} AI clients`);

  // Validate n8n workflow JSON & VS Code & Raycast JSON manifests
  const n8n = JSON.parse(fs.readFileSync(path.join(ROOT, "integrations/n8n/tivrin-daily-job-alerts-workflow.json"), "utf8"));
  assert.ok(Array.isArray(n8n.nodes) && n8n.nodes.length >= 4);
  const vs = JSON.parse(fs.readFileSync(path.join(ROOT, "integrations/vscode/mcp.json"), "utf8"));
  assert.equal(vs.servers.tivrin.url, "https://tivrin.com/mcp");
  const ray = JSON.parse(fs.readFileSync(path.join(ROOT, "integrations/raycast/package.json"), "utf8"));
  assert.equal(ray.commands.length, 2);
  console.log("PASS: n8n, VS Code, and Raycast integration templates validated");
}

function assertZeroPii(payload, label) {
  const scrubbed = JSON.stringify(payload)
    .replace(/\+?91[\s-]?85910[\s-]?35784|918591035784/g, "")
    .replace(/https?:\/\/tivrin\.com\/\S+/g, "")
    .replace(/https?:\/\/wa\.me\/\S+/g, "");
  assert.ok(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(scrubbed), `${label} must contain 0 emails/PII`);
  assert.ok(!/\b(?:\+?\d[\d\s-]{8,14}\d)\b/.test(scrubbed), `${label} must contain 0 personal phone numbers`);
  assert.equal(payload?.candidates, undefined, `${label} must not expose raw candidate arrays`);
  assert.equal(payload?.profiles, undefined, `${label} must not expose raw profile arrays`);
}

function assertZeroBlindPii(cards, label) {
  const scrubbed = JSON.stringify(cards).replace(/\btp_[0-9a-f]{12}\b/gi, "tp_opaque");
  assert.ok(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(scrubbed), `${label} must contain 0 emails/PII`);
  assert.ok(!/\b(?:\+?\d[\d\s-]{8,14}\d)\b/.test(scrubbed), `${label} must contain 0 phone numbers`);
  assert.ok(!/https?:\/\/|linkedin\.com/i.test(scrubbed), `${label} must contain 0 URLs or social handles`);
}

function testCliLiveCommands() {
  const docOut = execFileSync(process.execPath, [BIN, "doctor"], { encoding: "utf8" });
  const doc = JSON.parse(docOut);
  assert.equal(doc.ok, true, "tivrin-mcp doctor must pass");
  assert.equal(doc.version, "1.3.2", "doctor version must match 1.3.2");
  const toolsCheck = doc.checks.find((c) => c.check === "Public Tools Discovery");
  assert.ok(toolsCheck && toolsCheck.tools.length >= 9, "doctor must verify >= 9 public tools");
  console.log(`PASS: tivrin-mcp doctor -> ${doc.checks.length} live checks green (${toolsCheck.tools.length} public tools)`);

  const searchOut = execFileSync(process.execPath, [BIN, "search", "software", "--country", "REMOTE", "--limit", "2"], { encoding: "utf8" });
  assert.ok(searchOut.includes("https://tivrin.com/c/ai/"), "search CLI returned live job links");
  console.log("PASS: tivrin-mcp search live CLI query green");

  const salOut = execFileSync(process.execPath, [BIN, "salary", "software", "--country", "US"], { encoding: "utf8" });
  const sal = JSON.parse(salOut);
  assert.ok(sal?.figure?.median, "salary CLI returned live stated-pay median");
  console.log(`PASS: tivrin-mcp salary live CLI query -> ${sal.figure.median}`);

  const demandOut = execFileSync(process.execPath, [BIN, "demand", "Backend Engineer", "--country", "US"], { encoding: "utf8" });
  const demand = JSON.parse(demandOut);
  assert.ok(demand?.availability_tier, "demand CLI returned live availability_tier");
  assert.ok(demand?.employers_url === "https://tivrin.com/employers", "demand CLI returned employers_url");
  assertZeroPii(demand, "tivrin-mcp demand CLI");
  console.log(`PASS: tivrin-mcp demand live CLI query -> tier=${demand.availability_tier} (0% PII)`);

  const botOut = execFileSync(process.execPath, [path.join(ROOT, "integrations/slack-discord-bot/bot.mjs"), "--dry-run"], {
    encoding: "utf8",
    env: { ...process.env, TIVRIN_LIMIT: "3" },
  });
  const bot = JSON.parse(botOut);
  assert.equal(bot.dry_run, true);
  assert.ok(bot.count >= 1 && bot.slack?.blocks?.length > 1 && bot.discord?.embeds?.length === 1);
  console.log(`PASS: Slack/Discord alert bot --dry-run -> ${bot.count} live formatted alerts`);
}

async function testStdioProxy() {
  const child = spawn(process.execPath, [BIN], {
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
    const init = await request(1, "initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "tivrin-e2e-test", version: "1.3.2" },
    });
    assert.equal(init.result?.serverInfo?.name, "tivrin");
    assert.ok(init.result?.protocolVersion);
    console.log(`PASS: initialize -> server=${init.result.serverInfo.name} v${init.result.serverInfo.version}`);

    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

    const toolsRes = await request(2, "tools/list", {});
    const toolNames = (toolsRes.result?.tools || []).map((t) => t.name);
    const expectedTools = [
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
    for (const expected of expectedTools) {
      assert.ok(toolNames.includes(expected), `Missing expected public tool: ${expected}`);
    }
    assert.ok(toolNames.length >= 9, `Expected >=9 live public tools, got ${toolNames.length}`);
    console.log(`PASS: tools/list -> ${toolNames.length} tools (${toolNames.join(", ")})`);

    const fieldsRes = await request(3, "tools/call", { name: "list_fields", arguments: {} });
    const fields = fieldsRes.result?.structuredContent?.fields || [];
    assert.ok(fields.length >= 20, `Expected >=20 fields, got ${fields.length}`);
    console.log(`PASS: list_fields -> ${fields.length} live job fields`);

    const searchRes = await request(4, "tools/call", { name: "search_jobs", arguments: { country: "REMOTE", limit: 3 } });
    const jobs = searchRes.result?.structuredContent?.jobs || [];
    assert.ok(jobs.length >= 1, "Expected >=1 live remote job");
    console.log(`PASS: search_jobs (REMOTE) -> ${jobs.length} returned (${jobs[0].employer}: ${jobs[0].title})`);

    const jobRes = await request(5, "tools/call", { name: "get_job", arguments: { job_id: jobs[0].job_id } });
    assert.equal(jobRes.result?.structuredContent?.job?.job_id, jobs[0].job_id, "get_job returned matching job_id");
    assert.ok(jobRes.result?.structuredContent?.how_to_apply?.url, "get_job returned how_to_apply.url");
    console.log(`PASS: get_job -> #${jobs[0].job_id} (${jobRes.result.structuredContent.how_to_apply.where})`);

    const salRes = await request(6, "tools/call", { name: "salary_for_role", arguments: { role: "software", country: "US" } });
    assert.ok(salRes.result?.structuredContent?.url, "Expected salary_for_role citation url");
    console.log(`PASS: salary_for_role -> ${salRes.result.structuredContent.figure?.median || "ok"}`);

    const guideRes = await request(7, "tools/call", { name: "get_market_salary_guide", arguments: { field: "software" } });
    assert.ok(guideRes.result?.structuredContent?.url, "Expected get_market_salary_guide citation url");
    console.log(`PASS: get_market_salary_guide -> ${guideRes.result.structuredContent.url}`);

    const demandRes = await request(8, "tools/call", {
      name: "preview_candidate_demand",
      arguments: { role: "Backend Engineer", skills: "TypeScript, PostgreSQL", country: "US" },
    });
    const demandData = demandRes.result?.structuredContent;
    assert.ok(demandData?.availability_tier, "Expected preview_candidate_demand availability_tier");
    assert.equal(demandData?.employers_url, "https://tivrin.com/employers", "Expected employers_url");
    assert.ok(demandData?.direct_post_url && demandData?.whatsapp_post_url, "Expected post links");
    assertZeroPii(demandRes.result, "stdio preview_candidate_demand");
    console.log(`PASS: preview_candidate_demand -> tier=${demandData.availability_tier}, pool_floor=${demandData.approx_pool_floor} (0% PII)`);

    const draftRes = await request(9, "tools/call", {
      name: "draft_job_post_link",
      arguments: { role_title: "Backend Engineer", location: "London, UK", skills: "TypeScript, PostgreSQL" },
    });
    const draftData = draftRes.result?.structuredContent;
    assert.ok(draftData?.brief && draftData?.post_url && draftData?.hire_post_url && draftData?.whatsapp_post_url, "Expected structured brief and publish links");
    assertZeroPii(draftRes.result, "stdio draft_job_post_link");
    console.log(`PASS: draft_job_post_link -> ${draftData.hire_post_url}`);

    const sampleRes = await request(10, "tools/call", {
      name: "sample_vetted_candidates",
      arguments: { role: "Backend Engineer", notice_max_days: 30, limit: 5 },
    });
    const sampleData = sampleRes.result?.structuredContent;
    assert.equal(sampleData?.min_exact_match_display, 25, "Expected min_exact_match_display = 25");
    assert.ok(Array.isArray(sampleData?.candidates), "Expected candidates array");
    assertZeroBlindPii(sampleData?.candidates || [], "stdio sample_vetted_candidates");
    console.log(`PASS: sample_vetted_candidates -> ${sampleData.candidates.length} anonymized cards (0% PII)`);

    const blindRes = await request(11, "tools/call", {
      name: "generate_blind_shortlist_link",
      arguments: { role_prompt: "Senior Backend Engineer TypeScript PostgreSQL", notice_max_days: 30 },
    });
    const blindData = blindRes.result?.structuredContent;
    assert.ok(blindData?.token && blindData?.share_url?.includes("/hire/share/"), "Expected 72h blind shortlist share_url");
    assert.ok(Array.isArray(blindData?.cards), "Expected blind shortlist cards array");
    assertZeroBlindPii(blindData?.cards || [], "stdio generate_blind_shortlist_link");
    console.log(`PASS: generate_blind_shortlist_link -> ${blindData.share_url} (${blindData.cards.length} cards, 0% PII)`);
  } finally {
    child.stdin.end();
    child.kill("SIGTERM");
  }
}

async function main() {
  validateServerJson();
  validateCliInitAndTemplates();
  testCliLiveCommands();
  await testStdioProxy();
  console.log("ALL E2E CHECKS PASSED.");
}

main().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Tivrin Slack & Discord Daily Verified Job Alert Bot
 * Zero external dependencies — runs on Node 20+ locally or via GitHub Actions.
 *
 * Environment variables:
 *   SLACK_WEBHOOK_URL    Optional Slack Incoming Webhook URL
 *   DISCORD_WEBHOOK_URL  Optional Discord Webhook URL
 *   TIVRIN_COUNTRY       Country filter: REMOTE, US, GB, AE, SA, IN (default: REMOTE)
 *   TIVRIN_FIELD         Field filter: software, data-science, finance, product, etc. (default: software)
 *   TIVRIN_QUERY         Optional search keyword (e.g. "AI Engineer")
 *   TIVRIN_LIMIT         Number of roles to include (default: 8, max: 15)
 *
 * Usage:
 *   node bot.mjs --dry-run
 *   SLACK_WEBHOOK_URL=https://hooks.slack.com/... node bot.mjs
 *   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/... node bot.mjs
 */

const MCP_URL = "https://tivrin.com/mcp/public";
const DRY_RUN = process.argv.includes("--dry-run");
const COUNTRY = (process.env.TIVRIN_COUNTRY || "REMOTE").toUpperCase();
const FIELD = process.env.TIVRIN_FIELD || "software";
const QUERY = process.env.TIVRIN_QUERY || "";
const LIMIT = Math.min(15, Math.max(1, Number(process.env.TIVRIN_LIMIT || 8)));
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL || "";
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";

async function fetchJobs() {
  const args = { country: COUNTRY, field: FIELD, posted_within_days: 14, limit: LIMIT };
  if (QUERY) args.query = QUERY;
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "User-Agent": "TivrinAlertBot/1.0 (+https://github.com/tivrin/tivrin-mcp-server)",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search_jobs", arguments: args },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Tivrin MCP HTTP ${res.status}`);
  const data = await res.json();
  return data?.result?.structuredContent?.jobs || [];
}

function buildSlackPayload(jobs) {
  const blocks = [
    {
      type: "header",
      text: { type: "plain_text", text: `Fresh Verified ${COUNTRY} Jobs (${FIELD}) — Tivrin` },
    },
    ...jobs.map((j) => ({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*${j.employer}* — <https://tivrin.com/c/ai/${j.job_id}|${j.title}>\n${j.location || COUNTRY}${j.pay ? ` · *${j.pay}*` : ""}${j.work_mode ? ` · ${j.work_mode}` : ""}`,
      },
    })),
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: "Powered by <https://tivrin.com|Tivrin> · <https://tivrin.com/extension|1-Click Auto-Apply Extension>",
        },
      ],
    },
  ];
  return { text: `Fresh Verified ${COUNTRY} Jobs via Tivrin`, blocks };
}

function buildDiscordPayload(jobs) {
  return {
    username: "Tivrin Job Alerts",
    embeds: [
      {
        title: `Fresh Verified ${COUNTRY} Jobs (${FIELD})`,
        url: "https://tivrin.com/jobs",
        color: 16436245,
        fields: jobs.slice(0, 10).map((j) => ({
          name: `${j.employer} — ${j.title}`.slice(0, 256),
          value: `${j.location || COUNTRY}${j.pay ? ` · **${j.pay}**` : ""} · [Apply on Tivrin](https://tivrin.com/c/ai/${j.job_id})`,
        })),
        footer: { text: "Tivrin — Apply to any job in 1 click · tivrin.com/extension" },
      },
    ],
  };
}

async function main() {
  const jobs = await fetchJobs();
  if (!jobs.length) {
    console.log("No matching jobs returned for current filter.");
    return;
  }
  const slackPayload = buildSlackPayload(jobs);
  const discordPayload = buildDiscordPayload(jobs);

  if (DRY_RUN || (!SLACK_WEBHOOK_URL && !DISCORD_WEBHOOK_URL)) {
    console.log(JSON.stringify({ dry_run: true, count: jobs.length, slack: slackPayload, discord: discordPayload }, null, 2));
    return;
  }

  if (SLACK_WEBHOOK_URL) {
    const r = await fetch(SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(slackPayload),
    });
    if (!r.ok) throw new Error(`Slack webhook failed: HTTP ${r.status}`);
    console.log(`Posted ${jobs.length} jobs to Slack.`);
  }

  if (DISCORD_WEBHOOK_URL) {
    const r = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(discordPayload),
    });
    if (!r.ok) throw new Error(`Discord webhook failed: HTTP ${r.status}`);
    console.log(`Posted ${jobs.length} jobs to Discord.`);
  }
}

main().catch((err) => {
  console.error("Bot error:", err);
  process.exit(1);
});

# n8n Integration — Tivrin Daily Verified Job Alerts

Import [`tivrin-daily-job-alerts-workflow.json`](tivrin-daily-job-alerts-workflow.json) directly into any self-hosted or cloud **n8n** instance (**Workflows -> Import from File**).

## Setup (60 seconds)
1. Zero API keys required for Tivrin — the workflow queries `https://tivrin.com/mcp/public` via Streamable HTTP JSON-RPC.
2. Customize `country` (`REMOTE`, `US`, `GB`, `AE`, `SA`, `IN`), `field` (`software`, `data-science`, `finance`, `product`, `consulting`, etc.), or `job_type` (`Internship`, `Full-time`) inside the **Query Tivrin Public MCP** node.
3. Set the `SLACK_OR_DISCORD_WEBHOOK_URL` environment variable (or swap the final node for Telegram, Email, Notion, or Google Sheets).
4. Activate the schedule trigger.

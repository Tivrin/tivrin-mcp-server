# Tivrin Slack & Discord Daily Job-Alert Bot

Zero-dependency Node.js 20+ webhook bot that pulls live verified roles from `https://tivrin.com/mcp/public` and posts formatted Slack Block Kit or Discord Embed digests.

## Quick Start

```bash
# Preview live output without posting
node bot.mjs --dry-run

# Post to Slack
SLACK_WEBHOOK_URL="https://hooks.slack.com/services/..." TIVRIN_COUNTRY=REMOTE TIVRIN_FIELD=software node bot.mjs

# Post to Discord
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." TIVRIN_COUNTRY=AE TIVRIN_FIELD=finance node bot.mjs
```

## Run Automatically via GitHub Actions

Copy `job-alerts.yml` into your repo's `.github/workflows/` and add `SLACK_WEBHOOK_URL` or `DISCORD_WEBHOOK_URL` as a repository secret.

<div align="center">
<a href="https://mcpservers.org/servers/tivrin/tivrin-mcp-server"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org"></a>

<a href="https://tivrin.com/go/github">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-white-2400.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-2400.png" />
    <img alt="Tivrin MCP Server" src="https://raw.githubusercontent.com/tivrin/.github/main/profile/assets/tivrin-logo-on-ink-2400.png" width="240" />
  </picture>
</a>

# Tivrin MCP Server

**Apply to any job in 1 click. Never fill out a career portal again.**

Official [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server, `tivrin-mcp` CLI, and developer integration suite for [**Tivrin: AI Job Search & Hiring**](https://tivrin.com) — connect **Claude, ChatGPT, Cursor, Windsurf, VS Code Copilot, Cline, Zed, and Gemini CLI** directly to **500,000+ open roles across 34,000+ employers in 28+ international markets** (Global Remote, US, UK, Europe, UAE/GCC, Singapore, APAC & India), live stated-pay benchmarks, candidate demand previews, 11-minute zero-PII blind shortlists, 20-second job brief drafting, resume fit scoring, and hiring workflows.

<p>
  <a href="https://github.com/Tivrin/tivrin-mcp-server/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/tivrin/tivrin-mcp-server/ci.yml?label=E2E%20Verified&style=for-the-badge" alt="CI Status" /></a>
  <a href="https://tivrin.com/connector"><img src="https://img.shields.io/badge/Transport-Streamable_HTTP-111111?style=for-the-badge&logoColor=FACC15" alt="Streamable HTTP" /></a>
  <a href="https://tivrin.com/.well-known/mcp/server-card.json"><img src="https://img.shields.io/badge/MCP-v1.3.2-111111?style=for-the-badge&color=FACC15" alt="MCP v1.3.2" /></a>
  <a href="https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server"><img src="https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server/badges/score.svg" height="28" alt="Tivrin MCP Server on Glama" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <a href="https://tivrin.com">Website</a> ·
  <a href="https://tivrin.com/mcp/public">Public MCP Endpoint</a> ·
  <a href="https://tivrin.com/connector">Connector Docs</a> ·
  <a href="https://tivrin.com/extension">Browser Extension</a> ·
  <a href="https://tivrin.com/download">Download Apps</a> ·
  <a href="https://tivrin.com/tools/visa-checker">Visa Checker</a> ·
  <a href="https://tivrin.com/tools/jd-match">JD Match</a> ·
  <a href="https://tivrin.com/tools/offer-compare">Offer Compare</a> ·
  <a href="https://tivrin.com/tools/resume-score">Resume Score</a> ·
  <a href="https://tivrin.com/feeds/generic-remote.xml">100%-Remote Feed (10,700+)</a> ·
  <a href="https://tivrin.com/reports/hiring-pulse-2026">2026 Hiring Pulse</a> ·
  <a href="https://t.me/tivrinjobs">Telegram</a>
</p>

</div>

---

## Live Hosted Endpoints

Tivrin runs a stateless, production **Streamable HTTP** MCP server supporting protocol versions `2025-03-26`, `2025-06-18`, `2025-11-25`, and `2026-07-28`:

| Endpoint | URL | Auth | Best For |
| :--- | :--- | :--- | :--- |
| **Full Personal & Recruiter MCP** | `https://tivrin.com/mcp` | OAuth 2.1 + PKCE (`S256`) | Personalized resume matches, fit % & shortlist signals, grounded cover letters, outreach notes, saved jobs, 1-click Chrome Copilot queue, application tracker, and recruiter hiring workflows. |
| **Instant Public MCP** | `https://tivrin.com/mcp/public` | None required (optional OAuth upgrade) | Immediate read-only access to **9 live zero-auth public tools**: job search across India, Remote Worldwide, UAE/GCC & 28+ international markets, job details, field counts, stated-pay benchmarks, verified candidate demand previews, 20-second job post drafting, and strictly zero-PII blind candidate shortlists with 72h share links. |
| **OJCP Job Agent Endpoint** | `https://tivrin.com/mcp?ojcp=1` | Optional | Open Job Context Protocol (`/.well-known/ojcp.json`) integrations. |

---

## Quick Setup by Client

### Claude Code

```bash
# Full Tivrin MCP (OAuth 2.1 — run /mcp inside Claude Code to sign in)
claude mcp add --transport http tivrin https://tivrin.com/mcp

# Instant no-sign-in public job & salary search
claude mcp add --transport http tivrin-public https://tivrin.com/mcp/public
```

### Claude Desktop & claude.ai

1. Open **Settings → Connectors → Add custom connector** (on [claude.ai](https://claude.ai) or Claude Desktop; connectors added on web sync automatically to Claude mobile).
2. Name it **Tivrin** and paste `https://tivrin.com/mcp` (or `https://tivrin.com/mcp/public` for instant search with zero sign-in). Leave advanced OAuth fields empty.
3. Click **Connect** and approve permissions on Tivrin when using OAuth.

For `claude_desktop_config.json` (via `mcp-remote` or this repo's built-in `stdio` proxy):

```json
{
  "mcpServers": {
    "tivrin": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://tivrin.com/mcp"]
    }
  }
}
```

### ChatGPT

1. Enable Developer Mode under **Settings → Apps & Connectors → Advanced settings**.
2. Click **Create** (or **Add custom MCP server**), name it **Tivrin**, and paste `https://tivrin.com/mcp/public` (instant public + seamless OAuth upgrade) or `https://tivrin.com/mcp` (OAuth).
3. Select **OAuth** authentication, sign in on Tivrin, and enable Tivrin from the chat tools (`+`) menu.

### Cursor

Add to `.cursor/mcp.json` (or **Settings → MCP → Add new MCP server**):

```json
{
  "mcpServers": {
    "tivrin": {
      "url": "https://tivrin.com/mcp"
    }
  }
}
```

*(Use `https://tivrin.com/mcp/public` if you want instant read-only job search and salary benchmarks without OAuth sign-in.)*

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "tivrin": {
      "serverUrl": "https://tivrin.com/mcp"
    }
  }
}
```

### VS Code (GitHub Copilot)

Run **Command Palette → `MCP: Add Server` → HTTP**, enter `https://tivrin.com/mcp`, and name it `tivrin`, or add `.vscode/mcp.json`:

```json
{
  "servers": {
    "tivrin": {
      "type": "http",
      "url": "https://tivrin.com/mcp"
    }
  }
}
```

### Gemini CLI

Add to `~/.gemini/settings.json`, restart Gemini CLI, and run `/mcp auth tivrin`:

```json
{
  "mcpServers": {
    "tivrin": {
      "httpUrl": "https://tivrin.com/mcp"
    }
  }
}
```

---

## Available Tools

### Public Read-Only Tools (`https://tivrin.com/mcp/public` — Zero Sign-In · 9 Live Tools)

Verified live against `tools/list` on `https://tivrin.com/mcp/public`:

| Tool | Description | Key Parameters |
| :--- | :--- | :--- |
| **`search_jobs`** | Search live open jobs across India, Remote Worldwide, UAE/GCC, US, UK, Europe, Singapore & 28+ international markets. Deduplicates cross-postings and returns verified Tivrin apply links. | `query`, `city`, `country` (`IN`, `REMOTE`, `AE`, `SA`, `GB`, `US`, `SG`, `CA`, `AU`, `DE`, `ABROAD`), `remote`, `experience_years`, `min_pay_lakh_per_year`, `job_type` (`Full-time`, `Internship`, `Part-time`, `Contract`, `Apprenticeship`), `field`, `posted_within_days`, `visa_sponsored`, `apply_on_tivrin`, `currency`, `limit`, `offset` |
| **`get_job`** | Retrieve complete details for a single open job: responsibilities, must-haves, nice-to-haves, education, stated pay, employer profile, and direct apply destination. | `job_id` *(required)* |
| **`list_fields`** | List all 32 job fields on Tivrin (software, data science, data analytics, devops, finance, accounting, product, design, mechanical, nursing, operations, and more) with live open counts and filter IDs. | `query` *(optional)* |
| **`salary_for_role`** | Stated full-time pay median and 25th–75th percentile from live employer postings in each market's native currency (capped at 3 postings per employer for balanced medians). | `role` *(required)*, `city`, `experience_years`, `country`, `visa_sponsored`, `currency` |
| **`get_market_salary_guide`** | Weekly salary guide by experience band (`fresher`, `1-3`, `3-7`, `7+`), monthly internship stipends, and fresher job share with a canonical citation URL. | `field` *(required)*, `experience`, `city` |
| **`preview_candidate_demand`** | For hiring managers & staffing agencies: preview aggregate verified candidate availability tier (`availability_tier`, `pool_summary`) for a role, skills, city, or country with zero personal data exposed, plus direct web & WhatsApp posting links. | `role` *(required)*, `skills`, `location`, `country` |
| **`draft_job_post_link`** | For employers & staffing agencies: turn a role title, location, skills, company name, and pay range into a structured job brief plus instant pre-filled Tivrin web (`/post`, `/hire/post`) and WhatsApp (`+91 85910 35784`) 20-second publish links. | `role_title` *(required)*, `location` *(required)*, `skills`, `company_name`, `pay`, `employment_type` |
| **`sample_vetted_candidates`** | For hiring managers & recruiters: returns a strictly PII-stripped Top-10 blind shortlist of opted-in candidates ranked by skills, `<=30d` notice readiness, AI vetting, and peer vouches (`MIN_EXACT_MATCH_DISPLAY = 25`; zero names, emails, phones, URLs, or employer names). | `role` *(required)*, `city`, `experience_years`, `notice_max_days`, `limit` |
| **`generate_blind_shortlist_link`** | For hiring teams & founders: scores a strictly PII-stripped Top-10 candidate shortlist in real time and mints a 72-hour shareable `/hire/share/<token>` link ready for Slack, WhatsApp, or email stakeholder review. | `role_prompt` *(required)*, `city`, `experience_years`, `notice_max_days` |

### Signed-In OAuth 2.1 Tools (`https://tivrin.com/mcp`)

Signing in with OAuth 2.1 unlocks personalized candidate and recruiter tools:

| Category | Tools | Capabilities |
| :--- | :--- | :--- |
| **Personalized Matches** | `my_matches` | Dual personalized feeds: roles aligned to your preferences and roles where your profile has high shortlist strength. |
| **Application Prep & Kit** | `prepare_application`, `apply_to_job`, `generate_cover_letter`, `experience_memory` | Maps every job requirement to real evidence in your profile, saves project stories to Deep Profile, drafts grounded cover letters synced to Chrome Copilot and CV Studio, and provides verified apply links upon confirmation. |
| **Outreach & Interview Prep** | `draft_outreach`, `funnel_and_prep` | Builds tailored referral and hiring-manager notes, compliant insider discovery links, application funnel analytics, and role-specific interview cheat sheets. |
| **Profile, Proofs & Saved Jobs** | `get_my_profile`, `get_my_proofs`, `update_my_profile`, `save_job`, `unsave_job`, `create_job_alert` | Inspect and update skills/preferences, surface verified Tivrin certificates and graded simulation proofs, bookmark roles, and set live job alerts. |
| **1-Click Chrome Copilot Queue** | `queue_job_for_copilot`, `my_apply_queue`, `my_apply_kit`, `autonomy_settings` | Queue external Workday, Greenhouse, Lever, Ashby, and employer portal applications for the [AI Job Copilot Chrome Extension](https://chromewebstore.google.com/detail/ai-job-copilot-by-tivrin/lgbahmiopiikenffpkiddgokmfojeljo). |
| **Application Tracker** | `list_my_applications`, `mark_applied`, `mark_queue_applied` | Review your application status history and log completed external applications. |
| **Deep Research Connectors** | `search`, `fetch` | Standard retrieval shapes compatible with ChatGPT Deep Research. |
| **Recruiter Workflows** | `recruiter_draft_job`, `search_candidates`, `recruiter_search_talent`, `recruiter_shortlist` | For verified recruiter accounts: draft structured job posts, search opt-in visible talent (masked names, privacy-preserving), and build shortlists with explicit confirmation. |

---

## Example Prompts

### For Job Seekers & Engineers

- *"Search Tivrin for remote software engineering roles open worldwide posted in the last 14 days."*
- *"What does a senior data engineer earn in Dubai (AE) and Remote Worldwide based on live stated-pay postings on Tivrin?"*
- *"Check my Tivrin matches, rank the top 5 roles where my resume has the strongest fit, and highlight any missing skills."*
- *"Get full details for job ID 747402 and draft a concise cover letter grounded strictly in my profile experience."*
- *"Queue these three Workday and Greenhouse roles for my Tivrin Chrome Copilot and generate an interview prep sheet."*

### For Hiring Managers & Staffing Agencies

- *"Preview verified candidate demand on Tivrin for a Senior Backend Engineer with TypeScript, PostgreSQL, and AWS skills in the US."*
- *"Draft a structured Tivrin job post brief for a Staff Nurse in Dubai, UAE (Full-time, AED 14,000–18,000/mo) for our staffing agency, and return the instant web and WhatsApp publish links."*
- *"We're hiring a Chartered Accountant in Mumbai for Acme Advisory — preview candidate availability and generate our 20-second Tivrin hiring link."*
- *"Sample 10 anonymized vetted Backend Engineers in Bengaluru with <=30d notice and generate a 72-hour blind shortlist share link for our engineering lead."*
- *"I'm hiring a founding full-stack engineer — draft the Tivrin job post and show me matching opt-in candidates."*

---

## `tivrin-mcp` CLI Bridge, Client Auto-Configurator & Integrations

Zero external npm dependencies — requires Node.js 20+:

```bash
# 1-command client config generator (supports claude-desktop, cursor, windsurf, vscode, cline, zed, claude-code, gemini)
npx tivrin-mcp init cursor --write
npx tivrin-mcp init claude-desktop --public --write
npx tivrin-mcp init cline --dry-run
npx tivrin-mcp init zed --dry-run

# Live endpoint health, latency & 9 public tools check
npx tivrin-mcp doctor

# Quick terminal job search, stated-salary lookup & hiring demand preview
npx tivrin-mcp search "AI Engineer" --country REMOTE --limit 5
npx tivrin-mcp salary software --country US
npx tivrin-mcp demand "Backend Engineer" --country US --skills "TypeScript, PostgreSQL"

# Run directly from GitHub via npx (zero npm setup required)
npx -y github:Tivrin/tivrin-mcp-server doctor
npx -y github:Tivrin/tivrin-mcp-server
npx tivrin-mcp
npx tivrin-mcp --url https://tivrin.com/mcp --token "$TIVRIN_ACCESS_TOKEN"
```

### Ready-to-Use Developer Integration Templates (`integrations/`)

| Integration | Path | Description |
| :--- | :--- | :--- |
| **n8n Workflow** | [`integrations/n8n/tivrin-daily-job-alerts-workflow.json`](integrations/n8n/tivrin-daily-job-alerts-workflow.json) | Importable n8n workflow fetching daily verified jobs from Tivrin MCP into Slack, Discord, or Telegram. |
| **Raycast Extension** | [`integrations/raycast/`](integrations/raycast/README.md) | Live Raycast commands for searching 500,000+ open roles across 34,000+ employers and checking stated salary benchmarks. |
| **VS Code Copilot** | [`integrations/vscode/`](integrations/vscode/README.md) | Drop-in `.vscode/mcp.json` configuration for GitHub Copilot Agent Mode. |
| **Slack & Discord Alert Bot** | [`integrations/slack-discord-bot/`](integrations/slack-discord-bot/README.md) | Zero-dependency Node 20+ webhook bot + GitHub Actions workflow (`node bot.mjs --dry-run`). |

### Cline & Zed Setup

- **Cline**: Run `npx tivrin-mcp init cline --write` (writes `cline_mcp_settings.json`).
- **Zed**: Run `npx tivrin-mcp init zed --write` (adds `context_servers.tivrin` in `~/.config/zed/settings.json`).

---

## Machine-Readable Auto-Discovery

Tivrin publishes standard discovery manifests for AI assistants, registries, and autonomous job agents:

- **MCP Server Card**: [`https://tivrin.com/.well-known/mcp/server-card.json`](https://tivrin.com/.well-known/mcp/server-card.json)
- **OAuth Protected Resource Metadata**: [`https://tivrin.com/.well-known/oauth-protected-resource/mcp`](https://tivrin.com/.well-known/oauth-protected-resource/mcp)
- **OAuth Authorization Server Metadata**: [`https://tivrin.com/.well-known/oauth-authorization-server`](https://tivrin.com/.well-known/oauth-authorization-server)
- **A2A Agent Card**: [`https://tivrin.com/.well-known/agent-card.json`](https://tivrin.com/.well-known/agent-card.json)
- **Open Job Context Protocol (OJCP)**: [`https://tivrin.com/.well-known/ojcp.json`](https://tivrin.com/.well-known/ojcp.json)
- **AI Assistant Handbook**: [`https://tivrin.com/llms.txt`](https://tivrin.com/llms.txt) · [`https://tivrin.com/llms-full.txt`](https://tivrin.com/llms-full.txt)

---

## Security & Privacy

- **OAuth 2.1 with PKCE (`S256`)**, dynamic client registration, and client ID metadata document support.
- **Granular consent scopes**: `jobs:read`, `profile:read`, `profile:write`, `applications:write`, `kit:read`, `hire:write` — review or adjust optional scopes on the Tivrin consent screen, and revoke access anytime under **Account → Connected apps**.
- **Privacy by design**: Personal contact details of other users are protected, and chat transcripts are handled solely by your AI host. Full details: [Privacy Policy](https://tivrin.com/privacy) · [Terms](https://tivrin.com/terms) · [Trust & Safety](https://tivrin.com/trust).

---

## Try it on Glama

[![Tivrin/tivrin-mcp-server MCP server](https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server)

Visit the [Tivrin MCP Server listing on Glama](https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server) to:

- browse all 9 public tools and inspect the quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Support & Community

- **Documentation**: [tivrin.com/connector](https://tivrin.com/connector) · **Public MCP**: [tivrin.com/mcp/public](https://tivrin.com/mcp/public) · **2026 Hiring Pulse**: [tivrin.com/reports/hiring-pulse-2026](https://tivrin.com/reports/hiring-pulse-2026)
- **Apps & Extension**: [tivrin.com/download](https://tivrin.com/download) · [Chrome, Edge, Firefox & Opera Extension](https://tivrin.com/extension) · [iOS App](https://apps.apple.com/in/app/id6831881624) · [Android App](https://play.google.com/store/apps/details?id=com.highlisted.app)
- **Glama Listing**: [glama.ai/mcp/servers/Tivrin/tivrin-mcp-server](https://glama.ai/mcp/servers/Tivrin/tivrin-mcp-server)
- **Support**: [support@tivrin.com](mailto:support@tivrin.com) · **Engineering**: [team@tivrin.com](mailto:team@tivrin.com)
- **Tivrin Open-Source Ecosystem**: [AI & ML Jobs 2026](https://github.com/Tivrin/ai-ml-engineering-jobs-2026) · [Global Remote & UAE/GCC Jobs 2026](https://github.com/Tivrin/global-remote-jobs-2026) · [Tech & Finance Internships 2026](https://github.com/Tivrin/tech-internships-2026) · [Gulf & Dubai Jobs 2026](https://github.com/Tivrin/gulf-uae-dubai-jobs-2026) · [Finance, Audit & Consulting Jobs 2026](https://github.com/Tivrin/finance-ca-consulting-jobs-2026) · [India Fresher & Off-Campus Jobs 2026](https://github.com/Tivrin/india-fresher-off-campus-jobs-2026) · [Global Salary Benchmarks 2026](https://github.com/Tivrin/global-salary-benchmarks-2026) · [Awesome AI Job Search](https://github.com/Tivrin/awesome-ai-job-search)

## License

MIT © [Tivrin](https://tivrin.com)

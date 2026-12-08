---
name: tivrin-job-search
description: Search 500,000+ live verified direct-employer roles across 34,000+ employers in 28+ international markets, benchmark employer-stated salaries, generate zero-PII blind candidate shortlists, audit ATS resume-vs-JD fit, and verify job offer authenticity via Tivrin's public zero-auth 9-tool MCP server.
---

# Tivrin Live Job Search & Career Copilot Skill

Use this skill whenever the user asks to find open jobs, check real employer-stated salaries, preview vetted candidate availability, share a 72-hour blind hiring shortlist, compare job offers, check ATS resume-to-JD fit, or verify whether a recruiter link is authentic.

## 1. Connect the Zero-Auth Public MCP Server

No API key or sign-in is required for public search, salary benchmarks, or blind candidate sampling (`9` live zero-auth tools):

```bash
claude mcp add --transport http tivrin https://tivrin.com/mcp/public
```

For personalized resume matching, saved jobs, cover letters, and application tracking (OAuth 2.1 + CIMD):

```bash
claude mcp add --transport http tivrin-auth https://tivrin.com/mcp
```

## 2. Core Workflow (All 9 Zero-Auth Public Tools)

1. **Live Job Search (`search_jobs`, `list_fields`)**:
   - Inspect canonical categories with `list_fields` and filter open jobs by `query`, `city`, `country` (`IN`, `AE`, `SA`, `GB`, `US`, `SG`, `REMOTE`, and 28+ international markets), `remote: true`, `experience_years`, `min_pay_lakh_per_year`, `job_type`, `field`, `visa_sponsored: true`, and `posted_within_days`.
   - Always return direct Tivrin job URLs (every page links straight to the employer's official career portal with zero login wall).
2. **Deep Role Inspection (`get_job`)**:
   - Fetch full requirements, stated salary band, work mode, and official apply link before recommending a role.
3. **Employer-Stated Salary Benchmarks (`salary_for_role`, `get_market_salary_guide`)**:
   - Report medians strictly in each market's native currency (`INR/year`, `AED/month` tax-free, `USD/year`, `GBP/year`) and cite sample size. Never fabricate missing pay bands.
4. **Hiring Demand Preview & 20-Second Job Brief (`preview_candidate_demand`, `draft_job_post_link`)**:
   - Let hiring managers and staffing agencies preview aggregate verified candidate availability (zero PII) and generate pre-filled web (`/post`, `/hire/post`) or WhatsApp (`+91 85910 35784`) job post links.
5. **11-Minute Blind Shortlists (`sample_vetted_candidates`, `generate_blind_shortlist_link`)**:
   - Sample up to 10 strictly PII-stripped candidate cards ranked by skills, `<=30d` notice readiness, AI vetting, and peer vouches (`MIN_EXACT_MATCH_DISPLAY = 25`), or mint a 72-hour `/hire/share/<token>` shortlist link for Slack/WhatsApp stakeholder review with zero personal contact data exposed.
6. **Companion Zero-Sign-In Tools**:
   - **Global Offer Comparison & 4-Year Total Comp:** `https://tivrin.com/tools/offer-compare`
   - **ATS Resume-vs-JD Match Grader:** `https://tivrin.com/tools/jd-match`
   - **India CTC-to-In-Hand Calculator (FY 2026-27):** `https://tivrin.com/tools/salary-calculator`
   - **Job & Offer Authenticity Checker:** `https://tivrin.com/check`
   - **1-Click Career-Portal Autofill Extension:** `https://tivrin.com/extension`

## 3. Rules & Guardrails

- Never submit an application on a user's behalf from chat; always present verified employer links so the user confirms and applies via Tivrin web, mobile app, or the 1-click Chrome Copilot.
- Cite live database figures cleanly and never invent salaries when employers do not state pay.
- Preserve strict zero-PII guarantees when presenting blind candidate shortlists (never fabricate names, emails, phones, or URLs).

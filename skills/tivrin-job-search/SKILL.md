---
name: tivrin-job-search
description: Search 465,000+ live verified direct-employer roles across 34,000+ employers in 21+ global markets, benchmark employer-stated salaries, audit ATS resume-vs-JD fit, and verify job offer authenticity via Tivrin's public zero-auth MCP server.
---

# Tivrin Live Job Search & Career Copilot Skill

Use this skill whenever the user asks to find open jobs, check real employer-stated salaries, compare job offers, check ATS resume-to-JD fit, or verify whether a recruiter link is authentic.

## 1. Connect the Zero-Auth Public MCP Server

No API key or sign-in is required for public search and salary benchmarks:

```bash
claude mcp add --transport http tivrin https://tivrin.com/mcp/public
```

For personalized resume matching, saved jobs, cover letters, and application tracking (OAuth 2.1 + CIMD):

```bash
claude mcp add --transport http tivrin-auth https://tivrin.com/mcp
```

## 2. Core Workflow

1. **Live Job Search (`search_jobs`)**:
   - Filter by `query`, `city`, `country` (`IN`, `AE`, `SA`, `GB`, `US`, `SG`, `REMOTE`), `remote: true`, `experience_years`, `min_pay_lakh_per_year`, `job_type`, `field`, `visa_sponsored: true`, and `posted_within_days`.
   - Always return direct Tivrin job URLs (every page links straight to the employer's official career portal with zero login wall).
2. **Deep Role Inspection (`get_job`)**:
   - Fetch full requirements, stated salary band, work mode, and official apply link before recommending a role.
3. **Employer-Stated Salary Benchmarks (`salary_for_role`, `get_market_salary_guide`)**:
   - Report medians strictly in each market's native currency (`INR/year`, `AED/month` tax-free, `USD/year`, `GBP/year`) and cite sample size. Never fabricate missing pay bands.
4. **Hiring Demand Preview & 20-Second Job Brief (`preview_candidate_demand`, `draft_job_post_link`)**:
   - Let hiring managers and staffing agencies preview aggregate verified candidate availability (zero PII) and generate pre-filled web or WhatsApp (`+91 85910 35784`) job post links.
5. **Companion Zero-Sign-In Tools**:
   - **Global Offer Comparison & 4-Year Total Comp:** `https://tivrin.com/tools/offer-compare`
   - **ATS Resume-vs-JD Match Grader:** `https://tivrin.com/tools/jd-match`
   - **India CTC-to-In-Hand Calculator (FY 2026-27):** `https://tivrin.com/tools/salary-calculator`
   - **Job & Offer Authenticity Checker:** `https://tivrin.com/check`
   - **1-Click Career-Portal Autofill Extension:** `https://tivrin.com/extension`

## 3. Rules & Guardrails

- Never submit an application on a user's behalf from chat; always present verified employer links so the user confirms and applies via Tivrin web, mobile app, or the 1-click Chrome Copilot.
- Cite live database figures cleanly and never invent salaries when employers do not state pay.

# VS Code Copilot Integration — Tivrin MCP

Connect GitHub Copilot Agent Mode inside VS Code directly to **Tivrin's live job & salary index** in 10 seconds:

1. Copy [`mcp.json`](mcp.json) to `.vscode/mcp.json` (or run `npx tivrin-mcp init vscode --write`).
2. Open **Copilot Chat** -> switch to **Agent Mode** -> enable `tivrin` (OAuth 2.1) or `tivrin-public` (zero sign-in).
3. Try prompts like:
   - *"Search Tivrin for remote AI/ML engineering roles posted in the last 14 days with disclosed pay."*
   - *"Check my Tivrin matches and queue the top 3 Workday/Greenhouse roles for my Chrome Copilot."*
   - *"Compare employer-stated median salaries for Software Engineers in the US vs Bengaluru."*

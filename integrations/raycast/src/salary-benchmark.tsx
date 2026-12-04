import { Action, ActionPanel, Detail, Form } from "@raycast/api";
import { useState } from "react";

interface SalaryResult {
  role?: string;
  country?: string;
  currency?: string;
  figure?: { median?: string; middle_half?: string; posts?: number; per?: string };
  source?: string;
  url?: string;
}

export default function SalaryBenchmarkCommand() {
  const [result, setResult] = useState<SalaryResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(values: { role: string; country: string; city: string }) {
    setLoading(true);
    try {
      const args: Record<string, string> = { role: values.role || "software" };
      if (values.country) args.country = values.country;
      if (values.city?.trim()) args.city = values.city.trim();

      const res = await fetch("https://tivrin.com/mcp/public", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: { name: "salary_for_role", arguments: args },
        }),
      });
      const data = (await res.json()) as { result?: { structuredContent?: SalaryResult } };
      setResult(data?.result?.structuredContent || {});
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    const md = result.figure?.median
      ? `# ${result.role || "Role"} (${result.country || "Market"})\n\n- **Median Stated Pay:** ${result.figure.median}\n- **25th–75th Percentile:** ${result.figure.middle_half || "N/A"}\n- **Verified Postings:** ${result.figure.posts || "N/A"}\n\n> ${result.source || "Employer-stated pay from live Tivrin postings."}`
      : `# Benchmark Summary\n\nExplore full stated-pay calculators at [tivrin.com/tools/salary-calculator](https://tivrin.com/tools/salary-calculator).`;

    return (
      <Detail
        markdown={md}
        actions={
          <ActionPanel>
            <Action.OpenInBrowser title="Open Live Salary Guide on Tivrin" url={result.url || "https://tivrin.com/tools/salary-calculator"} />
            <Action title="New Lookup" onAction={() => setResult(null)} />
          </ActionPanel>
        }
      />
    );
  }

  return (
    <Form
      isLoading={loading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Check Stated Salary" onSubmit={onSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="role" title="Role or Field" defaultValue="software" placeholder="e.g. software, data-science, finance, product" />
      <Form.Dropdown id="country" title="Market" defaultValue="US">
        <Form.Dropdown.Item value="US" title="United States (USD)" />
        <Form.Dropdown.Item value="IN" title="India (INR)" />
        <Form.Dropdown.Item value="GB" title="United Kingdom (GBP)" />
        <Form.Dropdown.Item value="AE" title="UAE (AED)" />
        <Form.Dropdown.Item value="REMOTE" title="Remote Worldwide" />
      </Form.Dropdown>
      <Form.TextField id="city" title="City (Optional)" placeholder="e.g. Bengaluru, Mumbai, London" />
    </Form>
  );
}

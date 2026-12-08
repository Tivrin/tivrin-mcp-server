import { Action, ActionPanel, Icon, List } from "@raycast/api";
import { useEffect, useState } from "react";

interface TivrinJob {
  job_id: number;
  employer: string;
  title: string;
  location?: string;
  country?: string;
  work_mode?: string;
  pay?: string;
  posted_on?: string;
}

async function searchTivrinJobs(query: string, country: string): Promise<TivrinJob[]> {
  const args: Record<string, unknown> = { limit: 20, posted_within_days: 30 };
  if (query.trim()) args.query = query.trim();
  if (country && country !== "ALL") args.country = country;

  const res = await fetch("https://tivrin.com/mcp/public", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name: "search_jobs", arguments: args },
    }),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { result?: { structuredContent?: { jobs?: TivrinJob[] } } };
  return data?.result?.structuredContent?.jobs || [];
}

export default function SearchJobsCommand() {
  const [query, setQuery] = useState("Software Engineer");
  const [country, setCountry] = useState("REMOTE");
  const [jobs, setJobs] = useState<TivrinJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const rows = await searchTivrinJobs(query, country);
        if (active) setJobs(rows);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, country]);

  return (
    <List
      isLoading={loading}
      searchText={query}
      onSearchTextChange={setQuery}
      searchBarPlaceholder="Search 500,000+ live verified roles (e.g. AI Engineer, FP&A)..."
      searchBarAccessory={
        <List.Dropdown tooltip="Market" value={country} onChange={setCountry}>
          <List.Dropdown.Item title="Remote Worldwide" value="REMOTE" />
          <List.Dropdown.Item title="United States" value="US" />
          <List.Dropdown.Item title="United Kingdom" value="GB" />
          <List.Dropdown.Item title="UAE / Dubai" value="AE" />
          <List.Dropdown.Item title="Saudi Arabia" value="SA" />
          <List.Dropdown.Item title="India" value="IN" />
          <List.Dropdown.Item title="All Markets" value="ALL" />
        </List.Dropdown>
      }
    >
      {jobs.map((job) => {
        const url = `https://tivrin.com/c/ai/${job.job_id}`;
        return (
          <List.Item
            key={job.job_id}
            icon={Icon.Briefcase}
            title={job.title}
            subtitle={job.employer}
            accessories={[
              ...(job.pay ? [{ tag: job.pay }] : []),
              { text: job.location || job.country || "Global" },
            ]}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser title="Apply on Tivrin" url={url} />
                <Action.CopyToClipboard title="Copy Job Link" content={url} />
                <Action.OpenInBrowser title="Install 1-Click Auto-Apply Extension" url="https://tivrin.com/extension" />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}

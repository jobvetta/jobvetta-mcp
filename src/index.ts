#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const DEFAULT_BASE_URL = "https://api.jobvetta.com";

export interface JobvettaConfig {
  apiKey?: string;
  baseUrl?: string;
}

export const configSchema = z.object({
  apiKey: z
    .string()
    .describe("Your Jobvetta API key (jvk_...). Generate a free key at https://www.jobvetta.com/api"),
  baseUrl: z.string().optional().describe("Optional API base URL override (defaults to https://api.jobvetta.com)"),
});

async function callJobvettaApi(
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  config: JobvettaConfig,
): Promise<unknown> {
  const apiKey = (config.apiKey || process.env.JOBVETTA_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "Missing JOBVETTA_API_KEY. Generate a free API key (25 calls/day, no credit card required) at https://www.jobvetta.com/api",
    );
  }

  const base = (config.baseUrl || process.env.JOBVETTA_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const url = new URL(`${base}${path}`);
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== "") {
      url.searchParams.set(key, String(val));
    }
  }

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: apiKey.toLowerCase().startsWith("bearer ") ? apiKey : `Bearer ${apiKey}`,
      Accept: "application/json",
      "User-Agent": "jobvetta-mcp/1.0.0",
    },
    redirect: "error",
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("Jobvetta API rejected JOBVETTA_API_KEY (HTTP 401). Verify your key at https://www.jobvetta.com/api");
    }
    if (res.status === 429) {
      throw new Error("Jobvetta API rate or daily quota limit reached (HTTP 429). Check usage or upgrade at https://www.jobvetta.com/api");
    }
    throw new Error(`Jobvetta API request failed with HTTP ${res.status}`);
  }

  return res.json();
}

export function createJobvettaServer(config: JobvettaConfig = {}): McpServer {
  const server = new McpServer({
    name: "jobvetta",
    version: "1.0.0",
  });

  server.tool(
    "search_jobs",
    "Search 6.5M+ live verified employer career-site job postings across 242 countries by role keyword, location, remote status, and recency window.",
    {
      q: z.string().optional().describe("Role title, skill, or keyword query (e.g. 'Senior Data Engineer', 'Rust')"),
      location: z.string().optional().describe("City, state, region, or country (e.g. 'San Francisco', 'London', 'India')"),
      remote: z.boolean().optional().describe("Set true to return only remote-eligible jobs"),
      days: z.number().int().min(1).max(365).optional().describe("Only jobs posted within the last N days (1-365, default 30)"),
      limit: z.number().int().min(1).max(100).optional().describe("Max results to return (1-25 free tier, up to 100 paid, default 20)"),
      offset: z.number().int().min(0).max(9999).optional().describe("Pagination offset (default 0)"),
    },
    async (args) => {
      const endpoint = args.remote ? "/v1/jobs/remote" : "/v1/jobs";
      const data = await callJobvettaApi(
        endpoint,
        {
          q: args.q,
          location: args.location,
          days: args.days ?? 30,
          limit: args.limit ?? 20,
          offset: args.offset ?? 0,
        },
        config,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    },
  );

  server.tool(
    "get_company_jobs",
    "Retrieve active job openings and B2B hiring velocity signals for a specific employer name.",
    {
      company: z.string().min(1).describe("Employer name (e.g. 'Datadog', 'Cisco Systems', 'Stripe')"),
      q: z.string().optional().describe("Optional role or department keyword filter (e.g. 'Security', 'Sales')"),
      location: z.string().optional().describe("Optional city, state, or country filter"),
      limit: z.number().int().min(1).max(100).optional().describe("Max openings to return (default 25)"),
    },
    async (args) => {
      const encodedCompany = encodeURIComponent(args.company.trim());
      const data = await callJobvettaApi(
        `/v1/companies/${encodedCompany}/jobs`,
        {
          q: args.q,
          location: args.location,
          limit: args.limit ?? 25,
        },
        config,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    },
  );

  server.tool(
    "estimate_salary",
    "Compute live P25, median (P50), and P75 base salary benchmarks from disclosed employer job postings for a role and optional location.",
    {
      q: z.string().min(1).describe("Role title or skill to benchmark (e.g. 'Staff Software Engineer')"),
      location: z.string().optional().describe("Optional city, state, or country filter"),
      days: z.number().int().min(1).max(365).optional().describe("Recency window in days (1-365, default 30)"),
    },
    async (args) => {
      const data = await callJobvettaApi(
        "/v1/jobs/salary-estimate",
        {
          q: args.q,
          location: args.location,
          days: args.days ?? 30,
        },
        config,
      );
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    },
  );

  server.tool(
    "get_job",
    "Fetch full 70+ field structured job details (description, responsibilities, qualifications, skills, salary bounds, and apply link) by job_id or 'latest'.",
    {
      job_id: z.string().min(1).describe("The job_id returned by search_jobs or get_company_jobs, or 'latest'"),
    },
    async (args) => {
      const encodedId = encodeURIComponent(args.job_id.trim());
      const data = await callJobvettaApi(`/v1/jobs/${encodedId}`, {}, config);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    },
  );

  server.tool(
    "get_usage",
    "Check current Jobvetta API plan, daily limit, and remaining quota without consuming a search credit.",
    {},
    async () => {
      const data = await callJobvettaApi("/v1/usage", {}, config);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    },
  );

  return server;
}

export default function createServer({ config }: { config?: JobvettaConfig } = {}) {
  return createJobvettaServer(config).server;
}

const isDirectExecution = (() => {
  try {
    return process.argv[1] ? realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) : false;
  } catch {
    return false;
  }
})();

if (isDirectExecution) {
  const server = createJobvettaServer();
  const transport = new StdioServerTransport();
  server.connect(transport).catch((err) => {
    console.error("Jobvetta MCP server error:", err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

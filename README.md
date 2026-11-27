# Jobvetta MCP Server (`jobvetta-mcp`)

[![jobvetta/jobvetta-mcp MCP server](https://glama.ai/mcp/servers/jobvetta/jobvetta-mcp/badges/score.svg)](https://glama.ai/mcp/servers/jobvetta/jobvetta-mcp)

Official [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server for **[Jobvetta](https://www.jobvetta.com)** - search 6.5M+ live verified employer career-site job postings across 238,000+ companies in 242 countries, inspect company hiring velocity signals, and benchmark live market salaries.

- **npm package**: [`jobvetta-mcp`](https://github.com/jobvetta/jobvetta-mcp)
- **Hosted Remote MCP (`streamable-http`)**: `https://api.jobvetta.com/mcp`
- **Free API Key (25 calls/day, no credit card)**: https://www.jobvetta.com/api

## Tools Included

| Tool | Description |
| --- | --- |
| `search_jobs` | Search live employer job postings by role/keyword (`q`), `location`, `remote` flag, `days` recency window, `limit`, and `offset`. |
| `get_company_jobs` | Retrieve active job openings and hiring velocity counts for a specific company (`Stripe`, `Datadog`, `Cisco Systems`, etc.). |
| `estimate_salary` | Compute live P25, median (P50), and P75 base salary benchmarks from disclosed employer compensation ranges. |
| `get_job` | Fetch full 70+ field structured job details (description, responsibilities, qualifications, skills, salary bounds, and apply link) by `job_id` or `latest`. |
| `get_usage` | Check current API plan, daily limit, and remaining daily quota without consuming a search credit. |

## Quick Start (Claude Desktop, Cline, Cursor, Windsurf, VS Code)

1. Generate a free API key (`jvk_...`) at **https://www.jobvetta.com/api**.
2. Add `jobvetta-mcp` to your MCP configuration:

```json
{
  "mcpServers": {
    "jobvetta": {
      "command": "npx",
      "args": ["-y", "github:jobvetta/jobvetta-mcp"],
      "env": {
        "JOBVETTA_API_KEY": "jvk_YOUR_API_KEY"
      }
    }
  }
}
```

### Remote Streamable HTTP Alternative

Clients with native Streamable HTTP support can also connect directly without Node.js:

```json
{
  "mcpServers": {
    "jobvetta": {
      "type": "streamableHttp",
      "url": "https://api.jobvetta.com/mcp",
      "headers": {
        "Authorization": "Bearer jvk_YOUR_API_KEY"
      }
    }
  }
}
```

## License

MIT

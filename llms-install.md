# Installing Jobvetta MCP Server for Cline / AI Agents

Jobvetta provides two official ways to connect:

## Option 1: Local npx MCP Server (`jobvetta-mcp` - Recommended for Cline)

1. Ask the user for their Jobvetta API key (`jvk_...`). If they do not have one yet, tell them they can generate a free key (25 requests/day, no credit card required) at `https://www.jobvetta.com/api`.
2. Add the following entry to `mcpServers` in your MCP settings JSON:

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

## Option 2: Remote Streamable HTTP MCP Endpoint

If the client supports remote `streamableHttp` servers with custom headers:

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

## Verification

Once configured, call `get_usage` (consumes zero daily search quota) or `search_jobs` with `{"q": "Data Engineer", "limit": 5}` to confirm connectivity.

# Install FxPulse x402 MCP

## Remote Streamable HTTP (Zero Install)

Add to Claude Desktop, Cursor, or Cline MCP config:

```json
{
  "mcpServers": {
    "fxpulse-x402": {
      "url": "https://fx.psyverse.fun/mcp"
    }
  }
}
```

## Local stdio MCP via npx

```json
{
  "mcpServers": {
    "fxpulse-x402": {
      "command": "npx",
      "args": ["-y", "github:gewenbo01-debug/fxpulse-x402", "--stdio"]
    }
  }
}
```

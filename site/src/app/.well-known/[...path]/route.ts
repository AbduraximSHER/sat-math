import { handleMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";

/** OAuth metadata for the MCP server; needs no database. */
const handle = (request: Request) => handleMcp(request, null);

export { handle as GET, handle as OPTIONS };

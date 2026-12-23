import { db } from "@/lib/db";
import { handleMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";

/** The read-only MCP server and its OAuth pages; see lib/mcp.ts. */
const handle = async (request: Request) => handleMcp(request, await db());

export { handle as GET, handle as POST, handle as OPTIONS };

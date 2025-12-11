import {
  CopilotRuntime,
  ExperimentalEmptyAdapter,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";

import { LangGraphAgent } from "@ag-ui/langgraph";
import { NextRequest } from "next/server";
import { InMemoryAgentRunner } from "@copilotkit/runtime/v2";

// ============================================================================
// CopilotKit v1.50 Runtime Configuration
// ============================================================================

// 1. Service Adapter
//    Use ExperimentalEmptyAdapter when routing all requests to agents.
//    For direct LLM access alongside agents, use OpenAIAdapter, AnthropicAdapter, etc.
const serviceAdapter = new ExperimentalEmptyAdapter();

// 2. Agent Runner (v1.50 Feature: Threads & Persistence)
//    - InMemoryAgentRunner: Threads persist during server session (development)
//    - SQLiteAgentRunner: Threads persist to SQLite database (requires setup)
//    - Future: Copilot Cloud/Enterprise for production persistence
const runner = new InMemoryAgentRunner();

// 3. Agent Configuration (v1.50 Feature: Multi-Agent Support)
//    Define all your agents here. Each agent can be a LangGraph agent,
//    or other supported agent types. Agents are aware of each other.
const agents = {
  // Primary agent - your main conversational agent
  sample_agent: new LangGraphAgent({
    deploymentUrl:
      process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123",
    graphId: "sample_agent",
    langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
  }),

  // 🆕 Multi-Agent Examples (uncomment to enable when you have additional agents)
  //
  // research_agent: new LangGraphAgent({
  //   deploymentUrl: process.env.RESEARCH_AGENT_URL || "http://localhost:8124",
  //   graphId: "research_agent",
  //   langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
  // }),
  //
  // coding_agent: new LangGraphAgent({
  //   deploymentUrl: process.env.CODING_AGENT_URL || "http://localhost:8125",
  //   graphId: "coding_agent",
  //   langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
  // }),
};

// 4. Create the CopilotRuntime instance
const runtime = new CopilotRuntime({
  agents,
  runner,
});

// 3. Build a Next.js API route that handles the CopilotKit runtime requests.
export const POST = async (req: NextRequest) => {
  const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
    runtime,
    serviceAdapter,
    endpoint: "/api/copilotkit",
  });

  return handleRequest(req);
};

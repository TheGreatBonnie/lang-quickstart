"use client";

import { CopilotKitCSSProperties } from "@copilotkit/react-ui";
import { useAgent, useFrontendTool } from "@copilotkit/react-core/v2";
import { useState, useEffect, useCallback } from "react";
import { z } from "zod";
import { useThread } from "./CopilotKitWrapper";
import { AgentController } from "./components/AgentController";
import { ChatHistorySidebar } from "./components/ChatHistorySidebar";

// ============================================================================
// Zod Schemas (v2 API: Type-Safe Validation)
// ============================================================================

const ThemeColorSchema = z.object({
  themeColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color (e.g., #6366f1)")
    .describe("The theme color to set. Make sure to pick nice colors."),
});

const ProverbSchema = z.object({
  proverb: z
    .string()
    .min(10, "Proverb must be at least 10 characters")
    .describe("The proverb to add. Make it witty, short and concise."),
});

const WeatherParamsSchema = z.object({
  location: z
    .string()
    .min(1, "Location is required")
    .describe("The location to get weather for"),
});

// ============================================================================
// Agent State Type
// ============================================================================

type AgentState = {
  proverbs: string[];
};

// ============================================================================
// Main Page Component
// ============================================================================

export default function CopilotKitPage() {
  const [themeColor, setThemeColor] = useState("#6366f1");
  const [showAgentController, setShowAgentController] = useState(false);
  const [showStateMonitor, setShowStateMonitor] = useState(true);

  // 🪁 Frontend Tool with v2 API (uses Zod schema for parameters)
  useFrontendTool(
    {
      name: "setThemeColor",
      description: "Set the theme color of the application",
      parameters: ThemeColorSchema,
      handler: async ({ themeColor: newColor }) => {
        setThemeColor(newColor);
        return `Theme color set to ${newColor}`;
      },
    },
    [setThemeColor]
  );

  return (
    <main
      style={{ "--copilot-kit-primary-color": themeColor } as CopilotKitCSSProperties}
    >
      {/* 📚 Chat History Sidebar */}
      <ChatHistorySidebar />

      <YourMainContent themeColor={themeColor} />

      {/* 🤖 Agent Controller Toggle */}
      <button
        onClick={() => setShowAgentController(!showAgentController)}
        className="fixed top-4 left-4 z-40 bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-full text-white font-medium shadow-lg transition-all"
      >
        {showAgentController ? "✕ Hide" : "🤖"} Agent Controller
      </button>

      {/* Agent Controller Component */}
      {showAgentController && <AgentController />}
    </main>
  );
}

// ============================================================================
// Main Content Component (using v2 useAgent hook)
// ============================================================================

function YourMainContent({ themeColor }: { themeColor: string }) {
  // 🪁 v2 API: Using useAgent hook for direct agent access
  const { agent } = useAgent({
    agentId: "sample_agent",
  });

  // Local state to mirror agent state for rendering
  const [proverbs, setProverbs] = useState<string[]>([
    "CopilotKit may be new, but it's the best thing since sliced bread.",
  ]);

  // Subscribe to agent state changes
  useEffect(() => {
    if (!agent) return;

    const subscription = agent.subscribe({
      onStateChanged: ({ state }) => {
        const agentState = state as AgentState;
        if (agentState?.proverbs) {
          setProverbs(agentState.proverbs);
        }
      },
    });

    // Initialize from agent state if available
    if (agent.state) {
      const agentState = agent.state as AgentState;
      if (agentState?.proverbs) {
        setProverbs(agentState.proverbs);
      }
    }

    return () => subscription.unsubscribe();
  }, [agent]);

  // Helper function to update proverbs in agent state
  const updateProverbs = useCallback((newProverbs: string[]) => {
    if (!agent) return;
    
    // Update both agent state (for persistence) and local state (for immediate UI)
    agent.setState({
      ...agent.state,
      proverbs: newProverbs,
    });
    setProverbs(newProverbs);
  }, [agent]);

  // 🪁 v2 API: Frontend tool for adding proverbs
  // The agent will call this tool when it generates a new proverb
  useFrontendTool(
    {
      name: "add_proverb",
      description: "Add a proverb to the list of proverbs. Call this tool EVERY TIME you generate or write a new proverb.",
      parameters: ProverbSchema,
      handler: async ({ proverb }) => {
        // Get current proverbs from agent state or local state
        const currentProverbs = (agent?.state as AgentState)?.proverbs || proverbs;
        const newProverbs = [...currentProverbs, proverb];
        updateProverbs(newProverbs);
        return `Added proverb: "${proverb}"`;
      },
    },
  );

  // Remove proverb function - also uses agent.setState()
  const removeProverb = useCallback((index: number) => {
    const currentProverbs = (agent?.state as AgentState)?.proverbs || proverbs;
    const newProverbs = currentProverbs.filter((_, i) => i !== index);
    updateProverbs(newProverbs);
  }, [agent, proverbs, updateProverbs]);

  return (
    <div
      style={{ backgroundColor: themeColor }}
      className="h-screen w-screen flex justify-center items-center flex-col transition-colors duration-300"
    >
      <div className="bg-white/20 backdrop-blur-md p-8 rounded-2xl shadow-xl max-w-2xl w-full">
        <h1 className="text-4xl font-bold text-white mb-2 text-center">
          Proverbs
        </h1>
        <p className="text-gray-200 text-center italic mb-2">
          This is a demonstrative page, but it could be anything you want! 🪁
        </p>
        <p className="text-green-200 text-center text-sm mb-6">
          ✨ Using CopilotKit v2 API: useAgent & useFrontendTool with Generative UI
        </p>
        
        {/* Agent status indicator */}
        <div className="flex justify-center mb-4">
          <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs ${
            agent?.isRunning 
              ? "bg-yellow-500/20 text-yellow-200" 
              : "bg-green-500/20 text-green-200"
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              agent?.isRunning ? "bg-yellow-400 animate-pulse" : "bg-green-400"
            }`}></span>
            Agent: {agent?.isRunning ? "Running" : "Idle"}
          </span>
        </div>

        <hr className="border-white/20 my-6" />
        <div className="flex flex-col gap-3">
          {proverbs.map((proverb: string, index: number) => (
            <div
              key={index}
              className="bg-white/15 p-4 rounded-xl text-white relative group hover:bg-white/20 transition-all"
            >
              <p className="pr-8">{proverb}</p>
              <button
                onClick={() => removeProverb(index)}
                className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity 
                  bg-red-500 hover:bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {proverbs.length === 0 && (
          <p className="text-center text-white/80 italic my-8">
            No proverbs yet. Ask the assistant to add some!
          </p>
        )}
      </div>
    </div>
  );
}


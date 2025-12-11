"use client";

import { useAgent } from "@copilotkit/react-core/v2";
import { useState, useEffect, useCallback } from "react";

/**
 * ============================================================================
 * AgentController Component
 * ============================================================================
 * 
 * This component demonstrates how to use the useAgent hook (v2) with your
 * LangGraph agent (sample_agent) configured in /api/copilotkit/route.ts
 * 
 * Key Features:
 * - Direct agent access and control via AbstractAgent
 * - Programmatic agent execution with runAgent()
 * - Real-time state monitoring via subscriptions
 * - Event handling and status tracking
 * - Error handling
 * 
 * Use Cases:
 * - Custom UI controls for agent execution
 * - Dashboard for agent state/progress
 * - Integration with app workflows
 * - Monitoring agent activity
 * 
 * v2 API Notes:
 * - useAgent returns { agent: AbstractAgent }
 * - agent.state - Current state
 * - agent.messages - Current messages
 * - agent.isRunning - Running status
 * - agent.runAgent(params) - Execute the agent
 * - agent.subscribe(subscriber) - Subscribe to events
 * - agent.abortRun() - Abort current execution
 */

interface AgentState {
  proverbs?: string[];
  // Add other state properties based on your LangGraph agent's state schema
  [key: string]: unknown;
}

export function AgentController() {
  // ============================================================================
  // State Management
  // ============================================================================
  
  const [localIsRunning, setLocalIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [executionLog, setExecutionLog] = useState<string[]>([]);
  const [agentState, setAgentState] = useState<AgentState | null>(null);
  
  // Collapsible section states
  const [isStateCollapsed, setIsStateCollapsed] = useState(false);
  const [isLogCollapsed, setIsLogCollapsed] = useState(false);

  // ============================================================================
  // useAgent Hook (v2) - Access to your LangGraph agent
  // ============================================================================
  
  const { agent } = useAgent({
    agentId: "sample_agent", // Must match your route.ts configuration
  });

  // Derived state from agent
  const isRunning = agent?.isRunning || localIsRunning;
  const state = agentState || (agent?.state as AgentState | undefined);

  // ============================================================================
  // Utility Functions
  // ============================================================================
  
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setExecutionLog((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 10));
  }, []);

  // ============================================================================
  // Effect: Subscribe to Agent Events
  // ============================================================================
  
  useEffect(() => {
    if (!agent) return;

    // Subscribe to agent events for real-time updates
    const subscription = agent.subscribe({
      onStateChanged: ({ state: newState }) => {
        setAgentState(newState as AgentState);
        addLog(`Agent state updated: ${JSON.stringify(newState).substring(0, 100)}...`);
      },
      onMessagesChanged: ({ messages }) => {
        addLog(`Messages updated: ${messages.length} messages`);
      },
      onRunStartedEvent: () => {
        addLog("Agent run started");
        setLocalIsRunning(true);
      },
      onRunFinishedEvent: () => {
        addLog("Agent run finished");
        setLocalIsRunning(false);
      },
      onRunErrorEvent: ({ event }) => {
        const errorEvent = event as { message?: string };
        addLog(`Agent error: ${errorEvent.message || "Unknown error"}`);
        setLocalIsRunning(false);
      },
    });

    // Initialize state from agent
    if (agent.state) {
      setAgentState(agent.state as AgentState);
    }

    return () => {
      subscription.unsubscribe();
    };
  }, [agent, addLog]);

  // ============================================================================
  // Agent Execution Handlers
  // ============================================================================
  
  const handleRunAgent = async (message: string) => {
    if (!message.trim()) {
      setError("Please enter a message");
      return;
    }

    if (!agent) {
      setError("Agent not available");
      return;
    }

    setLocalIsRunning(true);
    setError(null);
    addLog(`Running agent with message: "${message}"`);

    try {
      // Add user message to the agent
      agent.addMessage({
        id: `msg-${Date.now()}`,
        role: "user",
        content: message,
      });

      // Run the agent
      await agent.runAgent();
      
      addLog("Agent execution completed successfully");
      setCustomMessage(""); // Clear input on success
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      addLog(`Error: ${errorMessage}`);
    } finally {
      setLocalIsRunning(false);
    }
  };

  // ============================================================================
  // Abort Handler
  // ============================================================================
  
  const handleAbort = useCallback(() => {
    if (agent && isRunning) {
      agent.abortRun();
      addLog("Agent run aborted");
      setLocalIsRunning(false);
    }
  }, [agent, isRunning, addLog]);

  // ============================================================================
  // Render
  // ============================================================================
  
  return (
    <div className="fixed top-20 left-4 z-50 bg-gray-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 w-96 max-h-[90vh] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-4">
        <h2 className="text-white font-bold text-lg flex items-center gap-2">
          🤖 Agent Controller
          {isRunning && (
            <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          )}
        </h2>
        <p className="text-white/80 text-xs mt-1">
          Direct control via useAgent hook (v2)
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {/* Error Display */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <span className="text-red-400 text-sm">⚠️</span>
              <div className="flex-1">
                <p className="text-red-400 text-xs font-medium mb-1">Error</p>
                <p className="text-red-300 text-xs">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-300"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Agent State Display (Collapsible) */}
        <div>
          <button
            onClick={() => setIsStateCollapsed(!isStateCollapsed)}
            className="w-full text-white/60 text-xs font-medium mb-2 uppercase tracking-wide flex items-center gap-2 hover:text-white/80 transition-colors"
          >
            <span className={`transition-transform duration-200 ${isStateCollapsed ? '' : 'rotate-90'}`}>▶</span>
            Agent State
            {agent?.agentId && (
              <span className="text-xs bg-white/10 px-2 py-0.5 rounded normal-case">
                {agent.agentId}
              </span>
            )}
          </button>
          {!isStateCollapsed && (
            <div className="bg-white/5 border border-white/10 rounded-lg p-3 max-h-40 overflow-y-auto">
              {state ? (
                <pre className="text-white/80 text-xs font-mono whitespace-pre-wrap">
                  {JSON.stringify(state, null, 2)}
                </pre>
              ) : (
                <p className="text-white/40 text-xs italic">No state data available</p>
              )}
            </div>
          )}
        </div>

        {/* Execution Log (Collapsible) */}
        <div>
          <button
            onClick={() => setIsLogCollapsed(!isLogCollapsed)}
            className="w-full text-white/60 text-xs font-medium mb-2 uppercase tracking-wide flex items-center gap-2 hover:text-white/80 transition-colors"
          >
            <span className={`transition-transform duration-200 ${isLogCollapsed ? '' : 'rotate-90'}`}>▶</span>
            Execution Log
            {executionLog.length > 0 && (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">
                {executionLog.length}
              </span>
            )}
          </button>
          {!isLogCollapsed && (
            <div className="bg-black/30 border border-white/10 rounded-lg p-3 max-h-48 overflow-y-auto space-y-1">
              {executionLog.length > 0 ? (
                executionLog.map((log, index) => (
                  <div
                    key={index}
                    className="text-green-400 text-xs font-mono opacity-80"
                  >
                    {log}
                  </div>
                ))
              ) : (
                <p className="text-white/40 text-xs italic">No logs yet</p>
              )}
            </div>
          )}
        </div>

        {/* Agent Info */}
        <div className="bg-white/5 border border-white/10 rounded-lg p-3">
          <h3 className="text-white/60 text-xs font-medium mb-2 uppercase tracking-wide">
            Agent Info
          </h3>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-white/60">Agent ID:</span>
              <span className="text-white font-mono">{agent?.agentId || "sample_agent"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Thread ID:</span>
              <span className="text-white font-mono text-[10px]">{agent?.threadId || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Status:</span>
              <span className={`font-medium ${isRunning ? 'text-yellow-400' : 'text-green-400'}`}>
                {isRunning ? 'Running' : 'Idle'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Messages:</span>
              <span className="text-white">{agent?.messages?.length || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Has State:</span>
              <span className="text-white">{state ? 'Yes' : 'No'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 p-3 bg-black/20">
        <p className="text-white/40 text-xs text-center">
          💡 This component uses <code className="bg-white/10 px-1 rounded">useAgent</code> hook (v2 API)
        </p>
      </div>
    </div>
  );
}

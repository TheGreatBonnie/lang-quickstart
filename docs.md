useAgent Hook
Access and interact with your LangGraph agent directly from React components

Overview
The useAgent hook provides direct access to your LangGraph agent from any React component. It gives you real-time access to the agent's state, messages, execution status, and allows you to subscribe to custom events like interrupts.

This enables you to build custom agent dashboards, monitoring tools, and interactive features that respond to your agent's behavior.

Navigation
This page covers everything you need to know about using useAgent with LangGraph. Select where you'd like to get started below.

Getting started
Learn the basics of accessing your agent and displaying its properties.

Working with State
Access and update shared state between your app and agent.

Agent Events
Subscribe to agent lifecycle events and custom events.

LangGraph Interrupts
Handle interrupt() calls from your LangGraph agent.

Reference
Complete API reference documentation for useAgent.

Getting started
Let's start by building a simple component that displays agent information.

Import the hook
First, import useAgent from the v2 package:

page.tsx

import { useAgent } from "@copilotkit/react-core/v2"; 
Access your agent
Call the hook to get a reference to your agent:

page.tsx

export function AgentInfo() {
  const { agent } = useAgent(); 
  return (
    <div>
      <p>Agent ID: {agent.id}</p>
      <p>Thread ID: {agent.threadId}</p>
      <p>Status: {agent.isRunning ? "Running" : "Idle"}</p>
      <p>Messages: {agent.messages.length}</p>
    </div>
  );
}
The hook will throw an error if no agent is configured, so you can safely use agent without null checks.

Display messages
Access the agent's conversation history:

page.tsx

export function MessageList() {
  const { agent } = useAgent();
  return (
    <div>
      {agent.messages.map((msg) => (
        <div key={msg.id}>
          <strong>{msg.role}:</strong>
          <span>{msg.content}</span>
        </div>
      ))}
    </div>
  );
}
Show running status
Add a loading indicator when the agent is processing:

page.tsx

export function AgentStatus() {
  const { agent } = useAgent();
  return (
    <div>
      {agent.isRunning ? (
        <div>
          <div className="spinner" />
          <span>Agent is processing...</span>
        </div>
      ) : (
        <span>Ready</span>
      )}
    </div>
  );
}
Working with State
Agents expose their state through the agent.state property. This state is shared between your application and the agent - both can read and modify it.

Reading State
Access your agent's current state:

page.tsx

export function StateDisplay() {
  const { agent } = useAgent();
  return (
    <div>
      <h3>Agent State</h3>
      <pre>{JSON.stringify(agent.state, null, 2)}</pre>
      {/* Access specific properties */}
      {agent.state.user_name && <p>User: {agent.state.user_name}</p>}
      {agent.state.preferences && <p>Preferences: {JSON.stringify(agent.state.preferences)}</p>}
    </div>
  );
}
Your component automatically re-renders when the agent's state changes.

Updating State
Update state that your agent can access:

page.tsx

export function ThemeSelector() {
  const { agent } = useAgent();
  const updateTheme = (theme: string) => {
    agent.setState({
      ...agent.state,
      user_theme: theme,
    });
  };
  return (
    <div>
      <button onClick={() => updateTheme("dark")}>Dark Mode</button>
      <button onClick={() => updateTheme("light")}>Light Mode</button>
      <p>Current: {agent.state.user_theme || "default"}</p>
    </div>
  );
}
State updates are immediately available to your agent in its next execution.

Subscribing to Agent Events
You can subscribe to agent events using the subscribe() method. This is useful for logging, monitoring, or responding to specific agent behaviors.

Basic Event Subscription
page.tsx

import { useEffect } from "react";
import { useAgent } from "@copilotkit/react-core/v2";
import type { AgentSubscriber } from "@ag-ui/client";
export function EventLogger() {
  const { agent } = useAgent();
  useEffect(() => {
    const subscriber: AgentSubscriber = {
      onCustomEvent: ({ event }) => {
        console.log("Custom event:", event.name, event.value);
      },
      onRunStartedEvent: () => {
        console.log("Agent started running");
      },
      onRunFinalized: () => {
        console.log("Agent finished running");
      },
      onStateChanged: (state) => {
        console.log("State changed:", state);
      },
    };
    const { unsubscribe } = agent.subscribe(subscriber);
    return () => unsubscribe();
  }, []);
  return null;
}
Available Events
The AgentSubscriber interface provides:

onCustomEvent - Custom events emitted by the agent
onRunStartedEvent - Agent starts executing
onRunFinalized - Agent completes execution
onStateChanged - Agent's state changes
onMessagesChanged - Messages are added or modified
Rendering Tool Calls
You can customize how agent tool calls are displayed in your UI. First, define your tool renderers:

components/weather-tool.tsx

import { defineToolCallRenderer } from "@copilotkit/react-core/v2";
export const weatherToolRender = defineToolCallRenderer({
  name: "get_weather",
  render: ({ args, status }) => {
    return <WeatherCard location={args.location} status={status} />;
  },
});
function WeatherCard({ location, status }: { location?: string; status: string }) {
  return (
    <div className="rounded-lg border p-6 shadow-sm">
      <h3 className="text-xl font-semibold">Weather in {location}</h3>
      <div className="mt-4">
        <span className="text-5xl font-light">70°F</span>
      </div>
      {status === "executing" && <div className="spinner">Loading...</div>}
    </div>
  );
}
Register your tool renderers with CopilotKit:

layout.tsx

import { CopilotKit } from "@copilotkit/react-core";
import { weatherToolRender } from "./components/weather-tool";
export default function RootLayout({ children }) {
  return (
    <CopilotKit
      runtimeUrl="/api/copilotkit"
      renderToolCalls={[weatherToolRender]}
    >
      {children}
    </CopilotKit>
  );
}
Then use useRenderToolCall to render tool calls from agent messages:

components/message-list.tsx

import { useAgent, useRenderToolCall } from "@copilotkit/react-core/v2";
export function MessageList() {
  const { agent } = useAgent();
  const renderToolCall = useRenderToolCall();
  return (
    <div className="messages">
      {agent.messages.map((message) => (
        <div key={message.id}>
          {/* Display message content */}
          {message.content && <p>{message.content}</p>}
          {/* Render tool calls if present */}
          {message.role === "assistant" && message.toolCalls?.map((toolCall) => {
            const toolMessage = agent.messages.find(
              (m) => m.role === "tool" && m.toolCallId === toolCall.id
            );
            return (
              <div key={toolCall.id}>
                {renderToolCall({ toolCall, toolMessage })}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
Building a Complete Dashboard
Here's a full example combining all concepts into an interactive agent dashboard:

page.tsx

"use client";
import { useAgent } from "@copilotkit/react-core/v2";
export default function AgentDashboard() {
  const { agent } = useAgent();
  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      {/* Status */}
      <div className="p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Agent Status</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
              agent.isRunning ? "bg-yellow-500 animate-pulse" : "bg-green-500"
            }`} />
            <span>{agent.isRunning ? "Running" : "Idle"}</span>
          </div>
          <div>Thread: {agent.threadId}</div>
          <div>Messages: {agent.messages.length}</div>
        </div>
      </div>
      {/* State */}
      <div className="p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Agent State</h2>
        <pre className="bg-gray-50 p-4 rounded text-sm overflow-auto">
          {JSON.stringify(agent.state, null, 2)}
        </pre>
      </div>
      {/* Messages */}
      <div className="p-6 bg-white rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Conversation</h2>
        <div className="space-y-3">
          {agent.messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded-lg ${
                msg.role === "user" ? "bg-blue-50 ml-8" : "bg-gray-50 mr-8"
              }`}
            >
              <div className="font-semibold text-sm mb-1">
                {msg.role === "user" ? "You" : "Agent"}
              </div>
              <div>{msg.content}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
Node-Specific State
If your LangGraph agent tracks which node it's in, you can show contextual UI:

page.tsx

export function NodeStatus() {
  const { agent } = useAgent();
  const currentNode = agent.state.currentNode;
  return (
    <div>
      {currentNode === "research_node" && (
        <div className="alert">Agent is researching your query...</div>
      )}
      {currentNode === "summarize_node" && (
        <div className="alert">Agent is summarizing findings...</div>
      )}
    </div>
  );
}
Handling LangGraph Interrupts
LangGraph's interrupt() function emits custom events that you can capture and respond to.

Simple Interrupt Handler
page.tsx

import { useEffect } from "react";
import { useAgent } from "@copilotkit/react-core/v2";
import type { AgentSubscriber } from "@ag-ui/client";
export function InterruptHandler() {
  const { agent } = useAgent();
  useEffect(() => {
    const subscriber: AgentSubscriber = {
      onCustomEvent: ({ event }) => {
        if (event.name === "on_interrupt") {
          // LangGraph interrupt() was called
          const response = prompt(event.value);
          if (response) {
            // Resume the agent with the user's response
            agent.runAgent({
              forwardedProps: {
                command: { resume: response },
              },
            });
          }
        }
      },
    };
    const { unsubscribe } = agent.subscribe(subscriber);
    return () => unsubscribe();
  }, []);
  return null;
}
Custom Interrupt UI
For a more sophisticated UI, you can render a custom component:

page.tsx

import { useEffect, useState } from "react";
import { useAgent } from "@copilotkit/react-core/v2";
import type { AgentSubscriber } from "@ag-ui/client";
export function CustomInterruptHandler() {
  const { agent } = useAgent();
  const [interrupt, setInterrupt] = useState<{ message: string } | null>(null);
  useEffect(() => {
    const subscriber: AgentSubscriber = {
      onCustomEvent: ({ event }) => {
        if (event.name === "on_interrupt") {
          setInterrupt({ message: event.value });
        }
      },
    };
    const { unsubscribe } = agent.subscribe(subscriber);
    return () => unsubscribe();
  }, []);
  const handleResponse = (response: string) => {
    agent.runAgent({
      forwardedProps: {
        command: { resume: response },
      },
    });
    setInterrupt(null);
  };
  if (!interrupt) return null;
  return (
    <div className="interrupt-modal">
      <h3>Agent Needs Your Input</h3>
      <p>{interrupt.message}</p>
      <form onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        handleResponse(formData.get("response") as string);
      }}>
        <input type="text" name="response" placeholder="Your response" />
        <button type="submit">Submit</button>
      </form>
    </div>
  );
}
For a more declarative approach, see useLangGraphInterrupt.

# CopilotKit v1.50 Pre-Release Packet

Hi everyone - thanks again for signing up for the CopilotKit v1.50 pre-release.  We’ve been working for a while now on this significant upgrade, and appreciate your help in making sure it is ready for the rest of the world.

This page explains: 

- Getting Started
- What is Included in CopilotKit v1.50
- Sharing Feedback and Getting Help

# Getting Started

Make sure to set your CopilotKit version to `^1.50.0-beta.8`

PNPM Install:
`pnpm add @copilotkit/react-core@beta @copilotkit/react-ui@beta @copilotkit/runtime@beta`

Note that we are still working on docs, and examples and some of the fit and finish on the release.  We appreciate your patience and determination.  Please do not hesitate to [share feedback or ask for help](https://www.notion.so/2b63aa381852812bb4f3fdabc89a6d94?pvs=21)!

---

# What is Included in CopilotKit v1.50

CopilotKit v1.50 is a major update.  It includes many highly sought after new features, under the hood improvements and simplifications, and extensive improvements to existing core elements:

| [**Threads and Persistence**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Multiple, long running and resumable, agent conversations |
| --- | --- |
| [**useAgent**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Superset of useCoAgent with more control, including: Shared State, Time Travel, Multi-Agent Execution and Agent Mutual Awareness |
| [**New Design System**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Deeper UX customization |
| [**Direct to LLM** **Improvements**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Shared state
Additional supported LLMs |
| [**Zod schema support**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Type safe compilation and runtime |
| [**Simplified Infrastructure**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | Removal of GraphQL |
| [**Backwards Compatibility**](https://www.notion.so/CopilotKit-v1-50-Pre-Release-Packet-2c51c311e21f81c98251f24f96166c23?pvs=21) | All CopilotKit v 1.10 compatible apps can be updated to v 1.50 with no required coding changes |

## Backwards Compatibility

Everything you’re already using continues to work.  v1.50 is fully backwards compatible with client code using v1.10.  In fact, as a first step in this pre-release period, we would love for you to start with just rebuilding, and let us know if you run into any problems.

### V2 interfaces

As we said above, all of the v1 (or unversioned) hooks continue to work with v1.50.  To take advantage of new hooks you’ll use those marked as /v2 (shown below).

You can opt into any of the new developer interfaces or keep using the old ones. Mixing is allowed in the following configurations:

- New Chat component + old hooks
- Old components + new hooks
- New v2 APIs are exposed under a subpath:
    
    ```tsx
    import { CopilotChat, useAgent } from "@copilotkit/react-core/v2";
    ```
    

## **Threads & Persistence**

v1.50 delivers support for threaded conversations, with built in thread storage and connection components.  Support for development with InMemory or SQLite is provided out of the box.

- Thread storage
    - **For development:** `InMemory` or `SQLite` out of the box
        
        ```tsx
        import { CopilotRuntime } from "@copilotkit/runtime";
        
        const runtime = new CopilotRuntime({
          agents: {
            default: agent,
          },
          runner: new InMemoryAgentRunner(), // new abstraction for persistence
        });
        ```
        
    - **For production**
        - **Coming soon! -** Use **Copilot Cloud** (managed) or **Copilot Enterprise** (self hosted) to persist threads to your own databases, get automatic stream reconnection, in-built product analytics.
            - **👉 Join the [Enterprise Early Access](https://go.copilotkit.ai/enterprise-threads-waitlist) waitlist!**
        
- Thread connection
    - Loading a thread
        
        ```tsx
        import { CopilotChat } from "@copilotkit/react-core/v2"
        
        <CopilotChat threadId="xyz" /> // connects to runtime's runner
        ```
        
    - Stream reconnection
        
        ```tsx
        import { CopilotChat } from "@copilotkit/react-core/v2"
        
        <CopilotChat threadId="xyz" /> // will reconnect if page is reloaded
        ```
        

---

## **`useAgent`**

The v2 hook useAgent is a proper superset of `useCoAgent` which gives more control over the agent connection, including:

- Shared state
    
    ```tsx
    import { useAgent } from "@copilotkit/react-core/v2";
    
    const { agent } = useAgent({ agentId: "my-agent" });
    
    agent.state
    agent.setState
    ```
    
- Time travel
    
    ```tsx
    import { useAgent } from "@copilotkit/react-core/v2";
    
    const { agent } = useAgent({ agentId: "my-agent" });
    
    agent.setMessages()
    ```
    
- Multi-agent execution
    
    ```tsx
    import { useAgent } from "@copilotkit/react-core/v2";
    
    const { agent: langgraph } = useAgent({ agentId: "langgraph" });
    const { agent: pydantic } = useAgent({ agentId: "pydantic" });
    
    [langgraph, pydantic].forEach((agent) => {
      agent.addMessage({ id: crypto.randomUUID(), role: "user", content: message });
      agent.runAgent();
    });
    ```
    
- You can even make Agents aware of each other
    
    ```tsx
    import { useAgent } from "@copilotkit/react-core/v2";
    
    const { agent: langgraph } = useAgent({ agentId: "langgraph" });
    const { agent: pydantic } = useAgent({ agentId: "pydantic" });
    
    langgraph.setMessages(pydantic.messages)
    pydantic.setMessages(langgraph.messages)
    ```
    

---

## **New Design System**

You can continue to use the design system in the v1 interfaces, but v2 provides A full UI overhaul with deeper customization:

- New `CopilotChat`, `CopilotSidebar`, `CopilotPopup`
    - Just an import away at `@copilotkit/react-core/v2`
    - New slot system for flexible overrides
    - Much better out-of-the-box markdown rendering
- Suggestions API that works cleanly with agents

---

## Zod Schema Support

Many CopilotKit hooks now take Zod schemas, enforcing type safety at both compile and run time.

- `useHumanInTheLoop` - now takes Zod schemas
- `useFrontendTool` - now takes Zod schemas
- `useRenderToolCall` - new dev-experience principles

---

## Simplified Infrastructure

Earlier versions of CopilotKit required GraphQL installation.  That is completely removed by the new architecture.

---

## **Direct to LLM Improvements**

Our direct to LLM integration now supports more models and implements shared state.

- BasicAgent - Now with broader model support

```tsx
import { BasicAgent } from "@copilotkit/runtime"

const runtime = new CopilotRuntime({
  agents: {
    myBasicAgent: new BasicAgent({
		  model: "openai/gpt-4o", // much broader model support
		  prompt: "You are a helpful AI assistant.",
		  temperature: 0.7,
		});
  },
});
```

- Shared state support

```tsx
import { useAgent } from "@copilotkit/react-core/v2";

const { agent } = useAgent({agentId: "myBasicAgent"});  
const { state, setState } = agent;
```

---

# Sharing Feedback and Getting Help

### Find an issue? We’d Love Your Feedback

If you run into anything unexpected:

→ **Please raise an issue in the v1.50 beta [Discord support channel](https://go.copilotkit.ai/v150-discord-support-channel)**

Your feedback is incredibly valuable at this stage.

### Does Your Team Need Help?

If you’re using CopilotKit in a production product or business, we’d love to help.

You can schedule time with the team here:

👉 [Scheduling link](https://calendly.com/d/cnqt-yr9-hxr/talk-to-copilotkit?)
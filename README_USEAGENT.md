# useAgent Hook - Implementation Guide

This guide explains how to use the `useAgent` hook with your LangGraph agent in this codebase.

## 📋 Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Component Examples](#component-examples)
- [API Reference](#api-reference)
- [Integration with Your Codebase](#integration-with-your-codebase)
- [Common Use Cases](#common-use-cases)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

The `useAgent` hook provides direct programmatic access to your AG-UI agent instances from React components. This allows you to:

- **Run agents programmatically** - Execute agent tasks from custom UI controls
- **Access agent state** - Read and monitor real-time agent state
- **Handle agent events** - React to agent lifecycle events
- **Control execution** - Start, stop, and manage agent execution

## 🚀 Quick Start

### Basic Usage

```typescript
import { useAgent } from "@copilotkit/react-core";

function MyComponent() {
  const { run, state, isLoading } = useAgent({
    agentName: "sample_agent", // Must match your route.ts config
  });

  const handleClick = async () => {
    await run({ message: "Hello, agent!" });
  };

  return (
    <button onClick={handleClick} disabled={isLoading}>
      {isLoading ? "Running..." : "Run Agent"}
    </button>
  );
}
```

### Integration Steps

1. **Import the hook**
   ```typescript
   import { useAgent } from "@copilotkit/react-core";
   ```

2. **Use within a CopilotKit provider**
   - Your app is already wrapped with `CopilotKitWrapper` in `layout.tsx`
   - Components using `useAgent` must be children of this wrapper

3. **Match agent name**
   - Use `agentName: "sample_agent"` to match your `/api/copilotkit/route.ts` config

## 📦 Component Examples

### Example 1: Custom Agent Trigger

See the full implementation in `src/app/components/AgentController.tsx`:

```typescript
import { AgentController } from "@/app/components/AgentController";

export default function Page() {
  return (
    <div>
      {/* Your existing content */}
      <AgentController />
    </div>
  );
}
```

### Example 2: Simple Trigger Button

```typescript
export function SimpleAgentTrigger() {
  const { run, isLoading } = useAgent({
    agentName: "sample_agent",
  });

  return (
    <button
      onClick={() => run({ message: "Analyze current page" })}
      disabled={isLoading}
      className="px-4 py-2 bg-blue-500 text-white rounded"
    >
      {isLoading ? "Analyzing..." : "Analyze Page"}
    </button>
  );
}
```

### Example 3: State Monitor Dashboard

```typescript
interface AgentState {
  proverbs?: string[];
  [key: string]: any;
}

export function AgentDashboard() {
  const { state, status, isLoading } = useAgent<AgentState>({
    agentName: "sample_agent",
  });

  return (
    <div className="dashboard">
      <h2>Agent Dashboard</h2>
      
      <div className="status">
        Status: {status}
        {isLoading && <span className="spinner">⏳</span>}
      </div>

      <div className="state">
        <h3>Current State</h3>
        <pre>{JSON.stringify(state, null, 2)}</pre>
      </div>

      {state?.proverbs && (
        <div className="proverbs">
          <h3>Proverbs ({state.proverbs.length})</h3>
          <ul>
            {state.proverbs.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
```

### Example 4: Workflow Integration

```typescript
export function WorkflowComponent() {
  const { run } = useAgent({
    agentName: "sample_agent",
  });

  const handleWorkflowStep = async () => {
    // Step 1: Your app logic
    const userData = await fetchUserData();

    // Step 2: Run agent with context
    await run({
      message: `Analyze this data: ${JSON.stringify(userData)}`,
    });

    // Step 3: Continue your workflow
    processResults();
  };

  return <button onClick={handleWorkflowStep}>Run Workflow</button>;
}
```

## 📚 API Reference

### `useAgent<TState>(options)`

Hook to access and control an AG-UI agent instance.

#### Parameters

```typescript
interface UseAgentOptions {
  agentName: string;  // Name of the agent (must match route.ts config)
}
```

#### Return Value

```typescript
interface UseAgentReturn<TState> {
  // Agent instance (advanced usage)
  agent: Agent;
  
  // Current agent state
  state: TState | null;
  
  // Run the agent with a message
  run: (params: { message: string; config?: any }) => Promise<void>;
  
  // Loading state
  isLoading: boolean;
  
  // Current status
  status: string | null;
}
```

#### Type Parameters

- `TState` - The shape of your agent's state (from LangGraph)

Example:
```typescript
interface MyAgentState {
  proverbs: string[];
  themeColor?: string;
}

const { state } = useAgent<MyAgentState>({
  agentName: "sample_agent",
});

// state.proverbs is now typed as string[]
```

## 🔧 Integration with Your Codebase

### Your Current Setup

1. **Agent Configuration** (`src/app/api/copilotkit/route.ts`)
   ```typescript
   const agents = {
     sample_agent: new LangGraphAgent({
       deploymentUrl: process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123",
       graphId: "sample_agent",
       langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
     }),
   };
   ```

2. **CopilotKit Provider** (`src/app/layout.tsx`)
   - Already wrapped with `CopilotKitWrapper`
   - Provides thread management context

3. **Current State Management** (`src/app/page.tsx`)
   - Uses `useCoAgent` for shared state
   - Can be complemented with `useAgent` for programmatic control

### Migration from useCoAgent

**useCoAgent** (Current):
- Two-way state binding between UI and agent
- Automatic state synchronization
- Best for: Shared state, real-time updates

**useAgent** (New):
- Programmatic agent control
- Direct access to agent instance
- Best for: Custom triggers, workflows, dashboards

**Use both together**:
```typescript
export function MyComponent() {
  // For shared state
  const { state, setState } = useCoAgent<AgentState>({
    name: "sample_agent",
    initialState: { proverbs: [] },
  });

  // For programmatic control
  const { run, isLoading } = useAgent({
    agentName: "sample_agent",
  });

  const handleCustomAction = async () => {
    // Run agent
    await run({ message: "Generate a proverb" });
    
    // State will update via useCoAgent automatically
  };

  return (
    <div>
      <button onClick={handleCustomAction} disabled={isLoading}>
        Generate Proverb
      </button>
      
      <div>
        {state.proverbs?.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </div>
  );
}
```

## 💡 Common Use Cases

### 1. Custom UI Controls
Create buttons, forms, or controls that trigger agent execution:
```typescript
<button onClick={() => run({ message: "Do something" })}>
  Custom Action
</button>
```

### 2. Automated Workflows
Chain agent calls with app logic:
```typescript
const workflow = async () => {
  await run({ message: "Step 1" });
  const result = await processData();
  await run({ message: `Step 2: ${result}` });
};
```

### 3. State Monitoring
Display agent state in custom dashboards:
```typescript
const { state } = useAgent<AgentState>({ agentName: "sample_agent" });
return <Dashboard data={state} />;
```

### 4. Conditional Execution
Execute agent based on app conditions:
```typescript
if (userRole === "admin") {
  await run({ message: "Admin action" });
}
```

### 5. Form Integration
Connect forms to agent execution:
```typescript
const handleSubmit = async (formData) => {
  await run({ 
    message: `Process form: ${JSON.stringify(formData)}` 
  });
};
```

## 🐛 Troubleshooting

### Agent Not Found Error

**Problem**: `Agent "sample_agent" not found`

**Solution**: Check that:
1. Agent name matches exactly in `route.ts`
2. Component is within `CopilotKitWrapper`
3. Runtime is properly initialized

### State Not Updating

**Problem**: `state` remains null or doesn't update

**Solutions**:
1. Ensure your LangGraph agent emits state updates
2. Check that state schema matches your TypeScript interface
3. Use `useCoAgent` for two-way state binding if needed

### TypeScript Errors

**Problem**: Type errors with `state` access

**Solution**: Provide type parameter:
```typescript
const { state } = useAgent<MyAgentState>({
  agentName: "sample_agent",
});
```

### Agent Not Running

**Problem**: `run()` doesn't execute

**Checklist**:
1. ✅ LangGraph agent is running (port 8123)
2. ✅ `LANGGRAPH_DEPLOYMENT_URL` is set
3. ✅ No console errors
4. ✅ Component is mounted

## 📖 Additional Resources

- [CopilotKit Documentation](https://docs.copilotkit.ai/reference/hooks/useAgent)
- [LangGraph Integration Guide](https://docs.copilotkit.ai/langgraph/use-agent-hook)
- [Your Agent Config](./src/app/api/copilotkit/route.ts)
- [Example Component](./src/app/components/AgentController.tsx)

## 🎓 Next Steps

1. **Try the example**: Add `<AgentController />` to your `page.tsx`
2. **Customize**: Modify the component for your use case
3. **Explore**: Combine with `useCoAgent`, `useCopilotAction`, etc.
4. **Build**: Create custom workflows and integrations

---

**Questions?** Check the [full component implementation](./src/app/components/AgentController.tsx) for a working example.

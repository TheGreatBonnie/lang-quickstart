"use client";

import { CopilotKit } from "@copilotkit/react-core";
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  ReactNode,
} from "react";
import { weatherToolRenderer } from "./components/weather-tool";

// ============================================================================
// Thread Management Types & Constants
// ============================================================================

const STORAGE_KEY = "copilotkit-threads";

export interface ThreadInfo {
  id: string;
  title: string;
  createdAt: string; // ISO string for JSON serialization
}

interface ThreadContextType {
  threadId: string;
  threads: ThreadInfo[];
  currentThread: ThreadInfo | undefined;
  createNewThread: () => string;
  switchThread: (id: string) => void;
  renameThread: (id: string, newTitle: string) => void;
  deleteThread: (id: string) => void;
}

const ThreadContext = createContext<ThreadContextType | null>(null);

export function useThread() {
  const context = useContext(ThreadContext);
  if (!context) {
    throw new Error("useThread must be used within a CopilotKitWrapper");
  }
  return context;
}

// ============================================================================
// localStorage Helpers
// ============================================================================

function loadThreadsFromStorage(): ThreadInfo[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveThreadsToStorage(threads: ThreadInfo[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Storage might be full or disabled
  }
}

function loadActiveThreadId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(`${STORAGE_KEY}-active`);
  } catch {
    return null;
  }
}

function saveActiveThreadId(id: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${STORAGE_KEY}-active`, id);
  } catch {
    // Storage might be full or disabled
  }
}

// ============================================================================
// CopilotKit Wrapper Component
// ============================================================================

interface CopilotKitWrapperProps {
  children: ReactNode;
  agent?: string;
  runtimeUrl?: string;
}

export function CopilotKitWrapper({
  children,
  agent = "sample_agent",
  runtimeUrl = "/api/copilotkit",
}: CopilotKitWrapperProps) {
  // Initialize threads from localStorage or create first thread
  const [threads, setThreads] = useState<ThreadInfo[]>([]);
  const [threadId, setThreadId] = useState<string>("");
  const [isInitialized, setIsInitialized] = useState(false);

  // Load from localStorage on mount (client-side only)
  useEffect(() => {
    const storedThreads = loadThreadsFromStorage();
    const storedActiveId = loadActiveThreadId();

    if (storedThreads.length > 0) {
      setThreads(storedThreads);
      // Use stored active thread or first thread
      const activeId =
        storedActiveId && storedThreads.some((t) => t.id === storedActiveId)
          ? storedActiveId
          : storedThreads[0].id;
      setThreadId(activeId);
    } else {
      // Create initial thread
      const initialThread: ThreadInfo = {
        id: crypto.randomUUID(),
        title: "New Chat",
        createdAt: new Date().toISOString(),
      };
      setThreads([initialThread]);
      setThreadId(initialThread.id);
      saveThreadsToStorage([initialThread]);
      saveActiveThreadId(initialThread.id);
    }
    setIsInitialized(true);
  }, []);

  // Persist threads to localStorage whenever they change
  useEffect(() => {
    if (isInitialized && threads.length > 0) {
      saveThreadsToStorage(threads);
    }
  }, [threads, isInitialized]);

  // Persist active thread ID
  useEffect(() => {
    if (isInitialized && threadId) {
      saveActiveThreadId(threadId);
    }
  }, [threadId, isInitialized]);

  // Create a new thread and switch to it
  const createNewThread = useCallback(() => {
    const newThread: ThreadInfo = {
      id: crypto.randomUUID(),
      title: `Chat ${threads.length + 1}`,
      createdAt: new Date().toISOString(),
    };
    setThreads((prev) => [newThread, ...prev]); // Add to beginning
    setThreadId(newThread.id);
    return newThread.id;
  }, [threads.length]);

  // Switch to an existing thread
  const switchThread = useCallback((id: string) => {
    setThreadId(id);
  }, []);

  // Rename a thread
  const renameThread = useCallback((id: string, newTitle: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, title: newTitle } : t))
    );
  }, []);

  // Delete a thread
  const deleteThread = useCallback(
    (id: string) => {
      setThreads((prev) => {
        const filtered = prev.filter((t) => t.id !== id);

        // If we deleted the active thread, switch to another
        if (id === threadId && filtered.length > 0) {
          setThreadId(filtered[0].id);
        }

        // If no threads left, create a new one
        if (filtered.length === 0) {
          const newThread: ThreadInfo = {
            id: crypto.randomUUID(),
            title: "New Chat",
            createdAt: new Date().toISOString(),
          };
          setThreadId(newThread.id);
          return [newThread];
        }

        return filtered;
      });
    },
    [threadId]
  );

  const currentThread = threads.find((t) => t.id === threadId);

  const threadContextValue: ThreadContextType = {
    threadId,
    threads,
    currentThread,
    createNewThread,
    switchThread,
    renameThread,
    deleteThread,
  };

  // Don't render until initialized to avoid hydration mismatch
  if (!isInitialized) {
    return null;
  }

  return (
    <ThreadContext.Provider value={threadContextValue}>
      <CopilotKit
        runtimeUrl={runtimeUrl}
        agent={agent}
        threadId={threadId}
        renderToolCalls={[weatherToolRenderer]}>
        {children}
      </CopilotKit>
    </ThreadContext.Provider>
  );
}

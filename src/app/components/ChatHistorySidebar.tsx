"use client";

import { useThread, ThreadInfo } from "../CopilotKitWrapper";
import { useState, useRef, useEffect } from "react";
import { CopilotChat } from "@copilotkit/react-core/v2";

// ============================================================================
// Chat History Sidebar with Embedded CopilotChat (v2 API)
// The chat is now inside the sidebar, not on the side
// ============================================================================

export function ChatHistorySidebar() {
  const {
    threadId,
    threads,
    createNewThread,
    switchThread,
    renameThread,
    deleteThread,
    currentThread,
  } = useThread();

  const [showThreadList, setShowThreadList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when editing starts
  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const startEditing = (thread: ThreadInfo) => {
    setEditingId(thread.id);
    setEditValue(thread.title);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      renameThread(editingId, editValue.trim());
    }
    setEditingId(null);
    setEditValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      saveEdit();
    } else if (e.key === "Escape") {
      setEditingId(null);
      setEditValue("");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div
      className="fixed top-0 right-0 h-full z-50 bg-gray-900 text-white flex flex-col shadow-2xl"
      style={{ width: "380px" }}>
      {/* Header with current thread & toggle */}
      <div className="flex items-center justify-between p-3 border-b border-gray-700 bg-gray-800">
        <button
          onClick={() => setShowThreadList(!showThreadList)}
          className="flex items-center gap-2 hover:bg-gray-700 p-2 rounded-lg transition-colors flex-1 text-left">
          <span className="text-lg">💬</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {currentThread?.title || "Chat"}
            </div>
            <div className="text-xs text-gray-400">
              {threads.length} thread{threads.length !== 1 ? "s" : ""}
            </div>
          </div>
          <span
            className={`text-gray-400 transition-transform ${
              showThreadList ? "rotate-180" : ""
            }`}>
            ▼
          </span>
        </button>

        <button
          onClick={() => {
            createNewThread();
            setShowThreadList(false);
          }}
          className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors ml-2"
          title="New Chat">
          <span className="text-lg">+</span>
        </button>
      </div>

      {/* Thread List Dropdown */}
      {showThreadList && (
        <div className="bg-gray-800 border-b border-gray-700 max-h-64 overflow-y-auto">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={`group relative flex items-center transition-all ${
                thread.id === threadId
                  ? "bg-indigo-600/30"
                  : "hover:bg-gray-700"
              }`}>
              {editingId === thread.id ? (
                <div className="flex-1 p-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={saveEdit}
                    className="w-full bg-gray-600 text-white text-sm px-2 py-1 rounded border border-gray-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <>
                  <button
                    onClick={() => {
                      switchThread(thread.id);
                      setShowThreadList(false);
                    }}
                    className="flex-1 text-left p-3 pr-16">
                    <div className="text-sm font-medium truncate">
                      {thread.title}
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatDate(thread.createdAt)}
                    </div>
                  </button>

                  {/* Action buttons */}
                  <div className="absolute right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(thread);
                      }}
                      className="p-1.5 hover:bg-gray-600 rounded text-xs"
                      title="Rename">
                      ✏️
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Delete this chat?")) {
                          deleteThread(thread.id);
                        }
                      }}
                      className="p-1.5 hover:bg-red-600/50 rounded text-xs"
                      title="Delete">
                      🗑️
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CopilotChat - Main Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        <CopilotChat
          threadId={threadId}
          agentId="sample_agent"
          autoScroll={true}
          className="flex-1 flex flex-col min-h-0"
          labels={{
            chatInputPlaceholder: "Type your message...",
            assistantMessageToolbarCopyMessageLabel: "Copy",
            userMessageToolbarCopyMessageLabel: "Copy",
          }}
          inputProps={{
            autoFocus: false,
            className:
              "sticky bottom-0 z-10 bg-gray-800 border-t border-gray-700 shadow-lg w-full px-0",
            textArea: {
              className:
                "bg-gray-700 text-white border border-gray-600 rounded-lg px-3 py-2 min-h-[2.5rem] max-h-[8rem] resize-none focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
              placeholder: "Type your message...",
            },
            sendButton: {
              className:
                "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg px-4 py-2 font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg",
            },
          }}
        />
      </div>

      {/* Footer */}
      <div className="p-2 bg-gray-800 border-t border-gray-700 text-xs text-gray-500 text-center">
        v2 API • Stream Reconnection • Stored locally
      </div>
    </div>
  );
}

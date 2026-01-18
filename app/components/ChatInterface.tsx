"use client";

import { useState, useRef, useEffect, use } from "react";
import { useTransformer } from "@/app/hooks/useTransformer";

interface Message {
  id: string;
  type: "user" | "assistant";
  content: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
   
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a helpful assistant."
  );
  const [isPromptEditing, setIsPromptEditing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { generateText, isReady, isLoading, error } = useTransformer();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!inputValue.trim()) {
      alert("Please type a message");
      return;
    }

    if (!isReady) {
      alert("Model is still loading. Please wait...");
      return;
    }

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: inputValue,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsProcessing(true);

    try {
      const fullMessage = `${systemPrompt}\n\nUser: ${inputValue}`;
      const result = await generateText(fullMessage);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: result,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to generate response";

      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: `Error: ${errorMessage}`,
      };

      setMessages((prev) => [...prev, errorResponse]);
    } finally {
      setIsProcessing(false);
    }
  };
async function getGPUAdapter() {
  if (!("gpu" in navigator)) return null;

  try {
    const adapter = await (navigator.gpu as any).requestAdapter();
    return adapter || null;
  } catch {
    return null;
  }
}
const [vendor, setVendor] = useState<string | null>(null);

useEffect(() => {
  getGPUAdapter().then(adapter => {
    setVendor(adapter?.info?.vendor ?? null);
  });
}, []);

  return (
    <div className="flex h-screen flex-col bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white px-6 py-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          AI Chat
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Powered by Transformers.js
        </p>
      <p className="text-xs text-gray-600 dark:text-gray-400">
  {vendor ? (
    <>
      Available GPU:{" "}
      <span className="text-green-600 font-semibold">{vendor}</span>
    </>
  ) : (
    "WebGPU Not Supported"
  )}
</p>

      </div>

      <div className="flex flex-1 overflow-hidden p-6 gap-6">
        {/* Sidebar - System Prompt */}
        <div className="w-64 flex flex-col rounded-lg border border-gray-300 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-700">
          <div className="border-b border-gray-200 px-4 py-3 dark:border-slate-600">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              System Prompt
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Set the behavior of the assistant
            </p>
          </div>

          {isPromptEditing ? (
            <div className="flex flex-1 flex-col p-4 gap-3">
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Enter system prompt..."
                className="flex-1 resize-none rounded border border-gray-300 p-2 text-sm outline-none dark:border-slate-600 dark:bg-slate-600 dark:text-white"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setIsPromptEditing(false)}
                  className="flex-1 rounded bg-blue-500 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-600"
                >
                  Done
                </button>
                <button
                  onClick={() =>
                    setSystemPrompt("You are a helpful assistant.")
                  }
                  className="flex-1 rounded bg-gray-300 px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-400 dark:bg-slate-600 dark:text-white"
                >
                  Reset
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col p-4 gap-3 overflow-y-auto">
              <div className="rounded bg-gray-100 p-3 text-sm text-gray-700 dark:bg-slate-600 dark:text-gray-200">
                {systemPrompt}
              </div>
              <button
                onClick={() => setIsPromptEditing(true)}
                className="rounded bg-gray-200 px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-300 dark:bg-slate-600 dark:text-white dark:hover:bg-slate-500"
              >
                Edit Prompt
              </button>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        <div className="flex flex-1 flex-col rounded-lg border border-gray-300 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-700">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto border-b border-gray-200 p-4 dark:border-slate-600">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-xs rounded-lg px-4 py-2 ${
                      message.type === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-200 text-gray-900 dark:bg-slate-600 dark:text-white"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-line">{message.content}</p>
                  </div>
                </div>
              ))}
              {isProcessing && (
                <div className="flex justify-start">
                  <div className="rounded-lg bg-gray-200 px-4 py-2 dark:bg-slate-600">
                    <div className="flex space-x-2">
                      <div className="h-2 w-2 animate-bounce rounded-full bg-gray-600 dark:bg-gray-400"></div>
                      <div className="animation-delay-100 h-2 w-2 animate-bounce rounded-full bg-gray-600 dark:bg-gray-400"></div>
                      <div className="animation-delay-200 h-2 w-2 animate-bounce rounded-full bg-gray-600 dark:bg-gray-400"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Status Bar */}
          <div className="border-b border-gray-200 px-4 py-2 text-xs dark:border-slate-600">
            {isLoading && (
              <span className="text-amber-600 dark:text-amber-400">
                ⚙️ Loading model...
              </span>
            )}
            {error && (
              <span className="text-red-600 dark:text-red-400">❌ {error}</span>
            )}
            {isReady && !isLoading && (
              <span className="text-green-600 dark:text-green-400">
                ✓ Ready
              </span>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex gap-2 p-4">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type a message..."
              disabled={!isReady || isProcessing}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none transition disabled:opacity-50 dark:border-slate-600 dark:bg-slate-600 dark:text-white"
            />
            <button
              type="submit"
              disabled={!isReady || isProcessing}
              className="rounded-lg bg-blue-500 px-6 py-2 font-semibold text-white transition hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? "Processing..." : "Send"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  model?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    completion_time?: number;
    prompt_time?: number;
    queue_time?: number;
    total_time?: number;
  };
}

interface GroqResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    completion_time?: number;
    prompt_time?: number;
    queue_time?: number;
    total_time?: number;
  };
}

interface UsageTotals {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  lastModel: string;
  lastResponseTime: number;
}

const STORAGE_KEY = "groq-chat-history";
const METRICS_KEY = "groq-chat-metrics";

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usageTotals, setUsageTotals] = useState<UsageTotals>({
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalTokens: 0,
    lastModel: "",
    lastResponseTime: 0,
  });
    const [isLoaded, setIsLoaded] = useState(false);

  // Load conversation from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem(STORAGE_KEY);
    const savedMetrics = localStorage.getItem(METRICS_KEY);
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages) as ChatMessage[];
        setMessages(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    if (savedMetrics) {
      try {
        setUsageTotals(JSON.parse(savedMetrics) as UsageTotals);
      } catch {
        localStorage.removeItem(METRICS_KEY);
      }
    }
      setIsLoaded(true);
  }, []);

    // Save messages + metrics to localStorage whenever they change (only after loading)
  useEffect(() => {
      if (!isLoaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }, [messages, isLoaded]);

  useEffect(() => {
      if (!isLoaded) return;
    localStorage.setItem(METRICS_KEY, JSON.stringify(usageTotals));
    }, [usageTotals, isLoaded]);

  async function sendMessage() {
    const userText = inputValue.trim();
    if (!userText || isLoading) return;

    setError(null);
    setInputValue("");

    const userMessage: ChatMessage = { role: "user", content: userText };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const apiMessages = updatedMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        let errorDetail = `Request failed with status ${response.status}`;
        try {
          const errBody = await response.json();
          if (errBody.error?.message) {
            errorDetail = errBody.error.message;
          }
        } catch {
          // use default error message
        }
        throw new Error(errorDetail);
      }

      const data: GroqResponse = await response.json();
      const assistantContent = data.choices[0].message.content;
      const usage = data.usage;
      const modelName = data.model;

      const assistantMessage: ChatMessage = {
        role: "assistant",
        content: assistantContent,
        model: modelName,
        usage: {
          prompt_tokens: usage.prompt_tokens,
          completion_tokens: usage.completion_tokens,
          total_tokens: usage.total_tokens,
          completion_time: usage.completion_time,
          prompt_time: usage.prompt_time,
          queue_time: usage.queue_time,
          total_time: usage.total_time,
        },
      };

      setMessages([...updatedMessages, assistantMessage]);

      // Accumulate token usage
      const responseTimeMs = usage.total_time
        ? Math.round(usage.total_time * 1000)
        : 0;

      setUsageTotals((prev) => ({
        totalPromptTokens: prev.totalPromptTokens + usage.prompt_tokens,
        totalCompletionTokens:
          prev.totalCompletionTokens + usage.completion_tokens,
        totalTokens: prev.totalTokens + usage.total_tokens,
        lastModel: modelName,
        lastResponseTime: responseTimeMs,
      }));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setUsageTotals({
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalTokens: 0,
      lastModel: "",
      lastResponseTime: 0,
    });
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(METRICS_KEY);
    setError(null);
  }

  function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="app-container">
      {/* ── Metrics Panel ── */}
      <aside className="metrics-panel">
        <h2 className="metrics-title">Session Metrics</h2>
        <div className="metric-card">
          <span className="metric-label">Model</span>
          <span className="metric-value">
            {usageTotals.lastModel || "—"}
          </span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Prompt Tokens</span>
          <span className="metric-value">{usageTotals.totalPromptTokens}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Completion Tokens</span>
          <span className="metric-value">
            {usageTotals.totalCompletionTokens}
          </span>
        </div>
        <div className="metric-card highlight">
          <span className="metric-label">Total Tokens</span>
          <span className="metric-value">{usageTotals.totalTokens}</span>
        </div>
        {usageTotals.lastResponseTime > 0 && (
          <div className="metric-card">
            <span className="metric-label">Last Response Time</span>
            <span className="metric-value">
              {usageTotals.lastResponseTime}ms
            </span>
          </div>
        )}
      </aside>

      {/* ── Chat Area ── */}
      <main className="chat-area">
        <header className="chat-header">
          <h1>Groq Chat</h1>
          <button
            className="clear-btn"
            onClick={clearConversation}
            disabled={messages.length === 0}
          >
            Clear conversation
          </button>
        </header>

        {/* Messages */}
        <div className="messages-container">
          {messages.length === 0 && !error && (
            <div className="empty-state">
              <p>Start a conversation with the AI.</p>
            </div>
          )}
          {error && (
            <div className="error-banner">
              <span>⚠️ {error}</span>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`message ${msg.role === "user" ? "user" : "assistant"}`}
            >
              <div className="message-avatar">
                {msg.role === "user" ? "U" : "A"}
              </div>
              <div className="message-content">
                <div className="message-header">
                  {msg.role === "user" ? "You" : "Assistant"}
                </div>
                <div className="message-text">{msg.content}</div>
                {/* Per-message usage info for assistant messages */}
                {msg.role === "assistant" && msg.usage && (
                  <div className="message-usage">
                    <span>
                      ⚡ {msg.usage.prompt_tokens} prompt ·{" "}
                      {msg.usage.completion_tokens} completion ·{" "}
                      {msg.usage.total_tokens} total
                    </span>
                    {msg.model && <span> · {msg.model}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="message assistant loading">
              <div className="message-avatar">A</div>
              <div className="message-content">
                <div className="message-header">Assistant</div>
                <div className="loading-indicator">
                  <span className="dot-pulse" />
                  Thinking…
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="input-area">
          <textarea
            className="input-field"
            rows={2}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message…"
            disabled={isLoading}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={isLoading || inputValue.trim().length === 0}
          >
            {isLoading ? "…" : "Send"}
          </button>
        </div>
      </main>
    </div>
  );
}
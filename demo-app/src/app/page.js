// 
"use client";

import { useState, useRef, useEffect } from "react";

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  // Automatically scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Send message to AI
  const sendMessage = async (e) => {
    e.preventDefault();

    const userMessage = input.trim();

    if (!userMessage || loading) return;

    // Get previous conversation
    const history = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Add user message to UI
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          history,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Something went wrong."
        );
      }

      if (typeof data.reply !== "string") {
        throw new Error("Invalid AI response.");
      }

      // Add AI response to conversation
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Start new conversation
  const clearChat = () => {
    if (loading) return;

    setMessages([]);
    setInput("");
    setError("");
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col">

      {/* Header */}
      <header className="flex items-center justify-between p-5 border-b border-gray-800">
        <h1 className="text-xl font-bold">
          AI Assistant
        </h1>

        <button
          onClick={clearChat}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-sm"
        >
          New Chat
        </button>
      </header>

      {/* Chat area */}
      <section className="flex-1 w-full max-w-4xl mx-auto p-5 space-y-6">

        {/* Welcome screen */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[55vh] text-center">
            <h2 className="text-3xl font-bold mb-3">
              How can I help you?
            </h2>

            <p className="text-gray-400">
              Ask me anything.
            </p>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-4 ${
                msg.role === "user"
                  ? "bg-blue-600"
                  : "bg-gray-800"
              }`}
            >
              <p className="text-xs text-gray-300 mb-2">
                {msg.role === "user"
                  ? "You"
                  : "AI Assistant"}
              </p>

              <div className="leading-7 break-words">
                {msg.role === "assistant" ? (
                  <p className="whitespace-pre-wrap">
                    {msg.content}
                  </p>
                ) : (
                  <p className="whitespace-pre-wrap">
                    {msg.content}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {loading && (
          <div className="text-gray-400 animate-pulse">
            AI is thinking...
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="text-red-400 text-sm">
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />

      </section>

      {/* Input section */}
      <footer className="sticky bottom-0 bg-gray-950 border-t border-gray-800 p-5">

        <form
          onSubmit={sendMessage}
          className="max-w-4xl mx-auto flex gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything..."
            disabled={loading}
            className="flex-1 rounded-xl bg-gray-800 border border-gray-700 px-4 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-medium"
          >
            Send
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-3">
          AI can make mistakes. Verify important information.
        </p>

      </footer>

    </main>
  );
}
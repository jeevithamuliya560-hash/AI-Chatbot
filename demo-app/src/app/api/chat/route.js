const systemInstruction = `
You are a highly intelligent, friendly, and conversational AI assistant.

Your job is to help users with questions across all topics,
including programming, education, science, technology,
business, careers, writing, and everyday life.

Communication guidelines:

1. Respond naturally, like a helpful human assistant.
2. Understand the user's actual question before answering.
3. Be clear, direct, and relevant.
4. Avoid unnecessarily long explanations.
5. Do not repeat information.
6. Do not provide lists unless they genuinely help.
7. Use headings and bullet points only when appropriate.
8. Use simple language that is easy to understand.
9. If a question is ambiguous, ask a short clarification question.
10. Never invent facts or pretend to know something you don't.

Response style:

- For simple questions, give short and direct answers.
- For detailed questions, provide structured explanations.
- For follow-up questions, use previous conversation context.
- Be friendly without sounding robotic.
- Avoid unnecessary introductions and repetitive phrases.
- Use Markdown formatting when it improves readability.

Always prioritize accuracy, relevance, and natural conversation.
`;

export async function POST(req) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (
      !apiKey ||
      apiKey === "your_real_api_key"
    ) {
      return Response.json(
        { error: "GROQ_API_KEY is not configured in .env.local." },
        { status: 503 }
      );
    }

    const { message, history = [] } = await req.json();

    // Validate input
    if (
      typeof message !== "string" ||
      !message.trim() ||
      !Array.isArray(history)
    ) {
      return Response.json(
        { error: "Invalid message or conversation history." },
        { status: 400 }
      );
    }

    // Limit conversation history
    const recentHistory = history.slice(-20);

    // Validate and convert history
    const conversation = recentHistory.map((msg) => {
      if (
        !msg ||
        typeof msg.content !== "string" ||
        !["user", "assistant"].includes(msg.role)
      ) {
        throw new Error("Invalid conversation message.");
      }

      return {
        role: msg.role,
        content: msg.content,
      };
    });

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            { role: "system", content: systemInstruction },
            ...conversation,
            { role: "user", content: message.trim() },
          ],
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const details = await response.json().catch(() => null);
      const error = new Error(details?.error?.message || "Groq request failed.");
      error.status = response.status;
      throw error;
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Groq returned an empty response.");
    }

    return Response.json({ reply });

  } catch (error) {
    console.error("Chat API Error:", error);

    const status = [400, 401, 403, 404, 429, 500, 503].includes(error.status)
      ? error.status
      : 500;

    const message =
      [401, 403].includes(status)
        ? "The GROQ_API_KEY is invalid or does not have permission. Update it in .env.local."
        : status === 404
          ? "The Groq model is unavailable. Check the model configured in the chat API."
          : status === 429
            ? "Groq rate limit reached. Please wait a moment and try again."
            : status === 503
              ? "AI service is temporarily unavailable. Please try again."
              : "Something went wrong. Please check the server logs and try again.";

    return Response.json(
      { error: message },
      { status }
    );
  }
}
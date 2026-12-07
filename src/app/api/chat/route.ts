import { NextResponse } from "next/server";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: { message: "Messages array is required and must not be empty." } },
        { status: 400 }
      );
    }

    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      return NextResponse.json(
        { error: { message: "GROQ_API_KEY is not configured on the server." } },
        { status: 500 }
      );
    }

    const groqResponse = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
              // Using qwen/qwen3.8-27b because Meta's Llama 3 chat models are no
              // longer available on Groq's free tier — only prompt-guard classifiers
              // remain. The original brief mentioned qwen/qwen3.6-27b as an
              // alternative, and this is the latest qwen version available.
        model: "qwen/qwen3.8-27b",
        messages: [
          {
            role: "system",
            content:
              "You are a helpful, friendly assistant. Keep responses clear and concise.",
          },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 512,
      }),
    });

    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      const errorMessage =
        data.error?.message ||
        `Groq API returned status ${groqResponse.status}`;
      return NextResponse.json(
        { error: { message: errorMessage } },
        { status: groqResponse.status }
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error in /api/chat:", error);
    return NextResponse.json(
      {
        error: {
          message:
            error instanceof Error
              ? error.message
              : "An unexpected error occurred while communicating with the Groq API.",
        },
      },
      { status: 500 }
    );
  }
}
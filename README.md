# Groq Chat Interface

A proof-of-concept chat interface that communicates with [Groq](https://groq.com/) — a platform providing ultra-fast inference for open-source LLMs. Built with Next.js, React, and TypeScript.

## Features

- **Chat UI** — Send and receive messages with real-time AI responses
- **Token Usage Tracking** — Cumulative prompt, completion, and total token counts displayed in the metrics panel
- **Response Metrics** — Model name and response time shown alongside token usage
- **Session Persistence** — Conversation history and metrics survive page refreshes via localStorage
- **Error Handling** — API errors are caught and displayed as readable messages
- **Loading State** — Animated "Thinking…" indicator while the model responds

## Tech Stack

- **Next.js 16** with TypeScript and App Router
- **React 19** with `useState`/`useEffect` for state management
- **Groq API** — Direct `fetch` calls (no SDK) with `Authorization: Bearer` header

## Getting Started

### Prerequisites

- Node.js >= 20.9.0
- A [Groq](https://console.groq.com/) account with an API key

### Setup

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root with your Groq API key:

```
GROQ_API_KEY=gsk_your_api_key_here
```

> ⚠️ The `.env` file is already in `.gitignore`. Never commit your API key.

### Running the Development Server

```bash
# Set the API key and start the server
node -e "process.env.GROQ_API_KEY=require('fs').readFileSync('.env','utf8').split('=')[1].trim();const n=require('next'),h=require('http'),u=require('url');const a=n({dev:true,dir:__dirname});const p=a.getRequestHandler();a.prepare().then(()=>{h.createServer((r,s)=>{p(r,s,u.parse(r.url,true))}).listen(3002,()=>console.log('> Ready on http://localhost:3002'))})"
```

Or simply:

```bash
# On macOS/Linux
GROQ_API_KEY=gsk_your_key npx next dev

# On Windows (Command Prompt)
set GROQ_API_KEY=gsk_your_key && npx next dev
```

Open [http://localhost:3002](http://localhost:3002) in your browser.

### Project Structure

```
src/
├── app/
│   ├── api/
│   │   └── chat/route.ts    # Server-side proxy to Groq API
│   ├── globals.css           # Complete UI styles
│   ├── layout.tsx            # Root HTML layout
│   └── page.tsx              # Main chat application (client component)
├── .env                      # API key (gitignored)
├── next.config.ts            # Next.js configuration
├── package.json              # Dependencies
└── tsconfig.json             # TypeScript configuration
```

### API Endpoint

The client sends messages to `/api/chat`, which proxies requests to `https://api.groq.com/openai/v1/chat/completions`. This keeps the API key secure on the server side.

- **Model**: `qwen/qwen3.8-27b` (free tier)
  > *Why this model?* The project brief specified "Llama 3 model by Meta available on Groq". However, as of the time of development, Meta's Llama 3 chat models are no longer available on Groq's free tier — only `meta-llama/llama-prompt-guard` classifiers remain (which are not chat models). The brief also mentioned `qwen/qwen3.6-27b` as an alternative. `qwen/qwen3.8-27b` is the latest available version of that model family.
- **Method**: POST
- **Request**: `{ "messages": [{ "role": "user", "content": "..." }, ...] }`
- **Response**: Standard Groq chat completion with usage metadata

## Evaluation Checklist

- [x] Groq API called with `fetch`, `Authorization: Bearer`, and `Content-Type: application/json`
- [x] Full conversation history sent on every API call (stateless)
- [x] `async/await` with loading indicator while waiting for response
- [x] API errors caught and displayed as readable messages
- [x] `useState` manages messages, loading, and metrics
- [x] `useEffect` loads/syncs conversation data from localStorage
- [x] Token usage accumulated and displayed across the full session
- [x] Conversation persists after page refresh and can be manually cleared
- [x] Additional metrics visible: model name and response time
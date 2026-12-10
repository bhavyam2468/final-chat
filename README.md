# final-chat

My AI chat app that runs on my own machine. It's a chat with an agent behind it: the model can read and write files in a workspace folder, run shell and Python, search the web through a local SearXNG, and answer with interactive UI (charts, quizzes, molecules, graphs) instead of only markdown. It talks to any OpenAI-compatible endpoint, so FreeLLMAPI, Gemini, OpenRouter, OpenAI or Ollama all work.

![JEE mock test opened in the docked canvas next to the chat](docs/screenshots/canvas-mock-test.png)

| | |
|---|---|
| ![Aspirin rendered from SMILES, light theme](docs/screenshots/molecule-light.png) | ![A graph with live sliders](docs/screenshots/graph-sliders.png) |

The screenshots use the built-in mock model (see developer mode below), so no API key was involved.

## What's in it

- Chat with branches (editing a message forks the chat) and regenerate, plus a queue: press Enter while it's answering and the message waits its turn, press Enter again on the empty box and it gets pushed into the running turn instead.
- A sandboxed workspace. Shell and Python run with the workspace as `$HOME` and the app's API keys stripped from the environment. If [bubblewrap](https://github.com/containers/bubblewrap) is installed the sandbox is real: the system is read-only, your home is hidden, only the workspace is writable.
- Blocks, a small UI language the model writes inside `<ui>` tags. About 60 components: tables, charts, function graphs, LaTeX, SMILES and 3D molecules, maps, timers, quizzes, slide decks. Spec is in [docs/BLOCKS.md](docs/BLOCKS.md).
- Canvases: floating or docked windows for blocks, web pages, terminals, and file viewers (PDF with notes and ink, Word, Excel/CSV, PowerPoint, zip/tar, media, code).
- Real terminals in the canvas (xterm.js, node-pty when it builds, `script` otherwise), plus background processes the agent can start, watch and restart.
- MCP servers (stdio or HTTP, remote ones sign in with OAuth) and skills, which are SKILL.md files the agent loads when a task needs them.
- A context meter with folding and compaction, so long chats fit small context windows.
- A General tab for quick unrelated questions with its own history.

## Running it

You need Node 22 or newer. Python is optional but `run_python` and the office previews use it.

```bash
git clone https://github.com/bhavyam2468/final-chat.git
cd final-chat
cp .env.example .env    # set LLM_BASE_URL, LLM_API_KEY, LLM_MODEL
npm ci
npm run build
npm start               # http://localhost:3000
```

`npm run dev` works too. With no `DATABASE_URL` it uses PGlite (Postgres compiled to WASM) in `./data/pglite`, so there's nothing else to install. The workspace lives in `./workspace` and gets seeded from `workspace-template/` on first run.

Optional extras:

```bash
docker compose up -d    # Postgres on 127.0.0.1:5432 and SearXNG on 127.0.0.1:8080
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Without SearXNG, web search falls back to keyless sources. Firecrawl is off unless you set `FIRECRAWL_ENABLED=1`.

`setup.sh` is the full installer I use: it checks the toolchain, fills in missing `.env` keys, starts the docker stack, builds, and installs a systemd user service plus a `minimalist-chat` launcher. [SETUP.md](SETUP.md) has my own machine's notes.

Keep the app on 127.0.0.1. The host terminal switch gives the agent your real shell, so the app must not be reachable from the network. On a shared server set `HOST_ACCESS=off`, which pins everything to the sandbox no matter what the UI says.

## Access switches

Settings, Access tab. All off by default and the server clamps them on every read.

| Switch | What turning it on does |
|---|---|
| Home folder | The agent can read and write under `~` |
| Entire disk | Absolute paths anywhere (needs home first) |
| Host terminal | Adds a `host_shell` tool and host terminals that run as you |
| Allow sudo | `sudo -n`, or `sudo -A` with a `SUDO_PASSWORD` secret. Host terminal only |

## Config

Everything in `.env.example` can also be changed in Settings except the workspace path. The ones you'll probably touch:

| Variable | Default | |
|---|---|---|
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | FreeLLMAPI on :3001 | any OpenAI-compatible endpoint |
| `LLM_CONTEXT_TOKENS` | 131072 | model context window |
| `LLM_WORKING_TOKENS` | 64000 | what one request may use, even on 1M models |
| `LLM_VISION` | 1 | 0 for text-only models |
| `DATABASE_URL` | unset (PGlite) | real Postgres |
| `SEARXNG_URL` | http://localhost:8080 | |
| `WORKSPACE_DIR` | ./workspace | |
| `HOST_ACCESS` | on | `off` locks the sandbox |
| `DEV_MODE` | 0 | 1 turns on the mock model and sample files |

## Keys

| Key | Does |
|---|---|
| Enter / Shift+Enter | send / newline |
| Enter while it's answering | queue the message |
| Enter on an empty box, or Cmd/Ctrl+Enter | steer the running turn |
| Up on an empty box while it's answering | edit the newest queued message |
| `/` | command list (`/chats`, `/workspace`, `/settings`, `/processes`, `/skills`...) |
| `@` | mention a workspace file |
| Cmd/Ctrl+K | omnibox |
| Cmd/Ctrl+B | chats panel |
| Cmd/Ctrl+. | workspace panel |
| Cmd/Ctrl+Shift+O | new chat |

## Developer mode

There's a scripted mock model so the UI can be worked on offline. In the browser console:

```js
__dev.enable()    // adds the "mock" provider in Settings
__dev.mock()      // switch to it. Try "jee mock test", "graph", "aspirin", "make a plan", "ask"
__dev.samples()   // writes one sample file per viewer into uploads/samples
```

Or run it on its own and point the app at it:

```bash
node dev/mock-llm.mjs 3099
LLM_BASE_URL=http://127.0.0.1:3099/v1 LLM_MODEL=mock npm run dev
```

It streams in deliberately uneven chunks to stress the renderer.

Checks:

```bash
npm run typecheck
npm run lint
npm test          # runs every dev/tests/*.test.ts with node --experimental-strip-types
```

## Layout

`src/app/api/` has the routes (chat streaming, conversations, workspace files, terminals, processes, MCP, settings). `src/lib/agent.ts` is the agent loop and `src/lib/tools/` the tool definitions. `src/lib/harness/` holds the guardrails: loop detection, the approval gate, the citation and styling checks ([docs/GUARDRAILS.md](docs/GUARDRAILS.md)). `src/components/` is the React side, and `public/blocks/` is the Blocks runtime that runs inside sandboxed iframes. The system prompt and shipped skills are in `workspace-template/system/` ([docs/PROMPTS.md](docs/PROMPTS.md)).

No license file yet.

# CawAgent
Learning to Build a General-Purpose Open-Source Architecture from Scratch: OpenCode, Codex, Claude

# mini-opencode

The core architecture is modeled after opencode to build the follow-up

## Packages

- `packages/desktop`: Electron shell. Starts the local server and loads the app.
- `packages/app`: React + Vite renderer UI with shadcn-style components.
- `packages/server`: Express local API.
- `packages/core`: Session, runner, tools, permissions, and storage.
- `packages/provider`: Vercel AI SDK model adapter, defaulting to Anthropic Messages.
- `packages/protocol`: HTTP and event contracts shared by app/server/core.
- `packages/schema`: Shared schema helpers and IDs.

## Development

```sh
npm install
npm run dev
```

Set `ANTHROPIC_API_KEY` before sending prompts through the provider-backed runner.

Optional provider overrides:

- `ANTHROPIC_BASE_URL`
- `ANTHROPIC_MODEL`


import cors from "cors"
import express from "express"
import fs from "node:fs"
import path from "node:path"
import { createCore } from "@mini-opencode/core"
import { DeepSeekConfig, PromptRequest } from "@mini-opencode/protocol"
import { SessionID } from "@mini-opencode/schema"

export function createServer() {
  const app = express()
  const core = createCore()
  const configPath = path.join(process.cwd(), ".mini-opencode", "config.json")
  let config = loadConfig(configPath)

  app.use(cors())
  app.use(express.json())

  app.get("/health", (_req, res) => {
    res.json({ ok: true })
  })

  app.get("/session", (_req, res) => {
    res.json({ sessions: core.sessions.list() })
  })

  app.get("/config/model", (_req, res) => {
    res.json({ config })
  })

  app.put("/config/model", (req, res) => {
    config = DeepSeekConfig.parse(req.body)
    writeConfig(configPath, config)
    res.json({ config })
  })

  app.post("/session", (_req, res) => {
    res.status(201).json({ session: core.sessions.create() })
  })

  app.get("/session/:id", (req, res) => {
    const sessionID = SessionID.parse(req.params.id)
    const session = core.sessions.get(sessionID)
    if (!session) {
      res.status(404).json({ message: "Session not found" })
      return
    }
    res.json(session)
  })

  app.post("/session/:id/prompt", async (req, res) => {
    const sessionID = SessionID.parse(req.params.id)
    const body = PromptRequest.parse(req.body)
    res.status(202).json({ ok: true })
    await core.sessions.prompt(sessionID, body.prompt, config)
  })

  app.get("/session/:id/events", (req, res) => {
    const sessionID = SessionID.parse(req.params.id)
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    })
    res.write("\n")
    const unsubscribe = core.events.subscribe(sessionID, (event) => {
      res.write(`event: ${event.type}\n`)
      res.write(`data: ${JSON.stringify(event)}\n\n`)
    })
    req.on("close", unsubscribe)
  })

  return app
}

function loadConfig(configPath: string) {
  const fallback = defaultConfig()
  if (!fs.existsSync(configPath)) return fallback
  const parsed = safeParseJson(fs.readFileSync(configPath, "utf8"))
  const result = DeepSeekConfig.safeParse(parsed)
  if (!result.success) return fallback
  return result.data
}

function writeConfig(configPath: string, config: DeepSeekConfig) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true })
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
}

function defaultConfig() {
  return {
    provider: "deepseek" as const,
    apiKey: process.env.DEEPSEEK_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "",
    baseURL: process.env.DEEPSEEK_BASE_URL ?? process.env.ANTHROPIC_BASE_URL ?? "https://api.deepseek.com/anthropic",
    model: process.env.DEEPSEEK_MODEL ?? process.env.ANTHROPIC_MODEL ?? "deepseek-v4-flash",
  }
}

function safeParseJson(text: string) {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 43110)
  createServer().listen(port, "127.0.0.1", () => {
    console.log(`mini-opencode server listening on http://127.0.0.1:${port}`)
  })
}

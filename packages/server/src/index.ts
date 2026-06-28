import cors from "cors"
import express from "express"
import { createCore } from "@mini-opencode/core"
import { PromptRequest } from "@mini-opencode/protocol"
import { SessionID } from "@mini-opencode/schema"

export function createServer() {
  const app = express()
  const core = createCore()

  app.use(cors())
  app.use(express.json())

  app.get("/health", (_req, res) => {
    res.json({ ok: true })
  })

  app.get("/session", (_req, res) => {
    res.json({ sessions: core.sessions.list() })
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
    await core.sessions.prompt(sessionID, body.prompt)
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

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 43110)
  createServer().listen(port, "127.0.0.1", () => {
    console.log(`mini-opencode server listening on http://127.0.0.1:${port}`)
  })
}

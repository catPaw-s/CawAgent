import { useEffect, useMemo, useState } from "react"
import { Send, TerminalSquare } from "lucide-react"
import { Button } from "./components/ui/button"
import { Input } from "./components/ui/input"
import { Textarea } from "./components/ui/textarea"

type SessionInfo = {
  id: string
  title: string
}

type Message = {
  id: string
  role: "user" | "assistant" | "system" | "tool"
  content: string
}

type DeepSeekConfig = {
  provider: "deepseek"
  apiKey: string
  baseURL: string
  model: string
}

const serverURL = import.meta.env.VITE_SERVER_URL ?? "http://127.0.0.1:43110"

export function App() {
  const [sessions, setSessions] = useState<SessionInfo[]>([])
  const [activeSession, setActiveSession] = useState<string>()
  const [messages, setMessages] = useState<Message[]>([])
  const [prompt, setPrompt] = useState("")
  const [isSending, setSending] = useState(false)
  const [config, setConfig] = useState<DeepSeekConfig>({
    provider: "deepseek",
    apiKey: "",
    baseURL: "https://api.deepseek.com/anthropic",
    model: "deepseek-v4-flash",
  })
  const [isSavingConfig, setSavingConfig] = useState(false)
  const [configMessage, setConfigMessage] = useState("")

  const activeTitle = useMemo(
    () => sessions.find((session) => session.id === activeSession)?.title ?? "No session",
    [activeSession, sessions],
  )

  useEffect(() => {
    void fetch(`${serverURL}/session`)
      .then((res) => res.json())
      .then((data) => setSessions(data.sessions ?? []))

    void fetch(`${serverURL}/config/model`)
      .then((res) => res.json())
      .then((data) => {
        if (data.config) setConfig(data.config)
      })
  }, [])

  useEffect(() => {
    if (!activeSession) return
    void fetch(`${serverURL}/session/${activeSession}`)
      .then((res) => res.json())
      .then((data) => setMessages(data.messages ?? []))

    const events = new EventSource(`${serverURL}/session/${activeSession}/events`)
    events.addEventListener("message", (event) => {
      const data = JSON.parse(event.data)
      setMessages((current) => [...current.filter((message) => message.id !== data.message.id), data.message])
    })
    events.addEventListener("text-delta", (event) => {
      const data = JSON.parse(event.data)
      setMessages((current) =>
        current.map((message) =>
          message.id === data.messageID ? { ...message, content: `${message.content}${data.text}` } : message,
        ),
      )
    })
    return () => events.close()
  }, [activeSession])

  async function createSession() {
    const res = await fetch(`${serverURL}/session`, { method: "POST" })
    const data = await res.json()
    setSessions((current) => [data.session, ...current])
    setActiveSession(data.session.id)
  }

  async function sendPrompt() {
    if (!activeSession || prompt.trim().length === 0) return
    setSending(true)
    const content = prompt
    setPrompt("")
    await fetch(`${serverURL}/session/${activeSession}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: content }),
    })
    setSending(false)
  }

  async function saveConfig() {
    setSavingConfig(true)
    setConfigMessage("")
    const res = await fetch(`${serverURL}/config/model`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    })
    const data = await res.json()
    if (data.config) {
      setConfig(data.config)
      setConfigMessage("DeepSeek config saved")
    }
    setSavingConfig(false)
  }

  return (
    <main className="grid h-screen grid-cols-[260px_1fr] bg-background text-foreground">
      <aside className="border-r bg-muted/30">
        <div className="flex h-14 items-center justify-between border-b px-4">
          <div className="flex items-center gap-2 font-semibold">
            <TerminalSquare className="h-4 w-4" />
            mini-opencode
          </div>
          <Button size="sm" onClick={createSession}>
            New
          </Button>
        </div>
        <div className="p-2">
          <section className="mb-3 rounded-lg border bg-card/70 p-3">
            <div className="mb-3 text-sm font-semibold">DeepSeek</div>
            <div className="space-y-2">
              <Input
                value={config.model}
                onChange={(event) => setConfig({ ...config, model: event.target.value })}
                placeholder="Model"
              />
              <Input
                value={config.baseURL}
                onChange={(event) => setConfig({ ...config, baseURL: event.target.value })}
                placeholder="Base URL"
              />
              <Input
                value={config.apiKey}
                onChange={(event) => setConfig({ ...config, apiKey: event.target.value })}
                placeholder="API Key"
                type="password"
              />
              <Button className="w-full" size="sm" disabled={isSavingConfig} onClick={saveConfig}>
                Save model config
              </Button>
              <div className="min-h-4 text-xs text-muted-foreground">{configMessage}</div>
            </div>
          </section>
          {sessions.map((session) => (
            <button
              key={session.id}
              className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted data-[active=true]:bg-muted"
              data-active={session.id === activeSession}
              onClick={() => setActiveSession(session.id)}
            >
              {session.title}
            </button>
          ))}
        </div>
      </aside>
      <section className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center border-b px-5 font-medium">{activeTitle}</header>
        <div className="flex-1 overflow-auto px-5 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Create or select a session to begin.
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-4">
              {messages.map((message) => (
                <article key={message.id} className="rounded-lg border bg-card p-4">
                  <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">{message.role}</div>
                  <div className="whitespace-pre-wrap text-sm leading-6">{message.content}</div>
                </article>
              ))}
            </div>
          )}
        </div>
        <footer className="border-t p-4">
          <div className="mx-auto flex max-w-3xl gap-2">
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Ask mini-opencode to work on your project..."
              disabled={!activeSession || isSending || config.apiKey.trim().length === 0}
            />
            <Button
              className="h-auto px-4"
              disabled={!activeSession || isSending || config.apiKey.trim().length === 0}
              onClick={sendPrompt}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </footer>
      </section>
    </main>
  )
}

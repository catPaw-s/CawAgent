import { createID, type MessageID, type SessionID } from "@mini-opencode/schema"
import type { DeepSeekConfig, Message, SessionEvent, SessionInfo } from "@mini-opencode/protocol"
import { createDefaultProvider, type Provider } from "@mini-opencode/provider"

type StoredSession = {
  readonly info: SessionInfo
  readonly messages: Message[]
}

type Listener = (event: SessionEvent) => void

export type CoreRuntime = {
  readonly sessions: {
    readonly list: () => readonly SessionInfo[]
    readonly create: () => SessionInfo
    readonly get: (sessionID: SessionID) => StoredSession | undefined
    readonly prompt: (sessionID: SessionID, prompt: string, config: DeepSeekConfig) => Promise<void>
  }
  readonly events: {
    readonly subscribe: (sessionID: SessionID, listener: Listener) => () => void
  }
}

export function createCore(input: { provider?: Provider } = {}): CoreRuntime {
  const provider = input.provider ?? createDefaultProvider()
  const sessions = new Map<SessionID, StoredSession>()
  const listeners = new Map<SessionID, Set<Listener>>()

  const publish = (event: SessionEvent) => {
    if (!event.sessionID) return
    for (const listener of listeners.get(event.sessionID) ?? []) listener(event)
  }

  const appendMessage = (sessionID: SessionID, role: Message["role"], content: string) => {
    const session = sessions.get(sessionID)
    if (!session) throw new Error(`Unknown session: ${sessionID}`)
    const message = {
      id: createID("msg") as MessageID,
      role,
      content,
      createdAt: Date.now(),
    }
    session.messages.push(message)
    publish({ type: "message", sessionID, message })
    return message
  }

  return {
    sessions: {
      list: () => Array.from(sessions.values(), (session) => session.info),
      create: () => {
        const now = Date.now()
        const sessionID = createID("ses") as SessionID
        const session = {
          info: {
            id: sessionID,
            title: "New session",
            createdAt: now,
            updatedAt: now,
          },
          messages: [],
        }
        sessions.set(sessionID, session)
        return session.info
      },
      get: (sessionID) => sessions.get(sessionID),
      prompt: async (sessionID, prompt, config) => {
        const session = sessions.get(sessionID)
        if (!session) throw new Error(`Unknown session: ${sessionID}`)
        session.info.updatedAt = Date.now()
        appendMessage(sessionID, "user", prompt)
        const assistant = appendMessage(sessionID, "assistant", "")

        try {
          for await (const event of provider.stream({
            model: config.model,
            apiKey: config.apiKey,
            baseURL: config.baseURL,
            messages: session.messages.map((message) => ({ role: message.role, content: message.content })),
          })) {
            if (event.type === "text-delta") {
              assistant.content += event.text
              publish({ type: "text-delta", sessionID, messageID: assistant.id, text: event.text })
            }
          }
          publish({ type: "done", sessionID })
        } catch (error) {
          publish({ type: "error", sessionID, message: error instanceof Error ? error.message : String(error) })
        }
      },
    },
    events: {
      subscribe: (sessionID, listener) => {
        const set = listeners.get(sessionID) ?? new Set<Listener>()
        set.add(listener)
        listeners.set(sessionID, set)
        return () => {
          set.delete(listener)
          if (set.size === 0) listeners.delete(sessionID)
        }
      },
    },
  }
}

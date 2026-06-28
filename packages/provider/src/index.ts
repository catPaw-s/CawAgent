export type ProviderMessage = {
  readonly role: "system" | "user" | "assistant" | "tool"
  readonly content: string
}

export type ProviderTool = {
  readonly name: string
  readonly description: string
  readonly parameters: unknown
}

export type ProviderTextDelta = {
  readonly type: "text-delta"
  readonly text: string
}

export type ProviderDone = {
  readonly type: "done"
}

export type ProviderEvent = ProviderTextDelta | ProviderDone

export type Provider = {
  readonly stream: (input: {
    readonly model: string
    readonly apiKey: string
    readonly baseURL?: string
    readonly messages: readonly ProviderMessage[]
    readonly tools?: readonly ProviderTool[]
  }) => AsyncIterable<ProviderEvent>
}

function toAnthropicRole(message: ProviderMessage) {
  if (message.role === "system") return "system"
  if (message.role === "assistant") return "assistant"
  return "user"
}

function toAnthropicContent(message: ProviderMessage) {
  if (message.role !== "tool") return message.content
  return `Tool result:\n${message.content}`
}

export function createAnthropicProvider(): Provider {
  return {
    async *stream(input) {
      const { createAnthropic } = await import("@ai-sdk/anthropic")
      const { streamText } = await import("ai")
      if (input.apiKey.trim().length === 0) throw new Error("DeepSeek API key is not configured")
      const anthropic = createAnthropic({
        apiKey: input.apiKey,
        baseURL: input.baseURL,
      })
      const result = streamText({
        model: anthropic(input.model),
        messages: input.messages.map((message) => ({
          role: toAnthropicRole(message),
          content: toAnthropicContent(message),
        })),
      })

      for await (const text of result.textStream) {
        yield { type: "text-delta", text }
      }
      yield { type: "done" }
    },
  }
}

export const createDefaultProvider = createAnthropicProvider

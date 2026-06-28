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
    readonly messages: readonly ProviderMessage[]
    readonly tools?: readonly ProviderTool[]
  }) => AsyncIterable<ProviderEvent>
}

export function createOpenAIProvider(): Provider {
  return {
    async *stream(input) {
      const { createOpenAI } = await import("@ai-sdk/openai")
      const { streamText } = await import("ai")
      const openai = createOpenAI({
        apiKey: process.env.OPENAI_API_KEY,
        baseURL: process.env.OPENAI_BASE_URL,
      })
      const result = streamText({
        model: openai(input.model),
        messages: input.messages.map((message) => ({
          role: message.role === "tool" ? "user" : message.role,
          content: message.content,
        })),
      })

      for await (const text of result.textStream) {
        yield { type: "text-delta", text }
      }
      yield { type: "done" }
    },
  }
}

import { z } from "zod"
import { MessageID, SessionID, ToolCallID } from "@mini-opencode/schema"

export const Role = z.enum(["user", "assistant", "system", "tool"])
export type Role = z.infer<typeof Role>

export const Message = z.object({
  id: MessageID,
  role: Role,
  content: z.string(),
  createdAt: z.number(),
})
export type Message = z.infer<typeof Message>

export const SessionInfo = z.object({
  id: SessionID,
  title: z.string(),
  createdAt: z.number(),
  updatedAt: z.number(),
})
export type SessionInfo = z.infer<typeof SessionInfo>

export const CreateSessionResponse = z.object({
  session: SessionInfo,
})
export type CreateSessionResponse = z.infer<typeof CreateSessionResponse>

export const PromptRequest = z.object({
  prompt: z.string().min(1),
})
export type PromptRequest = z.infer<typeof PromptRequest>

export const DeepSeekConfig = z.object({
  provider: z.literal("deepseek"),
  apiKey: z.string(),
  baseURL: z.string().url(),
  model: z.string().min(1),
})
export type DeepSeekConfig = z.infer<typeof DeepSeekConfig>

export const DeepSeekConfigResponse = z.object({
  config: DeepSeekConfig,
})
export type DeepSeekConfigResponse = z.infer<typeof DeepSeekConfigResponse>

export const ToolCall = z.object({
  id: ToolCallID,
  name: z.string(),
  input: z.unknown(),
})
export type ToolCall = z.infer<typeof ToolCall>

export const SessionEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("message"), sessionID: SessionID, message: Message }),
  z.object({ type: z.literal("text-delta"), sessionID: SessionID, messageID: MessageID, text: z.string() }),
  z.object({ type: z.literal("tool-call"), sessionID: SessionID, call: ToolCall }),
  z.object({ type: z.literal("tool-result"), sessionID: SessionID, callID: ToolCallID, output: z.string() }),
  z.object({ type: z.literal("done"), sessionID: SessionID }),
  z.object({ type: z.literal("error"), sessionID: SessionID.optional(), message: z.string() }),
])
export type SessionEvent = z.infer<typeof SessionEvent>

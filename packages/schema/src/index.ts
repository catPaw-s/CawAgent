import { z } from "zod"

export const SessionID = z.string().min(1).brand<"SessionID">()
export type SessionID = z.infer<typeof SessionID>

export const MessageID = z.string().min(1).brand<"MessageID">()
export type MessageID = z.infer<typeof MessageID>

export const ToolCallID = z.string().min(1).brand<"ToolCallID">()
export type ToolCallID = z.infer<typeof ToolCallID>

export function createID(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll("-", "")}`
}

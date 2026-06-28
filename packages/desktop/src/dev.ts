import electron from "electron"
import { spawn } from "node:child_process"
import { once } from "node:events"
import waitOn from "wait-on"

await waitOn({ resources: ["http://127.0.0.1:5173", "http://127.0.0.1:43110/health"], timeout: 60_000 })

const child = spawn(electron as unknown as string, ["."], {
  cwd: new URL("..", import.meta.url),
  env: {
    ...process.env,
    MINI_OPENCODE_RENDERER_URL: "http://127.0.0.1:5173",
  },
  stdio: "inherit",
})

const [code] = (await once(child, "exit")) as [number | null]
process.exit(code ?? 0)

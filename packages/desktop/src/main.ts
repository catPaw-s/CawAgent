import { app, BrowserWindow } from "electron"

let mainWindow: BrowserWindow | undefined

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    title: "mini-opencode",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  void mainWindow.loadURL(process.env.MINI_OPENCODE_RENDERER_URL ?? "http://127.0.0.1:53173")
}

app.whenReady().then(() => {
  createWindow()

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit()
})

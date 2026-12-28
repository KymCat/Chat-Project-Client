import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { fileURLToPath } from "node:url";
import squirrelStartup from "electron-squirrel-startup";
import { receiveDesktopOAuthCode } from "./desktop-oauth.js";

const appUrl = new URL(
  app.isPackaged ? "https://chat.moastory.org" : "http://localhost:3000",
);
let pendingOAuth = null;

function requireAppWindow(event) {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window || event.senderFrame !== event.sender.mainFrame
    || new URL(event.senderFrame.url).origin !== appUrl.origin) {
    throw new Error("허용되지 않은 로그인 요청입니다.");
  }
  return window;
}

ipcMain.handle("desktop-auth:google", async (event, value) => {
  const window = requireAppWindow(event);
  const url = new URL(value, appUrl);
  if (url.origin !== appUrl.origin || url.pathname !== "/oauth2/authorization/google"
    || url.username || url.password || !url.searchParams.get("desktopAttemptId")) {
    throw new Error("Google 로그인 주소가 올바르지 않습니다.");
  }
  if (pendingOAuth) throw new Error("이미 Google 로그인이 진행 중입니다.");
  const attempt = receiveDesktopOAuthCode({
    authorizationUrl: url.href,
    openExternal: (href) => shell.openExternal(href),
    onCallback: () => {
      if (window.isDestroyed()) return;
      if (window.isMinimized()) window.restore();
      window.show();
      window.focus();
    },
  });
  pendingOAuth = attempt;
  const cancel = () => attempt.cancel();
  window.once("closed", cancel);
  event.sender.once("did-start-navigation", cancel);
  try {
    return await attempt.result;
  } finally {
    window.removeListener("closed", cancel);
    if (!event.sender.isDestroyed()) event.sender.removeListener("did-start-navigation", cancel);
    if (pendingOAuth === attempt) pendingOAuth = null;
  }
});

ipcMain.handle("desktop-auth:cancel", (event) => {
  requireAppWindow(event);
  pendingOAuth?.cancel();
});

async function openChatWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: "#0b0f11",
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#0b0f11",
      symbolColor: "#d8e8dc",
      height: 34,
    },
    webPreferences: {
      preload: fileURLToPath(new URL("./preload.cjs", import.meta.url)),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  window.removeMenu();

  const restrictNavigation = (event) => {
    if (new URL(event.url).origin !== appUrl.origin) {
      event.preventDefault();
    }
  };
  window.webContents.on("will-navigate", restrictNavigation);
  window.webContents.on("will-redirect", restrictNavigation);
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  try {
    await window.loadURL(appUrl.href);
    console.info(`[Electron] 채팅 화면 로드 완료 (${appUrl.origin})`);
  } catch (error) {
    if (window.isDestroyed()) return;
    const connectionHint = app.isPackaged
      ? "인터넷 연결을 확인한 뒤 앱을 다시 실행해주세요."
      : "npm run dev로 Vite를 먼저 실행해주세요.";
    dialog.showErrorBox(
      "채팅 서버 연결 실패",
      `${appUrl.origin}에 연결할 수 없습니다. ${connectionHint}\n\n${error.message}`,
    );
    window.close();
  }
}

if (squirrelStartup) {
  app.quit();
} else {
  app.whenReady().then(() => {
    void openChatWindow();
  });
}

app.on("window-all-closed", () => app.quit());

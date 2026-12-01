import "./styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app/App";
import { AuthProvider } from "./app/AuthProvider";
import { redirectToCanonicalDevelopmentOrigin } from "./shared/config/env";
import { ElectronTitleBar } from "./shared/ui/ElectronTitleBar";
import { ModalHistoryProvider } from "./shared/ui/TerminalModalTransition";

if (!redirectToCanonicalDevelopmentOrigin()) {
  const isElectron = navigator.userAgent.includes("Electron/");
  if (isElectron) document.body.classList.add("electron-window");

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      {isElectron && <ElectronTitleBar />}
      <BrowserRouter>
        <ModalHistoryProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ModalHistoryProvider>
      </BrowserRouter>
    </StrictMode>,
  );
}

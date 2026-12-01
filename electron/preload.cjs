const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopAuth", {
  receiveGoogleCode: (authorizationUrl) => ipcRenderer.invoke("desktop-auth:google", authorizationUrl),
  cancel: () => ipcRenderer.invoke("desktop-auth:cancel"),
});

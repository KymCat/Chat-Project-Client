/// <reference types="vite/client" />

interface Window {
  desktopAuth?: {
    receiveGoogleCode: (authorizationUrl: string) => Promise<string>;
    cancel: () => Promise<void>;
  };
}

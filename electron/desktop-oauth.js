import { createServer } from "node:http";

const callbackUrl = new URL("http://127.0.0.1:43821/oauth/callback");

export function receiveDesktopOAuthCode({ authorizationUrl, openExternal, onCallback }) {
  let cancel;
  const result = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      server.close();
      server.closeAllConnections();
      if (error) reject(error);
      else resolve(code);
    };
    const server = createServer((request, response) => {
      let url;
      try {
        url = new URL(request.url, callbackUrl.origin);
      } catch {
        response.writeHead(400).end();
        return;
      }
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("Referrer-Policy", "no-referrer");
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.setHeader("Content-Security-Policy", "default-src 'none'");
      if (request.method !== "GET" || url.pathname !== callbackUrl.pathname) {
        response.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get("code");
      if (!code || code.length > 512) {
        response.writeHead(400).end("로그인 코드를 확인할 수 없습니다. 앱에서 다시 시도해주세요.");
        return;
      }
      response.end("<!doctype html><html lang=\"ko\"><meta charset=\"utf-8\"><title>Veritas 로그인</title><p>인증 결과를 앱으로 전달했습니다. Veritas 앱에서 로그인 결과를 확인해주세요.</p></html>", () => {
        onCallback();
        finish(null, code);
      });
    });
    const timeout = setTimeout(() => finish(new Error("Google 로그인 시간이 초과되었습니다. 다시 시도해주세요.")), 5 * 60 * 1000);
    cancel = () => finish(new Error("Google 로그인을 취소했습니다."));
    server.once("error", (error) => finish(new Error(
      error.code === "EADDRINUSE"
        ? "로그인 수신 포트(43821)를 사용 중입니다. 다른 Electron 앱이 실행 중인지 확인해주세요."
        : "로그인 결과를 받을 수 없습니다. 앱을 다시 실행해주세요.",
    )));
    server.listen(Number(callbackUrl.port), callbackUrl.hostname, () => {
      // 취소 직후 listen이 완료되는 경우에도 수신 서버를 남기지 않는다.
      if (settled) {
        server.close();
        return;
      }
      Promise.resolve().then(() => openExternal(authorizationUrl))
        .catch(() => finish(new Error("기본 브라우저를 열 수 없습니다. 다시 시도해주세요.")));
    });
  });
  return { result, cancel: () => cancel() };
}

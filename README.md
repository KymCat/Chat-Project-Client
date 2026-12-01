# Signal Chat Client

ChatProject backend와 연결되는 React frontend입니다.

## Local development

```bash
npm install
npm run dev
```

개발 서버는 `http://localhost:3000`에서 실행되며 `/api`, `/oauth2`, `/ws-stomp` 요청을
`http://localhost:8080`으로 proxy합니다.

## Local Electron

로컬 Spring Backend를 8080 포트에서 실행한 뒤 별도 터미널 두 개에서 실행합니다.

```bash
npm run dev
```

```bash
npm run electron:dev
```

Electron 전용 창은 `http://localhost:3000`을 열고 기존 Vite proxy를 사용합니다.
Vite가 다른 포트를 안내하면 3000 포트 사용 여부를 확인하세요.
Google 로그인 버튼을 누르면 기본 브라우저에서 인증한 뒤 Electron으로 돌아옵니다.
Backend 환경변수는 `OAUTH2_DESKTOP_CALLBACK_URI=http://127.0.0.1:43821/oauth/callback`으로 설정합니다.
Electron이 이 주소에서 로그인 코드를 수신하므로 43821 포트가 비어 있어야 합니다.
코드 교환은 기존 `httpClient`를 사용하며, 세션 Cookie는 Electron에 저장됩니다.
브라우저를 닫아 인증을 중단했다면 앱의 `로그인 취소`를 누를 수 있습니다. 5분이 지나면 자동으로 취소됩니다.

수동 확인:
- Electron에서 Google 로그인 → 기본 브라우저 인증 → 앱 복귀와 채팅 화면 진입.
- 앱 새로고침 후 로그인 유지, 로그아웃 후 다시 로그인.
- 로그인 취소 후 재시도, 인증 실패 후 재시도.
- 일반 브라우저에서는 기존 Google 로그인 동작 유지.

현재 Electron 실행 대상은 로컬 개발 서버입니다. 운영 주소 연결과 설치 파일 배포는 별도 작업입니다.
계정 관리의 Google 재인증(모든 기기 로그아웃·회원탈퇴)은 기존 웹 흐름을 사용하며 이번 데스크톱 로그인 연결 범위에 포함되지 않습니다.

## Production build

```bash
npm run build
```

배포 환경에서는 `.env.example`을 참고해 `VITE_API_BASE_URL`에 backend HTTPS 주소를 설정합니다.
빌드 결과인 `dist` 폴더를 S3 + CloudFront와 같은 정적 hosting에 배포할 수 있습니다.

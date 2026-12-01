import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { chatRoomApi } from "../features/chat/api";
import { ApiError } from "../shared/api/httpClient";
import "../styles/chat.css";

export function InviteJoinPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const attemptRef = useRef<{ token: string; result: Promise<number> } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("초대 토큰이 없습니다.");
      return;
    }

    let active = true;
    setError("");
    // StrictMode의 Effect 재실행에서도 입장 요청은 한 번만 보내고 결과를 구독한다.
    if (attemptRef.current?.token !== token) {
      attemptRef.current = { token, result: chatRoomApi.joinByInviteToken(token) };
    }
    const result = attemptRef.current.result;

    const joinRoom = async () => {
      try {
        const roomId = await result;
        if (!active) return;
        navigate(`/chat?tab=joined&room=${roomId}`, { replace: true });
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "초대 링크로 채팅방에 참여하지 못했습니다.",
        );
      }
    };

    void joinRoom();

    return () => {
      active = false;
    };
  }, [navigate, token]);

  return (
    <main className="invite-join-page">
      <section className="invite-join-terminal" aria-live="polite">
        <p className="eyebrow">$ room --join --invite</p>
        <h1>{error ? "초대 링크를 사용할 수 없습니다." : "채팅방에 참여하고 있습니다."}</h1>
        {error ? (
          <>
            <p className="invite-join-error" role="alert">{error}</p>
            <Link to="/chat">채팅 대시보드로 이동</Link>
          </>
        ) : (
          <p className="invite-join-progress">
            초대 링크를 확인하고 있습니다<span aria-hidden="true">_</span>
          </p>
        )}
      </section>
    </main>
  );
}

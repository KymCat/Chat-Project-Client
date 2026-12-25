import { useEffect, useState } from "react";
import { TerminalModalTransition } from "../../shared/ui/TerminalModalTransition";
import { chatRoomApi, type ChatRoomPreviewResponse, type GroupChatRoomResponse } from "./api";

interface ChatRoomPreviewModalProps {
  room: GroupChatRoomResponse | null;
  isJoining: boolean;
  joinError: string;
  onClose: () => void;
  onJoin: (roomId: number) => void;
  onVerifyEmail?: () => void;
}

function formatLastMessageTime(value: string, now: number) {
  const elapsedMinutes = Math.floor((now - new Date(value).getTime()) / 60_000);
  if (elapsedMinutes < 1) return "방금 전";
  if (elapsedMinutes < 60) return `${elapsedMinutes}분 전`;
  if (elapsedMinutes < 24 * 60) return `${Math.floor(elapsedMinutes / 60)}시간 전`;
  return new Date(value).toLocaleString("ko-KR");
}

export function ChatRoomPreviewModal({
  room,
  isJoining,
  joinError,
  onClose,
  onJoin,
  onVerifyEmail,
}: ChatRoomPreviewModalProps) {
  const [preview, setPreview] = useState<ChatRoomPreviewResponse | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const roomId = room?.roomId;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (roomId === undefined) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [roomId]);

  useEffect(() => {
    setPreview(null);
    setError("");
    if (roomId === undefined) return;
    const controller = new AbortController();
    setIsLoading(true);
    chatRoomApi.getPreview(roomId, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setPreview(result); })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError instanceof Error
          ? requestError.message : "채팅방 정보를 불러오지 못했습니다.");
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [roomId]);

  const currentPreview = preview?.roomId === roomId ? preview : null;
  return (
    <TerminalModalTransition visible={room !== null} className="join-room-modal"
      onRequestClose={onClose} dismissible={!isJoining}>
      {room && (
        <section className="join-room-dialog" role="dialog" aria-modal="true" aria-labelledby="join-room-dialog-title">
          <span className="join-room-symbol" aria-hidden="true">+</span>
          <p className="eyebrow">$ room --preview</p>
          <h2 id="join-room-dialog-title">{currentPreview?.name ?? room.name}</h2>
          <div className="join-room-description" aria-live="polite">
            {isLoading ? <p>채팅방 정보를 불러오고 있습니다...</p> : currentPreview && (
              <>
                <p>참여 인원 {currentPreview.memberCount}명</p>
                <p>최근 메시지: {currentPreview.lastMessageAt
                  ? formatLastMessageTime(currentPreview.lastMessageAt, now) : "아직 메시지가 없습니다."}</p>
                <p>{onVerifyEmail ? "이메일 인증을 마친 후 채팅방에 참여할 수 있습니다." : "이 채팅방에 입장하시겠습니까?"}</p>
              </>
            )}
          </div>
          {(error || joinError) && <p className="join-room-error" role="alert">{error || joinError}</p>}
          <footer>
            <button className="cancel-join-room-button" type="button" onClick={onClose} disabled={isJoining}>취소</button>
            {onVerifyEmail ? (
              <button className="confirm-join-room-button" type="button" onClick={onVerifyEmail} disabled={isJoining}>
                이메일 인증하기
              </button>
            ) : (
              <button className="confirm-join-room-button" type="button" onClick={() => onJoin(room.roomId)}
                disabled={isJoining || isLoading || !currentPreview || Boolean(error)}>
                {isJoining ? "입장 중..." : "입장"}
              </button>
            )}
          </footer>
        </section>
      )}
    </TerminalModalTransition>
  );
}

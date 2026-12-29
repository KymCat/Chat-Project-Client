import {
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  useRef,
  useState,
} from "react";
import type { ChatRoomResponse } from "./api";
import { ChatAvatar } from "./ChatAvatar";

interface MessageComposerProps {
  activeRoom: ChatRoomResponse | null;
  isConnected: boolean;
  isActiveRoomDeleted: boolean;
  isUploadingAttachment: boolean;
  roomSendError: string;
  nickname: string;
  memberId: number | null;
  profileImageRevision: number;
  error: string;
  onSend: (content: string) => boolean;
  onAttachmentSelection: (file: File) => void;
}

export function MessageComposer({
  activeRoom,
  isConnected,
  isActiveRoomDeleted,
  isUploadingAttachment,
  roomSendError,
  nickname,
  memberId,
  profileImageRevision,
  error,
  onSend,
  onAttachmentSelection,
}: MessageComposerProps) {
  const [message, setMessage] = useState("");
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const isComposerDisabled = !activeRoom
    || !isConnected
    || isActiveRoomDeleted;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = message.trim();
    if (isComposerDisabled || !content || !onSend(content)) return;
    setMessage("");
  };

  const handleAttachmentInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (file) onAttachmentSelection(file);
  };

  const handleMessagePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (isComposerDisabled || isUploadingAttachment) return;

    const image = Array.from(event.clipboardData.files).find((file) =>
      file.type.startsWith("image/"),
    );
    if (!image) return;

    event.preventDefault();
    onAttachmentSelection(image);
  };

  return (
    <footer className="composer-area">
      {(error || roomSendError) && (
        <p className="chat-error" role="alert">
          {error || roomSendError}
        </p>
      )}
      <form className="message-composer" onSubmit={handleSubmit}>
        <input
          ref={attachmentInputRef}
          className="attachment-file-input"
          type="file"
          accept=".jpg,.jpeg,.png,.gif,.pdf,.txt,.zip,.docx,.xlsx,.pptx"
          onChange={handleAttachmentInputChange}
          disabled={isComposerDisabled || isUploadingAttachment}
        />
        <ChatAvatar
          name={nickname}
          memberId={memberId}
          imageRevision={profileImageRevision}
          className="terminal-composer-avatar"
        />
        <span className="terminal-composer-prompt" aria-hidden="true">$</span>
        <label className="sr-only" htmlFor="message">메시지</label>
        <input
          className="terminal-message-input"
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onPaste={handleMessagePaste}
          placeholder={activeRoom
            ? `${activeRoom.name ?? "Direct"}에 메시지 보내기`
            : "채팅방을 선택해주세요"}
          disabled={isComposerDisabled}
        />
        <button
          className="attachment-upload-button"
          type="button"
          onClick={() => attachmentInputRef.current?.click()}
          disabled={isComposerDisabled || isUploadingAttachment}
          aria-label="첨부파일 보내기"
          title={isUploadingAttachment ? "업로드 중..." : "첨부파일 보내기"}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m8.5 12.5 6.9-6.9a3.2 3.2 0 0 1 4.5 4.5l-9.4 9.4a5 5 0 0 1-7.1-7.1l9-9"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          className="send-message-button"
          type="submit"
          disabled={isComposerDisabled || !message.trim()}
          aria-label="메시지 보내기"
        >
          <span aria-hidden="true">↵</span>
        </button>
      </form>
    </footer>
  );
}

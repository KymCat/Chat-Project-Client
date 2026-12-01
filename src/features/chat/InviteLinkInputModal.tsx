import { type FormEvent, useState } from "react";
import { TerminalModalTransition } from "../../shared/ui/TerminalModalTransition";

interface InviteLinkInputModalProps {
  onClose: () => void;
  onSubmit: (token: string) => void;
}

export function InviteLinkInputModal({ onClose, onSubmit }: InviteLinkInputModalProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let token: string;
    try {
      const url = new URL(value.trim(), window.location.origin);
      const match = /^\/invite\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname);
      if (!["http:", "https:"].includes(url.protocol) || !match) throw new Error();
      token = match[1];
    } catch {
      setError("올바른 초대 링크를 입력해주세요. 예: https://서비스주소/invite/초대토큰");
      return;
    }
    onSubmit(token);
  };

  return (
    <TerminalModalTransition visible className="create-room-modal" onRequestClose={onClose}>
      <section className="create-room-dialog" role="dialog" aria-modal="true" aria-labelledby="invite-input-title">
        <header>
          <div><p className="eyebrow">$ room --join --invite</p><h2 id="invite-input-title">초대 링크로 입장</h2></div>
          <button className="close-create-room-button" type="button" onClick={onClose} aria-label="초대 링크 입력 닫기">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </header>
        <form className="room-create-form" onSubmit={submit}>
          <label htmlFor="invite-input">초대 링크</label>
          <div>
            <input id="invite-input" type="text" value={value} onChange={(event) => setValue(event.target.value)}
              placeholder="초대 링크를 붙여넣어 주세요" autoFocus required />
          </div>
          <p className="join-room-description">입장을 누르면 링크가 가리키는 채팅방에 바로 참여합니다.</p>
          {error && <p className="room-create-error" role="alert">{error}</p>}
          <footer>
            <button className="cancel-create-room-button" type="button" onClick={onClose}>취소</button>
            <button className="submit-create-room-button" type="submit">입장</button>
          </footer>
        </form>
      </section>
    </TerminalModalTransition>
  );
}

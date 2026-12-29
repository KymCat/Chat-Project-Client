import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TerminalModalTransition } from "../../shared/ui/TerminalModalTransition";
import { chatRoomApi, type ChatMessage } from "./api";

interface AttachmentMessageContentProps {
  message: ChatMessage;
}

function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1_024) return `${sizeBytes} B`;
  if (sizeBytes < 1_048_576) return `${(sizeBytes / 1_024).toFixed(1)} KB`;
  return `${(sizeBytes / 1_048_576).toFixed(1)} MB`;
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function toClipboardPng(blob: Blob): Promise<Blob> {
  if (blob.type === "image/png") return blob;

  const image = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("이미지를 변환하지 못했습니다.");

    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((png) => {
        if (png) {
          resolve(png);
        } else {
          reject(new Error("이미지를 변환하지 못했습니다."));
        }
      }, "image/png");
    });
  } finally {
    image.close();
  }
}

export const AttachmentMessageContent = memo(function AttachmentMessageContent({
  message,
}: AttachmentMessageContentProps) {
  const attachment = message.attachment;
  const isImage = message.type === "IMAGE";
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [copyNotice, setCopyNotice] = useState<{ message: string; isError: boolean } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [shouldLoadImage, setShouldLoadImage] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!attachment || !isImage) return;
    if (!("IntersectionObserver" in window)) {
      setShouldLoadImage(true);
      return;
    }

    const target = imageContainerRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShouldLoadImage(true);
      observer.disconnect();
    }, { rootMargin: "300px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [attachment, isImage]);

  useEffect(() => {
    if (!attachment || !isImage || !shouldLoadImage) return;

    let disposed = false;
    let objectUrl = "";
    setLoadError("");

    void chatRoomApi
      .downloadAttachment(message.roomId, attachment.attachmentId)
      .then((blob) => {
        if (disposed) return;
        objectUrl = URL.createObjectURL(blob);
        setImageBlob(blob);
        setImageUrl(objectUrl);
      })
      .catch((downloadError) => {
        if (disposed) return;
        setLoadError(
          downloadError instanceof Error
            ? downloadError.message
            : "이미지를 불러오지 못했습니다.",
        );
      });

    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment, isImage, message.roomId, shouldLoadImage]);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handlePreviewKeyDown = async (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!isDownloading) setIsPreviewOpen(false);
        return;
      }

      if (
        !imageBlob
        || event.defaultPrevented
        || event.repeat
        || event.altKey
        || !(event.ctrlKey || event.metaKey)
        || event.key.toLowerCase() !== "c"
      ) {
        return;
      }

      event.preventDefault();
      setCopyNotice(null);
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        setCopyNotice({ message: "이 환경에서는 이미지를 복사할 수 없습니다.", isError: true });
        return;
      }

      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": toClipboardPng(imageBlob) }),
        ]);
        setCopyNotice({ message: "복사 완료", isError: false });
      } catch {
        setCopyNotice({ message: "이미지를 복사하지 못했습니다.", isError: true });
      }
    };
    window.addEventListener("keydown", handlePreviewKeyDown);
    return () => window.removeEventListener("keydown", handlePreviewKeyDown);
  }, [imageBlob, isDownloading, isPreviewOpen]);

  useEffect(() => {
    if (!isPreviewOpen || !copyNotice) return;

    const timeoutId = window.setTimeout(() => setCopyNotice(null), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [copyNotice, isPreviewOpen]);

  if (!attachment) {
    return <p className="deleted-message">삭제된 메시지입니다.</p>;
  }

  const handleDownload = async () => {
    if (isDownloading) return;

    setIsDownloading(true);
    setLoadError("");
    try {
      const blob = imageBlob ?? await chatRoomApi.downloadAttachment(
        message.roomId,
        attachment.attachmentId,
      );
      saveBlob(blob, attachment.originalName);
    } catch (downloadError) {
      setLoadError(
        downloadError instanceof Error
          ? downloadError.message
          : "파일을 다운로드하지 못했습니다.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  if (isImage) {
    return (
      <>
        <div
          ref={imageContainerRef}
          className="attachment-content image-attachment-content"
        >
          {imageUrl ? (
            <button
              className="attachment-image-button"
              type="button"
              onClick={() => {
                setCopyNotice(null);
                setIsPreviewOpen(true);
              }}
              aria-label={`${attachment.originalName} 미리보기`}
            >
              <img src={imageUrl} alt={attachment.originalName} />
            </button>
          ) : (
            <div className="attachment-image-placeholder">
              {loadError || "이미지를 불러오는 중..."}
            </div>
          )}
          <span>{attachment.originalName}</span>
        </div>

        {createPortal(
          <TerminalModalTransition
            visible={isPreviewOpen && Boolean(imageUrl)}
            className="attachment-preview-modal"
            onRequestClose={() => setIsPreviewOpen(false)}
            dismissible={!isDownloading}
          >
            {isPreviewOpen && imageUrl && (
              <section
                className="attachment-preview-dialog"
                role="dialog"
                aria-modal="true"
                aria-label={`${attachment.originalName} 이미지 미리보기`}
              >
                <header>
                  <strong>{attachment.originalName}</strong>
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(false)}
                    disabled={isDownloading}
                    aria-label="이미지 미리보기 닫기"
                  >
                    ×
                  </button>
                </header>
                <div className="attachment-preview-image">
                  <img src={imageUrl} alt={attachment.originalName} />
                  <div className="attachment-copy-notice" role="status">
                    {copyNotice && (
                      <span className={copyNotice.isError ? "is-error" : undefined}>
                        {copyNotice.message}
                      </span>
                    )}
                  </div>
                </div>
                <footer>
                  <span>{formatFileSize(attachment.sizeBytes)}</span>
                  <button
                    type="button"
                    onClick={() => void handleDownload()}
                    disabled={isDownloading}
                  >
                    {isDownloading ? "다운로드 중..." : "다운로드"}
                  </button>
                </footer>
                {loadError && <p role="alert">{loadError}</p>}
              </section>
            )}
          </TerminalModalTransition>,
          document.body,
        )}
      </>
    );
  }

  return (
    <div className="attachment-content file-attachment-content">
      <span className="attachment-file-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M7 3h7l4 4v14H7V3Zm7 0v5h5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="attachment-file-info">
        <strong>{attachment.originalName}</strong>
        <small>{formatFileSize(attachment.sizeBytes)}</small>
      </span>
      <button
        className="attachment-download-button"
        type="button"
        onClick={() => void handleDownload()}
        disabled={isDownloading}
      >
        {isDownloading ? "받는 중" : "다운로드"}
      </button>
      {loadError && <small className="attachment-load-error">{loadError}</small>}
    </div>
  );
});

import { httpClient } from "../../shared/api/httpClient";

export interface ChatRoomCreateRequest {
  name: string;
}

export interface ChatRoomCreateResponse {
  roomId: number;
  type: "GROUP";
  name: string;
}

export interface ChatRoomResponse {
  roomId: number;
  type: "DIRECT" | "GROUP";
  name: string | null;
  role: "OWNER" | "MEMBER";
  lastMessageAt: string | null;
  muted: boolean;
  unreadCount: number;
}

export interface GroupChatRoomResponse {
  roomId: number;
  name: string;
  lastMessageAt: string | null;
}

export interface ChatRoomPreviewResponse extends GroupChatRoomResponse {
  type: "GROUP";
  memberCount: number;
}

export interface DirectChatRoomResponse {
  roomId: number | null;
}

export interface DirectChatRequest {
  targetMemberId: number;
  content: string;
}

export interface DirectChatResponse {
  roomId: number;
  message: ChatMessage;
}

export interface ChatRoomMemberResponse {
  memberId: number;
  displayName: string;
  role: "OWNER" | "MEMBER";
  joinedAt: string;
}

export interface ChatRoomOwnerTransferRequest {
  newOwnerMemberId: number;
}

export interface ChatRoomNameUpdateRequest {
  name: string;
}

export type InviteLinkExpiration = "ONE_DAY" | "THREE_DAYS" | "SEVEN_DAYS";

export interface ChatRoomInviteLinkRequest {
  expiration: InviteLinkExpiration;
}

export interface ChatRoomInviteLinkResponse {
  roomId: number;
  token: string;
  expiresAt: string;
}

export interface AttachmentResponse {
  attachmentId: number;
  originalName: string;
  contentType: string;
  sizeBytes: number;
}

export interface AttachmentUploadResponse extends AttachmentResponse {
  messageType: "IMAGE" | "FILE";
}

export interface ChatMessage {
  messageId: number;
  roomId: number;
  senderId: number | null;
  senderNickname: string | null;
  type: "TEXT" | "IMAGE" | "FILE" | "SYSTEM";
  content: string | null;
  attachment: AttachmentResponse | null;
  createdAt: string;
  editedAt: string | null;
  deleted: boolean;
}

export type ChatMessageEventType = "CREATED" | "UPDATED" | "DELETED";

export interface ChatMessageEvent {
  eventType: ChatMessageEventType;
  message: ChatMessage;
}

export interface ChatRoomEvent {
  eventType: "UPDATED" | "DELETED";
  roomId: number;
  name: string | null;
}

export interface MemberEvent {
  // 수정: 차단 해제 visibility 이벤트도 같은 STOMP queue에서 수신한다.
  type: "BLOCKED" | "UNBLOCKED";
  memberId: number;
}

export interface ChatErrorEvent {
  roomId: number;
  code: string;
  message: string;
}

export type MessageReportReason =
  | "ABUSE"
  | "SPAM"
  | "SEXUAL_CONTENT"
  | "OTHER";

export interface MessageReportRequest {
  reason: MessageReportReason;
  detail: string | null;
}

export interface CursorPageResponse<T> {
  content: T[];
  nextCursor: number | null;
  hasNext: boolean;
}

export const chatRoomApi = {
  create: (request: ChatRoomCreateRequest) =>
    httpClient.post<ChatRoomCreateResponse>("/chat-rooms", request),
  getAll: () => httpClient.get<ChatRoomResponse[]>("/chat-rooms"),
  getPreview: (roomId: number, signal?: AbortSignal) =>
    httpClient.get<ChatRoomPreviewResponse>(`/chat-rooms/${roomId}`, { signal }),
  getAvailable: () =>
    httpClient.get<GroupChatRoomResponse[]>("/chat-rooms/available"),
  findDirect: (targetMemberId: number) => {
    const searchParams = new URLSearchParams({
      targetMemberId: String(targetMemberId),
    });
    return httpClient.get<DirectChatRoomResponse>(
      `/chat-rooms/direct?${searchParams.toString()}`,
    );
  },
  sendDirectMessage: (request: DirectChatRequest) =>
    httpClient.post<DirectChatResponse>("/chat-rooms/direct/message", request),
  join: (roomId: number) =>
    httpClient.post<void>(`/chat-rooms/${roomId}/members`),
  leave: (roomId: number) =>
    httpClient.delete<void>(`/chat-rooms/${roomId}/members`),
  updateNotificationSettings: (roomId: number, muted: boolean) =>
    httpClient.patch<void>(`/chat-rooms/${roomId}/notification-settings`, { muted }),
  getMembers: (roomId: number) =>
    httpClient.get<ChatRoomMemberResponse[]>(`/chat-rooms/${roomId}/members`),
  transferOwnership: (
    roomId: number,
    request: ChatRoomOwnerTransferRequest,
  ) => httpClient.patch<void>(`/chat-rooms/${roomId}/owner`, request),
  updateName: (roomId: number, request: ChatRoomNameUpdateRequest) =>
    httpClient.patch<void>(`/chat-rooms/${roomId}`, request),
  deleteRoom: (roomId: number) =>
    httpClient.delete<void>(`/chat-rooms/${roomId}`),
  createInviteLink: (
    roomId: number,
    request: ChatRoomInviteLinkRequest,
  ) => httpClient.post<ChatRoomInviteLinkResponse>(
    `/chat-rooms/${roomId}/invite-links`,
    request,
  ),
  getInviteLink: (roomId: number) =>
    httpClient.get<ChatRoomInviteLinkResponse>(
      `/chat-rooms/${roomId}/invite-links`,
    ),
  joinByInviteToken: (token: string) =>
    httpClient.post<number>(
      `/chat-rooms/invite-links/${encodeURIComponent(token)}/join`,
    ),
  deleteInviteLink: (roomId: number) =>
    httpClient.delete<void>(`/chat-rooms/${roomId}/invite-links`),
  reissueInviteLink: (
    roomId: number,
    request: ChatRoomInviteLinkRequest,
  ) => httpClient.post<ChatRoomInviteLinkResponse>(
    `/chat-rooms/${roomId}/invite-links/reissue`,
    request,
  ),
  uploadAttachment: (roomId: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    return httpClient.postForm<AttachmentUploadResponse>(
      `/chat-rooms/${roomId}/attachments`,
      formData,
    );
  },
  downloadAttachment: (roomId: number, attachmentId: number) =>
    httpClient.getBlob(
      `/chat-rooms/${roomId}/attachments/${attachmentId}`,
    ),
  updateReadPosition: (roomId: number, lastReadMessageId: number) =>
    httpClient.patch<void>(`/chat-rooms/${roomId}/read-position`, {
      lastReadMessageId,
    }),
  deleteMessage: (roomId: number, messageId: number) =>
    httpClient.delete<void>(`/chat-rooms/${roomId}/messages/${messageId}`),
  editMessage: (roomId: number, messageId: number, content: string) =>
    httpClient.patch<void>(`/chat-rooms/${roomId}/messages/${messageId}`, {
      content,
    }),
  reportMessage: (
    roomId: number,
    messageId: number,
    request: MessageReportRequest,
  ) => httpClient.post<void>(
    `/chat-rooms/${roomId}/messages/${messageId}/reports`,
    request,
  ),
  getMessages: (
    roomId: number,
    beforeMessageId: number | null = null,
    size = 30,
  ) => {
    const searchParams = new URLSearchParams({ size: String(size) });
    if (beforeMessageId !== null) {
      searchParams.set("beforeMessageId", String(beforeMessageId));
    }

    return httpClient.get<CursorPageResponse<ChatMessage>>(
      `/chat-rooms/${roomId}/messages?${searchParams.toString()}`,
    );
  },
  searchMessages: (
    roomId: number,
    keyword: string,
    beforeMessageId: number | null = null,
    size = 30,
  ) => {
    const searchParams = new URLSearchParams({
      keyword,
      size: String(size),
    });
    if (beforeMessageId !== null) {
      searchParams.set("beforeMessageId", String(beforeMessageId));
    }

    return httpClient.get<CursorPageResponse<ChatMessage>>(
      `/chat-rooms/${roomId}/messages/search?${searchParams.toString()}`,
    );
  },
};

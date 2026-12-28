import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { webSocketUrl } from "../../shared/config/env";
import type {
  ChatErrorEvent,
  ChatMessageEvent,
  ChatRoomEvent,
  DirectChatResponse,
  MemberEvent,
} from "./api";

export type { ChatMessageEvent, ChatRoomEvent } from "./api";

interface ChatMessageRequest {
  content: string;
  roomId: number;
}

interface ChatAttachmentMessageRequest {
  roomId: number;
  attachmentId: number;
}

interface AuthWebSocketEvent {
  type: "FORCE_LOGOUT";
}

interface ConnectOptions {
  accessToken: string;
  onMessage: (event: ChatMessageEvent) => void;
  onDirectMessage: (response: DirectChatResponse) => void;
  onChatError: (event: ChatErrorEvent) => void;
  onRoomEvent: (event: ChatRoomEvent) => void;
  onMemberEvent: (event: MemberEvent) => void;
  onProfileImageChanged: (memberId: number) => void;
  onStatusChange: (connected: boolean) => void;
  onReconnect: () => void;
  onForceLogout: () => void;
  onError: (message: string) => void;
}

export function connectChat(options: ConnectOptions) {
  let messageSubscription: StompSubscription | null = null;
  let chatRoomEventSubscription: StompSubscription | null = null;
  let directMessageSubscription: StompSubscription | null = null;
  let chatErrorSubscription: StompSubscription | null = null;
  let authSubscription: StompSubscription | null = null;
  let memberEventSubscription: StompSubscription | null = null;
  let profileImageSubscription: StompSubscription | null = null;
  let hasConnectedOnce = false;

  const receive = (frame: IMessage) => {
    try {
      options.onMessage(JSON.parse(frame.body) as ChatMessageEvent);
    } catch {
      options.onError("수신한 메시지를 읽을 수 없습니다.");
    }
  };

  const receiveRoomEvent = (frame: IMessage) => {
    try {
      options.onRoomEvent(JSON.parse(frame.body) as ChatRoomEvent);
    } catch {
      options.onError("수신한 채팅방 정보를 읽을 수 없습니다.");
    }
  };

  const receiveDirectMessage = (frame: IMessage) => {
    try {
      options.onDirectMessage(JSON.parse(frame.body) as DirectChatResponse);
    } catch {
      options.onError("수신한 1:1 채팅을 읽을 수 없습니다.");
    }
  };

  const receiveChatError = (frame: IMessage) => {
    try {
      options.onChatError(JSON.parse(frame.body) as ChatErrorEvent);
    } catch {
      options.onError("채팅 오류 정보를 읽을 수 없습니다.");
    }
  };

  const receiveAuthEvent = (frame: IMessage) => {
    try {
      const event = JSON.parse(frame.body) as AuthWebSocketEvent;
      if (event.type === "FORCE_LOGOUT") {
        options.onForceLogout();
      }
    } catch {
      options.onError("수신한 인증 정보를 읽을 수 없습니다.");
    }
  };

  const receiveMemberEvent = (frame: IMessage) => {
    try {
      options.onMemberEvent(JSON.parse(frame.body) as MemberEvent);
    } catch {
      options.onError("수신한 회원 정보를 읽을 수 없습니다.");
    }
  };

  const receiveProfileImageChanged = (frame: IMessage) => {
    try {
      const event = JSON.parse(frame.body) as { memberId: number };
      if (Number.isSafeInteger(event.memberId)) {
        options.onProfileImageChanged(event.memberId);
      }
    } catch {
      options.onError("수신한 프로필 사진 변경 정보를 읽을 수 없습니다.");
    }
  };

  const client = new Client({
    webSocketFactory: () => new SockJS(webSocketUrl),
    connectHeaders: {
      Authorization: `Bearer ${options.accessToken}`,
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      const reconnected = hasConnectedOnce;
      hasConnectedOnce = true;

      messageSubscription = client.subscribe(
        "/user/queue/chat-messages",
        receive,
      );
      chatRoomEventSubscription = client.subscribe(
        "/user/queue/chat-room-events",
        receiveRoomEvent,
      );
      directMessageSubscription = client.subscribe(
        "/user/queue/direct-messages",
        receiveDirectMessage,
      );
      chatErrorSubscription = client.subscribe(
        "/user/queue/chat-errors",
        receiveChatError,
      );
      authSubscription = client.subscribe(
        "/user/queue/auth",
        receiveAuthEvent,
      );
      memberEventSubscription = client.subscribe(
        "/user/queue/member-visibility",
        receiveMemberEvent,
      );
      profileImageSubscription = client.subscribe(
        "/user/queue/profile-image-changed",
        receiveProfileImageChanged,
      );
      options.onStatusChange(true);

      if (reconnected) {
        options.onReconnect();
      }
    },
    onDisconnect: () => options.onStatusChange(false),
    onWebSocketClose: () => {
      messageSubscription = null;
      chatRoomEventSubscription = null;
      directMessageSubscription = null;
      chatErrorSubscription = null;
      authSubscription = null;
      memberEventSubscription = null;
      profileImageSubscription = null;
      options.onStatusChange(false);
    },
    onStompError: () => options.onError("채팅 서버 연결에 실패했습니다."),
  });

  client.activate();

  return {
    send(roomId: number, content: string) {
      if (!client.connected) {
        throw new Error("채팅 서버에 연결되어 있지 않습니다.");
      }

      client.publish({
        destination: "/pub/msg",
        body: JSON.stringify({
          content,
          roomId,
        } satisfies ChatMessageRequest),
      });
    },
    sendAttachment(roomId: number, attachmentId: number) {
      if (!client.connected) {
        throw new Error("채팅 서버에 연결되어 있지 않습니다.");
      }

      client.publish({
        destination: "/pub/msg/attachment",
        body: JSON.stringify({
          roomId,
          attachmentId,
        } satisfies ChatAttachmentMessageRequest),
      });
    },
    disconnect() {
      messageSubscription?.unsubscribe();
      chatRoomEventSubscription?.unsubscribe();
      directMessageSubscription?.unsubscribe();
      chatErrorSubscription?.unsubscribe();
      authSubscription?.unsubscribe();
      memberEventSubscription?.unsubscribe();
      profileImageSubscription?.unsubscribe();
      messageSubscription = null;
      chatRoomEventSubscription = null;
      directMessageSubscription = null;
      chatErrorSubscription = null;
      authSubscription = null;
      memberEventSubscription = null;
      profileImageSubscription = null;
      void client.deactivate();
    },
  };
}

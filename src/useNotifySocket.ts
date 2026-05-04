import { Client, IMessage } from "@stomp/stompjs";
import { useCallback, useEffect, useRef, useState } from "react";
import SockJS from "sockjs-client";
import type { ChatMessageDto, NotificationPayload } from "./types";

type Options = {
  token: string | null;
  onMessage: (n: NotificationPayload) => void;
  onChat?: (m: ChatMessageDto) => void;
};

export function useNotifySocket({ token, onMessage, onChat }: Options) {
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<Client | null>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;
  const onChatRef = useRef(onChat);
  onChatRef.current = onChat;

  const disconnect = useCallback(() => {
    const c = clientRef.current;
    if (c) {
      c.deactivate();
      clientRef.current = null;
    }
    setConnected(false);
  }, []);

  useEffect(() => {
    if (!token) {
      disconnect();
      return;
    }

    const client = new Client({
      reconnectDelay: 4000,
      webSocketFactory: () => new SockJS("/ws") as unknown as WebSocket,
      connectHeaders: { Authorization: `Bearer ${token}` },
      onConnect: () => {
        setConnected(true);
        client.subscribe("/user/queue/notifications", (msg: IMessage) => {
          try {
            const body = JSON.parse(msg.body) as NotificationPayload;
            onMessageRef.current(body);
          } catch {
            /* ignore */
          }
        });
        client.subscribe("/user/queue/chat", (msg: IMessage) => {
          try {
            const body = JSON.parse(msg.body) as ChatMessageDto;
            onChatRef.current?.(body);
          } catch {
            /* ignore */
          }
        });
      },
      onDisconnect: () => setConnected(false),
      onStompError: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
    });

    clientRef.current = client;
    client.activate();

    return () => {
      client.deactivate();
      clientRef.current = null;
      setConnected(false);
    };
  }, [token, disconnect]);

  return { connected, disconnect };
}

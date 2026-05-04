import type {
  AuthResponse,
  ChatMessageDto,
  FriendRequestDto,
  FriendSummary,
  MeResponse,
  NotificationPayload,
  UserSearchHit,
} from "./types";

const jsonHeaders = { "Content-Type": "application/json" };

export async function register(username: string, email: string, password: string): Promise<AuthResponse> {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ username, email, password }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function login(usernameOrEmail: string, password: string): Promise<AuthResponse> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ usernameOrEmail, password }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchMe(token: string): Promise<MeResponse> {
  const res = await fetch("/api/me", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function uploadAvatar(token: string, file: File): Promise<MeResponse> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/me/avatar", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchSounds(token: string): Promise<string[]> {
  const res = await fetch("/api/sounds", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  const data = await res.json();
  return data.ids as string[];
}

export async function searchUsers(token: string, q: string, limit = 20): Promise<UserSearchHit[]> {
  const params = new URLSearchParams({ q, limit: String(limit) });
  const res = await fetch(`/api/users/search?${params}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchNotifications(token: string): Promise<NotificationPayload[]> {
  const res = await fetch("/api/notifications", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function clearNotifications(token: string): Promise<void> {
  const res = await fetch("/api/notifications", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await readError(res));
}

export async function sendNotification(
  token: string,
  toUsername: string,
  message: string,
  soundId: string,
): Promise<NotificationPayload> {
  const res = await fetch("/api/notifications", {
    method: "POST",
    headers: { ...jsonHeaders, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ toUsername, message, soundId }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function sendFriendRequest(token: string, username: string): Promise<FriendRequestDto> {
  const res = await fetch("/api/friends/requests", {
    method: "POST",
    headers: { ...jsonHeaders, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ username }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchIncomingRequests(token: string): Promise<FriendRequestDto[]> {
  const res = await fetch("/api/friends/requests/incoming", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchOutgoingRequests(token: string): Promise<FriendRequestDto[]> {
  const res = await fetch("/api/friends/requests/outgoing", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function acceptFriendRequest(token: string, id: number): Promise<FriendRequestDto> {
  const res = await fetch(`/api/friends/requests/${id}/accept`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function rejectFriendRequest(token: string, id: number): Promise<FriendRequestDto> {
  const res = await fetch(`/api/friends/requests/${id}/reject`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchFriends(token: string): Promise<FriendSummary[]> {
  const res = await fetch("/api/friends", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function fetchChatHistory(token: string, peerUsername: string): Promise<ChatMessageDto[]> {
  const res = await fetch(`/api/chat/${encodeURIComponent(peerUsername)}/messages`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

export async function sendChatMessage(
  token: string,
  peerUsername: string,
  content: string,
): Promise<ChatMessageDto> {
  const res = await fetch(`/api/chat/${encodeURIComponent(peerUsername)}/messages`, {
    method: "POST",
    headers: { ...jsonHeaders, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) throw new Error(await readError(res));
  return res.json();
}

async function readError(res: Response): Promise<string> {
  try {
    const j = await res.json();
    if (j && typeof j.error === "string") return j.error;
  } catch {
    /* ignore */
  }
  return res.statusText || "Erro na requisição";
}

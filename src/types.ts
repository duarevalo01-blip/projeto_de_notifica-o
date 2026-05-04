export type AuthResponse = {
  token: string;
  username: string;
  userId: number;
  hasAvatar?: boolean;
};

export type NotificationPayload = {
  id: number;
  fromUsername: string;
  message: string;
  soundId: string;
  createdAt: string;
  read: boolean;
};

export type MeResponse = {
  username: string;
  userId: number;
  hasAvatar: boolean;
};

export type UserSearchHit = {
  username: string;
  hasAvatar: boolean;
};

export type FriendRequestDto = {
  id: number;
  fromUsername: string;
  toUsername: string;
  createdAt: string;
  status: string;
};

export type FriendSummary = {
  username: string;
  hasAvatar: boolean;
};

export type ChatMessageDto = {
  id: number;
  fromUsername: string;
  toUsername: string;
  content: string;
  createdAt: string;
};

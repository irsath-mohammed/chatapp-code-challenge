export type MessageStatus = "sent" | "delivered" | "seen";

export interface SendMessagePayload {
  senderId: string;
  receiverId: string;
  text: string;
  roomId: string;
  createdAt: Date;
}

export interface MarkSeenPayload {
  roomId: string;
  userId: string;
}
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "../models/Message";
import {
  SendMessagePayload,
  MarkSeenPayload
} from "../types/socket";

interface AuthSocket extends Socket {
  user?: {
    id: string;
  };
}

export const initSocket = (io: Server) => {
  // AUTH MIDDLEWARE
  io.use((socket: AuthSocket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) return next(new Error("No token"));

      const decoded: any = jwt.verify(token, "secret");

      socket.user = {
        id: decoded.id
      };

      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  const onlineUsers = new Set<string>();

  io.on("connection", (socket: AuthSocket) => {
  const userId = socket.user?.id;
  if (!userId) return;

  // prevent duplicate connections
  if (!onlineUsers.has(userId)) {
    onlineUsers.add(userId);
  }

  io.emit("onlineUsers", Array.from(onlineUsers));

  socket.join(userId);

  console.log("User connected:", userId);

  socket.on("joinRoom", (roomId: string) => {
    socket.join(roomId);
  });

  socket.on("sendMessage", async (msg: SendMessagePayload) => {
    try {
      delete (msg as any)._id;

      const saved = await Message.create(msg);

      const messageData = {
        ...saved.toObject(),
        _id: saved._id.toString(),
      };

      // send to receiver
      io.to(msg.receiverId).emit("receiveMessage", {
        ...messageData,
        status: "delivered",
      });

      // send to sender
      socket.emit("receiveMessage", {
        ...messageData,
        status: "sent",
      });

    } catch (err) {
      console.error(err);
    }
  });

  socket.on("markSeen", async ({ roomId, userId }: MarkSeenPayload) => {
    await Message.updateMany(
      { roomId, receiverId: userId },
      { status: "seen" }
    );

    io.to(roomId).emit("messagesSeen");
  });

  socket.on("typing", ({ roomId, userId }) => {
    socket.to(roomId).emit("typing", { userId });
  });

  socket.on("stopTyping", ({ roomId }) => {
    socket.to(roomId).emit("stopTyping");
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(userId);
    io.emit("onlineUsers", Array.from(onlineUsers));
    console.log("Disconnected:", userId);
  });
});

};
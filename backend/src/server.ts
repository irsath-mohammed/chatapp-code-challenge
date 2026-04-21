import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import http from "http";
import dotenv from "dotenv";
import { Server } from "socket.io";

import authRoutes from "./routes/auth";
import userRoutes from "./routes/user";
import messageRoutes from "./routes/message";
import { initSocket } from "./socket";
import { errorHandler } from "./middleware/errorHandler";

dotenv.config();

const app = express();
const server = http.createServer(app);

// SOCKET INIT (IMPORTANT)
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

initSocket(io);

// middlewares
app.use(cors());
app.use(express.json());
app.use(errorHandler);

// routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// DB
mongoose
  .connect("mongodb://127.0.0.1:27017/chat-app")
  .then(() => console.log("MongoDB connected"));

// server
server.listen(4000, () => console.log("Server running on 4000"));
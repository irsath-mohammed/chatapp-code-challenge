import request from "supertest";
import express from "express";
import messageRouter from "./message";
import Message from "../models/Message";
import User from "../models/User";

jest.mock("../models/Message");
jest.mock("../models/User");

const MockedMessage = Message as jest.Mocked<typeof Message>;
const MockedUser = User as jest.Mocked<typeof User>;

describe("Message Routes", () => {
  const app = express();

  beforeAll(() => {
    app.use(express.json());
    app.use("/messages", messageRouter);

    // error handler
    app.use((err: any, req: any, res: any, next: any) => {
      res.status(500).json({ message: err.message });
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // GET /messages/:roomId
  describe("GET /messages/:roomId", () => {
    it("should return grouped messages", async () => {
      const mockMessages = [
        {
          _id: "1",
          text: "Hello",
          createdAt: new Date("2024-01-01T10:00:00Z"),
        },
        {
          _id: "2",
          text: "Hi",
          createdAt: new Date("2024-01-01T12:00:00Z"),
        },
      ];

      MockedMessage.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(mockMessages),
        }),
      } as any);

      const res = await request(app).get("/messages/test-room");

      expect(res.status).toBe(200);
      expect(res.body["2024-01-01"]).toHaveLength(2);
    });

    it("should return empty object if no messages", async () => {
      MockedMessage.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([]),
        }),
      } as any);

      const res = await request(app).get("/messages/test-room");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({});
    });

    it("should handle DB error", async () => {
      MockedMessage.find = jest.fn().mockImplementation(() => {
        throw new Error("DB error");
      });

      const res = await request(app).get("/messages/test-room");

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("Error fetching messages");
    });
  });

  // GET /messages/chats/:userId
  describe("GET /messages/chats/:userId", () => {
    it("should return chat list", async () => {
      const mockChats = [
        {
          _id: "user2",
          lastMessage: "Hello",
          lastTime: new Date(),
        },
      ];

      const mockUsers = [
        {
          _id: "user2",
          username: "John",
        },
      ];

      MockedMessage.aggregate = jest.fn().mockResolvedValue(mockChats as any);
      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers),
      } as any);

      const res = await request(app).get("/messages/chats/user1");

      expect(res.status).toBe(200);
      expect(res.body[0]).toEqual({
        userId: "user2",
        username: "John",
        lastMessage: "Hello",
        lastTime: expect.any(String),
      });
    });

    it("should return empty array if no chats", async () => {
      MockedMessage.aggregate = jest.fn().mockResolvedValue([]);
      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      } as any);

      const res = await request(app).get("/messages/chats/user1");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("should handle DB error", async () => {
      MockedMessage.aggregate = jest
        .fn()
        .mockRejectedValue(new Error("DB failure"));

      const res = await request(app).get("/messages/chats/user1");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Chat list error");
    });
  });
});
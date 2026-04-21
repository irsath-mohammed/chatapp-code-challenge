import request from "supertest";
import express from "express";
import userRouter from "./user";
import User from "../models/User";

jest.mock("../models/User");

const MockedUser = User as jest.Mocked<typeof User>;

describe("User Routes", () => {
  const app = express();

  beforeAll(() => {
    app.use(express.json());
    app.use("/users", userRouter);

    app.use((err: any, req: any, res: any, next: any) => {
      res.status(500).json({ message: err.message });
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // GET /users
  describe("GET /users", () => {
    it("should return users list", async () => {
      const mockUsers = [
        { _id: "1", username: "john" },
        { _id: "2", username: "doe" },
      ];

      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers),
      } as any);

      const res = await request(app).get("/users");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockUsers);
    });

    it("should apply search filter", async () => {
      const mockUsers = [{ _id: "1", username: "john" }];

      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers),
      } as any);

      const res = await request(app).get("/users?search=john");

      expect(res.status).toBe(200);
      expect(MockedUser.find).toHaveBeenCalledWith({
        username: { $regex: "john", $options: "i" },
      });
    });

    it("should return empty array when no users", async () => {
      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      } as any);

      const res = await request(app).get("/users");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("should handle DB error", async () => {
      MockedUser.find = jest.fn().mockImplementation(() => {
        throw new Error("DB error");
      });

      const res = await request(app).get("/users");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Server error");
    });
  });

  // GET /users/search
  describe("GET /users/search", () => {
    it("should return search results", async () => {
      const mockUsers = [{ _id: "1", username: "john" }];

      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUsers),
      } as any);

      const res = await request(app).get("/users/search?q=john");

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockUsers);
    });

    it("should return empty array if query is empty", async () => {
      const res = await request(app).get("/users/search?q=");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("should return empty array when no match", async () => {
      MockedUser.find = jest.fn().mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      } as any);

      const res = await request(app).get("/users/search?q=unknown");

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("should handle DB error", async () => {
      MockedUser.find = jest.fn().mockImplementation(() => {
        throw new Error("Search DB error");
      });

      const res = await request(app).get("/users/search?q=test");

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("Search failed");
    });
  });
});
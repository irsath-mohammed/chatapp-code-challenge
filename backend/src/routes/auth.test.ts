import express from "express";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import authRouter from "./auth";
import User from "../models/User";

jest.mock("../models/User");
jest.mock("bcryptjs");
jest.mock("jsonwebtoken");

const MockedUser = User as jest.Mocked<typeof User>;
const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;
const mockedJwt = jwt as jest.Mocked<typeof jwt>;

const randomString = () => Math.random().toString(36).slice(2);

describe("auth routes", () => {
  const app = express();

  beforeAll(() => {
    app.use(express.json());
    app.use("/auth", authRouter);

    app.use((err: any, req: any, res: any, next: any) => {
      res.status(500).json({ message: err.message });
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // REGISTER 
  describe("POST /auth/register", () => {
    it("should register successfully", async () => {
      const body = {
        username: "user_" + randomString(),
        email: `test_${randomString()}@mail.com`,
        password: "123456",
      };

      MockedUser.findOne = jest.fn().mockResolvedValue(null) as any;
      mockedBcrypt.hash.mockResolvedValue("hashed" as never);

      const saveMock = jest.fn().mockResolvedValue(true);

      (MockedUser as unknown as jest.Mock).mockImplementation(() => ({
        save: saveMock,
      }));

      const res = await request(app).post("/auth/register").send(body);

      expect(res.status).toBe(201);
      expect(res.body.message).toBe("User registered successfully");
    });

    it("should fail if missing fields", async () => {
      const res = await request(app).post("/auth/register").send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("All fields are required");
    });

    it("should fail if email exists", async () => {
      MockedUser.findOne = jest.fn().mockResolvedValue({ email: "exists" } as any);

      const res = await request(app).post("/auth/register").send({
        username: "test",
        email: "test@mail.com",
        password: "123456",
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Email already exists");
    });

    it("should handle DB error", async () => {
      MockedUser.findOne = jest.fn().mockRejectedValue(new Error("DB error")) as any;

      const res = await request(app).post("/auth/register").send({
        username: "test",
        email: "test@mail.com",
        password: "123456",
      });

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("DB error");
    });
  });

  //  LOGIN 
  describe("POST /auth/login", () => {
    it("should login successfully", async () => {
      const fakeUser = {
        _id: "123",
        username: "john",
        email: "john@mail.com",
        password: "hashed",
      };

      MockedUser.findOne = jest.fn().mockResolvedValue(fakeUser as any);
      mockedBcrypt.compare.mockResolvedValue(true as never);
      mockedJwt.sign.mockReturnValue("token123" as never);

      const res = await request(app).post("/auth/login").send({
        email: fakeUser.email,
        password: "123456",
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBe("token123");
      expect(res.body.message).toBe("Login successful");
    });

    it("should fail if missing fields", async () => {
      const res = await request(app).post("/auth/login").send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Email and password are required");
    });

    it("should fail if user not found", async () => {
      MockedUser.findOne = jest.fn().mockResolvedValue(null) as any;

      const res = await request(app).post("/auth/login").send({
        email: "test@mail.com",
        password: "123456",
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("User not found");
    });

    it("should fail if password invalid", async () => {
      const fakeUser = {
        _id: "123",
        username: "john",
        email: "john@mail.com",
        password: "hashed",
      };

      MockedUser.findOne = jest.fn().mockResolvedValue(fakeUser as any);
      mockedBcrypt.compare.mockResolvedValue(false as never);

      const res = await request(app).post("/auth/login").send({
        email: fakeUser.email,
        password: "wrong",
      });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Invalid credentials");
    });

    it("should handle DB error", async () => {
      MockedUser.findOne = jest.fn().mockRejectedValue(new Error("DB fail")) as any;

      const res = await request(app).post("/auth/login").send({
        email: "test@mail.com",
        password: "123456",
      });

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("DB fail");
    });
  });
});
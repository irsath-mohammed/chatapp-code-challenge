// src/routes/user.ts
import express from "express";
import User from "../models/User";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const search = (req.query.search as string) || "";

    const users = await User.find({
      username: { $regex: search, $options: "i" },
    }).select("-password");

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "");

    if (!q) return res.json([]);

    const users = await User.find({
      username: { $regex: q, $options: "i" },
    }).select("_id username");

    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Search failed" });
  }
});

export default router;
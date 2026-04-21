import express from "express";
import Message from "../models/Message";
import User from "../models/User";


const router = express.Router();

// GET messages by roomId
router.get("/:roomId", async (req, res) => {
  try {
    const messages = await Message.find({
      roomId: req.params.roomId
    })
      .sort({ createdAt: 1 })
      .lean();

    // Grouping logic
    const grouped: Record<string, any[]> = {};

    messages.forEach((msg) => {
      const date = new Date(msg.createdAt).toISOString().split("T")[0];

      if (!grouped[date]) {
        grouped[date] = [];
      }

      grouped[date].push(msg);
    });

    res.json(grouped);
  } catch (err) {
    res.status(500).json({ message: "Error fetching messages" });
  }
});


router.get("/chats/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const chats = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: userId },
            { receiverId: userId }
          ]
        }
      },
      {
        $project: {
          user: {
            $cond: [
              { $eq: ["$senderId", userId] },
              "$receiverId",
              "$senderId"
            ]
          },
          text: 1,
          createdAt: 1
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: "$user",
          lastMessage: { $first: "$text" },
          lastTime: { $first: "$createdAt" }
        }
      }
    ]);

    const userIds = chats.map((c) => c._id);

    const users = await User.find({
      _id: { $in: userIds }
    }).select("_id username");

    const result = chats.map((chat) => {
      const user = users.find(
        (u) => u._id.toString() === chat._id
      );

      return {
        userId: chat._id,
        username: user?.username,
        lastMessage: chat.lastMessage,
        lastTime: chat.lastTime
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Chat list error" });
  }
});


export default router;
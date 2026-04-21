import { useEffect, useRef, useState } from "react";
import { Layout, List, Input, Avatar, Badge, Button } from "antd";
import { io, Socket } from "socket.io-client";
import { API } from "../services/api";
import { getUser } from "../utils/auth";
import dayjs from "dayjs";
import "./chat.css";

const { Sider, Content, Header } = Layout;

interface Message {
  _id?: string;
  tempId?: string;
  senderId: string;
  receiverId: string;
  text: string;
  roomId: string;
  createdAt: string;
  status?: "sent" | "delivered" | "seen";
}

type GroupedMessages = {
  [date: string]: Message[];
};

export default function Chat() {
  const user: any = getUser();

  const socketRef = useRef<Socket | null>(null);
  const selectedUserRef = useRef<any>(null);
  const bottomRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  const [users, setUsers] = useState<any[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<GroupedMessages>({});
  const [text, setText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const [chatList, setChatList] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchText, setSearchText] = useState("");

  const loadChats = async () => {
  const res = await API.get(`/messages/chats/${user.id}`);
    setChatList(res.data);
  };

  useEffect(() => {
    loadChats();
  }, []);

  const searchUsers = async (value: string) => {
    setSearchText(value);

    if (!value) {
      setSearchResults([]);
      return;
    }

    const res = await API.get(`/users/search?q=${value}`);
    setSearchResults(res.data);
  };

  const getRoomId = (id1: string, id2: string) =>
    [id1, id2].sort().join("_");

  // ---------------- SOCKET INIT ----------------
  useEffect(() => {
    const socket = io("http://localhost:4000", {
      transports: ["websocket"],
      auth: {
        token: localStorage.getItem("token"),  // keep consistent with backend
      },
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log(" Connected:", socket.id);
      socket.emit("joinRoom", user.id);

    });

    socket.on("onlineUsers", setOnlineUsers);

    socket.on("receiveMessage", (msg: Message) => {
      const currentUser = selectedUserRef.current;
      if (!currentUser) return;

      const roomId = getRoomId(user.id, currentUser._id);

      // other chat → notification
      if (msg.roomId !== roomId) {
        showNotification(msg.text);
        return;
      }

      setMessages((prev) => {
        const date = dayjs(msg.createdAt).format("YYYY-MM-DD");
        const updated = [...(prev?.[date] || [])];

        // Step 1: Replace TEMP message (STRONG MATCH)
        const tempIndex = updated.findIndex(
          (m) =>
            m.tempId &&                  // must be temp
            !m._id &&                   // not saved yet
            m.senderId === msg.senderId &&
            m.receiverId === msg.receiverId &&
            m.roomId === msg.roomId &&
            m.text === msg.text
        );

        if (tempIndex !== -1) {
          updated[tempIndex] = msg;
          return { ...prev, [date]: updated };
        }

        //2: Prevent duplicate REAL message
        const exists = updated.some(
          (m) => m._id && msg._id && m._id === msg._id
        );

        if (exists) return prev;

        // 3: Add fresh message
        return {
          ...prev,
          [date]: [...updated, msg],
        };
      });

      loadChats();
    });

    socket.on("messagesSeen", () => {
      setMessages((prev) => {
        const updated: GroupedMessages = {};
        for (const date in prev) {
          updated[date] = prev[date].map((m) =>
            m.senderId === user.id ? { ...m, status: "seen" } : m
          );
        }
        return updated;
      });
    });

    socket.on("typing", ({ userId }) => {
      if (selectedUserRef.current?._id === userId) {
        setIsTyping(true);
      }
    });

    socket.on("stopTyping", () => setIsTyping(false));

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    API.get("/users").then((res) => {
      setUsers(res.data.filter((u: any) => u._id !== user.id));
    });
    
  }, []);

  useEffect(() => {
    Notification.requestPermission();
  }, []);

  // ---------------- ADD MESSAGE ----------------
  const addMessage = (msg: Message) => {
    setMessages((prev) => {
      const date = dayjs(msg.createdAt).format("YYYY-MM-DD");

      const exists = prev?.[date]?.some(
        (m) =>
          (m._id && m._id === msg._id) ||
          (m.tempId && m.tempId === msg.tempId)
      );

      if (exists) return prev;

      return {
        ...prev,
        [date]: [...(prev?.[date] || []), msg],
      };
    });
  };

  // ---------------- LOAD MESSAGES ----------------
  const loadMessages = async (otherUserId: string) => {
    const roomId = getRoomId(user.id, otherUserId);
    const res = await API.get(`/messages/${roomId}`);
    setMessages(res.data);
  };

  // ---------------- SELECT USER ----------------
  const selectUser = async (u: any) => {
    setSelectedUser(u);
    selectedUserRef.current = u;

    const roomId = getRoomId(user.id, u._id);

    socketRef.current?.emit("joinRoom", roomId);

    await loadMessages(u._id);

    socketRef.current?.emit("markSeen", {
      roomId,
      userId: user.id,
    });
  };

  // ---------------- SEND MESSAGE ----------------
  const sendMessage = () => {
    if (!text.trim() || !selectedUser) return;

    const roomId = getRoomId(user.id, selectedUser._id);

    const tempId = Date.now().toString();

    const tempMsg: Message = {
      tempId,
      senderId: user.id,
      receiverId: selectedUser._id,
      text,
      roomId,
      createdAt: new Date().toISOString(),
      status: "sent",
    };
    addMessage(tempMsg); // IMPORTANT


    socketRef.current?.emit("sendMessage", tempMsg);

    setText("");
  };

  // ---------------- TYPING ----------------
  const handleTyping = (value: string) => {
    setText(value);

    if (!selectedUser) return;

    const roomId = getRoomId(user.id, selectedUser._id);

    socketRef.current?.emit("typing", {
      roomId,
      userId: user.id,
    });

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("stopTyping", { roomId });
    }, 800);
  };

  // ---------------- SCROLL ----------------
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ---------------- NOTIFICATION ----------------
  useEffect(() => {
    if (Notification.permission !== "granted") {
      Notification.requestPermission();
    }
  }, []);

  const showNotification = (text: string) => {
    if (Notification.permission === "granted") {
      new Notification("New Message", { body: text });
    }
  };

  const formatDate = (date: string) => {
    if (dayjs(date).isSame(dayjs(), "day")) return "Today";
    if (dayjs(date).isSame(dayjs().subtract(1, "day"), "day"))
      return "Yesterday";
    return dayjs(date).format("DD MMM YYYY");
  };

  const getStatusIcon = (status?: string) => {
    if (status === "seen") return "✓✓";        // blue
    if (status === "delivered") return "✓✓";   // grey
    return "✓";                                // sent
  };

  const getStatusColor = (status?: string) => {
    if (status === "seen") return "#34B7F1"; // blue
    if (status === "delivered") return "#999"; 
    return "#999";
  };

  // ---------------- Logout ------------
  const logout = () => {
    socketRef.current?.disconnect();
    socketRef.current = null;

    localStorage.removeItem("token");

    window.location.href = "/";
  };

  const displayList = searchText ? searchResults : chatList;
  // ---------------- UI ----------------
  return (
    <Layout className="chat-layout">;
<Sider
   width={280} className="chat-sider"
>
  {/* HEADER */}
  <div  className="chat-header">
    Wave Chat
  </div>

  <Input.Search
    placeholder="Search users..."
    value={searchText}
    onChange={(e) => searchUsers(e.target.value)}
    className="chat-search"
  />

  {/* SCROLLABLE LIST */}
  <div
    className="chat-list-container"
  >
    <List
      dataSource={displayList}
      renderItem={(item) => {
        const isSearch = searchText.length > 0;

        const userData = isSearch
          ? item
          : {
              _id: item.userId,
              username: item.username,
            };

        return (
          <List.Item onClick={() => selectUser(userData)}>
            <List.Item.Meta
              avatar={
                <Badge
                  dot={onlineUsers.includes(userData._id)}
                  color="green"
                >
                  <Avatar>
                    {userData.username?.[0]?.toUpperCase()}
                  </Avatar>
                </Badge>
              }
              title={userData.username}
              description={!isSearch ? item.lastMessage : null}
            />
          </List.Item>
        );
      }}
    />
  </div>

  {/* FIXED LOGOUT */}
  <div className="chat-logout">
    <Button block danger onClick={logout}>
      Logout
    </Button>
  </div>
</Sider>
      <Layout  className="chat-layout">
        {selectedUser ? (
          <>
            <Header className="chat-user-header">
              {selectedUser.username}{" "}
              {onlineUsers.includes(selectedUser._id)
                ? " 🟢"
                : " ⚪"}
              {isTyping && <span className="chat-typing">(typing...)</span>}
            </Header>
                          

            <Content className="chat-content">
              {Object.entries(messages).map(([date, msgs]) => (
                <div key={date}>
                  <div className="chat-date">
                    {formatDate(date)}
                  </div>

                  {msgs.map((m) => {
                    const isMe = m.senderId === user.id;

                    return (
                      <div
                        key={m._id || m.tempId}
                        className={`chat-message-row ${isMe ? "me" : "other"}`}
                      >
                        <div
                          className={`chat-bubble ${isMe ? "me" : "other"}`}
                        >
                          <div className="chat-text">{m.text}</div>

                          <div
                            style={{
                              fontSize: 10,
                              textAlign: "right",
                              marginTop: 4,
                              display: "flex",
                              justifyContent: "flex-end",
                              gap: 4,
                              alignItems: "center",
                            }}
                          >
                            {dayjs(m.createdAt).format("HH:mm")}

                            {isMe && (
                              <span style={{ color: getStatusColor(m.status) }}>
                                {getStatusIcon(m.status)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div ref={bottomRef} />
            </Content>

            <div style={{ padding: 10 }}>
              <Input
                value={text}
                onChange={(e) => handleTyping(e.target.value)}
                onPressEnter={sendMessage}
                placeholder="Type message..."
              />
            </div>
          </>
        ) : (
          <Content className="chat-empty">
            Select user
          </Content>
        )}
      </Layout>
    </Layout>
  );
}
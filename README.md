# 🚀 Real-Time Chat Application (MERN + Socket.IO)

A full-stack real-time chat application built using **React, Node.js, Express, MongoDB, and Socket.IO**.

This app enables users to communicate instantly with features like **live messaging, typing indicators, online status, and chat history**.

---

## ✨ Features

- 🔐 User Authentication (JWT-based Register/Login)
- 💬 Real-time messaging using Socket.IO
- 👀 Message status (Sent, Delivered, Seen)
- 🟢 Online/offline user tracking
- ✍️ Typing indicator
- 🔍 User search functionality
- 📜 Chat history grouped by date
- 🔔 Browser notifications
- 🚪 Logout functionality
- 🧪 Unit testing (Frontend + Backend)

---

## 🏗️ Tech Stack

### 🎨 Frontend
- React (TypeScript)
- Ant Design
- Socket.IO Client
- Axios
- Day.js

### 🔙 Backend
- Node.js + Express (TypeScript)
- MongoDB + Mongoose
- Socket.IO
- JWT Authentication
- bcrypt

### 🧪 Testing
- Jest
- React Testing Library
- Supertest

---

## 📁 Project Structure

```bash
chatapp-code-challenge/
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── middleware/
│   │   ├── socket/
│   │   └── server.ts
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   └── App.tsx
│   └── package.json
│
└── README.md

⚙️ Prerequisites
Node.js (v18 or above)
npm or yarn
MongoDB (Local OR MongoDB Atlas)
🔧 Setup & Run
1️⃣ Clone Repository
git clone https://github.com/irsath-mohammed/chatapp-code-challenge.git
cd chatapp-code-challenge
2️⃣ Backend Setup
cd backend
npm install
npm run start

👉 Backend runs on: http://localhost:4000

3️⃣ Frontend Setup
cd frontend
npm install
npm start

👉 Frontend runs on: http://localhost:3000

🧪 Running Tests

Backend
cd backend
npx jest

Frontend
cd frontend
npx jest

🔌 API Endpoints
Auth
POST /auth/register
POST /auth/login
Users
GET /users
GET /users/search?q=
Messages
GET /messages/:roomId
GET /messages/chats/:userId

🧑‍💻 How to Use the App

🔐 1. Register
Enter username, email, password
Click Register


🔓 2. Login
Enter credentials
Click Login
Redirected to chat page

💬 3. Start Chatting
🔍 Search User
Use search bar
Type username
Click user to start chat
📜 Existing Chats
Previous chats appear in sidebar
Click to open conversation

📩 4. Send Messages

Type message in input box
Press Enter

⚡ 5. Real-Time Features

🟢 Online users show green dot
✍️ Typing indicator when user is typing
👀 Message status:
✓ Sent
✓✓ Delivered
✓✓ (Blue) Seen

🔔 6. Notifications

Receive browser notifications for new messages

🚪 7. Logout

Click Logout
Session will be cleared

🔐 Authentication

JWT-based authentication
Token stored in localStorage
Used for API & Socket connection

💡 Key Concepts Implemented

Real-time communication using WebSockets
Optimistic UI updates (temporary messages)
Message deduplication
Chat grouping by date
Clean error handling
Modular architecture
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Chat from "./Chat";
import { API } from "../services/api";

jest.mock("../services/api", () => ({
  API: {
    get: jest.fn(),
  },
}));

jest.mock("../utils/auth", () => ({
  getUser: () => ({
    id: "user1",
    username: "Irsath",
  }),
}));

const mockEmit = jest.fn();
const mockOn = jest.fn();
const mockDisconnect = jest.fn();

jest.mock("socket.io-client", () => ({
  io: jest.fn(() => ({
    on: mockOn,
    emit: mockEmit,
    disconnect: mockDisconnect,
  })),
}));

jest.mock("antd", () => {
  const React = require("react");

  const Layout: any = ({ children, className }: any) => (
    <div className={className}>{children}</div>
  );
  Layout.Sider = ({ children, className }: any) => (
    <div className={className}>{children}</div>
  );
  Layout.Content = ({ children, className }: any) => (
    <div className={className}>{children}</div>
  );
  Layout.Header = ({ children, className }: any) => (
    <div className={className}>{children}</div>
  );

  const List: any = ({ dataSource = [], renderItem }: any) => (
    <div>
      {dataSource.map((item: any, index: number) => (
        <div key={item._id || item.userId || index}>{renderItem(item)}</div>
      ))}
    </div>
  );

  List.Item = ({ children, onClick }: any) => (
    <div onClick={onClick}>{children}</div>
  );

  List.Item.Meta = ({ avatar, title, description }: any) => (
    <div>
      {avatar}
      <div>{title}</div>
      {description ? <div>{description}</div> : null}
    </div>
  );

  const Input: any = ({
    value,
    onChange,
    onPressEnter,
    placeholder,
  }: any) => (
    <input
      value={value}
      onChange={onChange}
      onKeyDown={(e: any) => {
        if (e.key === "Enter" && onPressEnter) {
          onPressEnter(e);
        }
      }}
      placeholder={placeholder}
    />
  );

  Input.Search = ({
    value,
    onChange,
    placeholder,
    className,
  }: any) => (
    <input
      className={className}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  );

  const Avatar = ({ children }: any) => <span>{children}</span>;
  const Badge = ({ children }: any) => <span>{children}</span>;
  const Button = ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  );

  return { Layout, List, Input, Avatar, Badge, Button };
});

describe("Chat Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (API.get as jest.Mock).mockImplementation((url: string) => {
      if (url === "/messages/chats/user1") {
        return Promise.resolve({
          data: [{ userId: "user2", username: "John", lastMessage: "Hi" }],
        });
      }

      if (url === "/users") {
        return Promise.resolve({
          data: [{ _id: "user2", username: "John" }],
        });
      }

      if (url === "/messages/user1_user2") {
        return Promise.resolve({ data: {} });
      }

      if (url.startsWith("/users/search")) {
        return Promise.resolve({
          data: [{ _id: "user2", username: "John" }],
        });
      }

      return Promise.resolve({ data: [] });
    });
  });

  it("renders chat sidebar", async () => {
    render(<Chat />);
    expect(screen.getByText("Chats")).toBeInTheDocument();

    await screen.findByText("John");
  });

  it("loads chat list", async () => {
    render(<Chat />);
    expect(await screen.findByText("John")).toBeInTheDocument();
  });

  it("selects a user", async () => {
    render(<Chat />);

    const user = await screen.findByText("John");
    fireEvent.click(user);

    await waitFor(() => {
      expect(mockEmit).toHaveBeenCalledWith("joinRoom", "user1_user2");
    });
  });

  it("sends message on Enter", async () => {
    render(<Chat />);

    const user = await screen.findByText("John");
    fireEvent.click(user);

    const input = await screen.findByPlaceholderText("Type message...");
    fireEvent.change(input, { target: { value: "Hello" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    await waitFor(() => {
      expect(mockEmit).toHaveBeenCalledWith(
        "sendMessage",
        expect.objectContaining({
          text: "Hello",
          senderId: "user1",
          receiverId: "user2",
          roomId: "user1_user2",
        })
      );
    });
  });

  it("handles logout", async () => {
    localStorage.setItem("token", "abc123");

    render(<Chat />);
    await screen.findByText("John");

    const btn = screen.getByText("Logout");
    fireEvent.click(btn);

    expect(localStorage.getItem("token")).toBeNull();
  });
});
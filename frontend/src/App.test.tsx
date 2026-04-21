import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("react-router-dom", () => ({
  BrowserRouter: ({ children }: any) => <div>{children}</div>,
  Routes: ({ children }: any) => <div>{children}</div>,
  Route: ({ element }: any) => element,
}));

jest.mock("./pages/Login", () => () => <div>Login Page</div>);
jest.mock("./pages/Register", () => () => <div>Register Page</div>);
jest.mock("./pages/Chat", () => () => <div>Chat Page</div>);

describe("App", () => {
  test("renders app routes", () => {
    render(<App />);

    expect(screen.getAllByText("Login Page").length).toBeGreaterThan(0);
    expect(screen.getByText("Register Page")).toBeInTheDocument();
  });
});
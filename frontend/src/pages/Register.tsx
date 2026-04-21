import { Form, Input, Button, message, Card } from "antd";
import { API } from "../services/api";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    try {
      await API.post("/auth/register", values);

      const loginRes = await API.post("/auth/login", {
        email: values.email,
        password: values.password,
      });

      localStorage.setItem("token", loginRes.data.token);

      message.success("Registration successful!");
      navigate("/chat");
    } catch (err: any) {
        // error already handled by axios interceptor
    }
  };

  return (
    <Card title="Register" style={{ maxWidth: 400, margin: "50px auto" }}>
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: "Enter username" }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email"
          rules={[{ required: true, message: "Enter email" }]}
        >
          <Input />
        </Form.Item>

        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true, message: "Enter password" }]}
        >
          <Input.Password />
        </Form.Item>

        <Button type="primary" htmlType="submit" block>
          Register
        </Button>

        <Button type="link" onClick={() => navigate("/")}>
          Already have an account? Login
        </Button>
      </Form>
    </Card>
  );
}
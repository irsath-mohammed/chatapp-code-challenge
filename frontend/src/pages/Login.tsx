import { Form, Input, Button, Card } from "antd";
import { API } from "../services/api";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    
    try {
        const res = await API.post("/auth/login", values);

        localStorage.setItem("token", res.data.token);
        navigate("/chat");

    } catch (err) {
        console.log(err)
    }
  };

  return (
    <Card title="Login" style={{ maxWidth: 400, margin: "50px auto" }}>
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item name="email" rules={[{ required: true }]}>
          <Input placeholder="Email" />
        </Form.Item>

        <Form.Item name="password" rules={[{ required: true }]}>
          <Input.Password placeholder="Password" />
        </Form.Item>

        <Button htmlType="submit" type="primary" block>
          Login
        </Button>

        <Button type="link" onClick={() => navigate("/register")}>
          New user? Register
        </Button>
      </Form>
    </Card>
  );
}
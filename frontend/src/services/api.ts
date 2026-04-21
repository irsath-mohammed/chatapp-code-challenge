// src/services/api.ts
import axios from "axios";
import { message } from "antd";


export const API = axios.create({
  baseURL: "http://localhost:4000/api"
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log("error====", error)
    const backendMessage =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.response?.data?.details ||
      "Something went wrong";

    message.error(backendMessage);
    return Promise.reject(error);
  }
);
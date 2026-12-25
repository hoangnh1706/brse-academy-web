import axios from "axios";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      try {
        const authStorage = localStorage.getItem("auth-storage");
        if (authStorage) {
          const { state } = JSON.parse(authStorage);
          if (state && state.token && config.headers) {
            config.headers.Authorization = `Bearer ${state.token}`;
          }
        }
      } catch (e) {
        console.error("Error parsing auth storage", e);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      if (
        typeof window !== "undefined" &&
        !["/login", "/register"].includes(window.location.pathname)
      ) {
        localStorage.removeItem("auth-storage");
        localStorage.removeItem("token");
        window.location.replace(
          "/login?next=" + encodeURIComponent(window.location.pathname),
        );
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;

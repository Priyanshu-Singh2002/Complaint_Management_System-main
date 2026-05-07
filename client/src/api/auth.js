import client from "./client";

export async function register({ name, email, password }) {
  const res = await client.post("/api/auth/register", { name, email, password });
  return res.data.user;
}

export async function login({ email, password }) {
  const res = await client.post("/api/auth/login", { email, password });
  return res.data.user;
}

export async function logout() {
  await client.post("/api/auth/logout");
}

export async function me() {
  const res = await client.get("/api/me");
  return res.data.user;
}
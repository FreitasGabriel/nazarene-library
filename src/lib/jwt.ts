import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "nl_session";
export const SESSION_DAYS = 7;

export type SessionPayload = { userId: string; role: "ADMIN" | "ALUNO" };

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("Defina JWT_SECRET no .env com pelo menos 32 caracteres.");
  }
  return new TextEncoder().encode(value);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string") return null;
    const role = payload.role === "ADMIN" ? "ADMIN" : "ALUNO";
    return { userId: payload.userId, role };
  } catch {
    return null;
  }
}

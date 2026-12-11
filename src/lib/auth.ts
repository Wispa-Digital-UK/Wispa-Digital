import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "@/lib/db";
import { env } from "@/lib/env";
import type { Auth } from "@/types/auth";

const timestamps = { createdAt: "created_at", updatedAt: "updated_at" } as const;

export function createAuth() {
  const config = env();

  return betterAuth({
    appName: "Wispa Digital Admin",
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: getPool(),
    emailAndPassword: {
      enabled: true,
      // Admins are created only by the seed script or by an owner in /admin/users.
      disableSignUp: true,
      autoSignIn: false,
      minPasswordLength: 10,
      maxPasswordLength: 128,
    },
    user: {
      modelName: "users",
      fields: { emailVerified: "email_verified", ...timestamps },
    },
    session: {
      modelName: "sessions",
      fields: {
        userId: "user_id",
        expiresAt: "expires_at",
        ipAddress: "ip_address",
        userAgent: "user_agent",
        ...timestamps,
      },
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      // A signed copy of the session in a cookie: page loads skip the two session lookups in the database.
      // A session revoked elsewhere stays readable here until this copy expires; removed admins are still
      // shut out at once by the role check (see getAdminRole).
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    account: {
      modelName: "accounts",
      fields: {
        userId: "user_id",
        accountId: "account_id",
        providerId: "provider_id",
        accessToken: "access_token",
        refreshToken: "refresh_token",
        idToken: "id_token",
        accessTokenExpiresAt: "access_token_expires_at",
        refreshTokenExpiresAt: "refresh_token_expires_at",
        ...timestamps,
      },
    },
    verification: {
      modelName: "verifications",
      fields: { expiresAt: "expires_at", ...timestamps },
    },
    advanced: {
      database: { generateId: "uuid" },
    },
    rateLimit: { enabled: true, window: 60, max: 30 },
    // Must stay last: lets Server Actions set the session cookie.
    plugins: [nextCookies()],
  });
}

let instance: Auth | undefined;

/** Lazily created so builds don't need secrets. */
export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}

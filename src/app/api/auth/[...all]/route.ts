import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// Better Auth's HTTP endpoints (session, sign-out). Sign-up is disabled in lib/auth.
export const { GET, POST } = toNextJsHandler((request) => getAuth().handler(request));

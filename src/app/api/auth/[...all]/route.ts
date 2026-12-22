import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

/*
 * Better Auth's HTTP endpoints. Every sign-in, password change and invite goes through Server Actions, which rate
 * limit per email, check the right table (admins or portal_users) and write the activity log. So only reading the
 * session and signing out stay open here; anything else (e.g. POST /api/auth/sign-in/email straight from a
 * script, which would skip those checks) is a 404. Sign-up is disabled in lib/auth too.
 */
const OPEN_PATHS = new Set(["/api/auth/get-session", "/api/auth/sign-out"]);

const { GET: handleGet, POST: handlePost } = toNextJsHandler((request) => getAuth().handler(request));

const notFound = () => new Response("Not Found", { status: 404 });

export async function GET(request: Request) {
  return OPEN_PATHS.has(new URL(request.url).pathname) ? handleGet(request) : notFound();
}

export async function POST(request: Request) {
  return OPEN_PATHS.has(new URL(request.url).pathname) ? handlePost(request) : notFound();
}

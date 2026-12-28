import "server-only";
import { after } from "next/server";

/** How long a request goes on with the queue after it has answered. The schedule does the rest. */
const SOON_MS = 45_000;

/** Starts on the waiting CVs once the response is out, so nobody waits for them or for the next scheduled run. */
export function screenSoon(): void {
  after(async () => {
    try {
      const { runScreening } = await import("@/services/cv-screening");
      await runScreening(SOON_MS);
    } catch (error) {
      console.error("[cv-screening] could not start after a request", error);
    }
  });
}

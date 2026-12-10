import type { schema } from "@/lib/env";
import type { z } from "zod";

export type Env = z.infer<typeof schema>;

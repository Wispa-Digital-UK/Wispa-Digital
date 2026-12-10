import { createContext } from "react";
import type { AdminFormContextValue } from "@/types/admin";

/** Server-side field errors and pending state of the closest AdminForm. */
export const AdminFormContext = createContext<AdminFormContextValue>({ errors: {}, pending: false });

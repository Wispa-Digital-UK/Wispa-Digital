import { createContext } from "react";
import type { ShowToast } from "@/types/ui";

/** The admin shell's toast function. Outside the provider, toasts are dropped. */
export const ToastContext = createContext<ShowToast>(() => {});

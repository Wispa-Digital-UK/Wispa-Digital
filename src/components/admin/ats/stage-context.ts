import { createContext } from "react";
import type { ApplicantStage } from "@/types/admin";

/** One applicant's stage, shared by everything on screen that shows or changes it. */
export const StageContext = createContext<ApplicantStage | null>(null);

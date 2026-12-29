import type { AtsBoardState, AtsMove } from "@/types/admin";
import { hiringProgressSteps } from "@/config/hiring";
import type { Application, ApplicationStatus } from "@/types/models/inbox";
import type { StagePlace } from "@/types/scoring";

/** Where an applicant is, for the rule on moving them. */
export const placeOf = (application: Pick<Application, "status" | "rejectedFrom" | "withdrawnFrom" | "hiringProgress">): StagePlace => ({
  status: application.status,
  cameFrom: application.status === "withdrawn" ? application.withdrawnFrom : application.rejectedFrom,
  hired: application.hiringProgress === "hired",
});

/** The step inside a stage: whether a new CV is checked, which interview round, or how far the offer is. */
export function stageNote({ status, checking, round, score, suggestion, hiringProgress }: Pick<Application, "status" | "checking" | "round" | "score" | "suggestion" | "hiringProgress">): string | null {
  if (status === "new") return checking ? "Checking CV" : score !== null || suggestion ? "Ready to review" : null;
  if (status === "interviewing") return round ? `Round ${round}` : "To book";
  if (status === "selected") return hiringProgressSteps[hiringProgress ?? "selected"].label;
  return null;
}

/** Moves an applicant to another stage on the board: newest first in its new column, counts adjusted. */
export function moveOnBoard(state: AtsBoardState, { id, to }: AtsMove): AtsBoardState {
  const from = (Object.keys(state.board) as ApplicationStatus[]).find((status) => state.board[status].some((item) => item.id === id));
  if (!from || from === to) return state;
  const card = state.board[from].find((item) => item.id === id);
  if (!card) return state;
  const moved = { ...card, status: to };
  const target = [...state.board[to], moved].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  return {
    board: { ...state.board, [from]: state.board[from].filter((item) => item.id !== id), [to]: target },
    counts: { ...state.counts, [from]: state.counts[from] - 1, [to]: state.counts[to] + 1 },
  };
}

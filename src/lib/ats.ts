import type { AtsBoardState, AtsMove } from "@/types/admin";
import type { ApplicationStatus } from "@/types/models/inbox";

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

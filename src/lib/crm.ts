import type { LeadBoardState, LeadMove } from "@/types/admin";
import { LEAD_STAGES } from "@/types/models/crm";

/** Moves a lead to another stage on the board: it goes to the top of its new column, and counts and values follow. */
export function moveLeadOnBoard(state: LeadBoardState, { id, to }: LeadMove): LeadBoardState {
  const from = LEAD_STAGES.find((stage) => state.columns[stage].some((lead) => lead.id === id));
  if (!from || from === to) return state;
  const lead = state.columns[from].find((item) => item.id === id);
  if (!lead) return state;
  const moved = { ...lead, stage: to };
  const budget = lead.budget ?? 0;
  return {
    columns: { ...state.columns, [from]: state.columns[from].filter((item) => item.id !== id), [to]: [moved, ...state.columns[to]] },
    counts: { ...state.counts, [from]: state.counts[from] - 1, [to]: state.counts[to] + 1 },
    values: { ...state.values, [from]: state.values[from] - budget, [to]: state.values[to] + budget },
  };
}


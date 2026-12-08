/** Field errors keyed by dotted path, e.g. `title` or `hero.items.0.label`. */
export type FieldErrors = Record<string, string[] | undefined>;

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string; fieldErrors?: FieldErrors };

/** State shape for `useActionState`: null before the first submit. */
export type ActionState<T = undefined> = ActionResult<T> | null;

export type FormAction<T = undefined> = (
  prevState: ActionState<T>,
  formData: FormData,
) => Promise<ActionResult<T>>;

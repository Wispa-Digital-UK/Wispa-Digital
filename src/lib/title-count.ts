/** The "(3) " a count puts in front of a tab's title. */
const COUNT = /^\(\d+\+?\) /;

/** A tab title with how many things are unread in front, "(3) Messages", or without any count when there are none. */
export function titleWithCount(title: string, count: number): string {
  const plain = title.replace(COUNT, "");
  return count > 0 ? `(${count > 99 ? "99+" : count}) ${plain}` : plain;
}

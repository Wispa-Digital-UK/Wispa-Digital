/*
 * Archived applicants, as SQL. The columns are read through the whole row, so every page still works on a database that
 * doesn't have them yet: nobody is archived there.
 */

export const archivedSql = (alias: string): string => `((to_jsonb(${alias}) ->> 'archived_at') is not null)`;

/** On the normal lists: not archived, and not a second CV of someone who is already there. */
export const listedSql = (alias: string): string => `(${alias}.joined_to is null and not ${archivedSql(alias)})`;

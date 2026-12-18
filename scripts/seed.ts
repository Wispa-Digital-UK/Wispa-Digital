/**
 * Seeds the admin account, default site settings, starter content and demo sales data.
 * Safe to re-run: content is only inserted into empty tables (template case studies: when their slug is free).
 * Usage: npm run db:seed
 */
import type { Client } from "pg";
import {
  seedCaseStudies,
  seedJobs,
  seedPosts,
  seedTeam,
  seedTechnologies,
  seedTestimonials,
} from "../src/config/seed/content";
import { seedCaseStudyPages } from "../src/config/seed/case-study-pages";
import { seedClients, seedLeads } from "../src/config/seed/crm";
import { siteDefaults } from "../src/config/site";
import { caseSectionsSchema } from "../src/lib/case-sections";
import { readingMinutes } from "../src/lib/rich-text";
import { upsertAdminUser } from "./lib/admin-user";
import { connect, requireEnv } from "./lib/db";

async function isEmpty(client: Client, table: string): Promise<boolean> {
  const result = await client.query<{ empty: boolean }>(`select not exists (select 1 from ${table}) as empty`);
  return result.rows[0].empty;
}

async function seedTable(client: Client, table: string, insert: () => Promise<number>) {
  if (!(await isEmpty(client, table))) {
    console.log(`  · ${table}: has data, skipped`);
    return;
  }
  const count = await insert();
  console.log(`  ✓ ${table}: ${count} row(s)`);
}

async function main() {
  const client = await connect();
  try {
    // Admin account
    const email = requireEnv("SEED_OWNER_EMAIL");
    const status = await upsertAdminUser(client, {
      email,
      name: process.env.SEED_OWNER_NAME || "Site admin",
      password: requireEnv("SEED_OWNER_PASSWORD"),
      role: "admin",
      resetPassword: false,
    });
    console.log(`✓ Admin ${status}: ${email}`);

    // Site settings: fill only fields that are still at their empty defaults
    await client.query(
      `update site_settings set
         site_name = case when site_name = '' then $1 else site_name end,
         contact_email = case when contact_email = '' then $2 else contact_email end,
         seo_title = case when seo_title = '' then $3 else seo_title end,
         seo_description = case when seo_description = '' then $4 else seo_description end
       where id = 1`,
      [siteDefaults.siteName, siteDefaults.contactEmail, siteDefaults.seoTitle, siteDefaults.seoDescription],
    );
    console.log("✓ Site settings");

    console.log("Starter content:");
    await seedTable(client, "case_studies", async () => {
      for (const [index, c] of seedCaseStudies.entries()) {
        await client.query(
          `insert into case_studies
             (slug, title, client_name, summary, challenge, solution, results, metrics, tags, year, is_featured, sort_order, is_published)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true)`,
          [
            c.slug,
            c.title,
            c.clientName,
            c.summary,
            JSON.stringify(c.challenge),
            JSON.stringify(c.solution),
            JSON.stringify(c.results),
            JSON.stringify(c.metrics),
            c.tags,
            c.year,
            c.isFeatured,
            index,
          ],
        );
      }
      return seedCaseStudies.length;
    });

    // Template case studies go in whenever their slug is free, unpublished until their media is added.
    for (const c of seedCaseStudyPages) {
      const sections = caseSectionsSchema.parse(c.sections); // the same check the admin form runs
      const result = await client.query(
        `insert into case_studies
           (slug, title, client_name, summary, engagement, art, scope, tags, year, is_featured, is_published, sort_order,
            hero_video, hero_figure, hero_caption, cta_label, facts, sections)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false,
                 (select coalesce(max(sort_order) + 1, 0) from case_studies), $11, $12, $13, $14, $15, $16)
         on conflict (slug) do nothing`,
        [
          c.slug,
          c.title,
          c.clientName,
          c.summary,
          c.engagement,
          c.art,
          c.scope,
          c.tags,
          c.year,
          c.isFeatured,
          JSON.stringify(c.heroVideo),
          c.heroFigure,
          c.heroCaption,
          c.ctaLabel,
          JSON.stringify(c.facts),
          JSON.stringify(sections),
        ],
      );
      console.log(result.rowCount ? `  ✓ case study “${c.clientName}” (unpublished)` : `  · case study “${c.clientName}”: slug taken, skipped`);
    }

    await seedTable(client, "team_members", async () => {
      for (const [index, t] of seedTeam.entries()) {
        await client.query(`insert into team_members (name, role, bio, sort_order) values ($1, $2, $3, $4)`, [
          t.name,
          t.role,
          t.bio,
          index,
        ]);
      }
      return seedTeam.length;
    });

    await seedTable(client, "testimonials", async () => {
      for (const [index, t] of seedTestimonials.entries()) {
        await client.query(
          `insert into testimonials (quote, author_name, author_role, company, case_study_id, sort_order)
           values ($1, $2, $3, $4, (select id from case_studies where client_name = $4 limit 1), $5)`,
          [t.quote, t.authorName, t.authorRole, t.company, index],
        );
      }
      return seedTestimonials.length;
    });

    await seedTable(client, "technologies", async () => {
      for (const [index, t] of seedTechnologies.entries()) {
        await client.query(`insert into technologies (name, category, sort_order) values ($1, $2, $3)`, [t.name, t.category, index]);
      }
      return seedTechnologies.length;
    });

    await seedTable(client, "job_openings", async () => {
      for (const [index, j] of seedJobs.entries()) {
        await client.query(
          `insert into job_openings
             (slug, title, department, location, employment_type, work_mode, summary, body, responsibilities, requirements, nice_to_have, benefits, sort_order, is_open)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, true)`,
          [
            j.slug,
            j.title,
            j.department,
            j.location,
            j.employmentType,
            j.workMode,
            j.summary,
            JSON.stringify(j.body),
            j.responsibilities,
            j.requirements,
            j.niceToHave,
            j.benefits,
            index,
          ],
        );
      }
      return seedJobs.length;
    });

    await seedTable(client, "blog_posts", async () => {
      for (const [index, p] of seedPosts.entries()) {
        await client.query(
          `insert into blog_posts (slug, title, excerpt, body, tags, status, published_at, reading_minutes, author_id)
           values ($1, $2, $3, $4, $5, 'published', now() - ($6 || ' days')::interval, $7,
                   (select id from team_members order by sort_order limit 1))`,
          [p.slug, p.title, p.excerpt, JSON.stringify(p.body), p.tags, String(index * 7 + 1), readingMinutes(p.body)],
        );
      }
      return seedPosts.length;
    });

    console.log("Demo sales data:");
    await seedTable(client, "clients", async () => {
      for (const c of seedClients) {
        await client.query(
          `insert into clients (name, company, email, phone, status, health, notes, created_by)
           values ($1, $2, $3, $4, $5, $6, $7, (select id from users where email = $8))`,
          [c.name, c.company, c.email, c.phone, c.status, c.health, c.notes, email.toLowerCase()],
        );
      }
      return seedClients.length;
    });

    await seedTable(client, "leads", async () => {
      for (const l of seedLeads) {
        const clientEmail = l.client === null ? null : seedClients[l.client].email;
        await client.query(
          `insert into leads
             (name, company, email, phone, budget, source, stage, priority, details, client_id, assigned_to, created_by,
              next_follow_up, created_at, updated_at, stage_changed_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9,
                   (select id from clients where email = $10 limit 1),
                   (select id from users where email = $11), (select id from users where email = $11),
                   case when $12::int is null then null else date_trunc('hour', now()) + ($12::int || ' days')::interval end,
                   now() - ($13::int || ' days')::interval, now() - ($13::int || ' days')::interval, now() - ($13::int || ' days')::interval)`,
          [l.name, l.company, l.email, l.phone, l.budget, l.source, l.stage, l.priority, l.details, clientEmail, email.toLowerCase(), l.followUpInDays, l.addedDaysAgo],
        );
      }
      return seedLeads.length;
    });

    console.log("✓ Seed complete.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

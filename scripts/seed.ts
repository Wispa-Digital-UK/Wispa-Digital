/**
 * Seeds the admin account, default site settings, starter content and demo sales and billing data.
 * Safe to re-run: content is only inserted into empty tables (template case studies: when their slug is free).
 * Usage: npm run db:seed
 */
import { randomBytes } from "node:crypto";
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
import { seedClients, seedInvoices, seedLeads, seedProposals } from "../src/config/seed/crm";
import { siteDefaults } from "../src/config/site";
import { priceLines, roundMoney } from "../src/lib/billing";
import { caseSectionsSchema } from "../src/lib/case-sections";
import { readingMinutes } from "../src/lib/rich-text";
import { seedPortalClients } from "../src/config/seed/portal";
import { upsertAdminUser } from "./lib/admin-user";
import { upsertPortalUser } from "./lib/portal-user";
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

/**
 * Two demo clients with portal logins, their projects, deliverables and invoices. Needs SEED_PORTAL_PASSWORD
 * (the password for both logins). Each client is added once, matched by email, even into a database with data.
 */
async function seedPortalDemo(client: Client, ownerEmail: string) {
  const password = process.env.SEED_PORTAL_PASSWORD;
  if (!password) {
    console.log("Client portal demo: skipped (set SEED_PORTAL_PASSWORD to add two demo clients with portal logins)");
    return;
  }
  console.log("Client portal demo:");
  for (const demo of seedPortalClients) {
    const found = await client.query("select 1 from clients where email = $1", [demo.email]);
    if (found.rowCount) {
      console.log(`  · ${demo.company}: already there, skipped`);
      continue;
    }
    const { rows } = await client.query<{ id: string }>(
      `insert into clients (name, company, email, status, notes, created_by) values ($1, $2, $3, 'active', 'Demo client for the portal.', (select id from users where email = $4))
       returning id`,
      [demo.name, demo.company, demo.email, ownerEmail],
    );
    const clientId = rows[0].id;

    for (const project of demo.projects) {
      const inserted = await client.query<{ id: string }>(
        `insert into projects (client_id, name, summary, status, progress, start_date, due_date, budget, internal_notes, client_visible, created_by)
         values ($1, $2, $3, $4, $5, current_date - $6::int, current_date + $7::int, $8, $9, $10, (select id from users where email = $11))
         returning id`,
        [clientId, project.name, project.summary, project.status, project.progress, project.startedDaysAgo, project.dueInDays, project.budget, project.internalNotes, project.clientVisible, ownerEmail],
      );
      for (const deliverable of project.deliverables) {
        await client.query(
          `insert into deliverables (project_id, title, description, status, due_date, submitted_at, approved_at)
           values ($1, $2, $3, $4, current_date + $5::int, now() - ($6::int || ' days')::interval, now() - ($7::int || ' days')::interval)`,
          [inserted.rows[0].id, deliverable.title, deliverable.description, deliverable.status, deliverable.dueInDays, deliverable.submittedDaysAgo, deliverable.approvedDaysAgo],
        );
      }
    }

    for (const invoice of demo.invoices) {
      const items = [{ description: invoice.description, quantity: 1, unitPrice: invoice.amount }];
      const totals = priceLines(items, 0, 20);
      const paid = roundMoney(totals.total * invoice.paid);
      const status = paid >= totals.total ? "paid" : "sent";
      const created = await client.query<{ id: string }>(
        `insert into invoices
           (client_id, customer_name, customer_company, customer_email, status, issue_date, due_date, items, subtotal, discount, tax_rate, tax, total,
            amount_paid, public_token, sent_at, paid_at, created_by)
         values ($1, $2, $3, $4, $5, current_date - $6::int, current_date + $7::int, $8, $9, 0, 20, $10, $11, $12, $13,
                 now() - ($6::int || ' days')::interval, case when $5 = 'paid' then now() end, (select id from users where email = $14))
         returning id`,
        [clientId, demo.name, demo.company, demo.email, status, invoice.issuedDaysAgo, invoice.dueInDays, JSON.stringify(items), totals.subtotal, totals.tax, totals.total, paid, randomBytes(24).toString("base64url"), ownerEmail],
      );
      if (paid > 0) {
        await client.query(
          `insert into payments (invoice_id, amount, method, paid_on, reference, created_by) values ($1, $2, 'bank_transfer', current_date, 'DEMO', (select id from users where email = $3))`,
          [created.rows[0].id, paid, ownerEmail],
        );
      }
    }

    const login = await upsertPortalUser(client, { email: demo.login.email, name: demo.login.name, password, clientId, resetPassword: false });
    console.log(`  ✓ ${demo.company}: ${demo.projects.length} project(s), ${demo.invoices.length} invoice(s), portal login ${login}: ${demo.login.email}`);
  }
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
          `insert into clients (name, company, email, phone, website, address, status, notes, created_by, created_at, updated_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, (select id from users where email = $9),
                   now() - ($10::int || ' days')::interval, now() - ($10::int || ' days')::interval)`,
          [c.name, c.company, c.email, c.phone, c.website, c.address, c.status, c.notes, email.toLowerCase(), c.addedDaysAgo],
        );
      }
      return seedClients.length;
    });

    await seedTable(client, "client_contacts", async () => {
      let count = 0;
      for (const c of seedClients) {
        for (const contact of c.contacts) {
          await client.query(
            `insert into client_contacts (client_id, name, role, email, phone, is_primary)
             values ((select id from clients where email = $1 limit 1), $2, $3, $4, $5, $6)`,
            [c.email, contact.name, contact.role, contact.email, contact.phone, contact.isPrimary],
          );
          count++;
        }
      }
      return count;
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

    await seedTable(client, "proposals", async () => {
      for (const p of seedProposals) {
        // A proposal for a won lead belongs to its client; the details on it are whoever it was written for.
        const customer = p.client !== null ? seedClients[p.client] : seedLeads[p.lead!];
        const totals = priceLines(p.items, p.discount, p.taxRate);
        await client.query(
          `insert into proposals
             (title, lead_id, client_id, customer_name, customer_company, customer_email, status, items,
              subtotal, discount, tax_rate, tax, total, valid_until, notes, terms, public_token,
              sent_at, viewed_at, responded_at, response_note, created_by, created_at, updated_at)
           values ($1,
                   (select id from leads where email = $2 limit 1), (select id from clients where email = $3 limit 1),
                   $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                   current_date - $14::int + 30, $15, $16, $17,
                   case when $18::int is null then null else now() - ($18::int || ' days')::interval end,
                   case when $7 in ('viewed', 'accepted', 'rejected') then now() - (coalesce($19::int, $18::int - 1) || ' days')::interval end,
                   case when $19::int is null then null else now() - ($19::int || ' days')::interval end,
                   $20, (select id from users where email = $21),
                   now() - ($14::int || ' days')::interval, now() - ($14::int || ' days')::interval)`,
          [
            p.title,
            p.lead === null ? null : seedLeads[p.lead].email,
            p.client === null ? null : seedClients[p.client].email,
            customer.name,
            customer.company,
            customer.email,
            p.status,
            JSON.stringify(p.items),
            totals.subtotal,
            totals.discount,
            p.taxRate,
            totals.tax,
            totals.total,
            p.createdDaysAgo,
            p.notes,
            "Prices are in pounds and exclude VAT unless shown. 50% is invoiced to start and the rest on launch.",
            randomBytes(24).toString("base64url"),
            p.sentDaysAgo,
            p.respondedDaysAgo,
            p.responseNote,
            email.toLowerCase(),
          ],
        );
      }
      return seedProposals.length;
    });

    await seedTable(client, "invoices", async () => {
      for (const inv of seedInvoices) {
        const c = seedClients[inv.client];
        const totals = priceLines(inv.items, inv.discount, inv.taxRate);
        const payments = inv.payments.map((payment) => ({ ...payment, amount: roundMoney(totals.total * payment.share) }));
        const paid = roundMoney(payments.reduce((sum, payment) => sum + payment.amount, 0));
        const status = !inv.sent ? "draft" : paid >= totals.total ? "paid" : "sent";
        const lastPayment = payments.length ? Math.min(...payments.map((payment) => payment.daysAgo)) : null;
        const { rows } = await client.query<{ id: string }>(
          `insert into invoices
             (client_id, proposal_id, customer_name, customer_company, customer_email, status, issue_date, due_date, items,
              subtotal, discount, tax_rate, tax, total, amount_paid, notes, public_token, sent_at, paid_at, created_by, created_at, updated_at)
           values ((select id from clients where email = $1 limit 1), (select id from proposals where title = $2 limit 1),
                   $3, $4, $5, $6, current_date - $7::int, current_date + $8::int, $9, $10, $11, $12, $13, $14, $15, $16, $17,
                   case when $6 = 'draft' then null else now() - ($7::int || ' days')::interval end,
                   case when $6 = 'paid' then now() - ($18::int || ' days')::interval end,
                   (select id from users where email = $19),
                   now() - ($7::int || ' days')::interval, now() - ($7::int || ' days')::interval)
           returning id`,
          [
            c.email,
            inv.proposal === null ? null : seedProposals[inv.proposal].title,
            c.name,
            c.company,
            c.email,
            status,
            inv.issuedDaysAgo,
            inv.dueInDays,
            JSON.stringify(inv.items),
            totals.subtotal,
            totals.discount,
            inv.taxRate,
            totals.tax,
            totals.total,
            paid,
            inv.notes,
            randomBytes(24).toString("base64url"),
            lastPayment,
            email.toLowerCase(),
          ],
        );
        for (const payment of payments) {
          await client.query(
            `insert into payments (invoice_id, amount, method, paid_on, reference, created_by, created_at)
             values ($1, $2, $3, current_date - $4::int, $5, (select id from users where email = $6), now() - ($4::int || ' days')::interval)`,
            [rows[0].id, payment.amount, payment.method, payment.daysAgo, payment.reference, email.toLowerCase()],
          );
        }
      }
      return seedInvoices.length;
    });

    await seedPortalDemo(client, email.toLowerCase());

    console.log("✓ Seed complete.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

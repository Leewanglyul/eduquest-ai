import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The hand-run package for migration 35 must carry exactly the migration's own text.
const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8").replace(/\r/g, "");
const dir = "docs/m3/m35-acceptance/";

describe("migration 35 Acceptance package", () => {
  it("2-apply.sql embeds the three statements of the migration, unchanged", () => {
    const embedded = [...read(`${dir}2-apply.sql`).matchAll(/\$(m35s\d)\$([\s\S]*?)\$\1\$/g)].map((m) => m[2]);
    expect(embedded).toHaveLength(3);
    expect(embedded.map((s) => `${s};`).join("").replace(/\s+/g, "")).toBe(
      read("supabase/migrations/20270101000001_fn_crossword_team_save.sql").replace(/\s+/g, ""),
    );
  });
  it("the two check files only read", () => {
    for (const f of ["1-pre.sql", "3-post.sql"]) {
      const sql = read(dir + f).replace(/^--.*$/gm, "");
      // one statement: the Acceptance SQL Editor did not keep a separate read-only setting (HC-12b)
      expect(sql.trim().startsWith("WITH ro AS MATERIALIZED ("), f).toBe(true);
      expect(sql, f).toContain("set_config('transaction_read_only', 'on', true)");
      expect(sql.match(/;/g), f).toHaveLength(1);
      const rows = sql.match(/SELECT \d+, '(?!.* 종합')/g)!.length;
      expect(sql.match(/FROM ro WHERE ro\.v = 'on'/g), f).toHaveLength(rows);
      expect(sql, f).not.toMatch(/\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|GRANT|REVOKE|TRUNCATE|COMMIT)\b(?!')/);
    }
  });
});

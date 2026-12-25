import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { D1, D1Statement, D1Value } from "@/lib/db";

/**
 * An in-memory stand-in for D1, for tests. Each statement runs on its own and
 * whole, as on D1, but only after a short random wait, so requests started
 * together interleave between their statements the way Worker requests do.
 */

// Loaded at run time: the bundled Node types predate node:sqlite.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

export type Sqlite = {
  exec: (sql: string) => void;
  prepare: (sql: string) => {
    all: (...v: D1Value[]) => unknown[];
    run: (...v: D1Value[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
  };
};

const hop = () => new Promise((resolve) => setTimeout(resolve, Math.random() * 3));

export function fakeD1(): { sqlite: Sqlite; database: D1 } {
  const sqlite = new DatabaseSync(":memory:") as Sqlite;
  const source = readFileSync(new URL("../lib/db.ts", import.meta.url), "utf8");
  for (const [, sql] of source.matchAll(/`(CREATE (?:TABLE|INDEX)[^`]+)`/g)) sqlite.exec(sql);
  const statement = (sql: string, values: D1Value[] = []): D1Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T,>() => {
      await hop();
      return (sqlite.prepare(sql).all(...values)[0] as T) ?? null;
    },
    all: async <T,>() => {
      await hop();
      return { results: sqlite.prepare(sql).all(...values) as T[] };
    },
    run: async () => {
      await hop();
      const result = sqlite.prepare(sql).run(...values);
      return { results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
    },
  });
  const database: D1 = {
    prepare: (sql) => statement(sql),
    batch: async (rows) => {
      for (const row of rows) await row.run();
      return [];
    },
  };
  return { sqlite, database };
}

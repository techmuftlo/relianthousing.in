import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { createRequestHandler } from "react-router";

test("GET /llms.txt dynamically lists projects and published blogs", async (t) => {
  const prevQuery = pg.Pool.prototype.query;
  t.after(() => {
    pg.Pool.prototype.query = prevQuery;
  });

  pg.Pool.prototype.query = async function (sql) {
    if (sql.includes("CREATE TABLE IF NOT EXISTS")) return { rows: [] };
    if (sql.includes("FROM projects")) {
      return {
        rows: [
          {
            id: 1,
            title: "Felecia",
            slug: "felecia",
            description: "Premium 2 & 3 BHK residences in Mansarovar.",
            location: "Mansarovar, Jaipur",
            config: "2 & 3 BHK",
            status: "Under Construction",
          },
        ],
      };
    }
    if (sql.includes("FROM blogs") && sql.includes("status = 'published'")) {
      return {
        rows: [
          {
            title: "Complete Guide to Mansarovar Homes",
            slug: "complete-guide-mansarovar-homes",
            excerpt: "Insights on buying 2 and 3 BHK flats in Mansarovar.",
            category: "Real Estate",
          },
        ],
      };
    }
    throw new Error(`Unexpected SQL in test: ${sql}`);
  };

  const serverBuild = await import("../build/server/index.js");
  const handler = createRequestHandler(serverBuild, "production");

  const res = await handler(new Request("http://localhost/llms.txt"));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "text/plain; charset=utf-8");
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=300");

  const body = await res.text();
  assert.ok(body.includes("# Reliant Housing"));
  assert.ok(body.includes("## Projects"));
  assert.ok(body.includes("- [Felecia](https://www.relianthousing.in/projects/felecia):"));
  assert.ok(body.includes("## Blogs"));
  assert.ok(
    body.includes(
      "- [Complete Guide to Mansarovar Homes](https://www.relianthousing.in/blogs/complete-guide-mansarovar-homes):"
    )
  );
});


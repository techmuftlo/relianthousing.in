import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import pg from "pg";
import { createRequestHandler } from "react-router";

const SAMPLE_FAQ_BLOG = {
  id: 10,
  title: "Felecia Guide",
  slug: "felecia-guide",
  content: {
    blocks: [
      {
        type: "paragraph",
        data: {
          text: 'Visit <a href="https://example.invalid/ref">Reference</a> or <a href="#heading-0">Section</a>.',
        },
      },
    ],
  },
  excerpt: "Guide excerpt",
  tldr: "Quick summary",
  author: "Reliant Housing",
  cover_image: "https://example.invalid/cover.jpg",
  cover_image_alt: "Felecia",
  tags: ["mansarovar", "jaipur flats"],
  category: "Real Estate",
  faqs: [
    { question: "Where is Felecia located?", answer: "Mansarovar, Jaipur." },
    { question: "What configurations are available?", answer: "2 & 3 BHK flats." },
  ],
  status: "published",
  meta_title: "Felecia Guide",
  meta_description: "Guide meta description",
  featured: false,
  views: 1,
  reading_time: 2,
  created_at: new Date(),
  updated_at: new Date(),
};

test("SSR renders canonical link on every public route and FAQPage schema only when FAQs exist", async (t) => {
  const prevQuery = pg.Pool.prototype.query;
  t.after(() => {
    pg.Pool.prototype.query = prevQuery;
  });

  pg.Pool.prototype.query = async function (sql, params = []) {
    if (sql.includes("CREATE TABLE IF NOT EXISTS")) return { rows: [] };
    if (sql.includes("FROM projects WHERE LOWER(slug)")) {
      return { rows: [{ id: 1, title: "Felecia", slug: "felecia", description: "Desc", created_at: new Date(), updated_at: new Date() }] };
    }
    if (sql.includes("FROM projects")) {
      return { rows: [{ id: 1, title: "Felecia", slug: "felecia", description: "Desc", created_at: new Date(), updated_at: new Date() }] };
    }
    if (sql.includes("FROM events")) return { rows: [] };
    if (sql.includes("FROM careers WHERE LOWER(slug)")) {
      return { rows: [{ id: 1, title: "Sales Lead", slug: "sales-lead", description: "Role", is_active: true, created_at: new Date(), updated_at: new Date() }] };
    }
    if (sql.includes("FROM careers")) return { rows: [] };
    if (sql.includes("UPDATE blogs SET views")) return { rows: [] };
    if (sql.includes("SELECT * FROM blogs WHERE LOWER(slug)")) {
      if (String(params[0]).toLowerCase() === "no-faq-post") {
        return { rows: [{ ...SAMPLE_FAQ_BLOG, slug: "no-faq-post", faqs: [], tags: [] }] };
      }
      return { rows: [SAMPLE_FAQ_BLOG] };
    }
    if (sql.includes("SELECT count(*) FROM blogs")) return { rows: [{ count: "1" }] };
    if (sql.includes("FROM blogs")) return { rows: [SAMPLE_FAQ_BLOG] };
    throw new Error(`Unexpected SQL in test: ${sql}`);
  };

  const serverBuild = await import("../build/server/index.js");
  const handler = createRequestHandler(serverBuild, "production");

  const expectedCanonicals = [
    ["/", "https://www.relianthousing.in/"],
    ["/about", "https://www.relianthousing.in/about"],
    ["/contact", "https://www.relianthousing.in/contact"],
    ["/career", "https://www.relianthousing.in/career"],
    ["/career/sales-lead", "https://www.relianthousing.in/career/sales-lead"],
    ["/form/customer-inquiry", "https://www.relianthousing.in/form/customer-inquiry"],
    ["/events", "https://www.relianthousing.in/events"],
    ["/projects", "https://www.relianthousing.in/projects"],
    ["/projects/felecia", "https://www.relianthousing.in/projects/felecia"],
    ["/blogs", "https://www.relianthousing.in/blogs"],
    ["/blogs/1", "https://www.relianthousing.in/blogs"],
    ["/blogs/2", "https://www.relianthousing.in/blogs/2"],
    ["/blogs/felecia-guide", "https://www.relianthousing.in/blogs/felecia-guide"],
    ["/legal/privacy", "https://www.relianthousing.in/legal/privacy"],
    ["/legal/rera", "https://www.relianthousing.in/legal/rera"],
  ];

  for (const [path, canonical] of expectedCanonicals) {
    const res = await handler(new Request(`http://localhost${path}`));
    assert.equal(res.status, 200, `Expected 200 for ${path}`);
    assert.equal(res.headers.get("X-Robots-Tag"), null, `Unexpected X-Robots-Tag on ${path}`);
    const html = await res.text();
    const matches = html.match(/rel="canonical"/g) || [];
    assert.equal(matches.length, 1, `Expected exactly 1 canonical tag on ${path}`);
    assert.ok(
      html.includes(`<link rel="canonical" href="${canonical}"/>`) ||
      html.includes(`<link rel="canonical" href="${canonical}">`),
      `Missing canonical ${canonical} on ${path}`
    );
    assert.ok(html.includes('property="og:image"'), `Missing og:image on ${path}`);
    assert.ok(html.includes('name="twitter:image"'), `Missing twitter:image on ${path}`);
    assert.ok(html.includes('property="og:title"'), `Missing og:title on ${path}`);
    assert.ok(html.includes('property="og:description"'), `Missing og:description on ${path}`);
    assert.ok(html.includes('content="index, follow"'), `Missing robots index, follow on ${path}`);
  }

  // Homepage emits RealEstateAgent schema, omits FAQPage when not rendered, and keeps single hero h1
  const homeRes = await handler(new Request("http://localhost/"));
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes('"@type":"RealEstateAgent"'));
  assert.ok(!homeHtml.includes('"@type":"FAQPage"'));
  const homeH1Matches = homeHtml.match(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/gi) || [];
  assert.equal(homeH1Matches.length, 1, `Expected exactly 1 <h1> on homepage, got ${homeH1Matches.length}`);
  assert.ok(homeH1Matches[0].includes("Where elegance becomes a way of life"));
  assert.ok(homeHtml.includes('<h2 class="testimonial-title">What our clients say</h2>'));
  assert.ok(homeHtml.includes("<h2>YOUR DREAM HOME"));

  // About page keeps single h1 (hero) and CTAFooterCard uses h2
  const aboutRes = await handler(new Request("http://localhost/about"));
  const aboutHtml = await aboutRes.text();
  const aboutH1Matches = aboutHtml.match(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/gi) || [];
  assert.equal(aboutH1Matches.length, 1, `Expected exactly 1 <h1> on /about, got ${aboutH1Matches.length}`);
  assert.ok(aboutH1Matches[0].includes("Creating spaces for better living"));
  assert.ok(aboutHtml.includes("<h2>YOUR DREAM HOME"));

  // FAQSection component emits FAQPage JSON-LD whenever mounted on a page
  const faqSectionSrc = await fs.readFile("app/components/FAQSection.tsx", "utf8");
  assert.ok(faqSectionSrc.includes('buildFaqSchemaObject(faqData)'));
  assert.ok(faqSectionSrc.includes('type="application/ld+json"'));

  // Project detail emits ApartmentComplex schema
  const projectRes = await handler(new Request("http://localhost/projects/felecia"));
  const projectHtml = await projectRes.text();
  assert.ok(projectHtml.includes('"@type":"ApartmentComplex"'));

  // Blog with FAQs emits BlogPosting + FAQPage JSON-LD, tag keywords meta, and opens content links in new tab
  const faqRes = await handler(new Request("http://localhost/blogs/felecia-guide"));
  const faqHtml = await faqRes.text();
  assert.ok(faqHtml.includes('name="keywords" content="mansarovar, jaipur flats"'));
  assert.ok(faqHtml.includes('"keywords":"mansarovar, jaipur flats"'));
  assert.ok(faqHtml.includes('"@type":"BlogPosting"'));
  assert.ok(faqHtml.includes('"@type":"FAQPage"'));
  assert.ok(faqHtml.includes("Where is Felecia located?"));
  assert.ok(faqHtml.includes("Mansarovar, Jaipur."));
  assert.ok(
    faqHtml.includes('href="https://example.invalid/ref" target="_blank" rel="noopener noreferrer"'),
    "Expected blog content links to open in new tab"
  );
  assert.ok(
    faqHtml.includes('href="#heading-0">Section</a>'),
    "Expected in-page hash anchor links to remain in same tab"
  );

  // Blog without FAQs or tags omits FAQPage JSON-LD and empty keywords meta
  const noFaqRes = await handler(new Request("http://localhost/blogs/no-faq-post"));
  const noFaqHtml = await noFaqRes.text();
  assert.ok(!noFaqHtml.includes("FAQPage"));
  assert.ok(!noFaqHtml.includes('name="keywords"'));
});

test("Admin and admin login routes emit noindex meta and X-Robots-Tag", async () => {
  const serverBuild = await import("../build/server/index.js");
  const handler = createRequestHandler(serverBuild, "production");

  for (const adminPath of ["/admin/login", "/admin", "/admin/blogs"]) {
    const res = await handler(new Request(`http://localhost${adminPath}`));
    assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow", `Missing X-Robots-Tag on ${adminPath}`);
    const html = await res.text();
    assert.ok(html.includes('content="noindex, nofollow"'), `Missing noindex meta on ${adminPath}`);
  }
});

test("robots.txt disallows admin pages and allows AI crawlers", async () => {
  const robots = await fs.readFile("public/robots.txt", "utf8");
  assert.ok(robots.includes("Disallow: /admin"));
  assert.ok(robots.includes("Disallow: /admin/"));
  assert.ok(robots.includes("Allow: /llms.txt"));
  for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `Missing AI crawler rule for ${bot}`);
  }
  assert.ok(robots.includes("Sitemap: https://www.relianthousing.in/sitemap.xml"));
});

test("BlogsDetails keeps only one h1 (blog title) and uses p for Our blog", async () => {
  const src = await fs.readFile("app/pages/BlogsDetails.tsx", "utf8");
  assert.ok(!src.includes("<motion.h1"));
  assert.ok(src.includes("<motion.p"));
  const h1Matches = src.match(/<h1[\s>]/g) || [];
  assert.equal(h1Matches.length, 1);
  assert.ok(src.includes("{post.title}"));
});

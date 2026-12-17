import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import pg from "pg";
import { createRequestHandler } from "react-router";
import {
  saveUploadedFile,
  validateMagicBytes,
  UploadValidationError,
} from "../app/lib/upload.server.ts";
import { sendFormMail } from "../app/lib/sendFormMail.server.ts";

// Minimal valid 1x1 PNG bytes
const PNG_BYTES = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
  "hex"
);
const PDF_BYTES = Buffer.from("%PDF-1.4\n%test\n", "utf8");

function withS3Env(fn) {
  const prev = {
    AWS_REGION: process.env.AWS_REGION,
    AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME,
    AWS_ACCESS_KEYS: process.env.AWS_ACCESS_KEYS,
    AWS_SECRET_KEYS: process.env.AWS_SECRET_KEYS,
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
  };
  process.env.AWS_REGION = "synthetic-region";
  process.env.AWS_BUCKET_NAME = "synthetic-bucket";
  process.env.AWS_ACCESS_KEYS = "synthetic-access-key";
  process.env.AWS_SECRET_KEYS = "synthetic-secret-key";
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(prev)) {
        if (v !== undefined) process.env[k] = v;
        else delete process.env[k];
      }
    });
}

function withClearedS3Env(fn) {
  const keys = [
    "AWS_REGION",
    "AWS_BUCKET_NAME",
    "AWS_ACCESS_KEYS",
    "AWS_SECRET_KEYS",
    "AWS_ACCESS_KEY_ID",
    "AWS_SECRET_ACCESS_KEY",
  ];
  const prev = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  for (const k of keys) delete process.env[k];
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const k of keys) {
        if (prev[k] !== undefined) process.env[k] = prev[k];
        else delete process.env[k];
      }
    });
}

test("validateMagicBytes validates PNG, PDF, DOC, DOCX and rejects mismatched bytes", () => {
  assert.equal(validateMagicBytes(PNG_BYTES, ".png"), true);
  assert.equal(validateMagicBytes(Buffer.from("not a png"), ".png"), false);
  assert.equal(validateMagicBytes(PDF_BYTES, ".pdf"), true);
  assert.equal(validateMagicBytes(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), ".doc"), true);
  assert.equal(validateMagicBytes(Buffer.from([0x50, 0x4b, 0x03, 0x04]), ".docx"), true);
});

test("saveUploadedFile rejects invalid file signatures and disallowed extensions", async () => {
  const fakePng = new File(["not-really-png"], "evil.png", { type: "image/png" });
  await assert.rejects(
    () => saveUploadedFile(fakePng, { folder: "blogs/images", kind: "image" }),
    (err) => err instanceof UploadValidationError && err.status === 400
  );

  const htmlFile = new File(["<script>alert(1)</script>"], "xss.html", { type: "text/html" });
  await assert.rejects(
    () => saveUploadedFile(htmlFile, { folder: "blogs/images", kind: "image" }),
    (err) => err instanceof UploadValidationError && err.status === 400
  );
});

test("saveUploadedFile throws when S3 is unconfigured (no local disk fallback)", async () => {
  await withClearedS3Env(async () => {
    const file = new File([PNG_BYTES], "cover.png", { type: "image/png" });
    await assert.rejects(
      () => saveUploadedFile(file, { folder: "blogs/images", kind: "image" }),
      /S3 storage is not configured/
    );
  });
});

test("saveUploadedFile uploads to S3 with SigV4 and retries without ACL if bucket disables ACLs", async () => {
  await withS3Env(async () => {
    const prevFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), headers: init.headers, method: init.method });
      if (calls.length === 1) {
        return new Response(
          "<Error><Code>AccessControlListNotSupported</Code></Error>",
          { status: 400 }
        );
      }
      return new Response("", { status: 200 });
    };

    try {
      const file = new File([PNG_BYTES], "photo.png", { type: "image/png" });
      const url = await saveUploadedFile(file, { folder: "blogs/images", kind: "image" });
      assert.match(
        url,
        /^https:\/\/synthetic-bucket\.s3\.synthetic-region\.amazonaws\.com\/blogs\/images\/\d+-[a-f0-9]+\.png$/
      );
      assert.equal(calls.length, 2);
      assert.equal(calls[0].headers["x-amz-acl"], "public-read");
      assert.equal(calls[1].headers["x-amz-acl"], undefined);
      assert.ok(calls[1].headers.Authorization.startsWith("AWS4-HMAC-SHA256 "));
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});

test("saveUploadedFile retries without ACL on 403 AccessDenied and infers extension from MIME", async () => {
  await withS3Env(async () => {
    const prevFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), headers: init.headers });
      if (calls.length === 1) {
        return new Response("<Error><Code>AccessDenied</Code></Error>", { status: 403 });
      }
      return new Response("", { status: 200 });
    };

    try {
      const blobLike = new File([PNG_BYTES], "blob", { type: "image/png" });
      const url = await saveUploadedFile(blobLike, { folder: "blogs/images", kind: "image" });
      assert.match(
        url,
        /^https:\/\/synthetic-bucket\.s3\.synthetic-region\.amazonaws\.com\/blogs\/images\/\d+-[a-f0-9]+\.png$/
      );
      assert.equal(calls.length, 2);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});

test("sendFormMail renders resume S3 URL as a clickable link", async () => {
  const prevCreateTransport = nodemailer.createTransport;
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;
  process.env.SMTP_USER = "synthetic@example.invalid";
  process.env.SMTP_PASS = "synthetic";

  let sentHtml = "";
  nodemailer.createTransport = () => ({
    async sendMail(options) {
      sentHtml = options.html;
      return { accepted: ["info@relianthousing.in"], messageId: "synthetic" };
    },
  });

  try {
    const resumeUrl = "https://synthetic-bucket.s3.synthetic-region.amazonaws.com/forms/resumes/cv.pdf";
    await sendFormMail("jobApplication", {
      firstName: "Rishi",
      resume: resumeUrl,
    });
    assert.ok(sentHtml.includes(`href="${resumeUrl}"`));
    assert.ok(sentHtml.includes("View / Download Resume"));
  } finally {
    nodemailer.createTransport = prevCreateTransport;
    if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
    else delete process.env.SMTP_USER;
    if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
    else delete process.env.SMTP_PASS;
  }
});

test("API upload, blog, event, and project routes persist uploaded files to S3", async () => {
  await withS3Env(async () => {
    const prevFetch = globalThis.fetch;
    const prevQuery = pg.Pool.prototype.query;

    const s3Uploads = [];
    globalThis.fetch = async (url, init) => {
      s3Uploads.push({ url: String(url), method: init?.method });
      return new Response("", { status: 200 });
    };

    pg.Pool.prototype.query = async function (sql, params = []) {
      if (sql.includes("CREATE TABLE IF NOT EXISTS")) return { rows: [] };
      if (sql.includes("INSERT INTO blogs")) {
        return {
          rows: [
            {
              id: 1,
              title: params[0],
              slug: params[1],
              content: JSON.parse(params[2]),
              excerpt: params[3],
              tldr: params[4],
              author: params[5],
              cover_image: params[6],
              cover_image_alt: params[7],
              tags: JSON.parse(params[8]),
              category: params[9],
              faqs: JSON.parse(params[10]),
              status: params[11],
              meta_title: params[12],
              meta_description: params[13],
              featured: params[14],
              views: params[15],
              reading_time: params[16],
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        };
      }
      if (sql.includes("SELECT * FROM events WHERE mongo_id")) {
        return {
          rows: [
            {
              id: 1,
              title: "Expo",
              slug: "expo",
              description: "desc",
              images: ["https://synthetic-bucket.s3.synthetic-region.amazonaws.com/events/images/old.png"],
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        };
      }
      if (sql.includes("UPDATE events SET")) {
        return {
          rows: [
            {
              id: 1,
              title: params[0] || "Expo",
              slug: params[1] || "expo",
              description: params[2] || "desc",
              images: JSON.parse(params[3]),
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        };
      }
      if (sql.includes("INSERT INTO projects")) {
        return {
          rows: [
            {
              id: 1,
              title: params[0],
              slug: params[1],
              cover_image: params[22],
              image: params[21],
              brochure: params[23],
              amenities: JSON.parse(params[24]),
              gallery: JSON.parse(params[28]),
              floor_plans: JSON.parse(params[29]),
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        };
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    };

    try {
      const serverBuild = await import("../build/server/index.js");
      const handler = createRequestHandler(serverBuild, "production");

      const secret = process.env.JWT_SECRET || "reliant-secret-key-super-secure-2026";
      const token = jwt.sign({ id: "admin", adminId: "admin" }, secret, { expiresIn: "1h" });

      // 1. /api/upload requires auth and uploads to S3
      const formUnauth = new FormData();
      formUnauth.append("image", new File([PNG_BYTES], "test.png", { type: "image/png" }));
      const unauthRes = await handler(
        new Request("http://localhost/api/upload", { method: "POST", body: formUnauth })
      );
      assert.equal(unauthRes.status, 401);

      const formAuth = new FormData();
      formAuth.append("image", new File([PNG_BYTES], "inline.png", { type: "image/png" }));
      const uploadRes = await handler(
        new Request("http://localhost/api/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formAuth,
        })
      );
      assert.equal(uploadRes.status, 200);
      const uploadJson = await uploadRes.json();
      assert.equal(uploadJson.success, 1);
      assert.match(
        uploadJson.file.url,
        /^https:\/\/synthetic-bucket\.s3\.synthetic-region\.amazonaws\.com\/blogs\/images\/\d+-[a-f0-9]+\.png$/
      );

      // 2. POST /api/blogs uploads coverImage File to S3
      const blogForm = new FormData();
      blogForm.append("title", "Felecia Guide");
      blogForm.append("author", "Reliant Housing");
      blogForm.append("content", JSON.stringify(JSON.stringify({ blocks: [] })));
      blogForm.append("coverImage", new File([PNG_BYTES], "felecia.png", { type: "image/png" }));
      const blogRes = await handler(
        new Request("http://localhost/api/blogs", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: blogForm,
        })
      );
      assert.equal(blogRes.status, 201);
      const blogJson = await blogRes.json();
      assert.match(
        blogJson.data.coverImage,
        /^https:\/\/synthetic-bucket\.s3\.synthetic-region\.amazonaws\.com\/blogs\/images\/\d+-[a-f0-9]+\.png$/
      );

      // 3. PUT /api/events/1 preserves existingImages and uploads new File to S3
      const eventForm = new FormData();
      eventForm.append("title", "Expo Updated");
      eventForm.append("description", "Updated desc");
      eventForm.append(
        "existingImages",
        JSON.stringify(["https://synthetic-bucket.s3.synthetic-region.amazonaws.com/events/images/old.png"])
      );
      eventForm.append("images", new File([PNG_BYTES], "new-event.png", { type: "image/png" }));
      const eventRes = await handler(
        new Request("http://localhost/api/events/1", {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: eventForm,
        })
      );
      assert.equal(eventRes.status, 200);
      const eventJson = await eventRes.json();
      assert.equal(eventJson.data.images.length, 2);
      assert.equal(
        eventJson.data.images[0],
        "https://synthetic-bucket.s3.synthetic-region.amazonaws.com/events/images/old.png"
      );
      assert.match(
        eventJson.data.images[1],
        /^https:\/\/synthetic-bucket\.s3\.synthetic-region\.amazonaws\.com\/events\/images\/\d+-[a-f0-9]+\.png$/
      );

      // 4. POST /api/projects uploads cover, thumb, brochure, amenity, gallery, and floor plan files
      const projectForm = new FormData();
      projectForm.append("title", "Felecia");
      projectForm.append("location", "Mansarovar");
      projectForm.append("coverImage", new File([PNG_BYTES], "cover.png", { type: "image/png" }));
      projectForm.append("image", new File([PNG_BYTES], "thumb.png", { type: "image/png" }));
      projectForm.append("brochure", new File([PDF_BYTES], "brochure.pdf", { type: "application/pdf" }));
      projectForm.append(
        "amenities",
        JSON.stringify([{ title: "Pool", description: "Rooftop", image: "" }])
      );
      projectForm.append("amenityImages_0", new File([PNG_BYTES], "pool.png", { type: "image/png" }));
      projectForm.append("gallery", JSON.stringify([{ category: "Exterior", images: [] }]));
      projectForm.append("galleryImages_0_0", new File([PNG_BYTES], "ext.png", { type: "image/png" }));
      projectForm.append("floorPlans", JSON.stringify([{ type: "2 BHK", images: [] }]));
      projectForm.append("floorPlanImages_0_0", new File([PNG_BYTES], "fp.png", { type: "image/png" }));

      const projectRes = await handler(
        new Request("http://localhost/api/projects", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: projectForm,
        })
      );
      assert.equal(projectRes.status, 201);
      const projectJson = await projectRes.json();
      assert.match(projectJson.data.coverImage, /\/projects\/images\//);
      assert.match(projectJson.data.image, /\/projects\/images\//);
      assert.match(projectJson.data.brochure, /\/projects\/brochures\/.*\.pdf$/);
      assert.match(projectJson.data.amenities[0].image, /\/projects\/images\//);
      assert.match(projectJson.data.gallery[0].images[0], /\/projects\/images\//);
      assert.match(projectJson.data.floorPlans[0].images[0], /\/projects\/images\//);
      assert.equal(s3Uploads.length, 9);
    } finally {
      globalThis.fetch = prevFetch;
      pg.Pool.prototype.query = prevQuery;
    }
  });
});

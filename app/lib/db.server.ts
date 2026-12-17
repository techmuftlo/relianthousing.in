import pg from 'pg';
import slugify from 'slugify';
import type { CrmDelivery, NotificationTarget, CrmDeliveryState } from './crmDelivery';

const { Pool } = pg;

declare global {
  // eslint-disable-next-line no-var
  var __dbPool: pg.Pool | undefined;
}

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/relianthousing';

export const pool =
  global.__dbPool ||
  new Pool({
    connectionString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== 'production') {
  global.__dbPool = pool;
}

/* =====================================================================
   SCHEMA AUTO-INITIALIZATION
===================================================================== */

let schemaPromise: Promise<void> | null = null;
export async function ensureDatabaseSchema() {
  if (schemaPromise) return schemaPromise;
  schemaPromise = (async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS admins (
          id SERIAL PRIMARY KEY,
          admin_id VARCHAR(100) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS projects (
          id SERIAL PRIMARY KEY,
          mongo_id VARCHAR(50),
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          description TEXT,
          location VARCHAR(255),
          location_url TEXT,
          meta_title TEXT,
          meta_description TEXT,
          keywords JSONB DEFAULT '[]'::jsonb,
          config VARCHAR(255),
          overview_heading_line1 TEXT,
          overview_heading_highlight TEXT,
          overview_heading_line2 TEXT,
          overview_paragraph1 TEXT,
          overview_paragraph2 TEXT,
          features TEXT,
          units VARCHAR(50),
          towers VARCHAR(50),
          floors VARCHAR(50),
          status VARCHAR(50) DEFAULT 'Ready To Move',
          rera VARCHAR(100),
          walkthrough_video TEXT,
          image TEXT,
          cover_image TEXT,
          brochure TEXT,
          amenities JSONB DEFAULT '[]'::jsonb,
          building_amenities JSONB DEFAULT '[]'::jsonb,
          other_amenities JSONB DEFAULT '{"left":[],"right":[]}'::jsonb,
          location_highlights JSONB DEFAULT '[]'::jsonb,
          gallery JSONB DEFAULT '[]'::jsonb,
          floor_plans JSONB DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS blogs (
          id SERIAL PRIMARY KEY,
          mongo_id VARCHAR(50),
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          content JSONB NOT NULL,
          excerpt TEXT,
          tldr TEXT,
          author VARCHAR(255) NOT NULL,
          cover_image TEXT,
          cover_image_alt TEXT,
          tags JSONB DEFAULT '[]'::jsonb,
          category VARCHAR(100),
          faqs JSONB DEFAULT '[]'::jsonb,
          status VARCHAR(50) DEFAULT 'published',
          meta_title TEXT,
          meta_description TEXT,
          featured BOOLEAN DEFAULT FALSE,
          views INTEGER DEFAULT 0,
          reading_time INTEGER DEFAULT 5,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS events (
          id SERIAL PRIMARY KEY,
          mongo_id VARCHAR(50),
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          description TEXT,
          images JSONB DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS careers (
          id SERIAL PRIMARY KEY,
          mongo_id VARCHAR(50),
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          type VARCHAR(100),
          salary VARCHAR(100),
          experience VARCHAR(100),
          location VARCHAR(255),
          description TEXT,
          sections JSONB DEFAULT '[]'::jsonb,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS form_responses (
          id SERIAL PRIMARY KEY,
          mongo_id VARCHAR(50),
          form_name VARCHAR(100) NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );

        ALTER TABLE form_responses ADD COLUMN IF NOT EXISTS crm_delivery JSONB NOT NULL DEFAULT '{}'::jsonb;

        CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug);
        CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
        CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);
        CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
        CREATE INDEX IF NOT EXISTS idx_careers_slug ON careers(slug);
        CREATE INDEX IF NOT EXISTS idx_form_responses_name ON form_responses(form_name);
        CREATE INDEX IF NOT EXISTS idx_form_responses_delivery ON form_responses USING GIN (crm_delivery jsonb_path_ops);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_form_responses_mongo_id_unique ON form_responses(mongo_id) WHERE mongo_id IS NOT NULL;
      `);
    } catch (e: any) {
      schemaPromise = null;
      console.error('ensureDatabaseSchema error:', e.message);
      throw e;
    }
  })();
  return schemaPromise;
}

export async function dbQuery(text: string, params?: any[]) {
  await ensureDatabaseSchema();
  return pool.query(text, params);
}

/* =====================================================================
   FORMATTERS: Map Postgres snake_case to frontend camelCase & _id
===================================================================== */

export function formatProject(row: any) {
  if (!row) return null;
  return {
    _id: row.mongo_id || String(row.id),
    id: row.id,
    title: row.title || '',
    slug: row.slug || '',
    description: row.description || '',
    location: row.location || '',
    locationURL: row.location_url || '',
    metaTitle: row.meta_title || '',
    metaDescription: row.meta_description || '',
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    config: row.config || '',
    overviewHeadingLine1: row.overview_heading_line1 || '',
    overviewHeadingHighlight: row.overview_heading_highlight || '',
    overviewHeadingLine2: row.overview_heading_line2 || '',
    overviewParagraph1: row.overview_paragraph1 || '',
    overviewParagraph2: row.overview_paragraph2 || '',
    features: row.features || '',
    units: row.units || '',
    towers: row.towers || '',
    floors: row.floors || '',
    status: row.status || 'Ready To Move',
    rera: row.rera || '',
    walkthroughVideo: row.walkthrough_video || '',
    image: row.image || '',
    coverImage: row.cover_image || '',
    brochure: row.brochure || '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    buildingAmenities: Array.isArray(row.building_amenities) ? row.building_amenities : [],
    otherAmenities: row.other_amenities || { left: [], right: [] },
    locationHighlights: Array.isArray(row.location_highlights) ? row.location_highlights : [],
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    floorPlans: Array.isArray(row.floor_plans) ? row.floor_plans : [],
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function formatBlog(row: any) {
  if (!row) return null;
  return {
    _id: row.mongo_id || String(row.id),
    id: row.id,
    title: row.title || '',
    slug: row.slug || '',
    content: row.content || { blocks: [] },
    excerpt: row.excerpt || '',
    tldr: row.tldr || '',
    author: row.author || 'Reliant Housing',
    coverImage: row.cover_image || '',
    coverImageAlt: row.cover_image_alt || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    category: row.category || 'Real Estate',
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    status: row.status || 'published',
    metaTitle: row.meta_title || '',
    metaDescription: row.meta_description || '',
    featured: Boolean(row.featured),
    views: Number(row.views) || 0,
    readingTime: Number(row.reading_time) || 5,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function formatEvent(row: any) {
  if (!row) return null;
  return {
    _id: row.mongo_id || String(row.id),
    id: row.id,
    title: row.title || '',
    slug: row.slug || '',
    description: row.description || '',
    images: Array.isArray(row.images) ? row.images : [],
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function formatCareer(row: any) {
  if (!row) return null;
  return {
    _id: row.mongo_id || String(row.id),
    id: row.id,
    title: row.title || '',
    slug: row.slug || '',
    type: row.type || 'Full Time',
    salary: row.salary || '',
    experience: row.experience || '',
    location: row.location || 'Jaipur',
    description: row.description || '',
    sections: Array.isArray(row.sections) ? row.sections : [],
    isActive: Boolean(row.is_active),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export function formatFormResponse(row: any) {
  if (!row) return null;
  return {
    _id: row.mongo_id || String(row.id),
    id: row.id,
    formName: row.form_name || '',
    data: row.data || {},
    crmDelivery: (row.crm_delivery || {}) as CrmDelivery,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/* =====================================================================
   DATABASE QUERIES
===================================================================== */

/* PROJECTS */
export async function getAllProjects() {
  const result = await dbQuery(
    'SELECT * FROM projects ORDER BY created_at DESC'
  );
  return result.rows.map(formatProject);
}

export async function getProjectBySlug(slug: string) {
  const result = await dbQuery(
    'SELECT * FROM projects WHERE LOWER(slug) = LOWER($1)',
    [slug]
  );
  return formatProject(result.rows[0]);
}

export async function getProjectById(idOrMongoId: string) {
  const result = await dbQuery(
    'SELECT * FROM projects WHERE mongo_id = $1 OR id::text = $1',
    [idOrMongoId]
  );
  return formatProject(result.rows[0]);
}

export async function createProject(data: any) {
  const slug = data.slug || slugify(data.title, { lower: true, strict: true });
  const result = await dbQuery(
    `INSERT INTO projects (
      title, slug, description, location, location_url, meta_title, meta_description,
      keywords, config, overview_heading_line1, overview_heading_highlight,
      overview_heading_line2, overview_paragraph1, overview_paragraph2, features,
      units, towers, floors, status, rera, walkthrough_video, image, cover_image,
      brochure, amenities, building_amenities, other_amenities, location_highlights,
      gallery, floor_plans, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
      $21, $22, $23, $24, $25, $26, $27, $28, $29, $30,
      NOW(), NOW()
    ) RETURNING *`,
    [
      data.title || '',
      slug,
      data.description || '',
      data.location || '',
      data.locationURL || '',
      data.metaTitle || '',
      data.metaDescription || '',
      JSON.stringify(data.keywords || []),
      data.config || '',
      data.overviewHeadingLine1 || '',
      data.overviewHeadingHighlight || '',
      data.overviewHeadingLine2 || '',
      data.overviewParagraph1 || '',
      data.overviewParagraph2 || '',
      data.features || '',
      data.units || '',
      data.towers || '',
      data.floors || '',
      data.status || 'Ready To Move',
      data.rera || '',
      data.walkthroughVideo || '',
      data.image || '',
      data.coverImage || '',
      data.brochure || '',
      JSON.stringify(data.amenities || []),
      JSON.stringify(data.buildingAmenities || []),
      JSON.stringify(data.otherAmenities || { left: [], right: [] }),
      JSON.stringify(data.locationHighlights || []),
      JSON.stringify(data.gallery || []),
      JSON.stringify(data.floorPlans || []),
    ]
  );
  return formatProject(result.rows[0]);
}

export async function updateProject(idOrMongoId: string, data: any) {
  const existing = await getProjectById(idOrMongoId);
  if (!existing) return null;

  const slug = data.slug || existing.slug;
  const result = await dbQuery(
    `UPDATE projects SET
      title = COALESCE($1, title),
      slug = COALESCE($2, slug),
      description = COALESCE($3, description),
      location = COALESCE($4, location),
      location_url = COALESCE($5, location_url),
      meta_title = COALESCE($6, meta_title),
      meta_description = COALESCE($7, meta_description),
      keywords = COALESCE($8, keywords),
      config = COALESCE($9, config),
      overview_heading_line1 = COALESCE($10, overview_heading_line1),
      overview_heading_highlight = COALESCE($11, overview_heading_highlight),
      overview_heading_line2 = COALESCE($12, overview_heading_line2),
      overview_paragraph1 = COALESCE($13, overview_paragraph1),
      overview_paragraph2 = COALESCE($14, overview_paragraph2),
      features = COALESCE($15, features),
      units = COALESCE($16, units),
      towers = COALESCE($17, towers),
      floors = COALESCE($18, floors),
      status = COALESCE($19, status),
      rera = COALESCE($20, rera),
      walkthrough_video = COALESCE($21, walkthrough_video),
      image = COALESCE($22, image),
      cover_image = COALESCE($23, cover_image),
      brochure = COALESCE($24, brochure),
      amenities = COALESCE($25, amenities),
      building_amenities = COALESCE($26, building_amenities),
      other_amenities = COALESCE($27, other_amenities),
      location_highlights = COALESCE($28, location_highlights),
      gallery = COALESCE($29, gallery),
      floor_plans = COALESCE($30, floor_plans),
      updated_at = NOW()
    WHERE mongo_id = $31 OR id::text = $31
    RETURNING *`,
    [
      data.title,
      slug,
      data.description,
      data.location,
      data.locationURL,
      data.metaTitle,
      data.metaDescription,
      data.keywords ? JSON.stringify(data.keywords) : null,
      data.config,
      data.overviewHeadingLine1,
      data.overviewHeadingHighlight,
      data.overviewHeadingLine2,
      data.overviewParagraph1,
      data.overviewParagraph2,
      data.features,
      data.units,
      data.towers,
      data.floors,
      data.status,
      data.rera,
      data.walkthroughVideo,
      data.image,
      data.coverImage,
      data.brochure,
      data.amenities ? JSON.stringify(data.amenities) : null,
      data.buildingAmenities ? JSON.stringify(data.buildingAmenities) : null,
      data.otherAmenities ? JSON.stringify(data.otherAmenities) : null,
      data.locationHighlights ? JSON.stringify(data.locationHighlights) : null,
      data.gallery ? JSON.stringify(data.gallery) : null,
      data.floorPlans ? JSON.stringify(data.floorPlans) : null,
      idOrMongoId,
    ]
  );
  return formatProject(result.rows[0]);
}

export async function deleteProject(idOrMongoId: string) {
  const result = await dbQuery(
    'DELETE FROM projects WHERE mongo_id = $1 OR id::text = $1 RETURNING id',
    [idOrMongoId]
  );
  return result.rowCount ? result.rowCount > 0 : false;
}

/* BLOGS */
export async function getBlogs({
  page = 1,
  limit = 10,
  search = '',
  category = '',
  tag = '',
  status = '',
}: {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tag?: string;
  status?: string;
}) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Number(limit) || 10, 100);
  const offset = (safePage - 1) * safeLimit;

  const conditions: string[] = [];
  const params: any[] = [];
  let paramIdx = 1;

  if (status) {
    conditions.push(`status = $${paramIdx++}`);
    params.push(status);
  }

  if (search) {
    conditions.push(`(title ILIKE $${paramIdx} OR excerpt ILIKE $${paramIdx})`);
    params.push(`%${search}%`);
    paramIdx++;
  }

  if (category) {
    conditions.push(`category ILIKE $${paramIdx++}`);
    params.push(category);
  }

  if (tag) {
    conditions.push(`tags @> $${paramIdx++}::jsonb`);
    params.push(JSON.stringify([tag]));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countQuery = `SELECT count(*) FROM blogs ${whereClause}`;
  const countResult = await dbQuery(countQuery, params);
  const totalBlogs = parseInt(countResult.rows[0].count, 10);
  const totalPages = Math.ceil(totalBlogs / safeLimit);

  // In list view, omit heavy content or return basic fields
  const dataQuery = `
    SELECT id, mongo_id, title, slug, excerpt, tldr, author, cover_image,
           cover_image_alt, tags, category, faqs, status, meta_title,
           meta_description, featured, views, reading_time, created_at, updated_at
    FROM blogs
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
  `;
  const dataResult = await dbQuery(dataQuery, [...params, safeLimit, offset]);

  return {
    page: safePage,
    totalPages,
    totalBlogs,
    data: dataResult.rows.map(formatBlog),
  };
}

export async function getPublishedBlogLinks() {
  const result = await dbQuery(
    `SELECT title, slug, excerpt, category, created_at
     FROM blogs
     WHERE status = 'published'
     ORDER BY created_at DESC`
  );
  return result.rows.map((row) => ({
    title: row.title || '',
    slug: row.slug || '',
    excerpt: row.excerpt || '',
    category: row.category || '',
  }));
}

export async function getBlogBySlug(slug: string, incrementView = false) {
  if (incrementView) {
    await dbQuery(
      'UPDATE blogs SET views = views + 1 WHERE LOWER(slug) = LOWER($1)',
      [slug]
    );
  }
  const result = await dbQuery(
    'SELECT * FROM blogs WHERE LOWER(slug) = LOWER($1)',
    [slug]
  );
  return formatBlog(result.rows[0]);
}

export async function getBlogById(idOrMongoId: string) {
  const result = await dbQuery(
    'SELECT * FROM blogs WHERE mongo_id = $1 OR id::text = $1',
    [idOrMongoId]
  );
  return formatBlog(result.rows[0]);
}

export async function createBlog(data: any) {
  const slug = data.slug || slugify(data.title, { lower: true, strict: true });
  const result = await dbQuery(
    `INSERT INTO blogs (
      title, slug, content, excerpt, tldr, author, cover_image,
      cover_image_alt, tags, category, faqs, status, meta_title,
      meta_description, featured, views, reading_time, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15, $16, $17, NOW(), NOW()
    ) RETURNING *`,
    [
      data.title,
      slug,
      JSON.stringify(data.content || { blocks: [] }),
      data.excerpt || '',
      data.tldr || '',
      data.author || 'Reliant Housing',
      data.coverImage || '',
      data.coverImageAlt || '',
      JSON.stringify(data.tags || []),
      data.category || 'Real Estate',
      JSON.stringify(data.faqs || []),
      data.status || 'published',
      data.metaTitle || '',
      data.metaDescription || '',
      Boolean(data.featured),
      Number(data.views) || 0,
      Number(data.readingTime) || 5,
    ]
  );
  return formatBlog(result.rows[0]);
}

export async function updateBlog(idOrMongoId: string, data: any) {
  const existing = await getBlogById(idOrMongoId);
  if (!existing) return null;

  const slug = data.slug || existing.slug;
  const result = await dbQuery(
    `UPDATE blogs SET
      title = COALESCE($1, title),
      slug = COALESCE($2, slug),
      content = COALESCE($3, content),
      excerpt = COALESCE($4, excerpt),
      tldr = COALESCE($5, tldr),
      author = COALESCE($6, author),
      cover_image = COALESCE($7, cover_image),
      cover_image_alt = COALESCE($8, cover_image_alt),
      tags = COALESCE($9, tags),
      category = COALESCE($10, category),
      faqs = COALESCE($11, faqs),
      status = COALESCE($12, status),
      meta_title = COALESCE($13, meta_title),
      meta_description = COALESCE($14, meta_description),
      featured = COALESCE($15, featured),
      views = COALESCE($16, views),
      reading_time = COALESCE($17, reading_time),
      updated_at = NOW()
    WHERE mongo_id = $18 OR id::text = $18
    RETURNING *`,
    [
      data.title,
      slug,
      data.content ? JSON.stringify(data.content) : null,
      data.excerpt,
      data.tldr,
      data.author,
      data.coverImage,
      data.coverImageAlt,
      data.tags ? JSON.stringify(data.tags) : null,
      data.category,
      data.faqs ? JSON.stringify(data.faqs) : null,
      data.status,
      data.metaTitle,
      data.metaDescription,
      data.featured !== undefined ? Boolean(data.featured) : null,
      data.views !== undefined ? Number(data.views) : null,
      data.readingTime !== undefined ? Number(data.readingTime) : null,
      idOrMongoId,
    ]
  );
  return formatBlog(result.rows[0]);
}

export async function deleteBlog(idOrMongoId: string) {
  const result = await dbQuery(
    'DELETE FROM blogs WHERE mongo_id = $1 OR id::text = $1 RETURNING id',
    [idOrMongoId]
  );
  return result.rowCount ? result.rowCount > 0 : false;
}

/* EVENTS */
export async function getAllEvents() {
  const result = await dbQuery(
    'SELECT * FROM events ORDER BY created_at DESC'
  );
  return result.rows.map(formatEvent);
}

export async function getEventBySlug(slug: string) {
  const result = await dbQuery(
    'SELECT * FROM events WHERE LOWER(slug) = LOWER($1)',
    [slug]
  );
  return formatEvent(result.rows[0]);
}

export async function getEventById(idOrMongoId: string) {
  const result = await dbQuery(
    'SELECT * FROM events WHERE mongo_id = $1 OR id::text = $1',
    [idOrMongoId]
  );
  return formatEvent(result.rows[0]);
}

export async function createEvent(data: any) {
  const slug = data.slug || slugify(data.title, { lower: true, strict: true });
  const result = await dbQuery(
    `INSERT INTO events (title, slug, description, images, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     RETURNING *`,
    [
      data.title,
      slug,
      data.description || '',
      JSON.stringify(data.images || []),
    ]
  );
  return formatEvent(result.rows[0]);
}

export async function updateEvent(idOrMongoId: string, data: any) {
  const existing = await getEventById(idOrMongoId);
  if (!existing) return null;

  const result = await dbQuery(
    `UPDATE events SET
      title = COALESCE($1, title),
      slug = COALESCE($2, slug),
      description = COALESCE($3, description),
      images = COALESCE($4, images),
      updated_at = NOW()
    WHERE mongo_id = $5 OR id::text = $5
    RETURNING *`,
    [
      data.title,
      data.slug,
      data.description,
      data.images ? JSON.stringify(data.images) : null,
      idOrMongoId,
    ]
  );
  return formatEvent(result.rows[0]);
}

export async function deleteEvent(idOrMongoId: string) {
  const result = await dbQuery(
    'DELETE FROM events WHERE mongo_id = $1 OR id::text = $1 RETURNING id',
    [idOrMongoId]
  );
  return result.rowCount ? result.rowCount > 0 : false;
}

/* CAREERS */
export async function getAllCareers() {
  const result = await dbQuery(
    'SELECT * FROM careers WHERE is_active = true ORDER BY created_at DESC'
  );
  return result.rows.map(formatCareer);
}

export async function getAllCareersAdmin() {
  const result = await dbQuery(
    'SELECT * FROM careers ORDER BY created_at DESC'
  );
  return result.rows.map(formatCareer);
}

export async function getCareerBySlug(slug: string) {
  const result = await dbQuery(
    'SELECT * FROM careers WHERE LOWER(slug) = LOWER($1)',
    [slug]
  );
  return formatCareer(result.rows[0]);
}

export async function getCareerById(idOrMongoId: string) {
  const result = await dbQuery(
    'SELECT * FROM careers WHERE mongo_id = $1 OR id::text = $1',
    [idOrMongoId]
  );
  return formatCareer(result.rows[0]);
}

export async function createCareer(data: any) {
  const slug = data.slug || slugify(data.title, { lower: true, strict: true });
  const result = await dbQuery(
    `INSERT INTO careers (
      title, slug, type, salary, experience, location,
      description, sections, is_active, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
    RETURNING *`,
    [
      data.title,
      slug,
      data.type || 'Full Time',
      data.salary || '',
      data.experience || '',
      data.location || 'Jaipur',
      data.description || '',
      JSON.stringify(data.sections || []),
      data.isActive !== undefined ? Boolean(data.isActive) : true,
    ]
  );
  return formatCareer(result.rows[0]);
}

export async function updateCareer(idOrMongoId: string, data: any) {
  const result = await dbQuery(
    `UPDATE careers SET
      title = COALESCE($1, title),
      slug = COALESCE($2, slug),
      type = COALESCE($3, type),
      salary = COALESCE($4, salary),
      experience = COALESCE($5, experience),
      location = COALESCE($6, location),
      description = COALESCE($7, description),
      sections = COALESCE($8, sections),
      is_active = COALESCE($9, is_active),
      updated_at = NOW()
    WHERE mongo_id = $10 OR id::text = $10
    RETURNING *`,
    [
      data.title,
      data.slug,
      data.type,
      data.salary,
      data.experience,
      data.location,
      data.description,
      data.sections ? JSON.stringify(data.sections) : null,
      data.isActive !== undefined ? Boolean(data.isActive) : null,
      idOrMongoId,
    ]
  );
  return formatCareer(result.rows[0]);
}

export async function deleteCareer(idOrMongoId: string) {
  // Soft delete or hard delete: existing backend set isActive = false or deleted
  const result = await dbQuery(
    'UPDATE careers SET is_active = false, updated_at = NOW() WHERE mongo_id = $1 OR id::text = $1 RETURNING id',
    [idOrMongoId]
  );
  return result.rowCount ? result.rowCount > 0 : false;
}

/* FORM RESPONSES */
export async function createFormResponse(formName: string, data: any, crmDelivery: CrmDelivery = {}) {
  const result = await dbQuery(
    `INSERT INTO form_responses (form_name, data, crm_delivery, created_at)
     VALUES ($1, $2, $3::jsonb, NOW())
     RETURNING *`,
    [formName, JSON.stringify(data), JSON.stringify(crmDelivery)]
  );
  return formatFormResponse(result.rows[0]);
}

// Atomically claim one destination to prevent overlapping admin/initial sends.
export async function claimCrmDelivery(id: number, target: NotificationTarget, dispatchId: string, verifiedMissing: boolean) {
  const result = await dbQuery(
    `UPDATE form_responses SET crm_delivery = jsonb_set(
       crm_delivery, ARRAY[$2::text], jsonb_build_object(
         'status', 'sending', 'dispatchId', $3::text, 'updatedAt', NOW(),
         'attempts', COALESCE((crm_delivery->$2::text->>'attempts')::int, 0)
       ))
     WHERE id = $1 AND (
       crm_delivery->$2::text->>'status' = 'pending'
       OR ($4::boolean AND (
         crm_delivery->$2::text IS NULL
         OR crm_delivery->$2::text->>'status' IN ('failed', 'uncertain')
         OR (crm_delivery->$2::text->>'status' = 'sending'
             AND (crm_delivery->$2::text->>'updatedAt')::timestamptz < NOW() - INTERVAL '5 minutes')
       ))
     ) RETURNING *`,
    [id, target, dispatchId, verifiedMissing]
  );
  return formatFormResponse(result.rows[0]);
}

export async function finishCrmDelivery(id: number, target: NotificationTarget, dispatchId: string, state: CrmDeliveryState) {
  const result = await dbQuery(
    `UPDATE form_responses SET crm_delivery = jsonb_set(crm_delivery, ARRAY[$2::text], $4::jsonb)
     WHERE id = $1 AND crm_delivery->$2::text->>'dispatchId' = $3
     RETURNING id`,
    [id, target, dispatchId, JSON.stringify(state)]
  );
  if (!result.rowCount) throw new Error("CRM delivery claim no longer exists");
}

// Only new, queued deliveries are eligible; legacy and ambiguous sends are not replayed.
export async function getPendingNotificationIds(target: NotificationTarget, limit: number): Promise<number[]> {
  const result = await dbQuery(
    `SELECT id FROM form_responses
     WHERE crm_delivery @> $1::jsonb
     ORDER BY id ASC LIMIT $2`,
    [JSON.stringify({ [target]: { status: "pending" } }), limit]
  );
  return result.rows.map(row => Number(row.id));
}

export async function getFormResponseById(id: number) {
  const result = await dbQuery('SELECT * FROM form_responses WHERE id = $1', [id]);
  return formatFormResponse(result.rows[0]);
}

export async function getFormResponses(formName?: string) {
  if (formName) {
    const result = await dbQuery(
      'SELECT * FROM form_responses WHERE form_name ILIKE $1 ORDER BY created_at DESC',
      [formName]
    );
    return result.rows.map(formatFormResponse);
  }
  const result = await dbQuery(
    'SELECT * FROM form_responses ORDER BY created_at DESC LIMIT 5000'
  );
  return result.rows.map(formatFormResponse);
}

/* ADMIN AUTH */
export async function getAdminByAdminId(adminId: string) {
  const result = await dbQuery(
    'SELECT * FROM admins WHERE admin_id = $1',
    [adminId]
  );
  return result.rows[0] || null;
}

export async function updateAdminPassword(adminId: string, hashedPassword: string) {
  const result = await dbQuery(
    'UPDATE admins SET password = $1, updated_at = NOW() WHERE admin_id = $2 RETURNING id',
    [hashedPassword, adminId]
  );
  return result.rowCount ? result.rowCount > 0 : false;
}


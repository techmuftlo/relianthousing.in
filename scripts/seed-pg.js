import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const primaryConn =
  process.env.DATABASE_URL ||
  'postgresql://reliant:Zj94Lb8P52SkBs@187.127.170.229:5432/reliant_db';
const localFallback =
  'postgresql://postgres:postgres@localhost:5432/relianthousing';

async function getConnectedClient() {
  console.log('Connecting to PostgreSQL target:', primaryConn.replace(/:[^:@]+@/, ':****@'));
  let activePool = new Pool({
    connectionString: primaryConn,
    connectionTimeoutMillis: 5000,
  });

  try {
    const client = await activePool.connect();
    return { client, pool: activePool };
  } catch (err) {
    console.warn(`Primary connection failed (${err.code || err.message}). Falling back to local: ${localFallback}`);
    try { await activePool.end(); } catch (e) {}
    activePool = new Pool({
      connectionString: localFallback,
      connectionTimeoutMillis: 5000,
    });
    const client = await activePool.connect();
    console.log('Successfully connected to local PostgreSQL database.');
    return { client, pool: activePool };
  }
}

async function main() {
  const { client, pool } = await getConnectedClient();
  try {
    console.log('Connected to PostgreSQL. Creating tables if not exist...');

    await client.query(`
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

      CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug);
      CREATE INDEX IF NOT EXISTS idx_blogs_status ON blogs(status);
      CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);
      CREATE INDEX IF NOT EXISTS idx_events_slug ON events(slug);
      CREATE INDEX IF NOT EXISTS idx_careers_slug ON careers(slug);
      CREATE INDEX IF NOT EXISTS idx_form_responses_name ON form_responses(form_name);
    `);

    console.log('Tables verified. Starting data migration...');

    const backupDir = path.join(__dirname, '..', 'data-backup');

    // 1. Admin
    const adminPath = path.join(backupDir, 'admins.json');
    if (fs.existsSync(adminPath)) {
      const admins = JSON.parse(fs.readFileSync(adminPath, 'utf8'));
      for (const a of admins) {
        await client.query(`
          INSERT INTO admins (admin_id, password, created_at, updated_at)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (admin_id) DO UPDATE 
          SET password = EXCLUDED.password, updated_at = EXCLUDED.updated_at
        `, [
          a.adminId || a.admin_id,
          a.password,
          a.createdAt ? new Date(a.createdAt) : new Date(),
          a.updatedAt ? new Date(a.updatedAt) : new Date()
        ]);
      }
      console.log(`Seeded ${admins.length} admins.`);
    }

    // 2. Projects
    const projectsPath = path.join(backupDir, 'projects.json');
    if (fs.existsSync(projectsPath)) {
      const projects = JSON.parse(fs.readFileSync(projectsPath, 'utf8'));
      for (const p of projects) {
        await client.query(`
          INSERT INTO projects (
            mongo_id, title, slug, description, location, location_url,
            meta_title, meta_description, keywords, config,
            overview_heading_line1, overview_heading_highlight, overview_heading_line2,
            overview_paragraph1, overview_paragraph2, features, units, towers, floors,
            status, rera, walkthrough_video, image, cover_image, brochure,
            amenities, building_amenities, other_amenities, location_highlights,
            gallery, floor_plans, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16, $17, $18, $19,
            $20, $21, $22, $23, $24, $25,
            $26, $27, $28, $29, $30, $31, $32, $33
          ) ON CONFLICT (slug) DO UPDATE SET
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            location = EXCLUDED.location,
            location_url = EXCLUDED.location_url,
            meta_title = EXCLUDED.meta_title,
            meta_description = EXCLUDED.meta_description,
            keywords = EXCLUDED.keywords,
            config = EXCLUDED.config,
            overview_heading_line1 = EXCLUDED.overview_heading_line1,
            overview_heading_highlight = EXCLUDED.overview_heading_highlight,
            overview_heading_line2 = EXCLUDED.overview_heading_line2,
            overview_paragraph1 = EXCLUDED.overview_paragraph1,
            overview_paragraph2 = EXCLUDED.overview_paragraph2,
            features = EXCLUDED.features,
            units = EXCLUDED.units,
            towers = EXCLUDED.towers,
            floors = EXCLUDED.floors,
            status = EXCLUDED.status,
            rera = EXCLUDED.rera,
            walkthrough_video = EXCLUDED.walkthrough_video,
            image = EXCLUDED.image,
            cover_image = EXCLUDED.cover_image,
            brochure = EXCLUDED.brochure,
            amenities = EXCLUDED.amenities,
            building_amenities = EXCLUDED.building_amenities,
            other_amenities = EXCLUDED.other_amenities,
            location_highlights = EXCLUDED.location_highlights,
            gallery = EXCLUDED.gallery,
            floor_plans = EXCLUDED.floor_plans,
            updated_at = EXCLUDED.updated_at
        `, [
          p._id || null,
          p.title || '',
          p.slug || '',
          p.description || '',
          p.location || '',
          p.locationURL || '',
          p.metaTitle || null,
          p.metaDescription || null,
          JSON.stringify(p.keywords || []),
          p.config || '',
          p.overviewHeadingLine1 || '',
          p.overviewHeadingHighlight || '',
          p.overviewHeadingLine2 || '',
          p.overviewParagraph1 || '',
          p.overviewParagraph2 || '',
          p.features || '',
          p.units || '',
          p.towers || '',
          p.floors || '',
          p.status || 'Ready To Move',
          p.rera || '',
          p.walkthroughVideo || '',
          p.image || '',
          p.coverImage || '',
          p.brochure || '',
          JSON.stringify(p.amenities || []),
          JSON.stringify(p.buildingAmenities || []),
          JSON.stringify(p.otherAmenities || { left: [], right: [] }),
          JSON.stringify(p.locationHighlights || []),
          JSON.stringify(p.gallery || []),
          JSON.stringify(p.floorPlans || []),
          p.createdAt ? new Date(p.createdAt) : new Date(),
          p.updatedAt ? new Date(p.updatedAt) : new Date()
        ]);
      }
      console.log(`Seeded ${projects.length} projects.`);
    }

    // 3. Blogs (from blogs_detailed.json or blogs.json)
    const blogsPath = fs.existsSync(path.join(backupDir, 'blogs_detailed.json'))
      ? path.join(backupDir, 'blogs_detailed.json')
      : path.join(backupDir, 'blogs.json');
    if (fs.existsSync(blogsPath)) {
      const blogs = JSON.parse(fs.readFileSync(blogsPath, 'utf8'));
      for (const b of blogs) {
        if (!b.title || !b.slug) continue;
        const content = b.content || { time: Date.now(), blocks: [], version: '2.31.5' };
        await client.query(`
          INSERT INTO blogs (
            mongo_id, title, slug, content, excerpt, tldr, author,
            cover_image, cover_image_alt, tags, category, faqs,
            status, meta_title, meta_description, featured, views,
            reading_time, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
          ) ON CONFLICT (slug) DO UPDATE SET
            title = EXCLUDED.title,
            content = EXCLUDED.content,
            excerpt = EXCLUDED.excerpt,
            tldr = EXCLUDED.tldr,
            author = EXCLUDED.author,
            cover_image = EXCLUDED.cover_image,
            cover_image_alt = EXCLUDED.cover_image_alt,
            tags = EXCLUDED.tags,
            category = EXCLUDED.category,
            faqs = EXCLUDED.faqs,
            status = EXCLUDED.status,
            meta_title = EXCLUDED.meta_title,
            meta_description = EXCLUDED.meta_description,
            featured = EXCLUDED.featured,
            views = EXCLUDED.views,
            reading_time = EXCLUDED.reading_time,
            updated_at = EXCLUDED.updated_at
        `, [
          b._id || null,
          b.title,
          b.slug,
          JSON.stringify(content),
          b.excerpt || '',
          b.tldr || '',
          b.author || 'Reliant Housing',
          b.coverImage || '',
          b.coverImageAlt || '',
          JSON.stringify(b.tags || []),
          b.category || 'Real Estate',
          JSON.stringify(b.faqs || []),
          b.status || 'published',
          b.metaTitle || null,
          b.metaDescription || null,
          Boolean(b.featured),
          Number(b.views) || 0,
          Number(b.readingTime) || 5,
          b.createdAt ? new Date(b.createdAt) : new Date(),
          b.updatedAt ? new Date(b.updatedAt) : new Date()
        ]);
      }
      console.log(`Seeded ${blogs.length} blogs.`);
    }

    // 4. Events
    const eventsPath = path.join(backupDir, 'events.json');
    if (fs.existsSync(eventsPath)) {
      const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
      for (const e of events) {
        if (!e.title || !e.slug) continue;
        await client.query(`
          INSERT INTO events (
            mongo_id, title, slug, description, images, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (slug) DO UPDATE SET
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            images = EXCLUDED.images,
            updated_at = EXCLUDED.updated_at
        `, [
          e._id || null,
          e.title,
          e.slug,
          e.description || '',
          JSON.stringify(e.images || []),
          e.createdAt ? new Date(e.createdAt) : new Date(),
          e.updatedAt ? new Date(e.updatedAt) : new Date()
        ]);
      }
      console.log(`Seeded ${events.length} events.`);
    }

    // 5. Careers
    const careersPath = path.join(backupDir, 'careers.json');
    if (fs.existsSync(careersPath)) {
      const careers = JSON.parse(fs.readFileSync(careersPath, 'utf8'));
      for (const c of careers) {
        if (!c.title || !c.slug) continue;
        await client.query(`
          INSERT INTO careers (
            mongo_id, title, slug, type, salary, experience, location,
            description, sections, is_active, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT (slug) DO UPDATE SET
            title = EXCLUDED.title,
            type = EXCLUDED.type,
            salary = EXCLUDED.salary,
            experience = EXCLUDED.experience,
            location = EXCLUDED.location,
            description = EXCLUDED.description,
            sections = EXCLUDED.sections,
            is_active = EXCLUDED.is_active,
            updated_at = EXCLUDED.updated_at
        `, [
          c._id || null,
          c.title,
          c.slug,
          c.type || 'Full Time',
          c.salary || '',
          c.experience || '',
          c.location || 'Jaipur',
          c.description || '',
          JSON.stringify(c.sections || []),
          c.isActive !== undefined ? Boolean(c.isActive) : true,
          c.createdAt ? new Date(c.createdAt) : new Date(),
          c.updatedAt ? new Date(c.updatedAt) : new Date()
        ]);
      }
      console.log(`Seeded ${careers.length} careers.`);
    }

    // 6. Form Responses
    const formsPath = path.join(backupDir, 'forms.json');
    if (fs.existsSync(formsPath)) {
      const forms = JSON.parse(fs.readFileSync(formsPath, 'utf8'));
      // Clear or bulk insert
      await client.query('TRUNCATE TABLE form_responses RESTART IDENTITY');
      console.log(`Inserting ${forms.length} form responses...`);

      // Insert in chunks of 100
      const chunkSize = 100;
      for (let i = 0; i < forms.length; i += chunkSize) {
        const chunk = forms.slice(i, i + chunkSize);
        const values = [];
        const params = [];
        let pIndex = 1;
        for (const f of chunk) {
          values.push(`($${pIndex}, $${pIndex + 1}, $${pIndex + 2}, $${pIndex + 3})`);
          params.push(
            f._id || null,
            f.formName || 'General Enquiry',
            JSON.stringify(f.data || {}),
            f.createdAt ? new Date(f.createdAt) : new Date()
          );
          pIndex += 4;
        }
        await client.query(`
          INSERT INTO form_responses (mongo_id, form_name, data, created_at)
          VALUES ${values.join(', ')}
        `, params);
      }
      console.log(`Seeded ${forms.length} form responses.`);
    }

    console.log('--- PostgreSQL SEEDING COMPLETED SUCCESSFULLY ---');
  } catch (err) {
    console.error('Migration failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});


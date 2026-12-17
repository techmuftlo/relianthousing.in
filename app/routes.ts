import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("about", "routes/about.tsx"),
  route("contact", "routes/contact.tsx"),
  route("career", "routes/career.tsx"),
  route("career/:slug", "routes/career-detail.tsx"),
  route("form/:formID", "routes/form.tsx"),
  route("events", "routes/events.tsx"),
  route("projects", "routes/projects.tsx"),
  route("projects/:slug", "routes/project-detail.tsx"),
  route("blogs", "routes/blogs.tsx"),
  route("blogs/:slug", "routes/blog-dispatcher.tsx"),
  route("legal/privacy", "routes/legal-privacy.tsx"),
  route("legal/rera", "routes/legal-rera.tsx"),
  route("llms.txt", "routes/llms-txt.ts"),
  route("admin/login", "routes/admin-login.tsx"),
  route("admin/*", "routes/admin-catchall.tsx"),

  // API endpoints
  route("api/projects", "routes/api/projects.ts"),
  route("api/projects/:slug", "routes/api/project-slug.ts"),
  route("api/projects/admin/:id", "routes/api/project-admin.ts"),
  route("api/blogs", "routes/api/blogs.ts"),
  route("api/blogs/:slug", "routes/api/blog-slug.ts"),
  route("api/blogs/admin/:id", "routes/api/blog-admin.ts"),
  route("api/events", "routes/api/events.ts"),
  route("api/events/:slug", "routes/api/event-slug.ts"),
  route("api/events/admin/:id", "routes/api/event-admin.ts"),
  route("api/careers", "routes/api/careers.ts"),
  route("api/careers/:slug", "routes/api/career-slug.ts"),
  route("api/careers/admin/:id", "routes/api/career-admin.ts"),
  route("api/forms/submit", "routes/api/form-submit.ts"),
  route("api/forms", "routes/api/forms.ts"),
  route("api/forms/export", "routes/api/form-export.ts"),
  route("api/forms/:id/crm-retry", "routes/api/form-crm-retry.ts"),
  route("api/admin/login", "routes/api/admin-login.ts"),
  route("api/admin/change-password", "routes/api/admin-password.ts"),
  route("api/upload", "routes/api/upload.ts"),

  // Catch-all
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;

export const SITE_URL = "https://www.relianthousing.in";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/favicon.png`;

export function normalizeKeywords(keywords?: string | string[] | null): string {
  if (Array.isArray(keywords)) {
    return keywords
      .map((item) => String(item ?? "").trim())
      .filter(Boolean)
      .join(", ");
  }
  return String(keywords ?? "").trim();
}

export interface FaqItem {
  question?: string;
  answer?: string;
}

export function canonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalized}`;
}

export function canonicalLink(pathname: string) {
  return {
    tagName: "link" as const,
    rel: "canonical",
    href: canonicalUrl(pathname),
  };
}

export function absoluteImageUrl(image?: string | null): string {
  const trimmed = String(image ?? "").trim();
  if (!trimmed) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${SITE_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export function socialMeta(options: {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  robots?: string;
  keywords?: string | string[] | null;
}) {
  const {
    title,
    description,
    path,
    image,
    type = "website",
    robots = "index, follow",
    keywords,
  } = options;
  const url = canonicalUrl(path);
  const ogImage = absoluteImageUrl(image);
  const metaKeywords = normalizeKeywords(keywords);

  return [
    { title },
    { name: "description", content: description },
    ...(metaKeywords ? [{ name: "keywords", content: metaKeywords }] : []),
    { name: "robots", content: robots },
    { property: "og:site_name", content: "Reliant Housing" },
    { property: "og:type", content: type },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: ogImage },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
    canonicalLink(path),
  ];
}

export function buildFaqSchemaObject(faqs?: FaqItem[] | null) {
  if (!Array.isArray(faqs) || faqs.length === 0) return null;

  const valid = faqs
    .map((faq) => ({
      question: String(faq?.question ?? "").trim(),
      answer: String(faq?.answer ?? "").trim(),
    }))
    .filter((faq) => faq.question.length > 0 && faq.answer.length > 0);

  if (valid.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function faqSchemaMeta(faqs?: FaqItem[] | null) {
  const schema = buildFaqSchemaObject(faqs);
  return schema ? [{ "script:ld+json": schema }] : [];
}

export function organizationSchemaMeta() {
  return [
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "RealEstateAgent",
        name: "Reliant Housing",
        url: SITE_URL,
        logo: DEFAULT_OG_IMAGE,
        image: absoluteImageUrl("/images/bg.png"),
        description:
          "Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations.",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Jaipur",
          addressRegion: "RJ",
          addressCountry: "IN",
        },
      },
    },
  ];
}

export function blogPostingSchemaMeta(blog: {
  title?: string;
  metaTitle?: string;
  metaDescription?: string;
  excerpt?: string;
  coverImage?: string;
  tags?: string[] | null;
  author?: string;
  createdAt?: string;
  updatedAt?: string;
  slug?: string;
} | null | undefined, path: string) {
  if (!blog?.title) return [];
  const url = canonicalUrl(path);
  const keywords = normalizeKeywords(blog.tags);
  return [
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: blog.metaTitle || blog.title,
        description: blog.metaDescription || blog.excerpt || blog.title,
        image: absoluteImageUrl(blog.coverImage),
        ...(keywords ? { keywords } : {}),
        datePublished: blog.createdAt || undefined,
        dateModified: blog.updatedAt || blog.createdAt || undefined,
        author: {
          "@type": "Organization",
          name: blog.author || "Reliant Housing",
        },
        publisher: {
          "@type": "Organization",
          name: "Reliant Housing",
          logo: {
            "@type": "ImageObject",
            url: DEFAULT_OG_IMAGE,
          },
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": url,
        },
      },
    },
  ];
}

export function residenceSchemaMeta(project: {
  title?: string;
  description?: string;
  location?: string;
  coverImage?: string;
  image?: string;
} | null | undefined, path: string, override?: { metaTitle?: string; metaDescription?: string; coverImage?: string }) {
  if (!project?.title && !override?.metaTitle) return [];
  const url = canonicalUrl(path);
  return [
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "ApartmentComplex",
        name: project?.title || override?.metaTitle,
        description: override?.metaDescription || project?.description || "",
        url,
        image: absoluteImageUrl(override?.coverImage || project?.coverImage || project?.image),
        ...(project?.location
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: project.location,
                addressLocality: "Jaipur",
                addressRegion: "RJ",
                addressCountry: "IN",
              },
            }
          : {}),
      },
    },
  ];
}

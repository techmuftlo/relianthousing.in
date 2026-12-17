import type { CrmDelivery, CrmDeliveryState, NotificationTarget } from "../lib/crmDelivery";
// @ts-ignore
import axios, { AxiosError } from "axios";
import { getTrackingData } from "../lib/utm";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Blog {
  faqs: boolean;
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  tldr?: string;
  content: string;
  metaDescription: string;
  coverImage: string;
  coverImageAlt?: string;
  featured: boolean;
  category: string;
  metaTitle: string;
  tags: string[];
  readingTime: number;
  author: string;
  status: "draft" | "published";
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlogResponse {
  success: boolean;
  data: Blog;
}

export interface BlogsListResponse {
  success: boolean;
  page: number;
  totalPages: number;
  totalBlogs: number;
  data: Blog[];
}

export interface BlogQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tag?: string;
  status?: string;
}

/* =====================================
   EVENT TYPES
===================================== */

export interface Event {
  _id: string;
  title: string;
  slug: string;
  description: string;
  images: string[];
  createdAt: string;
  updatedAt: string;
}

export interface EventResponse {
  success: boolean;
  data: Event;
}

export interface EventsListResponse {
  success: boolean;
  data: Event[];
}

/* =====================================
   PROJECT TYPES
===================================== */

export interface Project {
  _id: string;
  title: string;
  slug: string;
  description: string;
  location: string;
  locationURL: string;
  config: string;

  overviewHeadingLine1: string;
  overviewHeadingHighlight: string;
  overviewHeadingLine2: string;
  overviewParagraph1: string;
  overviewParagraph2: string;

  features: string;
  units: string;
  towers: string;
  floors: string;

  status: "Under Construction" | "Ready To Move" | "Sold Out";
  rera: string;

  walkthroughVideo: string;
  image: string; // cover image
  coverImage: string;
  brochure: string; // PDF URL

  amenities: {
    title: string;
    description: string;
    image: string;
  }[];

  buildingAmenities: string[];

  otherAmenities: {
    left: string[];
    right: string[];
  };

  locationHighlights: {
    title: string;
    items: string[];
  }[];

  gallery: {
    category: string;
    images: string[];
  }[];

  floorPlans: {
    type: string;
    images: string[]; // ✅ FIXED: was `image: string` — model stores an array
  }[];

  createdAt: string;
  updatedAt: string;
}

export interface ProjectResponse {
  success: boolean;
  data: Project;
}

export interface ProjectsListResponse {
  success: boolean;
  data: Project[];
}

/* =====================================
   CAREER TYPES
===================================== */

export interface CareerSection {
  heading: string;
  content: string | string[];
}

export interface Career {
  _id: string;
  title: string;
  slug: string;
  type: string;
  salary: string;
  experience: string;
  location: string;
  description: string;
  sections: CareerSection[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CareerResponse {
  success: boolean;
  data: Career;
}

export interface CareersListResponse {
  success: boolean;
  count: number;
  data: Career[];
}

/* =====================================
   FORM TYPES
===================================== */

export interface FormSubmission {
  formName: string;
  data: Record<string, any>;
}

export interface FormSubmissionResponse {
  success: boolean;
  message: string;
  notifications?: {
    websiteCRM: "pending" | "skipped";
    googleCRM: "pending" | "skipped";
    email: "pending";
  };
}

/* =====================================
   AXIOS INSTANCE
===================================== */

const API = axios.create({
  baseURL: typeof window !== "undefined" ? (import.meta.env.VITE_API_BASE_URL || "/api") : "http://localhost:3000/api",
  withCredentials: true,
});

/* =====================================
   AUTH TOKEN INTERCEPTOR
===================================== */

API.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("adminToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("adminToken") ||
      sessionStorage.getItem("token");

    if (token) {
      const cleanToken = token.replace(/^"(.*)"$/, "$1").trim();
      config.headers.Authorization = `Bearer ${cleanToken}`;
    }
  }

  return config;
});

/* =====================================
   GLOBAL ERROR HANDLER
===================================== */

API.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    console.error("API Error:", error.response?.data || error.message);
    return Promise.reject(error);
  },
);

/* =====================================
   BLOG APIs
===================================== */

export const getBlogs = (params?: BlogQueryParams) => {
  return API.get<BlogsListResponse>("/blogs", { params });
};

export const getAllBlogs = async (params?: Omit<BlogQueryParams, "page" | "limit">) => {
  const pageSize = 50;
  const firstPage = await getBlogs({ ...params, page: 1, limit: pageSize });
  const pageCount = Math.max(
    firstPage.data.totalPages || 1,
    Math.ceil((firstPage.data.totalBlogs || firstPage.data.data.length) / pageSize),
    1
  );

  const blogs = [...firstPage.data.data];
  for (let firstPageInBatch = 2; firstPageInBatch <= pageCount; firstPageInBatch += 5) {
    const pages = Array.from(
      { length: Math.min(5, pageCount - firstPageInBatch + 1) },
      (_, index) => firstPageInBatch + index
    );
    const results = await Promise.all(
      pages.map((page) => getBlogs({ ...params, page, limit: pageSize }))
    );
    results.forEach((result) => blogs.push(...result.data.data));
  }

  return blogs;
};

export const getBlogBySlug = (slug: string) => {
  return API.get<BlogResponse>(`/blogs/${slug}`);
};

export const uploadImage = async (file: File) => {
  try {
    const formData = new FormData();
    formData.append("image", file);
    const res = await API.post<{ success: number; file?: { url: string }; message?: string }>(
      "/upload",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
    return res.data;
  } catch (err) {
    return { success: 0 };
  }
};

export const createBlog = (data: {
  title: string;
  slug?: string;
  content: string;
  author: string;
  excerpt?: string;
  tldr?: string;
  category?: string;
  tags?: string[];
  status?: string;
  metaTitle?: string;
  metaDescription?: string;
  featured?: boolean;
  coverImage?: File | string;
  coverImageAlt?: string;
}) => {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    if (key === "tags") {
      formData.append("tags", JSON.stringify(value));
    } else if (key === "faqs") {
      formData.append("faqs", JSON.stringify(value));
    } else if (key === "content") {
      formData.append("content", JSON.stringify(value));
    } else if (key === "coverImage") {
      formData.append("coverImage", value as File | string);
    } else {
      formData.append(key, String(value));
    }
  });

  return API.post<BlogResponse>("/blogs", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getBlogById = (id: string) => {
  return API.get<BlogResponse>(`/blogs/admin/${id}`);
};

export const updateBlog = (
  id: string,
  data: {
    title?: string;
    slug?: string;
    content?: string;
    author?: string;
    excerpt?: string;
    tldr?: string;
    category?: string;
    tags?: string[];
    status?: string;
    metaTitle?: string;
    metaDescription?: string;
    featured?: boolean;
    coverImage?: File | string;
    coverImageAlt?: string;
  },
) => {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    if (key === "tags") {
      formData.append("tags", JSON.stringify(value));
    } else if (key === "faqs") {
      formData.append("faqs", JSON.stringify(value));
    } else if (key === "content") {
      formData.append("content", JSON.stringify(value));
    } else if (key === "coverImage") {
      formData.append("coverImage", value as File | string);
    } else {
      formData.append(key, String(value));
    }
  });

  return API.put<BlogResponse>(`/blogs/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const deleteBlog = (id: string) => {
  return API.delete<{ success: boolean }>(`/blogs/${id}`);
};

/* =====================================
   EVENT APIs
===================================== */

export const createEvent = (data: {
  title: string;
  description: string;
  images: File[];
}) => {
  const formData = new FormData();
  formData.append("title", data.title);
  formData.append("description", data.description);
  data.images.forEach((img) => formData.append("images", img));

  return API.post<EventResponse>("/events", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getEvents = () => {
  return API.get<EventsListResponse>("/events");
};

export const deleteEvent = (id: string) => {
  return API.delete<{ success: boolean }>(`/events/${id}`);
};

export const getEventBySlug = (slug: string) => {
  return API.get<EventResponse>(`/events/${slug}`);
};

export const updateEvent = (
  id: string,
  data: {
    title?: string;
    description?: string;
    images?: File[];
    existingImages?: string[];
  },
) => {
  const formData = new FormData();

  if (data.title) formData.append("title", data.title);
  if (data.description) formData.append("description", data.description);
  if (data.existingImages) {
    formData.append("existingImages", JSON.stringify(data.existingImages));
  }
  if (data.images) {
    data.images.forEach((img) => formData.append("images", img));
  }

  return API.put(`/events/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const getEventById = (id: string) => {
  return API.get(`/events/admin/${id}`);
};

/* =====================================
   PROJECT APIs
===================================== */

export const getProjects = () => API.get<ProjectsListResponse>("/projects");

export const getProjectBySlug = (slug: string) =>
  API.get<ProjectResponse>(`/projects/${slug}`);

export const getProjectById = (id: string) =>
  API.get<ProjectResponse>(`/projects/admin/${id}`);

export const createProject = (data: FormData) =>
  API.post<ProjectResponse>("/projects", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateProject = (id: string, data: FormData) =>
  API.put<ProjectResponse>(`/projects/${id}`, data, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deleteProject = (id: string) =>
  API.delete<{ success: boolean }>(`/projects/${id}`);

export const submitForm = (payload: FormSubmission, file?: File, recaptchaToken?: string | null) => {
  const headers: Record<string, string> = {};
  if (recaptchaToken) {
    headers["x-recaptcha-token"] = recaptchaToken;
  }

  // Merge tracking data for non-blog forms
  const isBlogForm = /blog/i.test(payload.formName || "");
  const trackingData = isBlogForm ? {} : getTrackingData();

  const now = new Date();
  const enrichedData = {
    ...trackingData,
    ...payload.data,
    submittedAt: now.toISOString(),
    submissionDate: now.toLocaleDateString("en-IN"),
    submissionTime: now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }),
  };

  const finalPayload = {
    ...payload,
    data: enrichedData,
  };

  /*If file exists → use FormData */
  if (file) {
    const formData = new FormData();

    formData.append("formName", finalPayload.formName);
    formData.append("data", JSON.stringify(finalPayload.data));
    formData.append("resume", file);
    if (recaptchaToken) {
      formData.append("recaptchaToken", recaptchaToken);
    }

    return API.post<FormSubmissionResponse>("/forms/submit", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        ...headers,
      },
    });
  }

  /*If NO file → normal JSON */
  return API.post<FormSubmissionResponse>(
    "/forms/submit",
    recaptchaToken ? { ...finalPayload, recaptchaToken } : finalPayload,
    { headers }
  );
};

/* =====================================
   CAREER APIs
===================================== */

/* GET ALL */
export const getCareers = () => API.get<CareersListResponse>("/careers");

/* GET BY SLUG */
export const getCareerBySlug = (slug: string) =>
  API.get<CareerResponse>(`/careers/${slug}`);

/* GET BY ID (ADMIN) */
export const getCareerById = (id: string) =>
  API.get<CareerResponse>(`/careers/admin/${id}`);

/* CREATE */
export const createCareer = (data: {
  title: string;
  type: string;
  salary: string;
  experience: string;
  location: string;
  description: string;
  sections: CareerSection[];
}) => {
  return API.post<CareerResponse>("/careers", data);
};

/* UPDATE */
export const updateCareer = (
  id: string,
  data: Partial<{
    title: string;
    type: string;
    salary: string;
    experience: string;
    location: string;
    description: string;
    sections: CareerSection[];
    isActive: boolean;
  }>,
) => {
  return API.put<CareerResponse>(`/careers/${id}`, data);
};

/* DELETE (soft delete) */
export const deleteCareer = (id: string) =>
  API.delete<{ success: boolean }>(`/careers/${id}`);

/* =====================================
   FORM RESPONSE APIs
===================================== */

export interface FormResponse {
  _id: string;
  id: number;
  crmDelivery?: CrmDelivery;
  formName: string;
  data: Record<string, any>;
  createdAt: string;
}

export const getFormResponses = (formName?: string) => {
  return API.get<{ success: boolean; data: FormResponse[] }>("/forms", {
    params: { formName },
  });
};

export const retryCrmDelivery = (id: number, target: NotificationTarget) =>
  API.post<{ success: boolean; state: CrmDeliveryState }>(`/forms/${id}/crm-retry`, { target, verifiedMissing: true });

export const exportFormResponsesAPI = (formName?: string) => {
  return API.get("/forms/export", {
    params: { formName },
    responseType: "blob",
  });
};

export default API;

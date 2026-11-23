/**
 * Utility to capture, persist, and retrieve UTM and Google Ads parameters.
 */

const STORAGE_KEY = "rh_tracking_data";
const EXPIRATION_DAYS = 30;

export interface TrackingData {
  gclid?: string;
  glcid?: string;
  gad_source?: string;
  gbraid?: string;
  wbraid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  utm_id?: string;
  referrer?: string;
  landingPage?: string;
  landingURL?: string;
  landing_url?: string;
  timestamp?: string;
}

interface StoredTracking {
  data: TrackingData;
  expiresAt: number;
}

/**
 * Initializes tracking by inspecting the current URL and referrer.
 * If new tracking parameters are found, they are stored and persisted.
 */
export const initTracking = (): void => {
  if (typeof window === "undefined") return;

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const trackingParams: TrackingData = {};

    const gclid = urlParams.get("gclid") || urlParams.get("glcid");
    if (gclid) {
      trackingParams.gclid = gclid;
      trackingParams.glcid = gclid;
    }

    const gad_source = urlParams.get("gad_source");
    if (gad_source) trackingParams.gad_source = gad_source;

    const gbraid = urlParams.get("gbraid");
    if (gbraid) trackingParams.gbraid = gbraid;

    const wbraid = urlParams.get("wbraid");
    if (wbraid) trackingParams.wbraid = wbraid;

    const utm_source = urlParams.get("utm_source");
    if (utm_source) trackingParams.utm_source = utm_source;

    const utm_medium = urlParams.get("utm_medium");
    if (utm_medium) trackingParams.utm_medium = utm_medium;

    const utm_campaign = urlParams.get("utm_campaign");
    if (utm_campaign) trackingParams.utm_campaign = utm_campaign;

    const utm_term = urlParams.get("utm_term");
    if (utm_term) trackingParams.utm_term = utm_term;

    const utm_content = urlParams.get("utm_content");
    if (utm_content) trackingParams.utm_content = utm_content;

    const utm_id = urlParams.get("utm_id");
    if (utm_id) trackingParams.utm_id = utm_id;

    // Check if referrer is present
    const referrer = document.referrer || "";
    if (referrer) {
      trackingParams.referrer = referrer;
      if (!trackingParams.utm_source && /google\.[a-z]+/i.test(referrer)) {
        trackingParams.utm_source = "google_organic";
      }
    }

    const currentUrl = window.location.href;
    trackingParams.landingPage = currentUrl;
    trackingParams.landingURL = currentUrl;
    trackingParams.landing_url = currentUrl;
    trackingParams.timestamp = new Date().toISOString();

    const existing = getStoredTracking();
    const mergedData: TrackingData = {
      ...(existing || {}),
      ...trackingParams,
    };

    // If existing had an earlier landingPage, keep the initial landingPage, but update timestamp
    if (existing && existing.landingPage) {
      mergedData.landingPage = existing.landingPage;
      mergedData.landingURL = existing.landingURL || existing.landingPage;
      mergedData.landing_url = existing.landing_url || existing.landingPage;
    }

    const storageObj: StoredTracking = {
      data: mergedData,
      expiresAt: Date.now() + EXPIRATION_DAYS * 24 * 60 * 60 * 1000,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storageObj));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(storageObj));
    } catch (e) {
      console.warn("Could not save tracking data to storage:", e);
    }
  } catch (err) {
    console.error("Error in initTracking:", err);
  }
};

/**
 * Retrieves the currently stored tracking data from storage.
 */
const getStoredTracking = (): TrackingData | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw =
      sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: StoredTracking = JSON.parse(raw);
    if (parsed && parsed.expiresAt && Date.now() < parsed.expiresAt) {
      return parsed.data;
    }

    // Clean up expired data
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn("Could not read tracking data:", e);
  }
  return null;
};

/**
 * Returns tracking parameters ready to be sent with form data.
 */
export const getTrackingData = (): TrackingData => {
  const stored: TrackingData = getStoredTracking() || {};

  // Also check if current URL has fresh params directly
  if (typeof window !== "undefined") {
    const urlParams = new URLSearchParams(window.location.search);
    const gclid = urlParams.get("gclid") || urlParams.get("glcid");
    if (gclid) {
      stored.gclid = gclid;
      stored.glcid = gclid;
    }
    const gad_source = urlParams.get("gad_source");
    if (gad_source) stored.gad_source = gad_source;

    const gbraid = urlParams.get("gbraid");
    if (gbraid) stored.gbraid = gbraid;

    const wbraid = urlParams.get("wbraid");
    if (wbraid) stored.wbraid = wbraid;

    const utm_source = urlParams.get("utm_source");
    if (utm_source) stored.utm_source = utm_source;

    const utm_medium = urlParams.get("utm_medium");
    if (utm_medium) stored.utm_medium = utm_medium;

    const utm_campaign = urlParams.get("utm_campaign");
    if (utm_campaign) stored.utm_campaign = utm_campaign;

    const utm_term = urlParams.get("utm_term");
    if (utm_term) stored.utm_term = utm_term;

    const utm_content = urlParams.get("utm_content");
    if (utm_content) stored.utm_content = utm_content;

    const utm_id = urlParams.get("utm_id");
    if (utm_id) stored.utm_id = utm_id;

    if (!stored.landingPage) {
      stored.landingPage = window.location.href;
      stored.landingURL = window.location.href;
      stored.landing_url = window.location.href;
    }
    if (!stored.referrer && document.referrer) {
      stored.referrer = document.referrer;
    }
  }

  return stored;
};

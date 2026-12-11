import { useEffect, useState } from "react";

let scriptLoadPromise: Promise<boolean> | null = null;

function getRecaptchaSiteKey(): string {
  const buildKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";
  if (buildKey) return buildKey;
  if (typeof window !== "undefined") {
    return (window as any).__ENV__?.VITE_RECAPTCHA_SITE_KEY || "";
  }
  return "";
}

function loadRecaptchaScript(siteKey: string): Promise<boolean> {
  if (typeof window === "undefined" || !siteKey) {
    return Promise.resolve(false);
  }

  const grecaptchaObj = (window as any).grecaptcha;
  if (grecaptchaObj && (grecaptchaObj.execute || grecaptchaObj.enterprise?.execute)) {
    return Promise.resolve(true);
  }

  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const finishWhenReady = () => {
      const start = Date.now();
      const poll = () => {
        const g = (window as any).grecaptcha;
        if (g && (g.ready || g.enterprise?.ready)) {
          resolve(true);
          return;
        }
        if (Date.now() - start > 5000) {
          resolve(false);
          return;
        }
        setTimeout(poll, 50);
      };
      poll();
    };

    const existingScript = document.getElementById("recaptcha-key-script") as HTMLScriptElement | null;
    if (existingScript) {
      if ((window as any).grecaptcha) {
        finishWhenReady();
      } else {
        existingScript.addEventListener("load", finishWhenReady, { once: true });
        existingScript.addEventListener(
          "error",
          () => {
            scriptLoadPromise = null;
            resolve(false);
          },
          { once: true }
        );
        // Fallback poll in case load event already fired before listener attached
        finishWhenReady();
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "recaptcha-key-script";
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = finishWhenReady;
    script.onerror = () => {
      console.error("Failed to load reCAPTCHA script");
      scriptLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export const useRecaptcha = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const siteKey = getRecaptchaSiteKey();
    if (!siteKey) return;

    let cancelled = false;
    loadRecaptchaScript(siteKey).then((loaded) => {
      if (!cancelled && loaded) {
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const executeRecaptcha = async (action: string): Promise<string | null> => {
    const siteKey = getRecaptchaSiteKey();
    if (!siteKey) {
      console.warn("reCAPTCHA site key is not configured");
      return null;
    }

    const loaded = await loadRecaptchaScript(siteKey);
    if (!loaded) {
      console.warn("reCAPTCHA script failed to load before submission");
      return null;
    }

    return new Promise((resolve) => {
      const grecaptchaObj = (window as any).grecaptcha;
      const client = grecaptchaObj?.enterprise || grecaptchaObj;
      if (!client || typeof client.ready !== "function") {
        console.warn("reCAPTCHA client not available");
        resolve(null);
        return;
      }

      const timeoutId = setTimeout(() => {
        console.warn("reCAPTCHA execution timed out");
        resolve(null);
      }, 6000);

      client.ready(() => {
        client
          .execute(siteKey, { action })
          .then((token: string) => {
            clearTimeout(timeoutId);
            resolve(token);
          })
          .catch((err: any) => {
            clearTimeout(timeoutId);
            console.error("reCAPTCHA execution error:", err);
            resolve(null);
          });
      });
    });
  };

  return { ready, executeRecaptcha };
};

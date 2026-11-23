import { useEffect, useState } from "react";

export const useRecaptcha = () => {
  const [ready, setReady] = useState(false);
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

  useEffect(() => {
    if (!siteKey) {
      return;
    }

    // Check if script already exists
    const existingScript = document.getElementById("recaptcha-key-script");
    if (existingScript) {
      setReady(true);
      return;
    }

    const script = document.createElement("script");
    script.id = "recaptcha-key-script";
    script.src = `https://www.google.com/recaptcha/enterprise.js?render=${siteKey}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setReady(true);
    };
    script.onerror = () => {
      console.error("Failed to load reCAPTCHA script");
    };
    document.body.appendChild(script);
  }, [siteKey]);

  const executeRecaptcha = async (action: string): Promise<string | null> => {
    if (!siteKey) {
      return null;
    }

    return new Promise((resolve) => {
      const grecaptchaObj = (window as any).grecaptcha;
      if (!grecaptchaObj) {
        console.warn("reCAPTCHA script not loaded yet");
        resolve(null);
        return;
      }

      // Support reCAPTCHA Enterprise (grecaptcha.enterprise) with fallback to standard grecaptcha
      const client = grecaptchaObj.enterprise || grecaptchaObj;

      client.ready(() => {
        client
          .execute(siteKey, { action })
          .then((token: string) => {
            resolve(token);
          })
          .catch((err: any) => {
            console.error("reCAPTCHA execution error:", err);
            resolve(null);
          });
      });
    });
  };

  return { ready, executeRecaptcha };
};

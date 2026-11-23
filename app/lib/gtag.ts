/**
 * Safely triggers a GA4 event using gtag()
 */
export const gtag = (action: 'event', eventName: string, eventParams?: Record<string, any>) => {
  if (typeof window !== "undefined" && (window as any).gtag) {
    (window as any).gtag(action, eventName, eventParams);
  } else {
    console.warn("gtag is not initialized yet. Queued:", action, eventName, eventParams);
  }
};

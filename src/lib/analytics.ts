declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
const privateRoute = /^\/(admin|request-document|track-request)(\/|$)/i;

export function initializeAnalytics(): boolean {
  if (!measurementId || typeof window === 'undefined' || typeof document === 'undefined' || privateRoute.test(window.location.pathname)) {
    return false;
  }

  if (!window.dataLayer) {
    window.dataLayer = [];
  }

  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer.push(args);
    };
  }

  if (!document.querySelector(`script[src=\"https://www.googletagmanager.com/gtag/js?id=${measurementId}\"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });

  return true;
}

export function trackPageView(path: string) {
  const pathname = path.split(/[?#]/, 1)[0];
  if (privateRoute.test(pathname)) return;
  if (!measurementId || typeof window === 'undefined' || typeof document === 'undefined' || !window.gtag) {
    return;
  }

  window.gtag('event', 'page_view', {
    page_title: document.title,
    page_path: pathname,
    page_location: window.location.origin + pathname,
  });
}

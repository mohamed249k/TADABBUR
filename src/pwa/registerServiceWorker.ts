/**
 * Service Worker Registration Helper
 *
 * Handles PWA registration, update notifications, and offline state detection.
 */

export interface SWRegistrationCallbacks {
  onSuccess?: () => void;
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onError?: (error: Error) => void;
}

export function registerServiceWorker(callbacks: SWRegistrationCallbacks = {}): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  const register = async () => {
    try {
      // Relative ./sw.js resolves cleanly on both root domains and GitHub Pages subpaths
      const swUrl = `${import.meta.env.BASE_URL}sw.js`;
      const registration = await navigator.serviceWorker.register(swUrl);

      registration.onupdatefound = () => {
        const installingWorker = registration.installing;
        if (!installingWorker) return;

        installingWorker.onstatechange = () => {
          if (installingWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // New content is available
              if (callbacks.onUpdate) {
                callbacks.onUpdate(registration);
              }
            } else {
              // Content is cached for offline use
              if (callbacks.onSuccess) {
                callbacks.onSuccess();
              }
            }
          }
        };
      };
    } catch (err) {
      if (callbacks.onError) {
        callbacks.onError(err as Error);
      } else {
        console.warn('[ServiceWorker] Registration failed:', err);
      }
    }
  };

  // Register immediately if load has already fired (React useEffect runs after mount)
  if (document.readyState === 'complete') {
    void register();
  } else {
    window.addEventListener('load', () => {
      void register();
    }, { once: true });
  }
}

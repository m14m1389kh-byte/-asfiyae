// Register only after the initial page has loaded and the browser is idle.
if ('serviceWorker' in navigator && window.isSecureContext) {
  const registerServiceWorker = () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).catch(() => {
      // The site remains fully usable when service workers are unavailable.
    });
  };

  const scheduleRegistration = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(registerServiceWorker, { timeout: 5000 });
    } else {
      window.setTimeout(registerServiceWorker, 1800);
    }
  };

  if (document.readyState === 'complete') {
    scheduleRegistration();
  } else {
    window.addEventListener('load', scheduleRegistration, { once: true });
  }
}

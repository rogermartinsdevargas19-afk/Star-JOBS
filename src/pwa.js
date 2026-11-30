export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => {
      if (import.meta.env.DEV) console.warn('Não foi possível registrar o modo offline:', error);
    });
  });
}

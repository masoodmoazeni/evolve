import { Capacitor } from '@capacitor/core';

const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

// ثبت سرویس‌ورکر فقط در وب (نه اپ نیتیو) و روی https یا localhost؛ شکست آن اپ را خراب نمی‌کند
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || Capacitor.isNativePlatform()) return;
  if (location.protocol !== 'https:' && !isLocalhost) return;
  const register = () => navigator.serviceWorker.register('./sw.js').catch(() => {});
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

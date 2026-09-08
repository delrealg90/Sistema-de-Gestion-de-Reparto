/**
 * Service Worker Resiliente para Redes Inestables y Modo Offline
 * TControlPRO
 */

const CACHE_NAME = 'gestion-reparto-v5-resilient';
const RUNTIME_CACHE = 'gestion-reparto-runtime-v5';

// Activos estáticos indispensables para el arranque inmediato (App Shell)
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-192.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/apple-touch-icon-precomposed.png',
  '/favicon.png',
  '/favicon.ico',
  '/icon.jpg'
];

// Instalación: Precarga del App Shell crítico
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('Advertencia en precache de algunos recursos:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activación: Purga de cachés antiguas obsoletas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && name !== RUNTIME_CACHE)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Ayudante de timeout para redes lentas / inestables (ej. 2G / 3G rural)
function fetchWithTimeout(request, timeoutMs = 2800) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout de red superado (${timeoutMs}ms)`));
    }, timeoutMs);

    fetch(request)
      .then((response) => {
        clearTimeout(timer);
        resolve(response);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

self.addEventListener('fetch', (event) => {
  // Solo interceptar peticiones GET
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // EXCLUSIONES CRÍTICAS: No interceptar Firebase Firestore, Auth, ni APIs externas
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/node_modules') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.endsWith('.ts') ||
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('google-analytics.com')
  ) {
    return;
  }

  // 1. ESTRATEGIA PARA NAVEGACIÓN (HTML de la aplicación)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      // Intentar red primero con timeout rápido; si falla o tarda, cargar shell de index.html
      fetchWithTimeout(event.request, 2500)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          const fallback = await caches.match('/');
          return fallback || Response.error();
        })
    );
    return;
  }

  // 2. ESTRATEGIA STALE-WHILE-REVALIDATE CON TIMEOUT PARA SCRIPTS, ESTILOS, FUENTES E IMÁGENES
  const isStaticAsset =
    url.pathname.match(/\.(js|css|png|jpg|jpeg|svg|webp|woff2|woff|ttf|ico|json)$/i) ||
    url.pathname.startsWith('/assets/');

  if (isStaticAsset) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        // Ejecución en segundo plano para refrescar la caché
        const networkFetchPromise = fetchWithTimeout(event.request, 4000)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(event.request, clone));
            }
            return networkResponse;
          })
          .catch(() => null);

        // Si ya está en caché, responder de inmediato (velocidad instantánea)
        if (cachedResponse) {
          return cachedResponse;
        }

        // Si no está en caché, esperar a la red
        return networkFetchPromise.then((networkRes) => {
          return networkRes || caches.match('/index.html');
        });
      })
    );
    return;
  }

  // 3. ESTRATEGIA POR DEFECTO: Cache First con fallback a red
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(event.request, clone));
        }
        return res;
      });
    })
  );
});

// Soporte para actualización forzada bajo demanda
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});


/**
 * Service Worker for Advanced Caching
 *
 * Implements caching strategies for better performance:
 * - Cache First for static assets
 * - Network First for dynamic content
 * - Stale While Revalidate for API calls
 */

const CACHE_NAME = 'pretafit-v1';
const STATIC_CACHE_NAME = 'pretafit-static-v1';
const DYNAMIC_CACHE_NAME = 'pretafit-dynamic-v1';

// Static assets to cache
const STATIC_ASSETS = [
  '/',
  '/crossfit/',
  '/wodwarriors/',
  '/theme.css',
  '/robots.txt',
];

/**
 * Install event - cache static assets
 */
self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE_NAME).then(cache => {
        return cache.addAll(STATIC_ASSETS);
      }),
      // Skip waiting to activate immediately
      self.skipWaiting(),
    ])
  );
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(cacheName => {
              return !cacheName.startsWith(CACHE_NAME.split('-')[0]);
            })
            .map(cacheName => caches.delete(cacheName))
        );
      }),
      // Claim all clients
      self.clients.claim(),
    ])
  );
});

/**
 * Fetch event - implement caching strategies
 */
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-HTTP requests
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Skip requests to other domains
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(handleRequest(request));
});

/**
 * Handle requests with appropriate caching strategy
 */
async function handleRequest(request) {
  const url = new URL(request.url);
  const requestURL = url.pathname;

  // Determine caching strategy based on request type
  if (isStaticAsset(requestURL)) {
    return cacheFirst(request);
  } else if (isHTMLPage(requestURL)) {
    return networkFirst(request);
  } else {
    return staleWhileRevalidate(request);
  }
}

/**
 * Check if request is for a static asset
 */
function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/astro/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/optimized/') ||
    pathname.startsWith('/images/') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.webp') ||
    pathname.endsWith('.avif') ||
    pathname.endsWith('.png') ||
    pathname.endsWith('.jpg') ||
    pathname.endsWith('.jpeg') ||
    pathname.endsWith('.woff2') ||
    pathname.endsWith('.woff')
  );
}

/**
 * Check if request is for an HTML page
 */
function isHTMLPage(pathname) {
  return (
    pathname === '/' ||
    pathname.endsWith('/') ||
    pathname.endsWith('.html') ||
    !pathname.includes('.')
  );
}

/**
 * Cache First strategy - good for static assets
 */
async function cacheFirst(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.status === 200) {
      const cache = await caches.open(STATIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Cache First strategy failed:', error);
    return new Response('Offline', { status: 503 });
  }
}

/**
 * Network First strategy - good for HTML pages
 */
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.status === 200) {
      const cache = await caches.open(DYNAMIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    // Fall back to cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // eslint-disable-next-line no-console
    console.error('Network First strategy failed:', error);
    return new Response('Offline', { status: 503 });
  }
}

/**
 * Stale While Revalidate strategy - good for API data
 */
async function staleWhileRevalidate(request) {
  try {
    const cache = await caches.open(DYNAMIC_CACHE_NAME);
    const cachedResponse = await cache.match(request);

    // Fetch fresh data in background
    const fetchPromise = fetch(request).then(networkResponse => {
      if (networkResponse && networkResponse.status === 200) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    });

    // Return cached response immediately if available
    if (cachedResponse) {
      return cachedResponse;
    }

    // Otherwise wait for network
    return await fetchPromise;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Stale While Revalidate strategy failed:', error);
    return new Response('Offline', { status: 503 });
  }
}

/**
 * Background sync for offline actions
 */
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  // Handle any queued offline actions
  // console.log removed for production
}

/**
 * Push notification handler
 */
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/optimized/logo-pretafit.webp',
      badge: '/optimized/logo-pretafit.webp',
      vibrate: [100, 50, 100],
      data: data.data,
    };

    event.waitUntil(self.registration.showNotification(data.title, options));
  }
});

/**
 * Notification click handler
 */
self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(clients.openWindow(event.notification.data?.url || '/'));
});

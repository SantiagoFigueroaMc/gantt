const CACHE_NAME = 'gantt-app-v2';
const ASSETS = [
  '/',
  'index.html',
  'gantt_2.css',
  'gantt_2.js',
  'table.css',
  'manifest.json',
  'load_sw.js',
  'components/file-upload-dialog.js',
  'components/toggle-input.js',
  'frappe-gantt/frappe-gantt.css',
  'frappe-gantt/frappe-gantt.umd.js',
];

// Instalación: Cachear archivos
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Abriendo caché y agregando assets');
      // Usamos .map para agregar uno por uno y evitar que falle todo el grupo
      return Promise.all(
        ASSETS.map(url => {
          return cache.add(url).catch(err => {
            console.error('No se pudo cachear:', url, err);
          });
        })
      );
    })
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request)
      .then((networkResponse) => {
        // Opcional: Si la petición a la red es exitosa, actualiza la caché
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, networkResponse.clone());
          return networkResponse;
        });
      })
      .catch(() => {
        // Si hay un fallo de red o estamos offline, busca en la caché
        return caches.match(e.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Puedes lanzar un error o retornar una página de respaldo si tampoco hay caché
          throw new Error('Sin conexión ni recurso en caché');
        });
      })
  );
});

const cacheName = 'gold-store-v1';
const assets = [
  './',
  './index.html',
  './login.html',
  './admin.html',
  './cart.html',
  './style.css',
  './database.json' // إضافة ملف البيانات للذاكرة إذا أردت تصفح البيانات أوفلاين
];

// 1. التثبيت: حفظ الملفات الأساسية في ذاكرة المتصفح
self.addEventListener('install', e => {
  self.skipWaiting(); // تجبر الـ SW الجديد على العمل فوراً
  e.waitUntil(
    caches.open(cacheName).then(cache => {
      console.log('✅ تم حفظ ملفات الواجهة في الذاكرة');
      return cache.addAll(assets);
    })
  );
});

// 2. التفعيل: تنظيف الكاش القديم
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== cacheName) {
            return caches.delete(key);
          }
        })
      );
    })
  );
});

// 3. جلب البيانات: استراتيجية "الشبكة أولاً" للبيانات و "الكاش أولاً" للتصميم
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // إذا كان الطلب للسيرفر (API)
  if (url.port === '3000' || url.pathname.includes('/api/')) {
    e.respondWith(
      fetch(e.request).catch(() => {
        // إذا فشل الاتصال بالسيرفر (أوفلاين)، حاول البحث في الكاش
        return caches.match(e.request);
      })
    );
  } else {
    // للملفات العادية (HTML, CSS)
    e.respondWith(
      caches.match(e.request).then(res => {
        return res || fetch(e.request);
      })
    );
  }
});
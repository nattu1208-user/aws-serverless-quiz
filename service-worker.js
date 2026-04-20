/*
 * service-worker.js
 * 目的: AWS サーバーレス クイズ PWA 用 Service Worker。
 *       オフライン時にキャッシュからアセットを返すことで
 *       インターネット接続なしでもアプリを利用可能にする。
 * 作成者: Sekimoto Naoto
 * 作成日: 2026-04-19
 */

'use strict';

const CACHE_NAME = 'aws-serverless-quiz-v2';

// キャッシュ対象ファイル一覧
const CACHE_URLS = [
  '/aws-serverless-quiz/',
  '/aws-serverless-quiz/index.html',
  '/aws-serverless-quiz/questions.js',
  '/aws-serverless-quiz/v2.html',
  '/aws-serverless-quiz/questions-v2.js',
  '/aws-serverless-quiz/manifest.json'
];

// ==============================
// インストール: キャッシュを事前取得
// ==============================
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CACHE_URLS).catch((err) => {
        // questions.js が存在しない場合など個別のエラーは無視してインストールを続行
        console.warn('[SW] cache.addAll 一部失敗:', err);
      });
    })
  );
  self.skipWaiting();
});

// ==============================
// アクティベート: 古いキャッシュを削除
// ==============================
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// ==============================
// フェッチ: キャッシュ優先、フォールバックはネットワーク
// ==============================
self.addEventListener('fetch', (event) => {
  // GET リクエスト以外は素通り
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        return cached;
      }
      // キャッシュになければネットワーク取得し、成功したらキャッシュに追加
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        const cloned = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, cloned);
        });
        return response;
      }).catch(() => {
        // ネットワークもキャッシュも失敗した場合はキャッシュの index.html を返す
        return caches.match('/aws-serverless-quiz/index.html');
      });
    })
  );
});

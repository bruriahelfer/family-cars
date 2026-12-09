// הדבק כאן את firebaseConfig מ-Firebase (Project settings > General > Your apps > Web app)
self.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCKek0Byt3zaAywoylnGVpkdRvA0NpULGo",
  authDomain: "family-fleet-c6ba6.firebaseapp.com",
  projectId: "family-fleet-c6ba6",
  storageBucket: "family-fleet-c6ba6.firebasestorage.app",
  messagingSenderId: "260123190762",
  appId: "1:260123190762:web:df5156f602c0e9d5133e93"
};
// Project settings > Cloud Messaging > Web Push certificates > Key pair (כפתור ההעתקה)
self.VAPID_KEY = "BGkT3-10I6zhlDn51bGFXv-CeY72_AtavoiJTAWC-KUjQ0jBEVCq6j4INkfw1CQF34tj4LH-PiwLZcLzAAHlmOU";
// כתובת ה-Worker ב-Cloudflare ששולח את ההתראות (ראה NOTIFICATIONS.md), למשל https://fleet-push.NAME.workers.dev
self.PUSH_URL = "https://fleet-push.bruriahelfer.workers.dev";

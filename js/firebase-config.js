/**
 * firebase-config.js
 * Firebase Initialization & Data Access Layer (Firestore + Realtime DB + LocalStorage Sync)
 * Pondok Pesantren Bairuha
 */

// Firebase Configuration (Real Project Credentials)
const firebaseConfig = {
  apiKey: "AIzaSyBrNXGh1PbWWqgKDBDorh525uecKaGZD21FGSoCeR",
  authDomain: "bairuha-d9490.firebaseapp.com",
  databaseURL: "https://bairuha-d9490-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "bairuha-d9490",
  storageBucket: "bairuha-d9490.firebasestorage.app",
  messagingSenderId: "858055897893",
  appId: "1:858055897893:web:9bb49b11350546e6b520cc",
  measurementId: "G-K4F0WV6H1R"
};

let db = null;   // Firestore instance
let rtdb = null; // Realtime Database instance
let isFirebaseInitialized = false;

// Custom Master Key Storage Key
const MASTER_KEY_STORAGE_ID = 'bairuha_master_key_v1';
const DEFAULT_MASTER_KEY = 'BAIRUHA2026';

// Inisialisasi Master Key default jika belum ada
if (!localStorage.getItem(MASTER_KEY_STORAGE_ID)) {
  localStorage.setItem(MASTER_KEY_STORAGE_ID, DEFAULT_MASTER_KEY);
}

// Map Langganan Re-render UI Instan
const sectionSubscribers = {
  fasilitas: [],
  program: [],
  mengenal: [],
  galeri: []
};

// Inisialisasi Firebase jika SDK dimuat
function initFirebaseApp() {
  if (typeof firebase !== 'undefined' && firebase.initializeApp) {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      
      // Inisialisasi Firestore & Realtime DB
      if (firebase.firestore) db = firebase.firestore();
      if (firebase.database) rtdb = firebase.database();

      isFirebaseInitialized = true;
      console.log('✅ Firebase SDK (Firestore & Realtime DB) berhasil diinisialisasi');
    } catch (err) {
      console.warn('⚠️ Gagal menginisialisasi Firebase SDK:', err);
      isFirebaseInitialized = false;
    }
  } else {
    console.info('ℹ️ Firebase SDK belum terdeteksi, berjalan dalam mode LocalStorage Engine.');
  }
}

// Data awal kosong
const INITIAL_DATASETS = {
  fasilitas: [],
  program: [],
  mengenal: [],
  galeri: []
};

// Bersihkan cache demo lama dari LocalStorage jika ada item demo otomatis
(function cleanLegacyDemoCache() {
  ['fasilitas', 'program', 'mengenal', 'galeri'].forEach(key => {
    const sKey = `bairuha_section_${key}`;
    const stored = localStorage.getItem(sKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.some(i => i.id && (i.id.startsWith('fas-') || i.id.startsWith('prog-') || i.id.startsWith('meng-') || i.id.startsWith('gal-')))) {
          localStorage.removeItem(sKey);
        }
      } catch(e) {}
    }
  });
})();

// Trigger Re-render pada Semua Komponen yang Berlangganan
function notifySectionSubscribers(sectionKey, items) {
  const list = sectionSubscribers[sectionKey] || [];
  list.forEach(fn => {
    try { fn(items); } catch(err) { console.error('Subscriber notify error:', err); }
  });
}

// API Helper untuk Mendapatkan Data Seksi & Berlangganan (Realtime Sync)
function subscribeSectionData(sectionKey, callback) {
  if (!sectionSubscribers[sectionKey]) sectionSubscribers[sectionKey] = [];
  if (!sectionSubscribers[sectionKey].includes(callback)) {
    sectionSubscribers[sectionKey].push(callback);
  }

  // 1. Tampilkan data dari LocalStorage terlebih dahulu secara instant
  const localData = JSON.parse(localStorage.getItem(`bairuha_section_${sectionKey}`)) || [];
  callback(localData);

  // 2. Realtime Listener dari Realtime Database (RTDB) jika tersedia
  if (isFirebaseInitialized && rtdb) {
    try {
      rtdb.ref(sectionKey).on('value', snapshot => {
        const val = snapshot.val();
        if (val) {
          const items = Object.keys(val).map(k => ({ id: k, ...val[k] }));
          localStorage.setItem(`bairuha_section_${sectionKey}`, JSON.stringify(items));
          notifySectionSubscribers(sectionKey, items);
        } else if (snapshot.exists() && snapshot.numChildren() === 0) {
          localStorage.setItem(`bairuha_section_${sectionKey}`, JSON.stringify([]));
          notifySectionSubscribers(sectionKey, []);
        }
      }, err => {
        console.warn(`RTDB Realtime Listen error [${sectionKey}]:`, err);
      });
    } catch(e) {
      console.warn(`RTDB ref error [${sectionKey}]:`, e);
    }
  }

  // 3. Realtime Listener dari Firestore jika tersedia
  if (isFirebaseInitialized && db) {
    try {
      db.collection(sectionKey).onSnapshot(snapshot => {
        const items = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() });
        });
        localStorage.setItem(`bairuha_section_${sectionKey}`, JSON.stringify(items));
        notifySectionSubscribers(sectionKey, items);
      }, err => {
        console.warn(`Firestore Realtime Listen error [${sectionKey}]:`, err);
      });
    } catch(e) {
      console.warn(`Firestore collection error [${sectionKey}]:`, e);
    }
  }
}

// API Helper Simpan/Update Item ke Firebase & LocalStorage
async function saveSectionItem(sectionKey, itemData) {
  itemData.updatedAt = new Date().toISOString();
  let firebaseSuccess = false;
  let firebaseErrorMsg = '';

  if (!itemData.id) {
    itemData.id = `${sectionKey}-${Date.now()}`;
  }

  // A. Coba simpan ke Firebase Realtime Database
  if (isFirebaseInitialized && rtdb) {
    try {
      await rtdb.ref(`${sectionKey}/${itemData.id}`).set(itemData);
      firebaseSuccess = true;
      console.log(`✅ [${sectionKey}] Saved to Firebase Realtime DB`);
    } catch (err) {
      console.warn(`⚠️ Realtime DB save error:`, err);
      firebaseErrorMsg = err.message || String(err);
    }
  }

  // B. Coba simpan ke Firebase Firestore
  if (isFirebaseInitialized && db) {
    try {
      await db.collection(sectionKey).doc(itemData.id).set(itemData, { merge: true });
      firebaseSuccess = true;
      console.log(`✅ [${sectionKey}] Saved to Firebase Firestore`);
    } catch (err) {
      console.warn(`⚠️ Firestore save error:`, err);
      if (!firebaseErrorMsg) firebaseErrorMsg = err.message || String(err);
    }
  }

  // C. Simpan ke LocalStorage agar selalu tampil instan di website
  const localKey = `bairuha_section_${sectionKey}`;
  let currentItems = JSON.parse(localStorage.getItem(localKey)) || [];

  const existingIdx = currentItems.findIndex(i => i.id === itemData.id);
  if (existingIdx >= 0) {
    currentItems[existingIdx] = { ...currentItems[existingIdx], ...itemData };
  } else {
    currentItems.unshift(itemData);
  }

  localStorage.setItem(localKey, JSON.stringify(currentItems));

  // D. Trigger Re-render UI secara langsung
  notifySectionSubscribers(sectionKey, currentItems);

  return { firebaseSuccess, firebaseErrorMsg, itemData, currentItems };
}

// API Helper Hapus Item dari Firebase & LocalStorage
async function deleteSectionItem(sectionKey, itemId) {
  if (isFirebaseInitialized && rtdb) {
    try {
      await rtdb.ref(`${sectionKey}/${itemId}`).remove();
    } catch (e) {
      console.error('RTDB delete error:', e);
    }
  }

  if (isFirebaseInitialized && db) {
    try {
      await db.collection(sectionKey).doc(itemId).delete();
    } catch (e) {
      console.error('Firestore delete error:', e);
    }
  }

  const localKey = `bairuha_section_${sectionKey}`;
  let currentItems = JSON.parse(localStorage.getItem(localKey)) || [];
  currentItems = currentItems.filter(i => i.id !== itemId);
  localStorage.setItem(localKey, JSON.stringify(currentItems));

  notifySectionSubscribers(sectionKey, currentItems);
}

// API Verification Master Key
function verifyMasterKey(inputKey) {
  const currentMasterKey = localStorage.getItem(MASTER_KEY_STORAGE_ID) || DEFAULT_MASTER_KEY;
  return inputKey.trim() === currentMasterKey.trim();
}

// API Change Master Key
function updateMasterKey(newKey) {
  localStorage.setItem(MASTER_KEY_STORAGE_ID, newKey.trim());
}

// Inisialisasi saat script dimuat
initFirebaseApp();

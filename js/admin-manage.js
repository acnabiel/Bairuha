/**
 * admin-manage.js
 * Master Key Admin Authentication, Hidden Trigger, & Dynamic CRUD Engine for 4 Sections
 * Pondok Pesantren Bairuha
 */

let isAdminMode = false;
let editingItemContext = null; // { sectionKey, itemData }

document.addEventListener('DOMContentLoaded', () => {
  initAdminState();
  initSectionRenderers();
  bindHiddenAdminTriggers();
  bindAdminModalEvents();
});

// 1. Cek & Simpan Sesi Admin State
function initAdminState() {
  const sessionToken = sessionStorage.getItem('bairuha_admin_session');
  if (sessionToken === 'active') {
    isAdminMode = true;
  }
  updateAdminUIState();
}

function updateAdminUIState() {
  const floatingBadge = document.getElementById('adminFloatingBadge');
  if (floatingBadge) {
    if (isAdminMode) {
      floatingBadge.classList.remove('hidden');
    } else {
      floatingBadge.classList.add('hidden');
    }
  }

  // Tampilkan/sembunyikan tombol Tambah di setiap seksi
  document.querySelectorAll('.admin-add-btn').forEach(btn => {
    if (isAdminMode) {
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  });

  // Tampilkan/sembunyikan tombol aksi pada kartu
  document.querySelectorAll('.admin-card-actions').forEach(el => {
    if (isAdminMode) {
      el.classList.remove('hidden');
      el.classList.add('flex');
    } else {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  });
}

// 2. Hidden Button Trigger Events
function bindHiddenAdminTriggers() {
  // Trigger A: Direct Secret Key Button in Footer
  const hiddenAdminBtn = document.getElementById('hiddenAdminTriggerBtn');
  if (hiddenAdminBtn) {
    hiddenAdminBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openMasterKeyAuthModal();
    });
  }

  // Trigger B: Triple Click pada Brand / Copyright Footer
  const secretClickArea = document.getElementById('secretClickArea');
  let clickCount = 0;
  let clickTimer = null;

  if (secretClickArea) {
    secretClickArea.addEventListener('click', () => {
      clickCount++;
      clearTimeout(clickTimer);
      if (clickCount >= 3) {
        clickCount = 0;
        openMasterKeyAuthModal();
      } else {
        clickTimer = setTimeout(() => { clickCount = 0; }, 1200);
      }
    });
  }

  // Tombol Logout Admin pada Floating Badge
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  if (adminLogoutBtn) {
    adminLogoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem('bairuha_admin_session');
      isAdminMode = false;
      updateAdminUIState();
      showToastNotification('🔑 Sesi Admin telah keluar.', 'info');
    });
  }
}

// 3. Auth Modal (Master Key Verification)
function openMasterKeyAuthModal() {
  if (isAdminMode) {
    showToastNotification('🔑 Anda sudah dalam Mode Admin Aktif.', 'info');
    return;
  }
  const modal = document.getElementById('masterKeyAuthModal');
  const input = document.getElementById('masterKeyInput');
  const errorMsg = document.getElementById('masterKeyErrorMsg');

  if (modal && input) {
    input.value = '';
    if (errorMsg) errorMsg.classList.add('hidden');
    modal.classList.remove('opacity-0', 'pointer-events-none');
    setTimeout(() => input.focus(), 150);
  }
}

function closeMasterKeyAuthModal() {
  const modal = document.getElementById('masterKeyAuthModal');
  if (modal) {
    modal.classList.add('opacity-0', 'pointer-events-none');
  }
}

// Helper Compress File Gambar (Client-Side Resizer agar ringan & kompatibel di Firebase)
function compressImage(file, maxWidth = 900, maxHeight = 700, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function bindAdminModalEvents() {
  // Form Submit Master Key
  const authForm = document.getElementById('masterKeyAuthForm');
  if (authForm) {
    authForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const inputKey = document.getElementById('masterKeyInput').value;
      const errorMsg = document.getElementById('masterKeyErrorMsg');

      if (verifyMasterKey(inputKey)) {
        isAdminMode = true;
        sessionStorage.setItem('bairuha_admin_session', 'active');
        closeMasterKeyAuthModal();
        updateAdminUIState();
        showToastNotification('🎉 Master Key Valid! Mode Admin Aktif. Anda dapat mengedit, menambah, atau menghapus gambar & deskripsi.', 'success');
      } else {
        if (errorMsg) {
          errorMsg.textContent = '❌ Key Master salah atau tidak valid! Silakan coba lagi.';
          errorMsg.classList.remove('hidden');
        }
      }
    });
  }

  // Close Auth Modal Buttons
  const closeAuthBtn = document.getElementById('closeMasterKeyAuthBtn');
  if (closeAuthBtn) {
    closeAuthBtn.addEventListener('click', closeMasterKeyAuthModal);
  }

  // Admin Item Modal (Add / Edit Form)
  const itemForm = document.getElementById('adminItemForm');
  if (itemForm) {
    itemForm.addEventListener('submit', handleAdminItemSubmit);
  }

  const closeItemModalBtn = document.getElementById('closeAdminItemModalBtn');
  if (closeItemModalBtn) {
    closeItemModalBtn.addEventListener('click', closeAdminItemModal);
  }

  // Preview & Compress Gambar dari File Input
  const fileInput = document.getElementById('itemImageFileInput');
  const urlInput = document.getElementById('itemImageUrlInput');
  const imgPreview = document.getElementById('itemImagePreview');

  if (fileInput) {
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        try {
          showToastNotification('🖼️ Memproses dan mengompres foto...', 'info');
          const compressedDataUrl = await compressImage(file);
          imgPreview.src = compressedDataUrl;
          imgPreview.classList.remove('hidden');
          if (urlInput) urlInput.value = ''; // Reset URL jika file diupload
        } catch (err) {
          console.error('Error compressing image:', err);
          showToastNotification('⚠️ Gagal membaca foto. Silakan gunakan URL gambar atau coba foto lain.', 'warning');
        }
      }
    });
  }

  if (urlInput) {
    urlInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      if (val) {
        imgPreview.src = val;
        imgPreview.classList.remove('hidden');
      }
    });
  }
}

// 4. Section Dynamic Renderers + Stat Counter Sync
function initSectionRenderers() {
  subscribeSectionData('fasilitas', renderFasilitasSection);
  subscribeSectionData('program', renderProgramSection);
  subscribeSectionData('mengenal', renderMengenalSection);
  subscribeSectionData('galeri', renderGaleriSection);

  // Stat Bar Counter Sync (real-time jumlah postingan per seksi)
  subscribeSectionData('fasilitas', (items) => updateStatCounter('statFasilitasCount', items));
  subscribeSectionData('program', (items) => updateStatCounter('statProgramCount', items));
  subscribeSectionData('mengenal', (items) => updateStatCounter('statMengenalCount', items));
  subscribeSectionData('galeri', (items) => updateStatCounter('statGaleriCount', items));
}

// Animasi Angka Stat Counter
function updateStatCounter(elementId, items) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const targetVal = Array.isArray(items) ? items.length : 0;
  const currentVal = parseInt(el.textContent) || 0;

  if (currentVal === targetVal) return;

  // Smooth count-up / count-down animation
  const duration = 600;
  const startTime = performance.now();

  function animate(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // ease-out cubic
    const ease = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(currentVal + (targetVal - currentVal) * ease);
    el.textContent = value;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      el.textContent = targetVal;
    }
  }

  requestAnimationFrame(animate);
}

// Helper Template untuk Tampilan Seksi Kosong (Belum ada postingan)
function getEmptyStateHTML(sectionName, sectionKey) {
  return `
    <div class="col-span-full py-12 px-6 text-center bg-emerald-950/5 rounded-3xl border-2 border-dashed border-emerald-900/20 my-2">
      <div class="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-xl mx-auto mb-3 shadow-sm">
        <i class="fas fa-folder-open text-emerald-700"></i>
      </div>
      <h4 class="text-base font-extrabold text-emerald-950 mb-1">Belum Ada Postingan ${escapeHtml(sectionName)}</h4>
      <p class="text-xs text-gray-500 max-w-md mx-auto mb-4 leading-relaxed">
        Seksi ini masih kosong. Silakan masuk ke Mode Admin menggunakan Master Key untuk menambahkan foto dan deskripsi baru.
      </p>
      ${isAdminMode ? `
        <button onclick="openAdminItemModal('${sectionKey}')" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 text-emerald-950 text-xs font-bold shadow-md hover:shadow-lg transition-all btn-shimmer">
          <i class="fas fa-plus text-xs"></i> Tambah Postingan Baru
        </button>
      ` : `
        <button onclick="openMasterKeyAuthModal()" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-900 text-gold-300 text-xs font-bold shadow-md hover:bg-emerald-950 transition-all">
          <i class="fas fa-key text-xs"></i> Login Master Key Admin
        </button>
      `}
    </div>
  `;
}

// --- RENDER FASILITAS ---
function renderFasilitasSection(items) {
  const container = document.getElementById('fasilitasGridContainer');
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = getEmptyStateHTML('Fasilitas Pondok', 'fasilitas');
    return;
  }

  container.innerHTML = items.map((item, idx) => `
    <div class="group relative rounded-3xl overflow-hidden h-72 sm:h-80 bg-emerald-950 shadow-lg cursor-pointer reveal visible transition-all duration-300 hover:-translate-y-1">
      <img src="${item.imageUrl}" alt="${escapeHtml(item.title)}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
      <div class="absolute inset-0 bg-gradient-to-t from-emerald-950/98 via-emerald-950/40 to-transparent group-hover:from-emerald-950/95 group-hover:via-emerald-950/60 transition-all duration-500"></div>
      
      <!-- Content Overlay -->
      <div class="absolute bottom-0 left-0 right-0 p-6 text-white z-10">
        <div class="w-11 h-11 rounded-xl bg-gold-400/20 backdrop-blur-md border border-gold-400/50 text-gold-300 flex items-center justify-center mb-3 text-lg">
          <i class="${item.icon || 'fas fa-star'}"></i>
        </div>
        <h4 class="text-lg font-extrabold mb-1 tracking-tight text-white">${escapeHtml(item.title)}</h4>
        <p class="text-sm text-white/80 leading-relaxed font-normal">${escapeHtml(item.description)}</p>
      </div>

      <!-- Admin Actions Overlay -->
      <div class="admin-card-actions ${isAdminMode ? 'flex' : 'hidden'} absolute top-3 right-3 z-20 gap-2">
        <button onclick="openAdminItemModal('fasilitas', '${item.id}')" class="w-9 h-9 rounded-full bg-gold-400 text-emerald-950 flex items-center justify-center text-xs font-bold shadow-lg hover:scale-110 transition-transform" title="Edit Fasilitas">
          <i class="fas fa-pen"></i>
        </button>
        <button onclick="confirmDeleteItem('fasilitas', '${item.id}', '${escapeHtml(item.title)}')" class="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold shadow-lg hover:scale-110 transition-transform" title="Hapus Fasilitas">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    </div>
  `).join('');
}

// --- RENDER PROGRAM UNGGULAN ---
function renderProgramSection(items) {
  const container = document.getElementById('programGridContainer');
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = getEmptyStateHTML('Program Pendidikan Unggulan', 'program');
    return;
  }

  container.innerHTML = items.map((item) => {
    const featuresList = Array.isArray(item.features) ? item.features : [];
    return `
      <div class="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl hover:border-gold-200 hover:-translate-y-2 transition-all duration-500 relative flex flex-col justify-between">
        <div>
          <div class="h-52 bg-gradient-to-br from-emerald-800 to-emerald-950 relative overflow-hidden flex items-center justify-center">
            ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${escapeHtml(item.title)}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">` : `<i class="${item.icon || 'fas fa-school'} text-5xl text-emerald-600/30"></i>`}
            <div class="absolute inset-0 bg-gradient-to-t from-emerald-950/80 to-transparent"></div>
            <span class="absolute top-4 right-4 px-3 py-1 rounded-full bg-emerald-950/80 backdrop-blur text-gold-300 text-[11px] font-bold border border-gold-400/30 z-10">${escapeHtml(item.badge || 'Program')}</span>
          </div>

          <div class="p-6 -mt-7 relative z-10">
            <div class="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-lg shadow-md border-[3px] border-white mb-4">
              <i class="${item.icon || 'fas fa-graduation-cap'}"></i>
            </div>
            <h3 class="text-xl font-extrabold text-emerald-900 mb-2">${escapeHtml(item.title)}</h3>
            <p class="text-gray-600 text-sm leading-relaxed mb-5">${escapeHtml(item.description)}</p>

            ${featuresList.length > 0 ? `
              <div class="border-t border-gray-100 pt-4 space-y-2">
                ${featuresList.map(feat => `
                  <div class="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                    <i class="fas fa-check text-gold-500 text-xs"></i> <span>${escapeHtml(feat)}</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Admin Actions Bar -->
        <div class="admin-card-actions ${isAdminMode ? 'flex' : 'hidden'} p-4 bg-gray-50 border-t border-gray-100 justify-end gap-2">
          <button onclick="openAdminItemModal('program', '${item.id}')" class="px-4 py-1.5 rounded-lg bg-gold-400 text-emerald-950 font-bold text-xs flex items-center gap-1.5 hover:bg-gold-500 transition-colors">
            <i class="fas fa-pen"></i> Edit
          </button>
          <button onclick="confirmDeleteItem('program', '${item.id}', '${escapeHtml(item.title)}')" class="px-4 py-1.5 rounded-lg bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 hover:bg-red-700 transition-colors">
            <i class="fas fa-trash"></i> Hapus
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// --- RENDER MENGENAL BAIRUHA (PILAR/TENTANG) ---
function renderMengenalSection(items) {
  const container = document.getElementById('mengenalGridContainer');
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = getEmptyStateHTML('Mengenal Bairuha', 'mengenal');
    return;
  }

  container.innerHTML = items.map((item) => `
    <div class="relative flex items-start gap-4 p-5 rounded-2xl bg-gray-50 border border-gray-100 hover:border-emerald-300 hover:shadow-md hover:-translate-y-1 transition-all group">
      <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 text-xl overflow-hidden relative">
        ${item.imageUrl ? `<img src="${item.imageUrl}" class="w-full h-full object-cover">` : `<i class="${item.icon || 'fas fa-star'}"></i>`}
      </div>
      <div class="flex-1">
        <h4 class="text-base font-bold text-emerald-900 mb-1">${escapeHtml(item.title)}</h4>
        <p class="text-xs text-gray-600 leading-relaxed">${escapeHtml(item.description)}</p>
      </div>

      <!-- Admin Actions -->
      <div class="admin-card-actions ${isAdminMode ? 'flex' : 'hidden'} absolute top-2 right-2 gap-1">
        <button onclick="openAdminItemModal('mengenal', '${item.id}')" class="p-1.5 text-xs text-gold-600 hover:text-gold-700 bg-white rounded-md shadow-xs border border-gray-200" title="Edit">
          <i class="fas fa-pen"></i>
        </button>
        <button onclick="confirmDeleteItem('mengenal', '${item.id}', '${escapeHtml(item.title)}')" class="p-1.5 text-xs text-red-600 hover:text-red-700 bg-white rounded-md shadow-xs border border-gray-200" title="Hapus">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

// --- RENDER GALERI KEHIDUPAN SANTRI ---
function renderGaleriSection(items) {
  const container = document.getElementById('galeriGridContainer');
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = getEmptyStateHTML('Galeri Santri', 'galeri');
    return;
  }

  container.innerHTML = items.map((item) => `
    <div data-category="${item.category || 'all'}" class="gallery-card group relative rounded-2xl overflow-hidden h-60 bg-emerald-950 cursor-pointer shadow-md hover:shadow-2xl transition-all duration-300">
      <img src="${item.imageUrl}" alt="${escapeHtml(item.title)}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700">
      <div class="absolute inset-0 bg-emerald-950/75 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white p-4 text-center">
        <div class="w-10 h-10 rounded-full bg-gold-400 text-emerald-950 flex items-center justify-center mb-2 shadow-lg"><i class="fas fa-search-plus"></i></div>
        <h5 class="text-base font-bold text-white mb-0.5">${escapeHtml(item.title)}</h5>
        <p class="text-xs text-gold-200 font-medium">${escapeHtml(item.subtitle || item.description || '')}</p>
      </div>

      <!-- Admin Actions Overlay -->
      <div class="admin-card-actions ${isAdminMode ? 'flex' : 'hidden'} absolute top-3 right-3 z-30 gap-2">
        <button onclick="event.stopPropagation(); openAdminItemModal('galeri', '${item.id}');" class="w-8 h-8 rounded-full bg-gold-400 text-emerald-950 flex items-center justify-center text-xs font-bold shadow-md hover:scale-110 transition-transform" title="Edit Galeri">
          <i class="fas fa-pen"></i>
        </button>
        <button onclick="event.stopPropagation(); confirmDeleteItem('galeri', '${item.id}', '${escapeHtml(item.title)}');" class="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold shadow-md hover:scale-110 transition-transform" title="Hapus Galeri">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

// 5. Open/Close Admin Item Modal (Add & Edit)
function openAdminItemModal(sectionKey, itemId = null) {
  if (!isAdminMode) return;

  const modal = document.getElementById('adminItemModal');
  const titleEl = document.getElementById('adminItemModalTitle');
  const sectionSelect = document.getElementById('itemSectionSelect');
  const titleInput = document.getElementById('itemTitleInput');
  const descInput = document.getElementById('itemDescInput');
  const badgeInput = document.getElementById('itemBadgeInput');
  const urlInput = document.getElementById('itemImageUrlInput');
  const imgPreview = document.getElementById('itemImagePreview');
  const fileInput = document.getElementById('itemImageFileInput');

  if (!modal) return;

  editingItemContext = { sectionKey, itemId };

  sectionSelect.value = sectionKey;
  if (fileInput) fileInput.value = '';

  if (itemId) {
    // Mode EDIT
    titleEl.textContent = '✏️ Edit Data Seksi';
    // Ambil data existing dari LocalStorage / Cached section
    const localData = JSON.parse(localStorage.getItem(`bairuha_section_${sectionKey}`)) || [];
    const targetItem = localData.find(i => i.id === itemId);

    if (targetItem) {
      titleInput.value = targetItem.title || '';
      descInput.value = targetItem.description || targetItem.subtitle || '';
      badgeInput.value = targetItem.badge || targetItem.category || '';
      urlInput.value = targetItem.imageUrl || '';
      if (targetItem.imageUrl) {
        imgPreview.src = targetItem.imageUrl;
        imgPreview.classList.remove('hidden');
      } else {
        imgPreview.classList.add('hidden');
      }
    }
  } else {
    // Mode TAMBAH BARU
    titleEl.textContent = '➕ Tambah Data Baru';
    titleInput.value = '';
    descInput.value = '';
    badgeInput.value = '';
    urlInput.value = '';
    imgPreview.classList.add('hidden');
  }

  modal.classList.remove('opacity-0', 'pointer-events-none');
}

function closeAdminItemModal() {
  const modal = document.getElementById('adminItemModal');
  if (modal) {
    modal.classList.add('opacity-0', 'pointer-events-none');
  }
  editingItemContext = null;
}

// 6. Handle Submit (Simpan Tambah / Edit Data)
async function handleAdminItemSubmit(e) {
  e.preventDefault();

  const sectionKey = document.getElementById('itemSectionSelect').value;
  const title = document.getElementById('itemTitleInput').value.trim();
  const desc = document.getElementById('itemDescInput').value.trim();
  const badge = document.getElementById('itemBadgeInput').value.trim();
  const urlInput = document.getElementById('itemImageUrlInput').value.trim();
  const imgPreview = document.getElementById('itemImagePreview');

  if (!title) {
    showToastNotification('⚠️ Judul item wajib diisi!', 'warning');
    return;
  }

  let finalImageUrl = urlInput;

  // Jika preview menggunakan Base64 dari file upload
  if (!finalImageUrl && imgPreview.src && imgPreview.src.startsWith('data:image')) {
    finalImageUrl = imgPreview.src;
  }

  if (!finalImageUrl) {
    showToastNotification('⚠️ Mohon pilih foto dari komputer atau masukkan URL gambar!', 'warning');
    return;
  }

  const newItemObj = {
    title: title,
    imageUrl: finalImageUrl
  };

  if (sectionKey === 'galeri') {
    newItemObj.subtitle = desc;
    newItemObj.category = badge || 'all';
  } else if (sectionKey === 'program') {
    newItemObj.description = desc;
    newItemObj.badge = badge || 'Program Utama';
    newItemObj.features = [
      'Menjadi Mubalight & Mubalighot',
      'Mempunyai karakter yang luhur',
      'Mentaati perintah Allah SWT & Rasul-Nya'
    ];
  } else {
    newItemObj.description = desc;
    newItemObj.category = badge || 'Umum';
  }

  if (editingItemContext && editingItemContext.itemId) {
    newItemObj.id = editingItemContext.itemId;
  }

  closeAdminItemModal();
  showToastNotification('🔄 Menyimpan data ke Firebase...', 'info');

  try {
    const res = await saveSectionItem(sectionKey, newItemObj);
    updateAdminUIState();

    if (res && res.firebaseSuccess) {
      showToastNotification(`✅ Postingan "${title}" berhasil disimpan ke Firebase & Tampil di Website!`, 'success');
    } else {
      const notice = (res && res.firebaseErrorMsg) ? ` (Catatan Firebase: ${res.firebaseErrorMsg})` : '';
      showToastNotification(`✅ Postingan "${title}" berhasil tampil di Website!${notice}`, 'success');
    }
  } catch (err) {
    console.error(err);
    showToastNotification('❌ Gagal menyimpan data: ' + err.message, 'warning');
  }
}

// 7. Konfirmasi Hapus Item
async function confirmDeleteItem(sectionKey, itemId, title) {
  if (!isAdminMode) return;

  if (confirm(`Apakah Anda yakin ingin menghapus "${title}" dari database?`)) {
    try {
      await deleteSectionItem(sectionKey, itemId);
      showToastNotification(`🗑️ Item "${title}" berhasil dihapus.`, 'success');
    } catch (err) {
      showToastNotification('❌ Gagal menghapus: ' + err.message, 'warning');
    }
  }
}

// Helper: Escape HTML string
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper Toast Notification
function showToastNotification(message, type = 'info') {
  let toast = document.createElement('div');
  const bg = type === 'success' ? '#047857' : (type === 'warning' ? '#b91c1c' : '#062319');

  toast.className = 'fixed bottom-6 right-6 z-[4000] px-5 py-4 rounded-2xl border border-gold-400 shadow-2xl text-white text-sm max-w-md flex items-center gap-3 transition-all duration-300';
  toast.style.backgroundColor = bg;
  toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'} text-gold-400 text-lg"></i> <span>${message}</span>`;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px)';
    setTimeout(() => toast.remove(), 400);
  }, 4500);
}

(function () {
  'use strict';

  const MAX_BYTES = 2 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

  // 1. Mode Gelap / Terang
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');

  function syncThemeIcon(theme) {
    if (themeIcon) {
      themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
  }

  syncThemeIcon(document.documentElement.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      syncThemeIcon(next);
      try {
        localStorage.setItem('portfolio_theme', next);
      } catch {
        // Abaikan jika penyimpanan lokal tidak tersedia
      }
    });
  }

  // 2. Navigasi Mobile Admin
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // 3. Pratinjau Gambar Sebelum Disimpan (Foto Profil & Gambar Project)
  const fileInputs = document.querySelectorAll('input[type="file"][data-preview-target]');
  fileInputs.forEach((input) => {
    input.addEventListener('change', () => {
      const targetId = input.getAttribute('data-preview-target');
      const previewBox = targetId ? document.getElementById(targetId) : null;
      const statusEl = document.getElementById(`${input.id}-preview-status`);
      const file = input.files && input.files[0];

      if (!file || !previewBox) return;

      if (!ALLOWED_TYPES.has(file.type)) {
        if (statusEl) {
          statusEl.textContent = 'Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.';
        }
        input.value = '';
        return;
      }

      if (file.size > MAX_BYTES) {
        if (statusEl) {
          statusEl.textContent = 'Ukuran file melebihi batas maksimal 2 MB.';
        }
        input.value = '';
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = document.createElement('img');
      img.setAttribute('src', objectUrl);
      img.setAttribute('alt', 'Pratinjau gambar yang dipilih');
      img.onload = () => URL.revokeObjectURL(objectUrl);

      previewBox.replaceChildren(img);
      if (statusEl) {
        const sizeKb = Math.round(file.size / 1024);
        statusEl.textContent = `Pratinjau siap disimpan (${file.name}, ${sizeKb} KB).`;
      }
    });
  });

  // 4. Modal Konfirmasi Hapus Kustom (menggantikan native confirm())
  const confirmModal = document.getElementById('confirm-modal');
  const confirmTitle = document.getElementById('confirm-modal-title');
  const confirmMessage = document.getElementById('confirm-modal-message');
  const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  const confirmOkBtn = document.getElementById('confirm-ok-btn');

  let pendingForm = null;

  function openConfirmModal(form) {
    if (!confirmModal) return;
    pendingForm = form;
    if (confirmTitle) {
      confirmTitle.textContent = form.getAttribute('data-confirm-title') || 'Konfirmasi Hapus';
    }
    if (confirmMessage) {
      confirmMessage.textContent =
        form.getAttribute('data-confirm-message') || 'Apakah Anda yakin ingin menghapus data ini?';
    }
    confirmModal.hidden = false;
    confirmModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeConfirmModal() {
    if (!confirmModal) return;
    pendingForm = null;
    confirmModal.hidden = true;
    confirmModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.js-confirm-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      openConfirmModal(form);
    });
  });

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', closeConfirmModal);
  }

  if (confirmOkBtn) {
    confirmOkBtn.addEventListener('click', () => {
      if (pendingForm) {
        const formToSubmit = pendingForm;
        closeConfirmModal();
        formToSubmit.submit();
      }
    });
  }

  if (confirmModal) {
    confirmModal.addEventListener('click', (event) => {
      if (event.target === confirmModal) closeConfirmModal();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && confirmModal && !confirmModal.hidden) {
      closeConfirmModal();
    }
  });
})();

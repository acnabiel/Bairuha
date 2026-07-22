/**
 * main.js - Ultra-Modern Interactive Functionality & Wow Effects
 * Pondok Pesantren Bairuha Static Landing Page
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Reading Scroll Progress Bar
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress-bar';
  Object.assign(progressBar.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    height: '3px',
    background: 'linear-gradient(90deg, #1b7a5d, #d4af37, #f4e086)',
    width: '0%',
    zIndex: '1001',
    transition: 'width 0.1s ease-out'
  });
  document.body.appendChild(progressBar);

  // 2. Sticky Header & Scroll Spy
  const header = document.getElementById('mainHeader');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    // Scroll progress bar calculation
    const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    progressBar.style.width = scrolled + '%';

    // Header shadow & glass on scroll
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Scroll spy for navigation
    let currentScroll = window.scrollY + 120;
    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;
      const sectionId = section.getAttribute('id');

      if (currentScroll >= sectionTop && currentScroll < sectionTop + sectionHeight) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
          }
        });
      }
    });
  });

  // 3. Mobile Navigation Drawer Toggle
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const closeDrawerBtn = document.getElementById('closeMobileDrawerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  if (hamburgerBtn && mobileDrawer) {
    hamburgerBtn.addEventListener('click', () => {
      mobileDrawer.classList.remove('-translate-x-full', 'opacity-0', 'pointer-events-none');
      mobileDrawer.classList.add('translate-x-0', 'opacity-100', 'pointer-events-auto');
      document.body.style.overflow = 'hidden';
    });

    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener('click', () => {
        mobileDrawer.classList.remove('translate-x-0', 'opacity-100', 'pointer-events-auto');
        mobileDrawer.classList.add('-translate-x-full', 'opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
      });
    }

    document.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('translate-x-0', 'opacity-100', 'pointer-events-auto');
        mobileDrawer.classList.add('-translate-x-full', 'opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
      });
    });
  }

  // 4. Hero Particle Canvas Animation
  const canvas = document.getElementById('heroParticleCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particlesArray = [];
    
    function resizeCanvas() {
      canvas.width = canvas.parentElement.offsetWidth;
      canvas.height = canvas.parentElement.offsetHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2.5 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.speedY = -Math.random() * 0.6 - 0.2;
        this.opacity = Math.random() * 0.7 + 0.2;
        this.color = Math.random() > 0.4 ? 'rgba(212, 175, 55, ' : 'rgba(34, 153, 117, ';
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.y < 0) {
          this.y = canvas.height;
          this.x = Math.random() * canvas.width;
        }
      }
      draw() {
        ctx.fillStyle = this.color + this.opacity + ')';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function initParticles() {
      particlesArray = [];
      const particleCount = Math.floor(canvas.width / 25);
      for (let i = 0; i < particleCount; i++) {
        particlesArray.push(new Particle());
      }
    }
    initParticles();

    function animateParticles() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesArray.forEach(p => {
        p.update();
        p.draw();
      });
      requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  // 5. 3D Tilt Effect on Hero Card & Program Cards
  const tiltCards = document.querySelectorAll('.tilt-card');
  tiltCards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const rotateX = (centerY - y) / 20;
      const rotateY = (x - centerX) / 20;
      
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });

  // 6. Scroll Reveal Observer
  const revealElements = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach(el => revealObserver.observe(el));

  // 7. Gallery Category Filter
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      galleryItems.forEach(item => {
        const itemCategory = item.getAttribute('data-category');
        if (filterValue === 'all' || itemCategory === filterValue) {
          item.style.display = 'block';
          setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'scale(1)';
          }, 50);
        } else {
          item.style.opacity = '0';
          item.style.transform = 'scale(0.8)';
          setTimeout(() => {
            item.style.display = 'none';
          }, 300);
        }
      });
    });
  });

  // 8. Gallery Lightbox Modal Preview
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxCategory = document.getElementById('lightboxCategory');
  const closeLightbox = document.getElementById('closeLightbox');

  if (lightboxModal) {
    galleryItems.forEach(item => {
      item.addEventListener('click', () => {
        const title = item.querySelector('h5') ? item.querySelector('h5').innerText : 'Galeri Pesantren Bairuha';
        const category = item.querySelector('p') ? item.querySelector('p').innerText : 'Dokumentasi Santri';
        
        if (lightboxTitle) lightboxTitle.innerText = title;
        if (lightboxCategory) lightboxCategory.innerText = category;
        
        lightboxModal.classList.add('active');
      });
    });

    if (closeLightbox) {
      closeLightbox.addEventListener('click', () => lightboxModal.classList.remove('active'));
    }
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) lightboxModal.classList.remove('active');
    });
  }

  // 9. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const faqHeader = item.querySelector('.faq-header');
    if (faqHeader) {
      faqHeader.addEventListener('click', () => {
        const isActive = item.classList.contains('active');

        faqItems.forEach(otherItem => {
          otherItem.classList.remove('active');
          const content = otherItem.querySelector('.faq-content');
          if (content) content.style.maxHeight = null;
        });

        if (!isActive) {
          item.classList.add('active');
          const content = item.querySelector('.faq-content');
          if (content) {
            content.style.maxHeight = content.scrollHeight + 'px';
          }
        }
      });
    }
  });

  // 10. Modal PSB (Pendaftaran Santri Baru)
  const openModalBtns = document.querySelectorAll('.open-psb-modal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const psbModal = document.getElementById('psbModal');
  const psbForm = document.getElementById('psbForm');

  openModalBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (psbModal) psbModal.classList.add('active');
    });
  });

  if (closeModalBtn && psbModal) {
    closeModalBtn.addEventListener('click', () => {
      psbModal.classList.remove('active');
    });

    psbModal.addEventListener('click', (e) => {
      if (e.target === psbModal) {
        psbModal.classList.remove('active');
      }
    });
  }

  // Form Submission Simulation with Toast Feedback
  if (psbForm) {
    psbForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nama = document.getElementById('namaSantri').value;
      const jenjang = document.getElementById('pilihanJenjang').value;
      
      showToast(`Jazakallah Khair! Form Pendaftaran Santri Baru atas nama "${nama}" (${jenjang}) berhasil terkirim. Panitia PSB akan segera menghubungi Anda.`);
      
      psbForm.reset();
      if (psbModal) psbModal.classList.remove('active');
    });
  }

  // Toast Notification Helper
  function showToast(message) {
    let toast = document.createElement('div');
    toast.className = 'toast-notification pulse-gold';
    toast.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.85rem;">
        <i class="fas fa-check-circle" style="color:#d4af37; font-size:1.6rem;"></i>
        <span>${message}</span>
      </div>
    `;
    
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '30px',
      right: '30px',
      backgroundColor: '#062319',
      color: '#ffffff',
      padding: '1.1rem 1.6rem',
      borderRadius: '16px',
      border: '1px solid #d4af37',
      boxShadow: '0 15px 40px rgba(0,0,0,0.4)',
      zIndex: '3000',
      fontSize: '0.95rem',
      maxWidth: '450px',
      transition: 'all 0.4s ease'
    });

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(25px)';
      setTimeout(() => toast.remove(), 400);
    }, 5000);
  }
});


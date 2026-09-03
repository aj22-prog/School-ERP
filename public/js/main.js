// School ERP - Main Interactive Client JavaScript

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initMobileSidebar();
  initImageUploadPreview();
  initLiveSearchAndFilters();
  initDeleteModals();
});

/* ==========================================================================
   THEME TOGGLE (Dark / Light Mode)
   ========================================================================== */
function initThemeToggle() {
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const currentTheme = localStorage.getItem("erp_theme") || "light";

  if (currentTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    if (themeToggleBtn) themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
  } else {
    document.documentElement.setAttribute("data-theme", "light");
    if (themeToggleBtn) themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const activeTheme = document.documentElement.getAttribute("data-theme");
      const nextTheme = activeTheme === "dark" ? "light" : "dark";

      document.documentElement.setAttribute("data-theme", nextTheme);
      localStorage.setItem("erp_theme", nextTheme);

      themeToggleBtn.innerHTML = nextTheme === "dark" 
        ? '<i class="fa-solid fa-sun"></i>' 
        : '<i class="fa-solid fa-moon"></i>';

      // Dispatch custom event so charts can update their colors
      window.dispatchEvent(new CustomEvent("themeChanged", { detail: { theme: nextTheme } }));
      showToast(`Switched to ${nextTheme} theme`, "info");
    });
  }
}

/* ==========================================================================
   MOBILE SIDEBAR TOGGLE
   ========================================================================== */
function initMobileSidebar() {
  const mobileToggleBtn = document.getElementById("mobileSidebarToggle");
  const sidebar = document.querySelector(".app-sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  if (mobileToggleBtn && sidebar) {
    mobileToggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("sidebar-open");
      if (overlay) overlay.classList.toggle("show");
    });
  }

  if (overlay) {
    overlay.addEventListener("click", () => {
      if (sidebar) sidebar.classList.remove("sidebar-open");
      overlay.classList.remove("show");
    });
  }
}

/* ==========================================================================
   IMAGE UPLOAD PREVIEW
   ========================================================================== */
function initImageUploadPreview() {
  const imageInput = document.getElementById("imageFileInput");
  const previewImg = document.getElementById("imagePreview");
  const uploadBox = document.getElementById("imageUploadBox");

  if (imageInput && previewImg) {
    imageInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          previewImg.src = event.target.result;
          previewImg.style.display = "block";
          if (uploadBox) {
            uploadBox.querySelector(".upload-placeholder")?.classList.add("d-none");
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }
}

/* ==========================================================================
   LIVE CLIENT-SIDE SEARCH & FILTERING (Instant without reload)
   ========================================================================== */
function initLiveSearchAndFilters() {
  const searchInput = document.getElementById("liveSearchInput");
  const gradeSelect = document.getElementById("gradeFilterSelect");
  const statusSelect = document.getElementById("statusFilterSelect");
  const feeSelect = document.getElementById("feeFilterSelect");
  const sortSelect = document.getElementById("sortSelect");

  const tableRows = document.querySelectorAll(".student-table-row");
  const gridCards = document.querySelectorAll(".student-grid-card");
  const resultCounter = document.getElementById("filterResultCount");

  const viewTableBtn = document.getElementById("viewTableBtn");
  const viewGridBtn = document.getElementById("viewGridBtn");
  const tableViewContainer = document.getElementById("tableViewContainer");
  const gridViewContainer = document.getElementById("gridViewContainer");

  // View toggle
  if (viewTableBtn && viewGridBtn && tableViewContainer && gridViewContainer) {
    viewTableBtn.addEventListener("click", () => {
      viewTableBtn.classList.add("active");
      viewGridBtn.classList.remove("active");
      tableViewContainer.style.display = "block";
      gridViewContainer.style.display = "none";
      localStorage.setItem("erp_view_mode", "table");
    });

    viewGridBtn.addEventListener("click", () => {
      viewGridBtn.classList.add("active");
      viewTableBtn.classList.remove("active");
      tableViewContainer.style.display = "none";
      gridViewContainer.style.display = "grid";
      localStorage.setItem("erp_view_mode", "grid");
    });

    // Restore saved view mode
    const savedView = localStorage.getItem("erp_view_mode");
    if (savedView === "grid") {
      viewGridBtn.click();
    }
  }

  function filterItems() {
    const query = (searchInput?.value || "").toLowerCase().trim();
    const selectedGrade = gradeSelect?.value || "all";
    const selectedStatus = statusSelect?.value || "all";
    const selectedFee = feeSelect?.value || "all";

    let visibleCount = 0;

    // Filter Table Rows
    tableRows.forEach(row => {
      const name = (row.getAttribute("data-name") || "").toLowerCase();
      const roll = (row.getAttribute("data-roll") || "").toLowerCase();
      const contact = (row.getAttribute("data-contact") || "").toLowerCase();
      const grade = row.getAttribute("data-grade");
      const status = row.getAttribute("data-status");
      const fee = row.getAttribute("data-fee");

      const matchesSearch = !query || name.includes(query) || roll.includes(query) || contact.includes(query);
      const matchesGrade = selectedGrade === "all" || grade === selectedGrade;
      const matchesStatus = selectedStatus === "all" || status === selectedStatus;
      const matchesFee = selectedFee === "all" || fee === selectedFee;

      if (matchesSearch && matchesGrade && matchesStatus && matchesFee) {
        row.style.display = "";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });

    // Filter Grid Cards
    gridCards.forEach(card => {
      const name = (card.getAttribute("data-name") || "").toLowerCase();
      const roll = (card.getAttribute("data-roll") || "").toLowerCase();
      const contact = (card.getAttribute("data-contact") || "").toLowerCase();
      const grade = card.getAttribute("data-grade");
      const status = card.getAttribute("data-status");
      const fee = card.getAttribute("data-fee");

      const matchesSearch = !query || name.includes(query) || roll.includes(query) || contact.includes(query);
      const matchesGrade = selectedGrade === "all" || grade === selectedGrade;
      const matchesStatus = selectedStatus === "all" || status === selectedStatus;
      const matchesFee = selectedFee === "all" || fee === selectedFee;

      if (matchesSearch && matchesGrade && matchesStatus && matchesFee) {
        card.style.display = "flex";
      } else {
        card.style.display = "none";
      }
    });

    if (resultCounter) {
      resultCounter.textContent = visibleCount;
    }
  }

  if (searchInput) searchInput.addEventListener("input", filterItems);
  if (gradeSelect) gradeSelect.addEventListener("change", filterItems);
  if (statusSelect) statusSelect.addEventListener("change", filterItems);
  if (feeSelect) feeSelect.addEventListener("change", filterItems);
}

/* ==========================================================================
   DELETE CONFIRMATION MODAL
   ========================================================================== */
function initDeleteModals() {
  const deleteModal = document.getElementById("deleteConfirmModal");
  const modalStudentName = document.getElementById("modalDeleteStudentName");
  const modalDeleteForm = document.getElementById("modalDeleteForm");
  const cancelBtn = document.getElementById("cancelDeleteBtn");
  const closeBtn = document.getElementById("closeDeleteModalBtn");

  document.querySelectorAll(".btn-trigger-delete").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const id = btn.getAttribute("data-id");
      const name = btn.getAttribute("data-name");

      if (modalStudentName) modalStudentName.textContent = name || "this student";
      if (modalDeleteForm) modalDeleteForm.action = `/listing/${id}?_method=DELETE`;

      if (deleteModal) deleteModal.classList.add("show");
    });
  });

  const closeModal = () => {
    if (deleteModal) deleteModal.classList.remove("show");
  };

  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (deleteModal) {
    deleteModal.addEventListener("click", (e) => {
      if (e.target === deleteModal) closeModal();
    });
  }
}

/* ==========================================================================
   TOAST NOTIFICATION HELPER
   ========================================================================== */
window.showToast = function(message, type = "success") {
  let toastContainer = document.getElementById("toastContainer");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toastContainer";
    toastContainer.className = "toast-container";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className = `erp-toast toast-${type}`;
  
  let icon = "fa-check-circle";
  if (type === "danger") icon = "fa-exclamation-circle";
  if (type === "info") icon = "fa-info-circle";

  toast.innerHTML = `
    <i class="fa-solid ${icon}" style="font-size: 1.15rem;"></i>
    <span style="flex: 1;">${message}</span>
    <button type="button" style="background: none; border: none; cursor: pointer; color: inherit; opacity: 0.7;" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};

/* ==========================================================================
   ID CARD PRINTING UTILITY (Prints ONLY the ID Card in a Clean Isolated Window)
   ========================================================================== */
window.printIDCard = function() {
  const cardElem = document.querySelector(".digital-id-card") || document.querySelector("#printIdCardArea .digital-id-card");
  if (!cardElem) {
    window.print();
    return;
  }

  const printWindow = window.open("", "_blank", "width=600,height=750,top=100,left=100");
  if (!printWindow) {
    window.print();
    return;
  }

  const cardHtml = cardElem.outerHTML;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Print Student ID Card</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
      <style>
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          font-family: 'Plus Jakarta Sans', sans-serif;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        body {
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          padding: 20px;
        }
        .digital-id-card {
          background: linear-gradient(135deg, #1e1b4b, #312e81, #1e293b) !important;
          border-radius: 20px !important;
          color: #ffffff !important;
          padding: 26px !important;
          width: 350px !important;
          box-shadow: 0 10px 25px rgba(0,0,0,0.3) !important;
          position: relative !important;
          overflow: hidden !important;
          border: 1px solid rgba(255, 255, 255, 0.2) !important;
          margin: auto !important;
        }
        .id-card-watermark {
          position: absolute !important;
          right: -20px !important;
          bottom: -20px !important;
          font-size: 10rem !important;
          color: rgba(255, 255, 255, 0.04) !important;
          pointer-events: none !important;
        }
        .id-card-header {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.2) !important;
          padding-bottom: 14px !important;
          margin-bottom: 18px !important;
        }
        .id-school-info h4 {
          font-size: 1rem !important;
          font-weight: 800 !important;
          letter-spacing: 0.05em !important;
          color: #ffffff !important;
        }
        .id-school-info p {
          font-size: 0.68rem !important;
          color: #94a3b8 !important;
          letter-spacing: 0.08em !important;
        }
        .id-card-center {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          text-align: center !important;
          margin-bottom: 18px !important;
        }
        .id-photo {
          width: 96px !important;
          height: 96px !important;
          border-radius: 50% !important;
          border: 4px solid rgba(255, 255, 255, 0.4) !important;
          object-fit: cover !important;
          margin-bottom: 10px !important;
        }
        .id-student-name {
          font-size: 1.25rem !important;
          font-weight: 800 !important;
          color: #ffffff !important;
        }
        .id-student-roll {
          font-size: 0.8rem !important;
          color: #38bdf8 !important;
          font-family: monospace !important;
          font-weight: 700 !important;
        }
        .id-meta-grid {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 10px !important;
          background: rgba(255, 255, 255, 0.08) !important;
          padding: 12px 14px !important;
          border-radius: 12px !important;
          margin-bottom: 16px !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        .id-meta-item {
          display: flex !important;
          flex-direction: column !important;
        }
        .id-meta-label {
          font-size: 0.65rem !important;
          text-transform: uppercase !important;
          color: #94a3b8 !important;
          letter-spacing: 0.06em !important;
        }
        .id-meta-val {
          font-size: 0.85rem !important;
          font-weight: 700 !important;
          color: #ffffff !important;
        }
        .id-barcode {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 4px !important;
          height: 32px !important;
          opacity: 0.85 !important;
        }
        .barcode-line {
          background: #ffffff !important;
          height: 100% !important;
        }
        @media print {
          body {
            background: #ffffff !important;
            padding: 0 !important;
          }
          .digital-id-card {
            box-shadow: none !important;
            margin: 20px auto !important;
          }
        }
      </style>
    </head>
    <body>
      ${cardHtml}
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.focus();
            window.print();
            window.close();
          }, 300);
        };
      <\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
};


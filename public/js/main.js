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

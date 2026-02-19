let selectedFile = null;
let currentDocumentId = null;

/* ===============================
   UTILITIES
================================= */

function showToast(message, type = "info", duration = 3000) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove("show"), duration);
}

function showFilePreview(file) {
  document.getElementById("file-name-display").textContent = file.name;
  document.getElementById("file-size-display").textContent =
    (file.size / 1024 / 1024).toFixed(2) + " MB";

  document.getElementById("drop-idle").style.display = "none";
  document.getElementById("drop-preview").style.display = "flex";

  document.getElementById("btn-process").disabled = false;
}

function clearFilePreview() {
  selectedFile = null;

  const fileInput = document.getElementById("file-input");
  fileInput.value = "";

  document.getElementById("drop-idle").style.display = "";
  document.getElementById("drop-preview").style.display = "none";
  document.getElementById("btn-process").disabled = true;
}

function showReviewSection() {
  document.getElementById("code-review-section").style.display = "block";
}

function hideReviewSection() {
  document.getElementById("code-review-section").style.display = "none";
}

/* ===============================
   FORMAT REVIEW TEXT
================================= */

function formatReview(text) {

  if (!text) return "";

  let cleaned = text
    .replace(/```[\s\S]*?```/g, match => {
      return `<pre>${match.replace(/```/g, "")}</pre>`;
    })
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/^Result:\s*/i, "");

  cleaned = cleaned.replace(/\n/g, "<br>");

  return cleaned;
}

function displayCodeReview(content) {
  document.getElementById("code-review-content").innerHTML = content;
}

function getFileIcon(fileName) {

  const ext = fileName.split('.').pop().toLowerCase();

  const iconMap = {
    "py": "python.svg",
    "java": "java.svg",
    "js": "javascript.svg",
    "ts": "typescript.svg",
    "cpp": "cpp.svg",
    "c": "c.svg",
    "cs": "csharp.svg",
    "html": "html.svg",
    "css": "css.svg",
    "php": "php.svg",
    "go": "go.svg",
    "rb": "ruby.svg"
  };

  const iconFile = iconMap[ext] || "code.svg";

  return `<img src="/static/icons/${iconFile}" alt="${ext}" />`;
}


/* ===============================
   LOAD RECENT DOCUMENTS
================================= */

async function loadRecentDocuments() {

  const list = document.getElementById("doc-list");
  list.innerHTML = "";

  try {
    const response = await fetch("/api/documents/recent");
    const docs = await response.json();

    if (!Array.isArray(docs) || docs.length === 0) {
      list.innerHTML = "<p style='color:#777;'>No recent documents</p>";
      return;
    }

    docs.forEach(doc => {

      if (!doc.id || !doc.fileName) return;

      const item = document.createElement("div");
      item.className = "doc-item";

      const icon = getFileIcon(doc.fileName);

      item.innerHTML = `
        <div class="doc-item-icon">${icon}</div>
        <div class="doc-item-info">
          <div class="doc-item-name">${doc.fileName}</div>
          <div class="doc-item-meta">${doc.analysisType}</div>
        </div>
        <span class="doc-item-status done">reviewed</span>
      `;

      item.addEventListener("click", function () {
        openReviewPopup(doc.id);
      });

      list.appendChild(item);
    });

  } catch (error) {
    console.error("Recent Load Error:", error);
  }
}

/* ===============================
   OPEN REVIEW POPUP
================================= */

async function openReviewPopup(docId) {

  const response = await fetch(`/api/documents/${docId}`);
  const doc = await response.json();

  document.getElementById("popup-title").textContent = doc.fileName;
  document.getElementById("popup-content").innerHTML =
    formatReview(doc.review);

  document.getElementById("review-popup").style.display = "flex";

  // 🔥 Prevent background scroll
  document.body.style.overflow = "hidden";
}

/* ===============================
   MAIN
================================= */

document.addEventListener("DOMContentLoaded", function () {

  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const browseBtn = document.getElementById("btn-browse");
  const btnProcess = document.getElementById("btn-process");
  const removeBtn = document.getElementById("btn-remove-file");
  const reviewAnotherBtn = document.getElementById("btn-review-another");
  const popupCloseBtn = document.getElementById("popup-close");

  /* ===== Browse ===== */
  browseBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    fileInput.click();
  });

  /* ===== Drop Zone Click ===== */
  dropZone.addEventListener("click", function () {
    if (!selectedFile) fileInput.click();
  });

  /* ===== File Selected ===== */
  fileInput.addEventListener("change", function () {
    if (fileInput.files.length > 0) {
      selectedFile = fileInput.files[0];
      showFilePreview(selectedFile);
    }
  });

  /* ===== Drag Over ===== */
  dropZone.addEventListener("dragover", function (e) {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });

  dropZone.addEventListener("dragleave", function () {
    dropZone.classList.remove("drag-over");
  });

  dropZone.addEventListener("drop", function (e) {
    e.preventDefault();
    dropZone.classList.remove("drag-over");

    if (e.dataTransfer.files.length > 0) {
      selectedFile = e.dataTransfer.files[0];
      fileInput.files = e.dataTransfer.files;
      showFilePreview(selectedFile);
    }
  });

  /* ===== Remove File ===== */
  removeBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    clearFilePreview();
    hideReviewSection();
    currentDocumentId = null;
  });

  /* ===============================
     ANALYZE DOCUMENT
  ================================= */

  btnProcess.addEventListener("click", async function () {

    if (!selectedFile) {
      showToast("Please select a file first", "error");
      return;
    }

    const analysisType =
      document.querySelector('input[name="analysis"]:checked')?.value || "full";

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("analysisType", analysisType);

    btnProcess.disabled = true;

    try {
      const response = await fetch("/api/documents/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");

      const result = await response.json();

      currentDocumentId = result.id;

      displayCodeReview(formatReview(result.review));
      showReviewSection();

      clearFilePreview();
      await loadRecentDocuments();

      showToast("Document analyzed successfully", "success");

    } catch (error) {
      console.error(error);
      showToast("Analysis failed", "error");
    } finally {
      btnProcess.disabled = false;
    }
  });

  /* ===== Review Another ===== */
  if (reviewAnotherBtn) {
    reviewAnotherBtn.addEventListener("click", function () {
      hideReviewSection();
      clearFilePreview();
      currentDocumentId = null;
    });
  }

  /* ===== Popup Close ===== */
  if (popupCloseBtn) {
    popupCloseBtn.addEventListener("click", function () {
      document.getElementById("review-popup").style.display = "none";
      document.body.style.overflow = "auto";
    });
  }

  /* ===== ESC Close Popup ===== */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.getElementById("review-popup").style.display = "none";
      document.body.style.overflow = "auto";
    }
  });

  /* ===== Initial Load ===== */
  loadRecentDocuments();
});

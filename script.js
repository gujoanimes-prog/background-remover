const API_BASE = (
  typeof window !== "undefined" && window.API_BASE_URL
    ? String(window.API_BASE_URL).replace(/\/$/, "")
    : "https://your-app.onrender.com"
);

const REQUEST_TIMEOUT_MS = 120000;

const promptInput = document.getElementById("promptInput");
const generateBtn = document.getElementById("generateBtn");
const generateStatus = document.getElementById("generateStatus");
const generateError = document.getElementById("generateError");
const generateResult = document.getElementById("generateResult");
const generatePlaceholder = document.getElementById("generatePlaceholder");

const upscaleFile = document.getElementById("upscaleFile");
const upscalePreview = document.getElementById("upscalePreview");
const upscalePreviewEmpty = document.getElementById("upscalePreviewEmpty");
const upscaleScale = document.getElementById("upscaleScale");
const upscaleBtn = document.getElementById("upscaleBtn");
const upscaleStatus = document.getElementById("upscaleStatus");
const upscaleError = document.getElementById("upscaleError");
const upscaleResult = document.getElementById("upscaleResult");
const upscalePlaceholder = document.getElementById("upscalePlaceholder");

const apiBaseDisplay = document.getElementById("apiBaseDisplay");

let upscaleObjectUrl = "";

function setText(el, text) {
  el.textContent = text || "";
}

function showImg(imgEl, placeholderEl, url) {
  imgEl.onerror = () => {
    imgEl.hidden = true;
    placeholderEl.hidden = false;
    setText(placeholderEl, "Image failed to load.");
  };
  imgEl.onload = () => {
    placeholderEl.hidden = true;
    imgEl.hidden = false;
  };
  imgEl.src = url;
}

function clearUpscalePreview() {
  upscalePreview.hidden = true;
  upscalePreview.removeAttribute("src");
  upscalePreviewEmpty.hidden = false;
  setText(upscalePreviewEmpty, "No file selected");
  if (upscaleObjectUrl) {
    URL.revokeObjectURL(upscaleObjectUrl);
    upscaleObjectUrl = "";
  }
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

if (apiBaseDisplay) {
  apiBaseDisplay.textContent = API_BASE;
}

generateBtn.addEventListener("click", async () => {
  const prompt = promptInput.value.trim();
  setText(generateError, "");

  if (!prompt) {
    setText(generateError, "Enter a prompt.");
    return;
  }

  generateBtn.disabled = true;
  generateStatus.hidden = false;
  generateResult.hidden = true;
  generateResult.removeAttribute("src");
  generatePlaceholder.hidden = false;
  setText(generatePlaceholder, "Generating…");

  try {
    const res = await fetchWithTimeout(`${API_BASE}/api/generate-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.details || `Request failed (${res.status})`);
    }
    if (!data.image || typeof data.image !== "string") {
      throw new Error("Invalid response: missing image URL.");
    }

    showImg(generateResult, generatePlaceholder, data.image);
  } catch (err) {
    if (err.name === "AbortError") {
      setText(generateError, "Request timed out. Check API URL and server.");
    } else {
      setText(generateError, err.message || "Something went wrong.");
    }
    generatePlaceholder.hidden = false;
    setText(generatePlaceholder, "Result appears here");
  } finally {
    generateBtn.disabled = false;
    generateStatus.hidden = true;
  }
});

upscaleFile.addEventListener("change", () => {
  setText(upscaleError, "");
  const file = upscaleFile.files?.[0];
  if (!file) {
    upscaleBtn.disabled = true;
    clearUpscalePreview();
    return;
  }

  clearUpscalePreview();
  upscaleObjectUrl = URL.createObjectURL(file);
  showImg(upscalePreview, upscalePreviewEmpty, upscaleObjectUrl);
  upscaleBtn.disabled = false;
});

upscaleBtn.addEventListener("click", async () => {
  const file = upscaleFile.files?.[0];
  setText(upscaleError, "");

  if (!file) {
    setText(upscaleError, "Choose an image file.");
    return;
  }

  const scale = Number(upscaleScale.value);
  if (!Number.isFinite(scale) || scale < 1 || scale > 10) {
    setText(upscaleError, "Scale must be between 1 and 10.");
    return;
  }

  upscaleBtn.disabled = true;
  upscaleStatus.hidden = false;
  upscaleResult.hidden = true;
  upscaleResult.removeAttribute("src");
  upscalePlaceholder.hidden = false;
  setText(upscalePlaceholder, "Upscaling…");

  const formData = new FormData();
  formData.append("image", file);
  formData.append("scale", String(Math.round(scale)));

  try {
    const res = await fetchWithTimeout(`${API_BASE}/api/upscale`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.details || `Request failed (${res.status})`);
    }
    if (!data.image || typeof data.image !== "string") {
      throw new Error("Invalid response: missing image URL.");
    }

    showImg(upscaleResult, upscalePlaceholder, data.image);
  } catch (err) {
    if (err.name === "AbortError") {
      setText(upscaleError, "Request timed out. Check API URL and server.");
    } else {
      setText(upscaleError, err.message || "Something went wrong.");
    }
    upscalePlaceholder.hidden = false;
    setText(upscalePlaceholder, "Result appears here");
  } finally {
    upscaleBtn.disabled = !upscaleFile.files?.[0];
    upscaleStatus.hidden = true;
  }
});

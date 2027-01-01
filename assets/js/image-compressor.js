(() => {
  "use strict";

  const fileInput = document.getElementById("compress-file");
  if (!fileInput) return;

  const targetInput = document.getElementById("target-kb");
  const formatInput = document.getElementById("output-format");
  const qualityInput = document.getElementById("quality");
  const qualityValue = document.getElementById("quality-value");
  const qualityHint = document.getElementById("quality-hint");
  const beforeImage = document.getElementById("before-image");
  const afterImage = document.getElementById("after-image");
  const beforeEmpty = document.getElementById("before-empty");
  const afterEmpty = document.getElementById("after-empty");
  const originalSize = document.getElementById("original-size");
  const outputSize = document.getElementById("output-size");
  const sizeChange = document.getElementById("size-change");
  const status = document.getElementById("compress-status");
  const downloadButton = document.getElementById("download-compressed");

  let sourceFile = null;
  let sourceImage = null;
  let sourceUrl = null;
  let resultUrl = null;
  let resultBlob = null;
  let runId = 0;
  let selectionId = 0;
  let debounceTimer = 0;

  const types = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
  };

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "";
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} bytes`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function sourceType(file) {
    if (!file || !file.name) return "";
    if (["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file.type;
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    return types[extension] || "";
  }

  function loadImage(file, url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The selected file could not be decoded as an image."));
      image.src = url;
    });
  }

  function encode(width, height, mime, quality) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: mime !== "image/jpeg" });
    if (!context) return Promise.reject(new Error("This browser could not create an image canvas."));
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#ffffff";
    if (mime === "image/jpeg") context.fillRect(0, 0, width, height);
    context.drawImage(sourceImage, 0, 0, width, height);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) {
          reject(new Error("The browser could not encode this image. Try a smaller image or another output format."));
          return;
        }
        if (blob.type !== mime) {
          reject(new Error(`This browser cannot encode ${mime.replace("image/", "").toUpperCase()} images. Choose another output format.`));
          return;
        }
        resolve(blob);
      }, mime, mime === "image/png" ? undefined : quality);
    });
  }

  async function searchQuality(width, height, mime, maximum, targetBytes, fallback) {
    if (mime === "image/png") return fallback;
    let low = 0.35;
    let high = maximum;
    let best = await encode(width, height, mime, low);
    if (best.size > targetBytes) return fallback;
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const middle = (low + high) / 2;
      const candidate = await encode(width, height, mime, middle);
      if (candidate.size <= targetBytes) {
        low = middle;
        best = candidate;
      } else {
        high = middle;
      }
    }
    return best;
  }

  async function compress(id) {
    if (!sourceFile || !sourceImage) return;
    const targetKb = Number(targetInput.value);
    if (!Number.isFinite(targetKb) || targetKb <= 0 || targetKb > 1000000) {
      resultBlob = null;
      downloadButton.disabled = true;
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = null;
      afterImage.hidden = true;
      afterEmpty.hidden = false;
      outputSize.textContent = "Not ready";
      sizeChange.textContent = "Not ready";
      setStatus("Enter a target greater than 0 KB and no more than 1,000,000 KB.", "error");
      return;
    }

    const requestedType = formatInput.value === "original" ? sourceType(sourceFile) : formatInput.value;
    if (!requestedType) {
      setStatus("The original image format could not be identified. Choose JPEG, PNG, or WebP output.", "error");
      return;
    }

    const maxQuality = Number(qualityInput.value) / 100;
    const targetBytes = Math.floor(targetKb * 1024);
    const originalWidth = sourceImage.naturalWidth;
    const originalHeight = sourceImage.naturalHeight;
    let width = originalWidth;
    let height = originalHeight;
    let result;
    let targetReached = false;

    try {
      if (formatInput.value === "original" && targetBytes >= sourceFile.size) {
        result = sourceFile;
        targetReached = true;
      } else {
        result = await encode(width, height, requestedType, maxQuality);
        if (id !== runId) return;

        if (result.size <= targetBytes) {
          result = await searchQuality(width, height, requestedType, maxQuality, targetBytes, result);
          targetReached = result.size <= targetBytes;
        } else {
          const minimumQuality = requestedType === "image/png" ? undefined : 0.35;
          let smallest = await encode(Math.max(1, Math.round(originalWidth * 0.05)), Math.max(1, Math.round(originalHeight * 0.05)), requestedType, minimumQuality);
          if (id !== runId) return;

          if (smallest.size <= targetBytes) {
            let lowScale = 0.05;
            let highScale = 1;
            result = smallest;
            width = Math.max(1, Math.round(originalWidth * lowScale));
            height = Math.max(1, Math.round(originalHeight * lowScale));
            for (let attempt = 0; attempt < 8; attempt += 1) {
              const scale = (lowScale + highScale) / 2;
              const candidateWidth = Math.max(1, Math.round(originalWidth * scale));
              const candidateHeight = Math.max(1, Math.round(originalHeight * scale));
              const candidate = await encode(candidateWidth, candidateHeight, requestedType, minimumQuality);
              if (id !== runId) return;
              if (candidate.size <= targetBytes) {
                lowScale = scale;
                width = candidateWidth;
                height = candidateHeight;
                result = candidate;
              } else {
                highScale = scale;
              }
            }
            result = await searchQuality(width, height, requestedType, maxQuality, targetBytes, result);
            targetReached = result.size <= targetBytes;
          } else {
            result = smallest;
            width = Math.max(1, Math.round(originalWidth * 0.05));
            height = Math.max(1, Math.round(originalHeight * 0.05));
          }
        }
      }

      if (id !== runId) return;
      resultBlob = result;
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(result);
      afterImage.src = resultUrl;
      afterImage.hidden = false;
      afterEmpty.hidden = true;
      originalSize.textContent = formatBytes(sourceFile.size);
      outputSize.textContent = formatBytes(result.size);
      const change = ((sourceFile.size - result.size) / sourceFile.size) * 100;
      sizeChange.textContent = change >= 0 ? `${change.toFixed(1)}% smaller` : `${Math.abs(change).toFixed(1)}% larger`;
      downloadButton.disabled = false;
      const dimensions = `${width} × ${height} px`;
      if (targetReached) {
        setStatus(`Target reached. Output: ${dimensions} · ${formatBytes(result.size)}.`, "success");
      } else {
        setStatus(`Target not reached. Best available output: ${dimensions} · ${formatBytes(result.size)}; requested maximum was ${targetKb} KB.`, "warning");
      }
    } catch (error) {
      if (id !== runId) return;
      resultBlob = null;
      downloadButton.disabled = true;
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = null;
      afterImage.hidden = true;
      afterEmpty.hidden = false;
      outputSize.textContent = "Not ready";
      sizeChange.textContent = "Not ready";
      setStatus(error instanceof Error ? error.message : "The image could not be compressed.", "error");
    }
  }

  function scheduleCompression() {
    window.clearTimeout(debounceTimer);
    const id = ++runId;
    debounceTimer = window.setTimeout(() => compress(id), 220);
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const currentSelection = ++selectionId;
    runId += 1;
    window.clearTimeout(debounceTimer);
    const mime = sourceType(file);
    if (!mime) {
      fileInput.value = "";
      setStatus("Choose a JPG, PNG, or WebP image file. The current preview was left unchanged.", "error");
      return;
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    resultBlob = null;
    sourceImage = null;
    downloadButton.disabled = true;
    sourceFile = file;
    sourceUrl = URL.createObjectURL(file);
    originalSize.textContent = formatBytes(file.size);
    outputSize.textContent = "Processing…";
    sizeChange.textContent = "Processing…";
    beforeEmpty.hidden = true;
    beforeImage.hidden = false;
    beforeImage.src = sourceUrl;
    afterImage.hidden = true;
    afterEmpty.hidden = false;
    const currentType = formatInput.value === "original" ? mime : formatInput.value;
    const lossy = currentType !== "image/png";
    qualityInput.disabled = !lossy;
    qualityHint.textContent = lossy
      ? "Quality applies only to JPEG and WebP. PNG has no lossy quality setting; its dimensions may be reduced if needed."
      : "PNG does not use a lossy quality setting; its dimensions may be reduced if needed.";
    setStatus("Reading image…", "");
    try {
      const loadedImage = await loadImage(file, sourceUrl);
      if (currentSelection !== selectionId) return;
      if (loadedImage.naturalWidth * loadedImage.naturalHeight > 40000000) {
        sourceImage = null;
        beforeImage.hidden = true;
        beforeEmpty.hidden = false;
        outputSize.textContent = "Not ready";
        sizeChange.textContent = "Not ready";
        setStatus("This image has more than 40 megapixels, beyond the safe processing limit for this browser tool.", "error");
        return;
      }
      sourceImage = loadedImage;
      setStatus(`Original dimensions: ${sourceImage.naturalWidth} × ${sourceImage.naturalHeight} px.`, "");
      scheduleCompression();
    } catch (error) {
      if (currentSelection !== selectionId) return;
      sourceImage = null;
      beforeImage.hidden = true;
      beforeEmpty.hidden = false;
      outputSize.textContent = "Not ready";
      sizeChange.textContent = "Not ready";
      setStatus(error instanceof Error ? error.message : "The selected file could not be read.", "error");
    }
  });

  targetInput.addEventListener("input", scheduleCompression);
  formatInput.addEventListener("change", scheduleCompression);
  qualityInput.addEventListener("input", () => {
    qualityValue.value = `${qualityInput.value}%`;
    qualityValue.textContent = `${qualityInput.value}%`;
    scheduleCompression();
  });
  formatInput.addEventListener("change", () => {
    const currentType = formatInput.value === "original" ? sourceType(sourceFile) : formatInput.value;
    const lossy = currentType !== "image/png";
    qualityInput.disabled = !lossy;
    qualityHint.textContent = lossy
      ? "Quality applies only to JPEG and WebP. PNG has no lossy quality setting; its dimensions may be reduced if needed."
      : "PNG does not use a lossy quality setting; its dimensions may be reduced if needed.";
  });

  downloadButton.addEventListener("click", () => {
    if (!resultBlob || !sourceFile) return;
    const mime = resultBlob.type;
    const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
    const baseName = sourceFile.name.replace(/\.[^.]+$/, "") || "compressed-image";
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = `${baseName}-compressed.${extension}`;
    link.click();
  });

  window.addEventListener("pagehide", () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
  });
})();

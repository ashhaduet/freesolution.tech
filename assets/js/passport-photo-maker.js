(() => {
  "use strict";

  const fileInput = document.getElementById("portrait-file");
  if (!fileInput) return;

  const PDFDocument = window.PDFLib && window.PDFLib.PDFDocument;
  const widthInput = document.getElementById("photo-width");
  const heightInput = document.getElementById("photo-height");
  const unitInput = document.getElementById("photo-unit");
  const backgroundToggle = document.getElementById("replace-background");
  const backgroundColor = document.getElementById("background-color");
  const copiesInput = document.getElementById("photo-copies");
  const sheetSizeInput = document.getElementById("photo-sheet-size");
  const canvas = document.getElementById("crop-canvas");
  const centerButton = document.getElementById("center-crop");
  const photoDownload = document.getElementById("download-photo");
  const sheetDownload = document.getElementById("download-photo-sheet");
  const photoStatus = document.getElementById("photo-status");
  const cropPreview = document.getElementById("cropped-photo");
  const cropEmpty = document.getElementById("cropped-empty");
  const outputDimensions = document.getElementById("output-dimensions");
  const sheet = document.getElementById("sheet-preview");
  const sheetGrid = document.getElementById("sheet-grid");
  const sheetSummary = document.getElementById("sheet-summary");
  const context = canvas.getContext("2d");
  const sources = { mm: 1 / 25.4, in: 1, px: 1 / 300 };

  let sourceImage = null;
  let sourceUrl = null;
  let crop = null;
  let cropAspect = 35 / 45;
  let outputBlob = null;
  let outputUrl = null;
  let generation = 0;
  let loadId = 0;
  let debounceTimer = 0;
  let dragMode = "";
  let dragOrigin = null;
  let previousUnit = unitInput.value;

  function setStatus(message, state) {
    photoStatus.textContent = message;
    photoStatus.dataset.state = state || "";
  }

  function dimensionsInPixels() {
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new Error("Enter a width and height greater than 0.");
    }
    const unit = unitInput.value;
    const multiplier = unit === "mm" ? 300 / 25.4 : unit === "in" ? 300 : 1;
    const outputWidth = Math.round(width * multiplier);
    const outputHeight = Math.round(height * multiplier);
    if (outputWidth > 6000 || outputHeight > 6000 || outputWidth * outputHeight > 20000000) {
      throw new Error("The requested crop is too large. Keep each side at or below 6,000 px and the image at or below 20 megapixels.");
    }
    return { width: outputWidth, height: outputHeight };
  }

  function dimensionsInMillimetres() {
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new Error("Enter a width and height greater than 0.");
    }
    const unit = unitInput.value;
    const multiplier = unit === "mm" ? 1 : unit === "in" ? 25.4 : 25.4 / 300;
    return { width: width * multiplier, height: height * multiplier };
  }

  function currentRatio() {
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 35 / 45;
    return width / height;
  }

  function fitCropToRatio() {
    if (!sourceImage || !crop) return;
    cropAspect = currentRatio();
    const currentCenterX = crop.x + crop.width / 2;
    const currentCenterY = crop.y + crop.height / 2;
    const maxWidth = canvas.width * 0.92;
    const maxHeight = canvas.height * 0.92;
    let width = Math.min(crop.width, crop.height * cropAspect, maxWidth);
    let height = width / cropAspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * cropAspect;
    }
    crop.width = Math.min(canvas.width, Math.max(1, width));
    crop.height = Math.min(canvas.height, Math.max(1, crop.width / cropAspect));
    crop.x = Math.min(canvas.width - crop.width, Math.max(0, currentCenterX - crop.width / 2));
    crop.y = Math.min(canvas.height - crop.height, Math.max(0, currentCenterY - crop.height / 2));
  }

  function resetCrop() {
    if (!sourceImage) return;
    cropAspect = currentRatio();
    const maxWidth = canvas.width * 0.88;
    const maxHeight = canvas.height * 0.88;
    let width = Math.min(maxWidth, maxHeight * cropAspect);
    let height = width / cropAspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * cropAspect;
    }
    crop = {
      x: (canvas.width - width) / 2,
      y: (canvas.height - height) / 2,
      width: Math.min(canvas.width, Math.max(1, width)),
      height: Math.min(canvas.height, Math.max(1, height))
    };
    drawCropCanvas();
    scheduleOutput();
  }

  function drawCropCanvas() {
    if (!sourceImage) {
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
    if (!crop) return;

    context.fillStyle = "rgba(15,23,42,.55)";
    context.fillRect(0, 0, canvas.width, crop.y);
    context.fillRect(0, crop.y, crop.x, crop.height);
    context.fillRect(crop.x + crop.width, crop.y, canvas.width - crop.x - crop.width, crop.height);
    context.fillRect(0, crop.y + crop.height, canvas.width, canvas.height - crop.y - crop.height);
    context.strokeStyle = "#FFFFFF";
    context.lineWidth = Math.max(2, canvas.width / 500);
    context.strokeRect(crop.x, crop.y, crop.width, crop.height);
    const handle = Math.max(12, canvas.width / 60);
    context.fillStyle = "#14532D";
    context.fillRect(crop.x + crop.width - handle / 2, crop.y + crop.height - handle / 2, handle, handle);
    context.strokeStyle = "#FFFFFF";
    context.lineWidth = 2;
    context.strokeRect(crop.x + crop.width - handle / 2, crop.y + crop.height - handle / 2, handle, handle);
  }

  function setCropFromPointer(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function replaceNearWhitePixels(context2d, width, height, color) {
    const imageData = context2d.getImageData(0, 0, width, height);
    const data = imageData.data;
    const red = parseInt(color.slice(1, 3), 16);
    const green = parseInt(color.slice(3, 5), 16);
    const blue = parseInt(color.slice(5, 7), 16);
    for (let index = 0; index < data.length; index += 4) {
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      if (r >= 242 && g >= 242 && b >= 242 && Math.max(r, g, b) - Math.min(r, g, b) <= 22) {
        data[index] = red;
        data[index + 1] = green;
        data[index + 2] = blue;
        data[index + 3] = 255;
      }
    }
    context2d.putImageData(imageData, 0, 0);
  }

  function getSheetLayout(photoMm, copies) {
    const paper = sheetSizeInput.value === "letter"
      ? { width: 215.9, height: 279.4, label: "Letter" }
      : { width: 210, height: 297, label: "A4" };
    const margin = 10;
    const gap = 4;
    const columns = Math.floor((paper.width - margin * 2 + gap) / (photoMm.width + gap));
    const rows = Math.floor((paper.height - margin * 2 + gap) / (photoMm.height + gap));
    const capacity = columns * rows;
    if (capacity < 1) throw new Error("This photo size will not fit on the selected sheet with the 10 mm margins. Choose smaller dimensions or a different sheet.");
    return { paper, margin, gap, columns, rows, capacity, pages: Math.ceil(copies / capacity) };
  }

  function updateSheetPreview() {
    sheetGrid.replaceChildren();
    if (!outputUrl) {
      sheetSummary.textContent = "The sheet preview appears after a photo is loaded.";
      sheetGrid.style.gridTemplateColumns = "1fr";
      return;
    }
    try {
      const copies = Number(copiesInput.value);
      if (!Number.isInteger(copies) || copies < 1 || copies > 100) throw new Error("Enter between 1 and 100 copies.");
      const photoMm = dimensionsInMillimetres();
      const layout = getSheetLayout(photoMm, copies);
      sheet.style.aspectRatio = `${layout.paper.width}/${layout.paper.height}`;
      sheetGrid.style.gridTemplateColumns = `repeat(${layout.columns},minmax(0,1fr))`;
      const firstPageCopies = Math.min(copies, layout.capacity);
      for (let index = 0; index < firstPageCopies; index += 1) {
        const image = document.createElement("img");
        image.src = outputUrl;
        image.alt = "";
        sheetGrid.appendChild(image);
      }
      sheetSummary.textContent = `${layout.paper.label} · ${layout.columns} across × ${layout.rows} rows · ${layout.capacity} per page · ${layout.pages} PDF page${layout.pages === 1 ? "" : "s"}.`;
      sheetDownload.disabled = !PDFDocument;
    } catch (error) {
      sheetSummary.textContent = error instanceof Error ? error.message : "The chosen dimensions do not fit this sheet.";
      sheetDownload.disabled = true;
    }
  }

  function scheduleOutput() {
    window.clearTimeout(debounceTimer);
    const id = ++generation;
    if (!sourceImage || !crop) return;
    outputBlob = null;
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = null;
    photoDownload.disabled = true;
    sheetDownload.disabled = true;
    cropPreview.hidden = true;
    cropEmpty.hidden = false;
    outputDimensions.textContent = "Updating crop…";
    updateSheetPreview();
    debounceTimer = window.setTimeout(() => createCrop(id), 120);
  }

  function createCrop(id) {
    try {
      const dimensions = dimensionsInPixels();
      const outputCanvas = document.createElement("canvas");
      outputCanvas.width = dimensions.width;
      outputCanvas.height = dimensions.height;
      const outputContext = outputCanvas.getContext("2d", { willReadFrequently: backgroundToggle.checked });
      if (!outputContext) throw new Error("This browser could not create the cropped image.");
      const scaleX = sourceImage.naturalWidth / canvas.width;
      const scaleY = sourceImage.naturalHeight / canvas.height;
      outputContext.drawImage(
        sourceImage,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        dimensions.width,
        dimensions.height
      );
      if (backgroundToggle.checked) {
        replaceNearWhitePixels(outputContext, dimensions.width, dimensions.height, backgroundColor.value);
      }
      outputCanvas.toBlob((blob) => {
        outputCanvas.width = 0;
        outputCanvas.height = 0;
        if (id !== generation) return;
        if (!blob) {
          outputBlob = null;
          if (outputUrl) URL.revokeObjectURL(outputUrl);
          outputUrl = null;
          photoDownload.disabled = true;
          sheetDownload.disabled = true;
          cropPreview.hidden = true;
          cropEmpty.hidden = false;
          outputDimensions.textContent = "No crop selected.";
          updateSheetPreview();
          setStatus("The browser could not export this crop. Try a smaller output size.", "error");
          return;
        }
        outputBlob = blob;
        if (outputUrl) URL.revokeObjectURL(outputUrl);
        outputUrl = URL.createObjectURL(blob);
        cropPreview.src = outputUrl;
        cropPreview.hidden = false;
        cropEmpty.hidden = true;
        outputDimensions.textContent = `${dimensions.width} × ${dimensions.height} px · JPEG`;
        photoDownload.disabled = false;
        centerButton.disabled = false;
        updateSheetPreview();
        setStatus(`Crop ready at ${dimensions.width} × ${dimensions.height} px. Review the sheet preview before downloading.`, "success");
      }, "image/jpeg", 0.94);
    } catch (error) {
      if (id !== generation) return;
      outputBlob = null;
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      outputUrl = null;
      photoDownload.disabled = true;
      sheetDownload.disabled = true;
      cropPreview.hidden = true;
      cropEmpty.hidden = false;
      outputDimensions.textContent = "No crop selected.";
      updateSheetPreview();
      setStatus(error instanceof Error ? error.message : "Could not create this crop.", "error");
    }
  }

  function downloadBlob(blob, filename, mime) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    if (mime) link.type = mime;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function createSheetPdf() {
    if (!PDFDocument || !outputBlob || !outputUrl) {
      setStatus("Create a crop before downloading the printable PDF sheet.", "error");
      return;
    }
    const copies = Number(copiesInput.value);
    if (!Number.isInteger(copies) || copies < 1 || copies > 100) {
      setStatus("Enter a copy count from 1 to 100.", "error");
      copiesInput.focus();
      return;
    }
    const cropBlob = outputBlob;
    try {
      const photoMm = dimensionsInMillimetres();
      const layout = getSheetLayout(photoMm, copies);
      sheetDownload.disabled = true;
      photoDownload.disabled = true;
      setStatus("Building the printable sheet locally…", "");
      const pdf = await PDFDocument.create();
      const embedded = await pdf.embedJpg(new Uint8Array(await cropBlob.arrayBuffer()));
      const pageWidth = layout.paper.width * 72 / 25.4;
      const pageHeight = layout.paper.height * 72 / 25.4;
      const margin = layout.margin * 72 / 25.4;
      const gap = layout.gap * 72 / 25.4;
      const photoWidth = photoMm.width * 72 / 25.4;
      const photoHeight = photoMm.height * 72 / 25.4;

      for (let start = 0; start < copies; start += layout.capacity) {
        const page = pdf.addPage([pageWidth, pageHeight]);
        const onPage = Math.min(layout.capacity, copies - start);
        for (let index = 0; index < onPage; index += 1) {
          const column = index % layout.columns;
          const row = Math.floor(index / layout.columns);
          page.drawImage(embedded, {
            x: margin + column * (photoWidth + gap),
            y: pageHeight - margin - photoHeight - row * (photoHeight + gap),
            width: photoWidth,
            height: photoHeight
          });
        }
      }
      const bytes = await pdf.save();
      downloadBlob(new Blob([bytes], { type: "application/pdf" }), "passport-photo-print-sheet.pdf", "application/pdf");
      setStatus(`Created a ${layout.pages}-page ${layout.paper.label} sheet with ${copies} copies. Download started.`, "success");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not create the printable sheet.", "error");
    } finally {
      photoDownload.disabled = !outputBlob;
      updateSheetPreview();
    }
  }

  function pointerDown(event) {
    if (!crop) return;
    const point = setCropFromPointer(event);
    const handleSize = Math.max(20, canvas.width / 35);
    if (point.x >= crop.x + crop.width - handleSize && point.y >= crop.y + crop.height - handleSize) {
      dragMode = "resize";
    } else if (point.x >= crop.x && point.x <= crop.x + crop.width && point.y >= crop.y && point.y <= crop.y + crop.height) {
      dragMode = "move";
    } else {
      return;
    }
    dragOrigin = { point, crop: { ...crop } };
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function pointerMove(event) {
    if (!dragMode || !dragOrigin) return;
    const point = setCropFromPointer(event);
    const deltaX = point.x - dragOrigin.point.x;
    const deltaY = point.y - dragOrigin.point.y;
    if (dragMode === "move") {
      crop.x = Math.min(canvas.width - crop.width, Math.max(0, dragOrigin.crop.x + deltaX));
      crop.y = Math.min(canvas.height - crop.height, Math.max(0, dragOrigin.crop.y + deltaY));
    } else {
      const origin = dragOrigin.crop;
      const change = Math.abs(deltaX) >= Math.abs(deltaY * cropAspect) ? deltaX : deltaY * cropAspect;
      let width = Math.max(24, origin.width + change);
      width = Math.min(width, canvas.width - origin.x, (canvas.height - origin.y) * cropAspect);
      crop.width = width;
      crop.height = width / cropAspect;
    }
    drawCropCanvas();
    scheduleOutput();
  }

  function pointerUp(event) {
    if (!dragMode) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    dragMode = "";
    dragOrigin = null;
  }

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);
  canvas.addEventListener("keydown", (event) => {
    if (!crop || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 3 : 5;
    if (event.shiftKey) {
      const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? step : -step;
      const width = Math.max(24, Math.min(canvas.width - crop.x, (canvas.height - crop.y) * cropAspect, crop.width + delta));
      crop.width = width;
      crop.height = width / cropAspect;
    } else {
      if (event.key === "ArrowLeft") crop.x = Math.max(0, crop.x - step);
      if (event.key === "ArrowRight") crop.x = Math.min(canvas.width - crop.width, crop.x + step);
      if (event.key === "ArrowUp") crop.y = Math.max(0, crop.y - step);
      if (event.key === "ArrowDown") crop.y = Math.min(canvas.height - crop.height, crop.y + step);
    }
    drawCropCanvas();
    scheduleOutput();
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    const id = ++loadId;
    const supported = ["image/jpeg", "image/png", "image/webp"].includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!supported) {
      setStatus("Choose a JPG, PNG, or WebP portrait image. The current preview was left unchanged.", "error");
      return;
    }
    generation += 1;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    sourceImage = null;
    crop = null;
    outputBlob = null;
    outputUrl = null;
    canvas.width = 0;
    canvas.height = 0;
    photoDownload.disabled = true;
    sheetDownload.disabled = true;
    centerButton.disabled = true;
    cropPreview.hidden = true;
    cropEmpty.hidden = false;
    sheetGrid.replaceChildren();
    outputDimensions.textContent = "No crop selected.";
    updateSheetPreview();
    sourceUrl = URL.createObjectURL(file);
    setStatus("Loading portrait locally…", "");
    try {
      const image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error("This file could not be decoded as an image."));
        element.src = sourceUrl;
      });
      if (id !== loadId) return;
      sourceImage = image;
      const scale = Math.min(1, 1200 / image.naturalWidth, 1200 / image.naturalHeight);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      crop = null;
      resetCrop();
      setStatus(`Loaded ${image.naturalWidth} × ${image.naturalHeight} px. Drag the crop or use the keyboard controls.`, "");
    } catch (error) {
      if (id !== loadId) return;
      sourceImage = null;
      setStatus(error instanceof Error ? error.message : "The portrait could not be read.", "error");
    }
  });

  centerButton.addEventListener("click", resetCrop);
  widthInput.addEventListener("input", () => { fitCropToRatio(); drawCropCanvas(); scheduleOutput(); });
  heightInput.addEventListener("input", () => { fitCropToRatio(); drawCropCanvas(); scheduleOutput(); });
  unitInput.addEventListener("change", () => {
    const nextUnit = unitInput.value;
    const conversion = sources[previousUnit] / sources[nextUnit];
    [widthInput, heightInput].forEach((input) => {
      const value = Number(input.value);
      if (Number.isFinite(value)) input.value = String(Number((value * conversion).toFixed(3)));
    });
    previousUnit = nextUnit;
    fitCropToRatio();
    drawCropCanvas();
    scheduleOutput();
  });
  backgroundToggle.addEventListener("change", () => {
    backgroundColor.disabled = !backgroundToggle.checked;
    scheduleOutput();
  });
  backgroundColor.addEventListener("input", scheduleOutput);
  copiesInput.addEventListener("input", updateSheetPreview);
  sheetSizeInput.addEventListener("change", updateSheetPreview);

  photoDownload.addEventListener("click", () => {
    if (!outputBlob) return;
    downloadBlob(outputBlob, "custom-photo.jpg", "image/jpeg");
  });
  sheetDownload.addEventListener("click", createSheetPdf);

  window.addEventListener("pagehide", () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
  });

  if (!PDFDocument) setStatus("The local PDF library did not load. The crop preview is available, but PDF sheets are disabled.", "warning");
})();

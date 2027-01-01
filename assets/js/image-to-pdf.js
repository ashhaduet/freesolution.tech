(() => {
  "use strict";

  const fileInput = document.getElementById("image-files");
  if (!fileInput) return;

  const PDFDocument = window.PDFLib && window.PDFLib.PDFDocument;
  const pageSizeInput = document.getElementById("page-size");
  const orientationInput = document.getElementById("orientation");
  const marginInput = document.getElementById("page-margin");
  const list = document.getElementById("image-order-list");
  const convertButton = document.getElementById("make-image-pdf");
  const clearButton = document.getElementById("clear-images");
  const status = document.getElementById("image-pdf-status");
  const images = [];
  let nextId = 1;
  let busy = false;

  const extensions = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
  };

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "";
  }

  function typeFor(file) {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file.type;
    return extensions[file.name.slice(file.name.lastIndexOf(".")).toLowerCase()] || "";
  }

  function loadImage(file, url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("The file could not be decoded as an image."));
      image.src = url;
    });
  }

  function updateButtons() {
    convertButton.disabled = busy || images.length === 0;
    clearButton.disabled = busy || images.length === 0;
    fileInput.disabled = busy;
    pageSizeInput.disabled = busy;
    orientationInput.disabled = busy || pageSizeInput.value === "fit";
    marginInput.disabled = busy;
  }

  function moveImage(index, direction) {
    const destination = index + direction;
    if (destination < 0 || destination >= images.length) return;
    [images[index], images[destination]] = [images[destination], images[index]];
    renderList();
  }

  function renderList() {
    list.replaceChildren();
    if (images.length === 0) {
      const empty = document.createElement("li");
      empty.className = "file-tool-item";
      empty.textContent = "Selected images will appear here.";
      list.appendChild(empty);
    }

    images.forEach((record, index) => {
      const row = document.createElement("li");
      row.className = "file-tool-item";
      row.draggable = true;
      row.dataset.index = String(index);

      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "file-tool-drag";
      handle.textContent = "⠿";
      handle.setAttribute("aria-label", `Image ${index + 1} drag handle`);
      handle.title = "Drag to reorder";

      const main = document.createElement("span");
      main.className = "file-tool-item-main";
      const thumbnail = document.createElement("img");
      thumbnail.src = record.url;
      thumbnail.alt = "";
      const copy = document.createElement("span");
      copy.className = "file-tool-item-copy";
      const name = document.createElement("strong");
      name.textContent = `Page ${index + 1} · ${record.file.name}`;
      const detail = document.createElement("small");
      detail.textContent = `${record.width} × ${record.height} px`;
      copy.append(name, detail);
      main.append(thumbnail, copy);

      const buttons = document.createElement("span");
      buttons.className = "file-tool-item-buttons";
      const up = document.createElement("button");
      up.type = "button";
      up.textContent = "Move up";
      up.disabled = index === 0 || busy;
      up.addEventListener("click", () => moveImage(index, -1));
      const down = document.createElement("button");
      down.type = "button";
      down.textContent = "Move down";
      down.disabled = index === images.length - 1 || busy;
      down.addEventListener("click", () => moveImage(index, 1));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${record.file.name}`);
      remove.disabled = busy;
      remove.addEventListener("click", () => removeImage(record.id));
      buttons.append(up, down, remove);

      row.append(handle, main, buttons);
      row.addEventListener("dragstart", (event) => {
        row.classList.add("is-dragging");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      });
      row.addEventListener("dragend", () => row.classList.remove("is-dragging", "is-drop-target"));
      row.addEventListener("dragover", (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        row.classList.add("is-drop-target");
      });
      row.addEventListener("dragleave", () => row.classList.remove("is-drop-target"));
      row.addEventListener("drop", (event) => {
        event.preventDefault();
        row.classList.remove("is-drop-target");
        const from = Number(event.dataTransfer.getData("text/plain"));
        const to = Number(row.dataset.index);
        if (Number.isInteger(from) && Number.isInteger(to) && from !== to) {
          const [moved] = images.splice(from, 1);
          images.splice(to, 0, moved);
          renderList();
        }
      });
      list.appendChild(row);
    });
    updateButtons();
  }

  function removeImage(id) {
    if (busy) return;
    const index = images.findIndex((record) => record.id === id);
    if (index < 0) return;
    const [removed] = images.splice(index, 1);
    URL.revokeObjectURL(removed.url);
    renderList();
    setStatus(`${removed.file.name} removed. ${images.length} image${images.length === 1 ? "" : "s"} remain.`, "");
  }

  function encodeAsJpeg(record) {
    const canvas = document.createElement("canvas");
    canvas.width = record.width;
    canvas.height = record.height;
    const context = canvas.getContext("2d");
    if (!context) return Promise.reject(new Error("This browser could not create an image canvas."));
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(record.image, 0, 0);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) reject(new Error(`${record.file.name}: the browser could not encode this image as JPEG.`));
        else if (blob.type !== "image/jpeg") reject(new Error(`${record.file.name}: this browser did not create a JPEG image.`));
        else resolve(blob.arrayBuffer());
      }, "image/jpeg", 0.94);
    }).then((arrayBuffer) => new Uint8Array(arrayBuffer));
  }

  async function embedImage(pdf, record) {
    if (record.type === "image/jpeg") return pdf.embedJpg(await encodeAsJpeg(record));
    if (record.type === "image/png") return pdf.embedPng(new Uint8Array(await record.file.arrayBuffer()));
    if (record.type === "image/webp") return pdf.embedJpg(await encodeAsJpeg(record));
    throw new Error(`${record.file.name}: unsupported image format.`);
  }

  function getPageSize(record, marginPoints) {
    const size = pageSizeInput.value;
    if (size === "fit") {
      return {
        width: record.width * 0.75 + marginPoints * 2,
        height: record.height * 0.75 + marginPoints * 2,
        fit: true
      };
    }

    let width;
    let height;
    if (size === "letter") {
      width = 612;
      height = 792;
    } else {
      width = 595.28;
      height = 841.89;
    }
    const orientation = orientationInput.value === "auto"
      ? (record.width > record.height ? "landscape" : "portrait")
      : orientationInput.value;
    if (orientation === "landscape" && width < height) [width, height] = [height, width];
    if (orientation === "portrait" && width > height) [width, height] = [height, width];
    return { width, height, fit: false };
  }

  async function makePdf() {
    if (!PDFDocument) {
      setStatus("The local PDF library did not load. Reload the page and try again.", "error");
      return;
    }
    if (images.length === 0 || busy) {
      setStatus("Choose at least one readable image before creating a PDF.", "error");
      return;
    }
    const marginMm = Number(marginInput.value);
    if (!Number.isFinite(marginMm) || marginMm < 0 || marginMm > 40) {
      setStatus("Enter a page margin between 0 and 40 mm.", "error");
      marginInput.focus();
      return;
    }

    busy = true;
    updateButtons();
    setStatus("Creating one PDF page per image in this browser…", "");
    try {
      const pdf = await PDFDocument.create();
      const marginPoints = marginMm * 72 / 25.4;
      for (const record of images) {
        const embedded = await embedImage(pdf, record);
        const size = getPageSize(record, marginPoints);
        let pageWidth = size.width;
        let pageHeight = size.height;
        if (!size.fit && (pageWidth <= marginPoints * 2 || pageHeight <= marginPoints * 2)) {
          throw new Error("The selected margin leaves no printable area on the chosen page size.");
        }
        const page = pdf.addPage([pageWidth, pageHeight]);
        const availableWidth = size.fit ? pageWidth - marginPoints * 2 : pageWidth - marginPoints * 2;
        const availableHeight = size.fit ? pageHeight - marginPoints * 2 : pageHeight - marginPoints * 2;
        const scale = Math.min(availableWidth / embedded.width, availableHeight / embedded.height);
        const drawWidth = embedded.width * scale;
        const drawHeight = embedded.height * scale;
        page.drawImage(embedded, {
          x: (pageWidth - drawWidth) / 2,
          y: (pageHeight - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight
        });
      }
      const bytes = await pdf.save();
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "images-to-pdf.pdf";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setStatus(`Created a ${images.length}-page PDF. Download started.`, "success");
    } catch (error) {
      setStatus(error instanceof Error ? `Could not create the PDF: ${error.message}` : "Could not create the PDF.", "error");
    } finally {
      busy = false;
      updateButtons();
      renderList();
    }
  }

  fileInput.addEventListener("change", async () => {
    const selected = Array.from(fileInput.files || []);
    fileInput.value = "";
    if (selected.length === 0) return;
    if (!PDFDocument) {
      setStatus("The local PDF library did not load. Reload the page and try again.", "error");
      return;
    }
    busy = true;
    updateButtons();
    let added = 0;
    const errors = [];
    for (const file of selected) {
      const type = typeFor(file);
      if (!type) {
        errors.push(`${file.name}: choose a JPG, PNG, or WebP image.`);
        continue;
      }
      const url = URL.createObjectURL(file);
      try {
        const image = await loadImage(file, url);
        if (image.naturalWidth * image.naturalHeight > 40000000) {
          URL.revokeObjectURL(url);
          errors.push(`${file.name}: this image exceeds the 40-megapixel browser processing limit.`);
          continue;
        }
        images.push({ id: nextId++, file, type, url, image, width: image.naturalWidth, height: image.naturalHeight });
        added += 1;
      } catch (error) {
        URL.revokeObjectURL(url);
        errors.push(`${file.name}: ${error instanceof Error ? error.message : "could not read this image."}`);
      }
    }
    busy = false;
    renderList();
    if (errors.length) setStatus(`${added} image${added === 1 ? "" : "s"} added. ${errors.join(" ")}`, added ? "warning" : "error");
    else setStatus(`Added ${added} image${added === 1 ? "" : "s"}; each will become one PDF page.`, "success");
  });

  clearButton.addEventListener("click", () => {
    if (busy) return;
    images.forEach((record) => URL.revokeObjectURL(record.url));
    images.length = 0;
    renderList();
    setStatus("All selected images cleared from this page.", "");
  });
  convertButton.addEventListener("click", makePdf);
  pageSizeInput.addEventListener("change", updateButtons);

  if (!PDFDocument) setStatus("The local PDF library did not load. PDF conversion is unavailable.", "error");
})();

(() => {
  "use strict";

  const fileInput = document.getElementById("pdf-files");
  if (!fileInput) return;

  const PDFDocument = window.PDFLib && window.PDFLib.PDFDocument;
  const fileList = document.getElementById("pdf-file-list");
  const pageList = document.getElementById("pdf-page-list");
  const sourceSelect = document.getElementById("extract-source");
  const rangeInput = document.getElementById("extract-range");
  const mergeButton = document.getElementById("merge-pdfs");
  const extractButton = document.getElementById("extract-pages");
  const clearButton = document.getElementById("clear-pdfs");
  const status = document.getElementById("pdf-status");

  const documents = [];
  let pageOrder = [];
  let nextId = 1;
  let dragIndex = -1;
  let busy = false;

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "";
  }

  function setBusy(value) {
    busy = value;
    mergeButton.disabled = value || pageOrder.length === 0;
    extractButton.disabled = value || documents.length === 0;
    clearButton.disabled = value || documents.length === 0;
    fileInput.disabled = value;
    sourceSelect.disabled = value || documents.length === 0;
  }

  function fileById(id) {
    return documents.find((record) => record.id === id);
  }

  function moveItem(index, direction) {
    const destination = index + direction;
    if (destination < 0 || destination >= pageOrder.length) return;
    [pageOrder[index], pageOrder[destination]] = [pageOrder[destination], pageOrder[index]];
    renderPages();
  }

  function renderFiles() {
    fileList.replaceChildren();
    if (documents.length === 0) {
      const empty = document.createElement("li");
      empty.className = "file-tool-item";
      empty.textContent = "No PDF files selected.";
      fileList.appendChild(empty);
    }

    documents.forEach((record) => {
      const row = document.createElement("li");
      row.className = "file-tool-item";
      const marker = document.createElement("span");
      marker.className = "file-tool-drag";
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = "PDF";
      const main = document.createElement("span");
      main.className = "file-tool-item-copy";
      const name = document.createElement("strong");
      name.textContent = record.file.name;
      const detail = document.createElement("small");
      detail.textContent = `${record.pageCount} ${record.pageCount === 1 ? "page" : "pages"}`;
      main.append(name, detail);
      const buttons = document.createElement("span");
      buttons.className = "file-tool-item-buttons";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${record.file.name}`);
      remove.addEventListener("click", () => removeFile(record.id));
      buttons.appendChild(remove);
      row.append(marker, main, buttons);
      fileList.appendChild(row);
    });

    sourceSelect.replaceChildren();
    if (documents.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Add a PDF first";
      sourceSelect.appendChild(option);
    } else {
      documents.forEach((record) => {
        const option = document.createElement("option");
        option.value = String(record.id);
        option.textContent = `${record.file.name} (${record.pageCount} pages)`;
        sourceSelect.appendChild(option);
      });
    }
    setBusy(busy);
  }

  function renderPages() {
    pageList.replaceChildren();
    if (pageOrder.length === 0) {
      const empty = document.createElement("li");
      empty.className = "file-tool-item";
      empty.textContent = "Pages appear here after PDFs load.";
      pageList.appendChild(empty);
    }

    pageOrder.forEach((item, index) => {
      const record = fileById(item.documentId);
      if (!record) return;
      const row = document.createElement("li");
      row.className = "file-tool-item";
      row.draggable = true;
      row.dataset.index = String(index);

      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "file-tool-drag";
      handle.textContent = "⠿";
      handle.setAttribute("aria-label", `Page ${index + 1} drag handle`);
      handle.title = "Drag to reorder";

      const main = document.createElement("span");
      main.className = "file-tool-item-copy";
      const name = document.createElement("strong");
      name.textContent = `Page ${index + 1} · ${record.file.name}`;
      const detail = document.createElement("small");
      detail.textContent = `Source page ${item.pageIndex + 1}`;
      main.append(name, detail);

      const buttons = document.createElement("span");
      buttons.className = "file-tool-item-buttons";
      const up = document.createElement("button");
      up.type = "button";
      up.textContent = "Move up";
      up.disabled = index === 0 || busy;
      up.addEventListener("click", () => moveItem(index, -1));
      const down = document.createElement("button");
      down.type = "button";
      down.textContent = "Move down";
      down.disabled = index === pageOrder.length - 1 || busy;
      down.addEventListener("click", () => moveItem(index, 1));
      buttons.append(up, down);
      row.append(handle, main, buttons);
      row.addEventListener("dragstart", (event) => {
        dragIndex = index;
        row.classList.add("is-dragging");
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      });
      row.addEventListener("dragend", () => {
        dragIndex = -1;
        row.classList.remove("is-dragging");
        row.classList.remove("is-drop-target");
      });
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
          const [moved] = pageOrder.splice(from, 1);
          pageOrder.splice(to, 0, moved);
          renderPages();
        }
      });
      pageList.appendChild(row);
    });
    mergeButton.disabled = busy || pageOrder.length === 0;
  }

  function removeFile(id) {
    const index = documents.findIndex((record) => record.id === id);
    if (index < 0 || busy) return;
    const [removed] = documents.splice(index, 1);
    pageOrder = pageOrder.filter((page) => page.documentId !== id);
    removed.document = null;
    renderFiles();
    renderPages();
    setStatus(`${removed.file.name} removed. ${documents.length} PDF file${documents.length === 1 ? "" : "s"} remain.`, "");
  }

  function parseRanges(value, pageCount) {
    const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length === 0) throw new Error("Enter at least one page number or range.");
    const pages = [];
    const seen = new Set();
    for (const part of parts) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error(`“${part}” is not a valid page number or range. Use a format such as 1-3, 5.`);
      const first = Number(match[1]);
      const last = Number(match[2] || match[1]);
      if (first < 1 || last < first || last > pageCount) {
        throw new Error(`The range “${part}” must be within page 1 and page ${pageCount}.`);
      }
      for (let pageNumber = first; pageNumber <= last; pageNumber += 1) {
        if (seen.has(pageNumber)) throw new Error(`Page ${pageNumber} appears more than once in the range.`);
        seen.add(pageNumber);
        pages.push(pageNumber - 1);
      }
    }
    return pages;
  }

  function downloadPdf(bytes, filename) {
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function mergePages() {
    if (!PDFDocument) {
      setStatus("The local PDF library did not load. Reload the page and try again.", "error");
      return;
    }
    if (pageOrder.length === 0 || busy) {
      setStatus("Add at least one readable PDF before merging.", "error");
      return;
    }
    setBusy(true);
    setStatus("Preparing the merged PDF in this browser…", "");
    try {
      const output = await PDFDocument.create();
      const copiedByItem = new Map();
      for (const record of documents) {
        const orderedItems = pageOrder.filter((item) => item.documentId === record.id);
        if (orderedItems.length === 0) continue;
        const copies = await output.copyPages(record.document, orderedItems.map((item) => item.pageIndex));
        orderedItems.forEach((item, index) => copiedByItem.set(item.id, copies[index]));
      }
      pageOrder.forEach((item) => output.addPage(copiedByItem.get(item.id)));
      const bytes = await output.save();
      downloadPdf(bytes, "merged-pages.pdf");
      setStatus(`Merged ${pageOrder.length} ${pageOrder.length === 1 ? "page" : "pages"} from ${documents.length} PDF file${documents.length === 1 ? "" : "s"}. Download started.`, "success");
    } catch (error) {
      setStatus(error instanceof Error ? `Could not merge these PDFs: ${error.message}` : "Could not merge these PDFs.", "error");
    } finally {
      setBusy(false);
      renderFiles();
      renderPages();
    }
  }

  async function extractPages() {
    if (!PDFDocument) {
      setStatus("The local PDF library did not load. Reload the page and try again.", "error");
      return;
    }
    const record = fileById(Number(sourceSelect.value));
    if (!record || busy) {
      setStatus("Choose a readable source PDF before extracting pages.", "error");
      return;
    }
    let indices;
    try {
      indices = parseRanges(rangeInput.value, record.pageCount);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Enter a valid page range.", "error");
      rangeInput.focus();
      return;
    }

    setBusy(true);
    setStatus(`Extracting ${indices.length} page${indices.length === 1 ? "" : "s"} locally…`, "");
    try {
      const output = await PDFDocument.create();
      const copies = await output.copyPages(record.document, indices);
      copies.forEach((page) => output.addPage(page));
      const bytes = await output.save();
      downloadPdf(bytes, `${record.file.name.replace(/\.pdf$/i, "")}-pages.pdf`);
      setStatus(`Extracted ${indices.length} page${indices.length === 1 ? "" : "s"} from ${record.file.name}. Download started.`, "success");
    } catch (error) {
      setStatus(error instanceof Error ? `Could not extract pages: ${error.message}` : "Could not extract pages from this PDF.", "error");
    } finally {
      setBusy(false);
      renderFiles();
      renderPages();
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
    setBusy(true);
    const errors = [];
    let added = 0;
    for (const file of selected) {
      if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
        errors.push(`${file.name}: choose a PDF file.`);
        continue;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const document = await PDFDocument.load(bytes, { updateMetadata: false });
        const pageCount = document.getPageCount();
        if (pageCount < 1) throw new Error("This PDF has no pages.");
        const record = { id: nextId++, file, document, pageCount };
        documents.push(record);
        for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
          pageOrder.push({ id: nextId++, documentId: record.id, pageIndex });
        }
        added += 1;
      } catch (error) {
        errors.push(`${file.name}: ${error instanceof Error ? error.message : "could not read this PDF."}`);
      }
    }
    setBusy(false);
    renderFiles();
    renderPages();
    if (errors.length) setStatus(`${added} PDF file${added === 1 ? "" : "s"} added. ${errors.join(" ")}`, added ? "warning" : "error");
    else setStatus(`Added ${added} PDF file${added === 1 ? "" : "s"} and ${pageOrder.length} page${pageOrder.length === 1 ? "" : "s"}.`, "success");
  });

  clearButton.addEventListener("click", () => {
    if (busy) return;
    documents.length = 0;
    pageOrder = [];
    renderFiles();
    renderPages();
    setStatus("All PDF files cleared from this page.", "");
  });
  mergeButton.addEventListener("click", mergePages);
  extractButton.addEventListener("click", extractPages);
  sourceSelect.addEventListener("change", () => {
    rangeInput.value = "";
  });

  if (!PDFDocument) setStatus("The local PDF library did not load. PDF actions are unavailable.", "error");
})();

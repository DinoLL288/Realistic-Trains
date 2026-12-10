/**
 * dom.js — tiny DOM and rendering helpers.
 *
 * The site deliberately avoids a framework. These helpers cover the few
 * things every page needs: escaping, a very small inline formatter,
 * structured block rendering, and file download.
 */

import { REFERENCES_BY_ID } from "../data/references.js";

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs || {}).forEach(([key, value]) => {
    if (value == null || value === false) return;
    if (key === "class") node.className = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, String(value));
  });
  (Array.isArray(children) ? children : [children]).forEach((child) => {
    if (child == null || child === false) return;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  });
  return node;
}

export function clear(node) {
  while (node && node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Escape, then support **bold**, `code` and *emphasis*.
 * Deliberately small: the content is authored here, not by users.
 */
export function inline(text) {
  let out = escapeHtml(text);
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  out = out.replace(/\u0000(\d+)\u0000/g, (_, index) => codes[Number(index)]);
  return out;
}

export function setHTML(node, html) {
  if (node) node.innerHTML = html;
  return node;
}

export function on(node, event, handler, options) {
  if (!node) return () => {};
  node.addEventListener(event, handler, options);
  return () => node.removeEventListener(event, handler, options);
}

export function download(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function debounce(fn, ms = 220) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/* ------------------------------------------------------------------ */
/* Structured content blocks                                          */
/* ------------------------------------------------------------------ */

export function renderBlocks(blocks = []) {
  return blocks
    .map((block) => {
      if (block == null) return "";
      if (typeof block === "string") return `<p>${inline(block)}</p>`;
      if (Array.isArray(block)) {
        return `<ul>${block.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
      }
      if (block.list) {
        return `<ul>${block.list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
      }
      if (block.note) {
        return `<div class="callout callout--note"><div class="callout__label">${inline(
          block.note
        )}</div><p>${inline(block.text || "")}</p></div>`;
      }
      if (block.warning) {
        return `<div class="callout callout--warning"><div class="callout__label">${inline(
          block.warning
        )}</div><p>${inline(block.text || "")}</p></div>`;
      }
      if (block.principle) {
        return `<div class="callout callout--principle"><div class="callout__label">${inline(
          block.principle
        )}</div><p>${inline(block.text || "")}</p></div>`;
      }
      if (block.table) {
        const { caption, head = [], rows = [] } = block.table;
        return `<div class="table-wrap"><table class="data">${
          caption ? `<caption>${inline(caption)}</caption>` : ""
        }<thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows
          .map(
            (row) =>
              `<tr>${row
                .map((cell) => `<td>${inline(cell)}</td>`)
                .join("")}</tr>`
          )
          .join("")}</tbody></table></div>`;
      }
      if (block.formula) {
        const expr = block.formula;
        return `<div class="formula"><div class="formula__expr">${escapeHtml(expr)}</div>${
          block.note ? `<div class="formula__note"><p>${inline(block.note)}</p></div>` : ""
        }</div>`;
      }
      if (block.html) return block.html;
      return "";
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Readouts and sources                                               */
/* ------------------------------------------------------------------ */

export function readout(label, value, note = "", kind = "") {
  return `<div class="readout${kind ? ` readout--${kind}` : ""}">
    <div class="readout__label">${inline(label)}</div>
    <div class="readout__value">${value}</div>
    ${note ? `<div class="readout__note">${inline(note)}</div>` : ""}
  </div>`;
}

export function readoutGrid(items) {
  return `<div class="readout-grid">${items
    .map((item) => readout(item.label, item.value, item.note, item.kind))
    .join("")}</div>`;
}

export function sourcesHTML(ids = [], { compact = false } = {}) {
  const refs = ids.map((id) => REFERENCES_BY_ID[id]).filter(Boolean);
  if (!refs.length) return "";
  return `<ul class="source-list${compact ? " source-list--compact" : ""}">${refs
    .map(
      (ref) =>
        `<li><a href="reference.html#${ref.id}" target="_self">${escapeHtml(
          ref.title
        )}</a><span class="source-meta">${escapeHtml(ref.publisher)} · accessed ${escapeHtml(
          ref.accessed
        )}</span></li>`
    )
    .join("")}</ul>`;
}

export function tag(text, kind = "") {
  return `<span class="tag${kind ? ` tag--${kind}` : ""}">${escapeHtml(text)}</span>`;
}

export function severityTag(severity) {
  return tag(severity === "ok" ? "checks out" : severity, severity);
}

export function emptyState(title, text) {
  return `<div class="empty"><strong>${escapeHtml(title)}</strong>${escapeHtml(text || "")}</div>`;
}

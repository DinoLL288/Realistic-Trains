/**
 * tabs.js — accessible tab groups.
 * Markup: <div class="tabs" data-tabs> buttons with data-tab, panels with data-panel.
 */

export function initTabs(root, { onChange } = {}) {
  if (!root) return null;
  const buttons = Array.from(root.querySelectorAll("[data-tab]"));
  const panels = Array.from(root.querySelectorAll("[data-panel]"));
  if (!buttons.length) return null;

  function activate(name, focus = false) {
    buttons.forEach((button) => {
      const selected = button.dataset.tab === name;
      button.setAttribute("aria-selected", selected ? "true" : "false");
      button.tabIndex = selected ? 0 : -1;
      if (selected && focus) button.focus();
    });
    panels.forEach((panel) => {
      const active = panel.dataset.panel === name;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
      if (active) panel.removeAttribute("hidden");
    });
    if (onChange) onChange(name);
  }

  buttons.forEach((button, index) => {
    button.setAttribute("role", "tab");
    button.addEventListener("click", () => activate(button.dataset.tab));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === "ArrowLeft") next = (index - 1 + buttons.length) % buttons.length;
      if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = buttons.length - 1;
      activate(buttons[next].dataset.tab, true);
    });
  });

  panels.forEach((panel) => {
    panel.setAttribute("role", "tabpanel");
  });

  const initial =
    buttons.find((button) => button.getAttribute("aria-selected") === "true")?.dataset.tab ||
    buttons[0].dataset.tab;
  activate(initial);
  return { activate };
}

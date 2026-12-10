/**
 * toast.js — non-blocking notifications.
 */

let stack = null;

function ensureStack() {
  if (stack && document.body.contains(stack)) return stack;
  stack = document.createElement("div");
  stack.className = "toast-stack";
  stack.setAttribute("role", "status");
  stack.setAttribute("aria-live", "polite");
  document.body.append(stack);
  return stack;
}

export function toast(message, kind = "") {
  const host = ensureStack();
  const node = document.createElement("div");
  node.className = `toast${kind ? ` toast--${kind}` : ""}`;
  node.textContent = message;
  host.append(node);
  setTimeout(() => {
    node.style.opacity = "0";
    node.style.transition = "opacity 240ms ease";
    setTimeout(() => node.remove(), 260);
  }, 2800);
  return node;
}

export function toastError(message) {
  return toast(message, "error");
}

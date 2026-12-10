import { mountChrome } from "../ui/chrome.js";
import {
  allProgress,
  getLessonProgress,
  setLessonProgress,
  completedCount,
} from "../core/storage.js";
import {
  LESSONS,
  MODULES,
  TOTAL_LESSONS,
  getLesson,
  moduleForLesson,
  lessonNeighbours,
} from "../data/lessons.js";
import { DIAGRAMS } from "../data/diagrams.js";
import { renderQuiz } from "../ui/quiz.js";
import { escapeHtml, inline, readoutGrid, sourcesHTML, tag, qs, qsa } from "../ui/dom.js";
import { toast } from "../ui/toast.js";

mountChrome("handbook");

const app = qs("#handbookApp");
let currentId = null;

const TAG_KIND = {
  history: "history",
  minecraft: "minecraft",
  operations: "practice",
  stations: "practice",
  signalling: "practice",
  braking: "practice",
  servicing: "practice",
  planning: "practice",
  calculations: "principle",
  "motive power": "principle",
  track: "principle",
  geometry: "principle",
  create: "minecraft",
  loconautics: "minecraft",
};

function tagKind(name) {
  return TAG_KIND[String(name).toLowerCase()] || "";
}

function currentFromUrl() {
  const id = new URLSearchParams(window.location.search).get("lesson");
  return getLesson(id) ? id : null;
}

function firstIncomplete() {
  const progress = allProgress();
  const lesson = LESSONS.find((item) => !progress[item.id]?.completed);
  return (lesson || LESSONS[0]).id;
}

function lessonLink(lesson) {
  const done = allProgress()[lesson.id]?.completed;
  return `<a href="handbook.html?lesson=${lesson.id}" data-lesson="${lesson.id}" class="${
    lesson.id === currentId ? "is-current" : ""
  }${done ? " is-done" : ""}">
    <span class="side-num">${String(lesson.number).padStart(2, "0")}</span>
    <span class="side-title">${escapeHtml(lesson.title)}</span>
    <span class="side-check" aria-hidden="true">${done ? "✓" : ""}</span>
  </a>`;
}

function sidebarHTML(filter = "") {
  const needle = filter.trim().toLowerCase();
  const progress = allProgress();
  const done = Math.min(completedCount(), TOTAL_LESSONS);
  const pct = Math.round((done / TOTAL_LESSONS) * 100);
  return `
    <div class="side-inner">
      <div class="side-head">
        <div class="progress__label"><span>Progress</span><span>${done} / ${TOTAL_LESSONS}</span></div>
        <div class="progress"><div class="progress__fill" style="width:${pct}%"></div></div>
        <label class="side-search">
          <span class="sr-only">Filter lessons</span>
          <input class="input" id="lessonFilter" type="search" placeholder="Filter lessons…" value="${escapeHtml(filter)}">
        </label>
      </div>
      <nav class="side-nav" aria-label="Lessons">
        ${MODULES.map((module) => {
          const lessons = module.lessonIds
            .map((id) => getLesson(id))
            .filter(Boolean)
            .filter(
              (lesson) =>
                !needle ||
                lesson.title.toLowerCase().includes(needle) ||
                lesson.summary.toLowerCase().includes(needle) ||
                lesson.tags.some((t) => t.toLowerCase().includes(needle))
            );
          if (!lessons.length) return "";
          const complete = module.lessonIds.filter((id) => progress[id]?.completed).length;
          return `<div class="side-module">
            <div class="side-module__head">
              <span class="side-module__roman">${module.number}</span>
              <span>${escapeHtml(module.title)}</span>
              <span class="side-module__count">${complete}/${module.lessonIds.length}</span>
            </div>
            <div class="side-links">${lessons.map(lessonLink).join("")}</div>
          </div>`;
        }).join("")}
      </nav>
      <div class="side-foot">
        <a class="link-arrow" href="reference.html#data">Saved data</a>
      </div>
    </div>`;
}

function sectionHTML(section) {
  const blocks = section.blocks || [];
  return `<section class="lesson-section" id="sec-${section.id}">
    <h2>${escapeHtml(section.title)}</h2>
    ${blocks
      .map((block) => {
        if (typeof block === "string") return `<p>${inline(block)}</p>`;
        if (Array.isArray(block)) return `<ul>${block.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
        if (block.list) return `<ul>${block.list.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
        if (block.note)
          return `<div class="callout callout--note"><div class="callout__label">${inline(
            block.note
          )}</div><p>${inline(block.text || "")}</p></div>`;
        if (block.warning)
          return `<div class="callout callout--warning"><div class="callout__label">${inline(
            block.warning
          )}</div><p>${inline(block.text || "")}</p></div>`;
        if (block.principle)
          return `<div class="callout callout--principle"><div class="callout__label">${inline(
            block.principle
          )}</div><p>${inline(block.text || "")}</p></div>`;
        return "";
      })
      .join("")}
  </section>`;
}

function lessonHTML(lesson) {
  const module = moduleForLesson(lesson);
  const entry = getLessonProgress(lesson.id) || {};
  const completed = Boolean(entry.completed);
  const neighbours = lessonNeighbours(lesson.id);
  const diagram = lesson.diagram ? DIAGRAMS[lesson.diagram] : null;
  const tags = lesson.tags.map((t) => tag(t, tagKind(t))).join("");
  return `
    <div class="lesson-page">
      <nav class="crumb" aria-label="Breadcrumb">
        <a href="handbook.html">Handbook</a>
        <span>/</span>
        <span>${escapeHtml(module ? module.title : "")}</span>
        <span>/</span>
        <span>Lesson ${lesson.number}</span>
      </nav>

      <header class="lesson-head">
        <p class="eyebrow">${module ? `Module ${module.number} · ${escapeHtml(module.title)}` : "Handbook"}</p>
        <h1>${escapeHtml(lesson.title)}</h1>
        <p class="lesson-sub">${escapeHtml(lesson.subtitle)}</p>
        <p class="lede">${escapeHtml(lesson.summary)}</p>
        <div class="lesson-meta">
          <span>${lesson.minutes} min read</span>
          <span>${escapeHtml(lesson.level)}</span>
          <span>Lesson ${lesson.number} of ${TOTAL_LESSONS}</span>
          <span class="tag-row">${tags}</span>
        </div>
        <div class="lesson-actions">
          <button class="btn ${completed ? "btn--primary" : ""} js-complete" type="button" aria-pressed="${
            completed ? "true" : "false"
          }">${completed ? "Completed ✓" : "Mark lesson complete"}</button>
          ${neighbours.next ? `<a class="btn btn--ghost" href="handbook.html?lesson=${neighbours.next.id}" data-lesson="${neighbours.next.id}">Next lesson →</a>` : ""}
        </div>
      </header>

      <div class="lesson-body">
        <aside class="lesson-objectives">
          <h2>By the end</h2>
          <ul>${lesson.objectives.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>
        </aside>
        <div class="lesson-prose">
          ${diagram ? `<figure class="diagram">${diagram}<figcaption>${escapeHtml(lesson.subtitle)}</figcaption></figure>` : ""}
          ${lesson.sections.map(sectionHTML).join("")}

          ${
            lesson.keyNumbers?.length
              ? `<section class="lesson-section">
                  <h2>Numbers to carry</h2>
                  ${readoutGrid(
                    lesson.keyNumbers.map((item) => ({
                      label: item.label,
                      value: escapeHtml(item.value),
                      note: item.note,
                    }))
                  )}
                </section>`
              : ""
          }

          <section class="lesson-section" id="quiz">
            <h2>Knowledge check</h2>
            <p class="muted">Answers are saved in this browser. Nothing is sent anywhere.</p>
            <div id="quizHost"></div>
          </section>

          <section class="lesson-section">
            <h2>Sources for this lesson</h2>
            ${sourcesHTML(lesson.refs)}
          </section>

          <nav class="lesson-nav" aria-label="Lesson navigation">
            ${
              neighbours.previous
                ? `<a href="handbook.html?lesson=${neighbours.previous.id}" data-lesson="${neighbours.previous.id}" class="lesson-nav__prev">
                    <span>Previous</span><strong>${escapeHtml(neighbours.previous.title)}</strong>
                  </a>`
                : `<span></span>`
            }
            ${
              neighbours.next
                ? `<a href="handbook.html?lesson=${neighbours.next.id}" data-lesson="${neighbours.next.id}" class="lesson-nav__next">
                    <span>Next</span><strong>${escapeHtml(neighbours.next.title)}</strong>
                  </a>`
                : `<a href="handbook.html?lesson=gauge" data-lesson="gauge" class="lesson-nav__next"><span>Back to</span><strong>Lesson 1</strong></a>`
            }
          </nav>
        </div>
      </div>
    </div>`;
}

function render(filter = "") {
  const lesson = getLesson(currentId) || LESSONS[0];
  currentId = lesson.id;
  app.innerHTML = `<div class="page handbook-layout">
    <aside class="handbook-side" id="handbookSide">${sidebarHTML(filter)}</aside>
    <div class="handbook-main" id="lessonHost">${lessonHTML(lesson)}</div>
  </div>`;

  const quizEntry = getLessonProgress(lesson.id) || {};
  renderQuiz(qs("#quizHost"), lesson.quiz, quizEntry.quiz?.answers || {}, (result) => {
    setLessonProgress(lesson.id, { quiz: result, visited: true });
  });

  setLessonProgress(lesson.id, { visited: true });

  attachHandlers(lesson);
}

function attachHandlers(lesson) {
  const completeButton = qs(".js-complete");
  if (completeButton) {
    completeButton.addEventListener("click", () => {
      const entry = getLessonProgress(lesson.id) || {};
      const completed = !entry.completed;
      setLessonProgress(lesson.id, { completed });
      completeButton.setAttribute("aria-pressed", completed ? "true" : "false");
      completeButton.textContent = completed ? "Completed ✓" : "Mark lesson complete";
      completeButton.classList.toggle("btn--primary", completed);
      const side = qs("#handbookSide");
      if (side) {
        const filterValue = qs("#lessonFilter")?.value || "";
        side.innerHTML = sidebarHTML(filterValue);
      }
      const done = Math.min(completedCount(), TOTAL_LESSONS);
      const pillText = qs(".progress-pill span:last-child");
      if (pillText) pillText.textContent = `${done}/${TOTAL_LESSONS}`;
      const dot = qs(".progress-pill__dot");
      if (dot) dot.style.setProperty("--p", `${TOTAL_LESSONS ? Math.round((done / TOTAL_LESSONS) * 100) : 0}%`);
      toast(completed ? `Lesson ${lesson.number} marked complete.` : "Completion removed.");
    });
  }
}

/* Delegated listeners live on the stable app element, outside render(). */
app.addEventListener("input", (event) => {
  const input = event.target.closest("#lessonFilter");
  if (!input) return;
  const side = qs("#handbookSide");
  if (!side) return;
  const value = input.value;
  side.innerHTML = sidebarHTML(value);
  const again = qs("#lessonFilter");
  if (again) {
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  }
});

app.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-lesson]");
  if (!link) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const id = link.dataset.lesson;
  if (!getLesson(id)) return;
  window.history.pushState({}, "", `handbook.html?lesson=${id}`);
  currentId = id;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

window.addEventListener("popstate", () => {
  const id = currentFromUrl();
  if (id && id !== currentId) {
    currentId = id;
    render();
  }
});

currentId = currentFromUrl() || firstIncomplete();
render();

// If the page was opened with no lesson, put the chosen lesson in the URL
// without adding a history entry.
if (!currentFromUrl()) {
  window.history.replaceState({}, "", `handbook.html?lesson=${currentId}`);
}

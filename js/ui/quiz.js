/**
 * quiz.js — knowledge checks with persisted answers.
 * Answers are stored as { "0": 2, "1": 0, ... } (question index → option).
 */

import { escapeHtml } from "./dom.js";

function scoreFor(quiz, answers) {
  return quiz.reduce((total, question, index) => {
    return total + (answers[index] === question.answer ? 1 : 0);
  }, 0);
}

export function renderQuiz(container, quiz = [], savedAnswers = {}, onChange) {
  if (!container) return;
  const answers = { ...(savedAnswers || {}) };

  function paint() {
    const score = scoreFor(quiz, answers);
    const answered = Object.keys(answers).length;
    container.innerHTML = `
      <div class="quiz">
        <div class="quiz__head">
          <span class="quiz__title">Knowledge check</span>
          <span class="quiz__score">${score} / ${quiz.length} correct · ${answered} answered</span>
        </div>
        ${quiz
          .map((question, qIndex) => {
            const selected = answers[qIndex];
            const isCorrect = selected === question.answer;
            return `<div class="quiz__q" data-q="${qIndex}">
              <p class="quiz__prompt"><span class="quiz__num">${qIndex + 1}</span>${escapeHtml(
                question.q
              )}</p>
              <div class="quiz__options" role="group" aria-label="Question ${qIndex + 1}">
                ${question.options
                  .map((option, oIndex) => {
                    const chosen = selected === oIndex;
                    const correct = question.answer === oIndex;
                    const classes = [
                      "quiz__opt",
                      chosen ? "is-chosen" : "",
                      chosen && correct ? "is-correct" : "",
                      chosen && !correct ? "is-wrong" : "",
                      selected != null && correct && chosen ? "is-correct" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return `<button type="button" class="${classes}" data-opt="${oIndex}" ${
                      chosen ? 'aria-pressed="true"' : 'aria-pressed="false"'
                    }>
                      <span class="quiz__letter">${"ABCD"[oIndex] || oIndex + 1}</span>
                      <span>${escapeHtml(option)}</span>
                    </button>`;
                  })
                  .join("")}
              </div>
              ${
                selected != null
                  ? `<div class="quiz__explain ${isCorrect ? "is-correct" : "is-wrong"}">
                      <strong>${isCorrect ? "Correct." : "Not quite."}</strong>
                      ${escapeHtml(question.explain)}
                      ${
                        !isCorrect
                          ? ` The answer is <strong>${"ABCD"[question.answer]}</strong>.`
                          : ""
                      }
                    </div>`
                  : ""
              }
            </div>`;
          })
          .join("")}
      </div>`;

    container.querySelectorAll(".quiz__q").forEach((questionNode) => {
      questionNode.querySelectorAll(".quiz__opt").forEach((button) => {
        button.addEventListener("click", () => {
          const qIndex = Number(questionNode.dataset.q);
          answers[qIndex] = Number(button.dataset.opt);
          paint();
          if (onChange) {
            onChange({
              answers: { ...answers },
              score: scoreFor(quiz, answers),
              total: quiz.length,
            });
          }
        });
      });
    });
  }

  paint();
  return { getAnswers: () => ({ ...answers }), score: () => scoreFor(quiz, answers) };
}

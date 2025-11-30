let selectedQuestions = [];
let currentIndex = 0;
let answers = {};
let unansweredIndexes = []; // track skipped indexes

async function loadQuestions() {
  try {
    const response = await fetch("questions.json");
    if (!response.ok) throw new Error(`Failed to load questions: ${response.status}`);
    const allQuestions = await response.json();
    if (!Array.isArray(allQuestions) || allQuestions.length < 15) {
      throw new Error("questions.json must contain at least 15 questions.");
    }
    selectedQuestions = pickRandom(allQuestions, 15);
    renderQuestion();
    updateButtons();
  } catch (err) {
    console.error(err);
    document.getElementById("quizArea").innerHTML =
      `<div class="alert alert-danger">Could not load questions. Check questions.json and server setup.</div>`;
    document.getElementById("prevBtn").disabled = true;
    document.getElementById("nextBtn").disabled = true;
    document.getElementById("skipBtn").disabled = true;
  }
}

function pickRandom(arr, count) {
  const shuffled = arr.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

function renderQuestion() {
  const q = selectedQuestions[currentIndex];
  const quizArea = document.getElementById("quizArea");

  const safeQuestion = q.question.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const optionsHtml = q.options.map((opt, i) => {
    const safeOpt = String(opt).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const checked = answers[currentIndex] === i ? "checked" : "";
    return `
      <div class="form-check option-card border rounded p-2 mb-2"
           onclick="document.getElementById('opt${i}').checked=true; saveAnswer();">
        <input class="form-check-input" type="radio" name="option" id="opt${i}" value="${i}" ${checked}>
        <label class="form-check-label" for="opt${i}">${safeOpt}</label>
      </div>
    `;
  }).join("");

  quizArea.innerHTML = `
    <h5 class="mb-3">Question ${currentIndex + 1} of ${selectedQuestions.length}</h5>
    <p>${safeQuestion}</p>
    ${optionsHtml}
  `;
}

function saveAnswer() {
  const selected = document.querySelector('input[name="option"]:checked');
  if (selected) {
    answers[currentIndex] = Number(selected.value);
  }
}

function nextQuestion() {
  saveAnswer();
  if (currentIndex < selectedQuestions.length - 1) {
    currentIndex++;
    renderQuestion();
    updateButtons();
  } else {
    finishExam();
  }
}

function prevQuestion() {
  saveAnswer();
  if (currentIndex > 0) {
    currentIndex--;
    renderQuestion();
    updateButtons();
  }
}

function skipQuestion() {
  // mark unanswered explicitly
  if (answers[currentIndex] === undefined) {
    unansweredIndexes.push(currentIndex);
  }
  if (currentIndex < selectedQuestions.length - 1) {
    currentIndex++;
    renderQuestion();
    updateButtons();
  } else {
    finishExam();
  }
}

function updateButtons() {
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const skipBtn = document.getElementById("skipBtn");
  prevBtn.disabled = currentIndex === 0;
  nextBtn.textContent = currentIndex === selectedQuestions.length - 1 ? "Submit" : "Next";
  skipBtn.textContent = currentIndex === selectedQuestions.length - 1 ? "Skip & Submit" : "Skip";
}

function finishExam() {
  saveAnswer();
  let score = 0;
  let unanswered = 0;
  unansweredIndexes = [];

  selectedQuestions.forEach((q, idx) => {
    if (answers[idx] === q.answer) {
      score++;
    }
    if (answers[idx] === undefined) {
      unanswered++;
      unansweredIndexes.push(idx);
    }
  });

  document.querySelector(".quiz-card").classList.add("d-none");
  const resultCard = document.getElementById("resultCard");
  resultCard.classList.remove("d-none");
  const scoreText = document.getElementById("scoreText");
  scoreText.innerHTML = `✅ You scored <strong>${score}</strong> out of <strong>${selectedQuestions.length}</strong>.<br>
                         ❌ Unanswered: <strong>${unanswered}</strong>`;

  // --- Review Mode ---
  let reviewHTML = `<h4>Review of All Questions</h4><hr>`;
  selectedQuestions.forEach((q, idx) => {
    const userAns = answers[idx];
    const correct = userAns === q.answer;
    reviewHTML += `
      <div class="mb-3">
        <strong>Q${idx+1}:</strong> ${q.question}<br>
        <span class="${correct ? 'text-success' : 'text-danger'}">
          Your answer: ${q.options[userAns] ?? "No answer"}
        </span><br>
        Correct answer: ${q.options[q.answer]}<br>
        <em>${q.explanation ?? ""}</em>
      </div>
    `;
  });

  // --- Show only unanswered questions separately ---
  if (unanswered > 0) {
    reviewHTML += `<h4 class="mt-4">Skipped/Unanswered Questions</h4><hr>`;
    unansweredIndexes.forEach(idx => {
      const q = selectedQuestions[idx];
      reviewHTML += `
        <div class="mb-3" style="background:#fff3cd; padding:10px; border-radius:6px;">
          <strong>Q${idx+1}:</strong> ${q.question}<br>
          <em>${q.explanation ?? ""}</em>
        </div>
      `;
    });

    // Add button to answer only skipped
    reviewHTML += `
      <div class="mt-4">
        <button id="answerSkippedBtn" class="btn btn-warning">Answer the Unanswered Questions</button>
      </div>
    `;
  } else {
    reviewHTML += `<p style="color:green; font-weight:bold;">🎉 Great job! You answered all questions.</p>`;
  }

  document.getElementById("resultSummary").innerHTML = reviewHTML;

  // Attach handler for skipped review
  const reviewBtn = document.getElementById("answerSkippedBtn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", () => {
      if (unansweredIndexes.length > 0) {
        // restart quiz flow only for unanswered
        currentIndex = unansweredIndexes[0];
        resultCard.classList.add("d-none");
        document.querySelector(".quiz-card").classList.remove("d-none");
        renderQuestion();
        updateButtons();
      }
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  loadQuestions();
  document.getElementById("nextBtn").addEventListener("click", nextQuestion);
  document.getElementById("prevBtn").addEventListener("click", prevQuestion);
  document.getElementById("skipBtn").addEventListener("click", skipQuestion);
});
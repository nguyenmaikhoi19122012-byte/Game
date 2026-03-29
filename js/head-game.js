// ===== HEAD GAME LOGIC =====

const cfg = ConfigDB.get();
const TOTAL_TIME = 10; // seconds per question
const HOLD_TIME = cfg.holdTime * 1000; // ms to hold tilt

let questions = [];
let currentIdx = 0;
let score = 0;
let timer = null;
let timeLeft = TOTAL_TIME;
let holdTimer = null;
let holdProgress = 0;
let holdInterval = null;
let pendingAnswer = null; // 'left' | 'right'
let answered = false;
let cameraReady = false;
let faceMeshReady = false;

// ===== Init =====
function initGame() {
  const allQ = QuestionsDB.getHeadQuestions();
  questions = shuffleArray(allQ).slice(0, 15);
  buildSegBar();
  loadQuestion();
  startCamera();
  setupKeyboard();
}

// ===== Segment progress bar =====
function buildSegBar() {
  const bar = document.getElementById('segBar');
  bar.innerHTML = '';
  questions.forEach((_, i) => {
    const s = document.createElement('div');
    s.className = 'seg' + (i === 0 ? ' current' : '');
    s.id = `seg${i}`;
    bar.appendChild(s);
  });
}

function updateSeg(idx, result) {
  const s = document.getElementById(`seg${idx}`);
  if (s) {
    s.className = 'seg ' + result;
    const next = document.getElementById(`seg${idx + 1}`);
    if (next) next.classList.add('current');
  }
}

// ===== Question =====
function loadQuestion() {
  if (currentIdx >= questions.length) { endGame(); return; }
  answered = false;
  pendingAnswer = null;
  clearHold();

  const q = questions[currentIdx];
  document.getElementById('questionText').textContent = q.question;
  document.getElementById('questionLabel').textContent = `Câu hỏi ${currentIdx + 1}/${questions.length}`;
  document.getElementById('panelWrong').classList.remove('highlighted');
  document.getElementById('panelCorrect').classList.remove('highlighted');
  document.getElementById('feedbackOverlay').classList.remove('show');

  startTimer();
}

// ===== Timer =====
function startTimer() {
  timeLeft = TOTAL_TIME;
  updateTimerUI();

  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    updateTimerUI();
    if (timeLeft <= 0) {
      clearInterval(timer);
      if (!answered) processAnswer(null); // timeout
    }
  }, 1000);
}

function updateTimerUI() {
  document.getElementById('timerNum').textContent = timeLeft;
  const circle = document.getElementById('timerCircle');
  const circumference = 2 * Math.PI * 27; // r=27
  const offset = circumference * (1 - timeLeft / TOTAL_TIME);
  circle.style.strokeDashoffset = offset;
  // Color warning
  circle.style.stroke = timeLeft <= 3 ? '#EF5350' : timeLeft <= 5 ? '#FDD835' : '#29B6F6';
}

// ===== Answer processing =====
function processAnswer(direction) {
  if (answered) return;
  answered = true;
  clearInterval(timer);
  clearHold();

  const q = questions[currentIdx];
  let isCorrect = false;

  if (direction === null) {
    // Timeout - no answer
    isCorrect = false;
    showFeedback('⏰', false);
  } else if (direction === 'right') {
    isCorrect = q.correct === true;
    showFeedback(isCorrect ? '✅' : '❌', isCorrect);
  } else {
    isCorrect = q.correct === false;
    showFeedback(isCorrect ? '✅' : '❌', isCorrect);
  }

  // Highlight panel
  if (direction === 'left') document.getElementById('panelWrong').classList.add('highlighted');
  if (direction === 'right') document.getElementById('panelCorrect').classList.add('highlighted');

  // Update score
  if (isCorrect) score += cfg.pointsPerCorrect || 50;
  document.getElementById('scoreVal').textContent = score;
  updateSeg(currentIdx, isCorrect ? 'correct' : 'wrong');
  playSound(isCorrect ? 'correct' : 'wrong');

  // Next
  setTimeout(() => {
    currentIdx++;
    loadQuestion();
  }, 1200);
}

function showFeedback(emoji, correct) {
  const flash = document.getElementById('resultFlash');
  flash.textContent = emoji;
  flash.classList.add('show');
  document.body.style.background = correct ? '#1B5E20' : '#B71C1C';
  setTimeout(() => {
    flash.classList.remove('show');
    document.body.style.background = '';
  }, 700);
}

// ===== End game =====
function endGame() {
  clearInterval(timer);
  const correct = questions.filter((q, i) => {
    const ans = window._answers ? window._answers[i] : null;
    return ans !== null && ans !== undefined;
  }).length;

  StatsDB.record('head', score, 0, questions.length);
  const result = JSON.parse(localStorage.getItem('gameht_last_result') || '{}');
  result.score = score;
  result.correct = questions.reduce((acc, q, i) => acc + (window._answerResults && window._answerResults[i] ? 1 : 0), 0);
  result.total = questions.length;
  result.gameType = 'head';
  localStorage.setItem('gameht_last_result', JSON.stringify(result));
  window.location.href = 'result.html';
}

// ===== Hold logic =====
function startHold(direction) {
  if (pendingAnswer === direction) return;
  clearHold();
  pendingAnswer = direction;
  holdProgress = 0;

  // Highlight
  document.getElementById('panelWrong').classList.toggle('highlighted', direction === 'left');
  document.getElementById('panelCorrect').classList.toggle('highlighted', direction === 'right');

  const fillEl = document.getElementById('holdFill');
  const circumference = 691.2;

  holdInterval = setInterval(() => {
    holdProgress += 100;
    const ratio = Math.min(holdProgress / HOLD_TIME, 1);
    fillEl.style.strokeDashoffset = circumference * (1 - ratio);

    if (holdProgress >= HOLD_TIME) {
      clearHold();
      processAnswer(direction);
    }
  }, 100);
}

function clearHold() {
  clearInterval(holdInterval);
  holdInterval = null;
  pendingAnswer = null;
  holdProgress = 0;
  const fillEl = document.getElementById('holdFill');
  if (fillEl) fillEl.style.strokeDashoffset = '691.2';
  document.getElementById('panelWrong')?.classList.remove('highlighted');
  document.getElementById('panelCorrect')?.classList.remove('highlighted');
}

// ===== Camera + MediaPipe =====
async function startCamera() {
  const video = document.getElementById('gameVideo');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }
    });
    video.srcObject = stream;
    cameraReady = true;
    document.getElementById('statusDot').classList.remove('red');
    document.getElementById('statusText').textContent = 'Camera đang hoạt động - Đang khởi động AI...';

    // Try MediaPipe
    try {
      await initFaceMesh(video);
    } catch (e) {
      console.warn('MediaPipe not available, using keyboard fallback', e);
      document.getElementById('statusText').textContent = '⌨️ Dùng phím ← → để chọn đáp án';
    }
  } catch (e) {
    document.getElementById('camOffMsg').style.display = 'block';
    document.getElementById('statusDot').classList.add('red');
    document.getElementById('statusText').textContent = '❌ Camera không khả dụng - Dùng phím ← →';
    video.style.display = 'none';
  }
}

async function initFaceMesh(video) {
  if (typeof FaceMesh === 'undefined') throw new Error('FaceMesh not loaded');

  const faceMesh = new FaceMesh({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  faceMesh.onResults(onFaceResults);

  const camera = new Camera(video, {
    onFrame: async () => { await faceMesh.send({ image: video }); },
    width: 640, height: 480
  });
  await camera.start();
  faceMeshReady = true;
  document.getElementById('statusText').textContent = '✅ AI nhận diện đầu đang hoạt động';
}

let lastTilt = 0;
const TILT_THRESHOLD = 0.08; // ratio of face width

function onFaceResults(results) {
  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
    if (pendingAnswer) clearHold();
    return;
  }

  const lm = results.multiFaceLandmarks[0];
  // Nose tip = 1, Left eye outer = 33, Right eye outer = 263
  const nose = lm[1];
  const leftEar = lm[234];
  const rightEar = lm[454];

  // Face center X
  const faceCenter = (leftEar.x + rightEar.x) / 2;
  const tilt = nose.x - faceCenter; // positive = head tilted left in mirrored cam

  lastTilt = tilt;

  const sensitivity = (cfg.sensitivity || 65) / 100;
  const threshold = TILT_THRESHOLD * (1.5 - sensitivity); // higher sensitivity = smaller threshold

  if (!answered) {
    if (tilt > threshold) {
      // tilted left in mirror = user tilts RIGHT → ĐÚNG
      startHold('right');
      document.getElementById('tiltHint').textContent = '→ Nghiêng phải: ĐÚNG';
      document.getElementById('arrowRight').style.color = '#A5D6A7';
      document.getElementById('arrowLeft').style.color = 'rgba(41,182,246,0.8)';
    } else if (tilt < -threshold) {
      // tilted right in mirror = user tilts LEFT → SAI
      startHold('left');
      document.getElementById('tiltHint').textContent = '← Nghiêng trái: SAI';
      document.getElementById('arrowLeft').style.color = '#EF9A9A';
      document.getElementById('arrowRight').style.color = 'rgba(41,182,246,0.8)';
    } else {
      clearHold();
      document.getElementById('tiltHint').textContent = 'Nghiêng trái/phải để chọn';
      document.getElementById('arrowLeft').style.color = 'rgba(41,182,246,0.8)';
      document.getElementById('arrowRight').style.color = 'rgba(41,182,246,0.8)';
    }
  }
}

// ===== Keyboard fallback =====
function setupKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (answered) return;
    if (e.key === 'ArrowLeft') processAnswer('left');
    if (e.key === 'ArrowRight') processAnswer('right');
    if (e.key === 'Escape') window.location.href = '../index.html';
  });
}

// ===== Audio =====
const audioCtx = window.AudioContext ? new AudioContext() : null;
function playSound(type) {
  if (!audioCtx || !cfg.soundEnabled) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime((cfg.volume || 70) / 200, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

  if (type === 'correct') {
    osc.frequency.setValueAtTime(523, audioCtx.currentTime);
    osc.frequency.setValueAtTime(659, audioCtx.currentTime + 0.15);
    osc.frequency.setValueAtTime(784, audioCtx.currentTime + 0.3);
  } else {
    osc.frequency.setValueAtTime(200, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
  }
  osc.start(); osc.stop(audioCtx.currentTime + 0.5);
}

// Start!
window._answerResults = [];
initGame();

// ===== HAND GAME LOGIC (4 Quadrant - MediaPipe Hands) =====

const cfg = ConfigDB.get();
const HOLD_MS = (cfg.holdTime || 2) * 1000;
const TOTAL_TIME_S = 20;
const QUAD_MAP = { 0: 'A', 1: 'B', 2: 'C', 3: 'D' };
const QUAD_IDS = ['quadA', 'quadB', 'quadC', 'quadD'];

let questions = [];
let currentIdx = 0;
let score = 0;
let timeLeft = TOTAL_TIME_S;
let timerInterval = null;
let answered = false;

let currentQuad = null; // 'A'|'B'|'C'|'D'
let holdStart = null;
let holdInterval = null;
let holdProgress = 0;

// ===== Init =====
function initGame() {
  const all = QuestionsDB.getHandQuestions();
  questions = shuffleArray(all).slice(0, 10);
  loadQuestion();
  startCamera();
  setupKeyboard();
}

// ===== Question =====
function loadQuestion() {
  if (currentIdx >= questions.length) { endGame(); return; }
  answered = false;
  clearHold();
  resetAllQuads();

  const q = questions[currentIdx];
  document.getElementById('questionText').textContent = q.question;
  document.getElementById('questionLabel').textContent = `Câu hỏi ${currentIdx + 1}/${questions.length}`;
  document.getElementById('ansA').textContent = q.answers[0] || '';
  document.getElementById('ansB').textContent = q.answers[1] || '';
  document.getElementById('ansC').textContent = q.answers[2] || '';
  document.getElementById('ansD').textContent = q.answers[3] || '';
  document.getElementById('camFeedback').className = 'cam-feedback';

  startTimer();
}

function resetAllQuads() {
  QUAD_IDS.forEach(id => {
    const el = document.getElementById(id);
    el.classList.remove('active', 'flash-correct', 'flash-wrong');
    el.querySelector('.quad-hold-fill').style.width = '0%';
  });
}

// ===== Timer =====
function startTimer() {
  timeLeft = TOTAL_TIME_S;
  updateTimerUI();
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerUI();
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      if (!answered) processAnswer(null);
    }
  }, 1000);
}

function updateTimerUI() {
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');
  document.getElementById('timerVal').textContent = `${mins}:${secs}`;
  if (timeLeft <= 5) document.getElementById('timerVal').style.color = '#EF5350';
  else document.getElementById('timerVal').style.color = 'white';
}

// ===== Answer =====
function processAnswer(quadLetter) {
  if (answered) return;
  answered = true;
  clearInterval(timerInterval);
  clearHold();

  const q = questions[currentIdx];
  let isCorrect = false;

  if (quadLetter === null) {
    // timeout
    showFeedback('⏰');
    playSnd(false);
  } else {
    const answerIndex = ['A','B','C','D'].indexOf(quadLetter);
    isCorrect = answerIndex === q.correct;
    showFeedback(isCorrect ? '✅' : '❌');
    playSnd(isCorrect);

    // Flash quadrant
    const qEl = document.getElementById(`quad${quadLetter}`);
    qEl.classList.add(isCorrect ? 'flash-correct' : 'flash-wrong');

    // Show correct answer if wrong
    if (!isCorrect) {
      const correctLetter = QUAD_MAP[q.correct];
      const correctEl = document.getElementById(`quad${correctLetter}`);
      setTimeout(() => correctEl.style.filter = 'brightness(2)', 100);
      setTimeout(() => correctEl.style.filter = '', 800);
    }
  }

  if (isCorrect) score += (cfg.pointsPerCorrect || 50);
  document.getElementById('scoreVal').textContent = score;

  // Result flash
  const flash = document.getElementById('resultFlash');
  flash.textContent = isCorrect ? '✅' : (quadLetter === null ? '⏰' : '❌');
  flash.classList.add('show');
  setTimeout(() => flash.classList.remove('show'), 700);

  setTimeout(() => {
    currentIdx++;
    loadQuestion();
  }, 1300);
}

// ===== Hold detection =====
function startHold(quadLetter) {
  if (answered || currentQuad === quadLetter) return;

  clearHold();
  currentQuad = quadLetter;
  holdStart = Date.now();
  holdProgress = 0;

  // Activate quad
  document.getElementById(`quad${quadLetter}`).classList.add('active');

  holdInterval = setInterval(() => {
    holdProgress = (Date.now() - holdStart) / HOLD_MS;
    const pct = Math.min(holdProgress * 100, 100);
    document.getElementById(`hold${quadLetter}`).style.width = pct + '%';

    if (holdProgress >= 1) {
      clearHold();
      processAnswer(quadLetter);
    }
  }, 50);
}

function clearHold() {
  clearInterval(holdInterval);
  holdInterval = null;
  holdStart = null;
  holdProgress = 0;

  if (currentQuad) {
    document.getElementById(`hold${currentQuad}`).style.width = '0%';
    document.getElementById(`quad${currentQuad}`).classList.remove('active');
    currentQuad = null;
  }
}

// ===== MediaPipe Hands =====
async function startCamera() {
  const video = document.getElementById('handVideo');
  const canvas = document.getElementById('skeletonCanvas');
  const ctx = canvas.getContext('2d');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }
    });
    video.srcObject = stream;
    document.getElementById('statusDot').classList.remove('red');
    document.getElementById('statusText').textContent = 'Camera sẵn sàng - Đang khởi động AI nhận diện tay...';

    // Resize canvas
    video.addEventListener('loadedmetadata', () => {
      canvas.width = video.videoWidth || 220;
      canvas.height = video.videoHeight || 220;
    });

    try {
      if (typeof Hands !== 'undefined') {
        await initHandTracking(video, canvas, ctx);
      } else {
        throw new Error('Hands not loaded');
      }
    } catch (e) {
      console.warn('MediaPipe Hands fallback:', e);
      document.getElementById('statusText').textContent = '⌨️ Dùng phím A B C D để chọn đáp án';
    }
  } catch (err) {
    document.getElementById('statusDot').classList.add('red');
    document.getElementById('statusText').textContent = '❌ Camera không khả dụng - dùng phím A B C D';
    video.style.display = 'none';
  }
}

async function initHandTracking(video, canvas, ctx) {
  const hands = new Hands({
    locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5,
  });

  hands.onResults((results) => onHandResults(results, canvas, ctx));

  const camera = new Camera(video, {
    onFrame: async () => { await hands.send({ image: video }); },
    width: 640, height: 480
  });
  await camera.start();
  document.getElementById('statusText').textContent = '✅ AI nhận diện tay đang hoạt động';
}

// Landmark connections for skeleton drawing
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],
  [13,17],[17,18],[18,19],[19,20],[0,17]
];

function onHandResults(results, canvas, ctx) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    if (currentQuad) clearHold();
    document.getElementById('laserDot').style.display = 'none';
    document.getElementById('camHint').textContent = 'Giơ tay về phía đáp án';
    return;
  }

  const lm = results.multiHandLandmarks[0];
  drawHandSkeleton(ctx, lm, canvas.width, canvas.height);

  // Use index finger tip (landmark 8) to determine quadrant
  // In mirrored view: x is flipped, so we invert x
  const indexTip = lm[8];
  const wrist = lm[0];

  // Finger pointing direction
  // x: < 0.5 = left half (A or C), > 0.5 = right half (B or D)
  // y: < 0.5 = top half (A or B), > 0.5 = bottom half (C or D)
  const tipX = 1 - indexTip.x; // mirror
  const tipY = indexTip.y;

  // Show laser dot on camera circle
  const laser = document.getElementById('laserDot');
  laser.style.display = 'block';
  laser.style.left = (tipX * 100) + '%';
  laser.style.top = (tipY * 100) + '%';

  // Check if finger is raised (tip above wrist by threshold)
  const fingerRaised = (wrist.y - indexTip.y) > 0.15;

  if (!fingerRaised || answered) {
    if (currentQuad) clearHold();
    document.getElementById('camHint').textContent = 'Giơ tay để chọn đáp án';
    return;
  }

  // Determine quadrant
  let quadrant;
  if (tipX < 0.5 && tipY < 0.5) quadrant = 'A';
  else if (tipX >= 0.5 && tipY < 0.5) quadrant = 'B';
  else if (tipX < 0.5 && tipY >= 0.5) quadrant = 'C';
  else quadrant = 'D';

  document.getElementById('camHint').textContent = `Đang chỉ vào ${quadrant} - Giữ yên!`;
  startHold(quadrant);
}

function drawHandSkeleton(ctx, landmarks, w, h) {
  ctx.strokeStyle = '#29B6F6';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';

  // Draw connections
  HAND_CONNECTIONS.forEach(([i, j]) => {
    const a = landmarks[i];
    const b = landmarks[j];
    ctx.beginPath();
    // Mirror x since video is mirrored
    ctx.moveTo((1 - a.x) * w, a.y * h);
    ctx.lineTo((1 - b.x) * w, b.y * h);
    ctx.stroke();
  });

  // Draw joints
  landmarks.forEach((lm, i) => {
    const x = (1 - lm.x) * w;
    const y = lm.y * h;
    ctx.beginPath();
    ctx.arc(x, y, i === 8 ? 6 : 3, 0, Math.PI * 2);
    ctx.fillStyle = i === 8 ? '#FFEB3B' : '#29B6F6';
    ctx.fill();
  });
}

// ===== Feedback =====
function showFeedback(emoji) {
  const fb = document.getElementById('camFeedback');
  fb.textContent = emoji;
  fb.classList.add('show');
  setTimeout(() => fb.classList.remove('show'), 800);
}

// ===== Keyboard =====
function setupKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (answered) return;
    const key = e.key.toUpperCase();
    if (['A','B','C','D'].includes(key)) processAnswer(key);
    if (e.key === 'Escape') window.location.href = '../index.html';
  });
}

// ===== Audio =====
const audioCtx = window.AudioContext ? new AudioContext() : null;
function playSnd(correct) {
  if (!audioCtx || !cfg.soundEnabled) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime((cfg.volume || 70) / 200, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
  if (correct) {
    osc.frequency.setValueAtTime(523, audioCtx.currentTime);
    osc.frequency.setValueAtTime(784, audioCtx.currentTime + 0.2);
  } else {
    osc.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.4);
  }
  osc.start(); osc.stop(audioCtx.currentTime + 0.6);
}

// ===== End =====
function endGame() {
  clearInterval(timerInterval);
  localStorage.setItem('gameht_last_result', JSON.stringify({
    gameType: 'hand', score, correct: 0, total: questions.length
  }));
  StatsDB.record('hand', score, 0, questions.length);
  window.location.href = 'result.html';
}

// GO!
initGame();

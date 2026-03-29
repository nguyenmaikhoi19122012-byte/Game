// ===== HOME PAGE LOGIC =====

// Generate floating background icons
const icons = ['📚', '✏️', '💡', '⚙️', '📖', '🎓', '🔬', '🧪', '🔭', '📐', '📏', '🧮'];
const bg = document.getElementById('bgIcons');
for (let i = 0; i < 24; i++) {
  const el = document.createElement('div');
  el.className = 'bg-icon';
  el.textContent = icons[Math.floor(Math.random() * icons.length)];
  el.style.left = Math.random() * 100 + '%';
  el.style.top = Math.random() * 100 + '%';
  el.style.animationDelay = (Math.random() * 4) + 's';
  el.style.animationDuration = (4 + Math.random() * 4) + 's';
  bg.appendChild(el);
}

// Init camera preview
const camVideo = document.getElementById('camVideo');
const camStatus = document.getElementById('camStatus');

async function initCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } });
    camVideo.srcObject = stream;
    window._cameraStream = stream;
    camStatus.textContent = '✅ Camera sẵn sàng';
    camStatus.style.color = '#A5D6A7';
  } catch (e) {
    camStatus.textContent = '❌ Không có camera';
    camStatus.style.color = '#EF9A9A';
  }
}
initCamera();

// Navigation
function goHeadGame() {
  addClickEffect(document.getElementById('cardHead'));
  setTimeout(() => { window.location.href = 'pages/head-game.html'; }, 300);
}
function goHandGame() {
  addClickEffect(document.getElementById('cardHand'));
  setTimeout(() => { window.location.href = 'pages/hand-guide.html'; }, 300);
}

function addClickEffect(el) {
  el.style.transform = 'scale(0.95)';
  setTimeout(() => el.style.transform = '', 200);
}

// Modals
function showGuide() { document.getElementById('guideModal').classList.add('active'); }
function showLeaderboard() {
  renderLeaderboard();
  document.getElementById('leaderboardModal').classList.add('active');
}
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// Click outside to close
document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('active'); });
});

function renderLeaderboard() {
  const list = document.getElementById('leaderboardList');
  const medals = ['🥇', '🥈', '🥉'];
  // Mock leaderboard - in real app this would come from a server/localStorage
  const entries = JSON.parse(localStorage.getItem('gameht_leaderboard') || '[]');
  if (entries.length === 0) {
    list.innerHTML = '<div style="text-align:center;padding:30px;color:#888">Chưa có kết quả nào.<br>Hãy là người đầu tiên chơi! 🎮</div>';
    return;
  }
  list.innerHTML = entries.slice(0, 10).map((e, i) => `
    <div class="lb-item">
      <div class="lb-rank">${medals[i] || (i+1)}</div>
      <div class="lb-name">${e.name || 'Người chơi'}</div>
      <div class="lb-score">${e.score} điểm</div>
    </div>
  `).join('');
}

// ===== Import câu hỏi từ file JSON (dành cho học sinh) =====
function importQuestionsPlayer(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const obj = JSON.parse(e.target.result);
      let importData;
      if (obj.questions) {
        importData = obj.questions;
      } else if (obj.head && obj.hand) {
        importData = obj;
      } else {
        showImportResult('❌ File không đúng định dạng!', false);
        return;
      }
      if (!Array.isArray(importData.head) || !Array.isArray(importData.hand)) {
        showImportResult('❌ File không chứa câu hỏi hợp lệ!', false);
        return;
      }
      // Replace questions
      localStorage.setItem('gameht_questions', JSON.stringify({ head: importData.head, hand: importData.hand }));
      const total = importData.head.length + importData.hand.length;
      showImportResult(`✅ Đã nhập ${total} câu hỏi! Sẵn sàng chơi 🎮`, true);
    } catch {
      showImportResult('❌ Không đọc được file. Chọn file JSON đúng!', false);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function showImportResult(msg, success) {
  // Create or reuse toast
  let toast = document.getElementById('importToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'importToast';
    toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);padding:14px 24px;border-radius:12px;font-size:0.95rem;font-weight:700;z-index:9999;transition:opacity 0.4s;box-shadow:0 4px 24px rgba(0,0,0,0.3)';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.background = success ? '#1B5E20' : '#B71C1C';
  toast.style.color = 'white';
  toast.style.opacity = '1';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 3500);
}

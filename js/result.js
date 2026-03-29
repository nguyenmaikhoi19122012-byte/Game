// ===== RESULT PAGE =====

const result = StatsDB.getLastResult() || { score: 0, correct: 0, total: 0, gameType: 'head' };

// Animate score counter
const scoreEl = document.getElementById('scoreDisplay');
let counter = 0;
const target = result.score || 0;
const duration = 1200;
const step = Math.max(1, Math.floor(target / (duration / 16)));
const interval = setInterval(() => {
  counter = Math.min(counter + step, target);
  scoreEl.textContent = counter;
  if (counter >= target) clearInterval(interval);
}, 16);

// Stats
const total = result.total || 0;
const correct = result.correct || Math.round(total * 0.7); // fallback estimate
const wrong = total - correct;
document.getElementById('correctNum').textContent = `${correct} / ${total}`;
document.getElementById('wrongNum').textContent = `${wrong} / ${total}`;

// Title message
const ratio = total > 0 ? correct / total : 0;
let title = '';
if (ratio >= 0.9) title = '🌟 Xuất sắc! Bạn là thiên tài cử chỉ!';
else if (ratio >= 0.7) title = '🎉 Tuyệt vời! Bạn là bậc thầy!';
else if (ratio >= 0.5) title = '👍 Khá tốt! Tiếp tục luyện tập nhé!';
else title = '💪 Cố lên! Thử lại để cải thiện điểm số!';
document.getElementById('resultTitle').textContent = title;

// Confetti
function spawnConfetti() {
  const colors = ['#FDD835','#E53935','#43A047','#1E88E5','#AB47BC','#FF7043'];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = (1.5 + Math.random() * 2) + 's';
    piece.style.animationDelay = (Math.random() * 1.5) + 's';
    piece.style.width = (6 + Math.random() * 10) + 'px';
    piece.style.height = (6 + Math.random() * 10) + 'px';
    document.getElementById('confetti-container').appendChild(piece);
  }
}
if (ratio >= 0.7) spawnConfetti();

// Save to leaderboard
function saveLeaderboard(score) {
  const lb = JSON.parse(localStorage.getItem('gameht_leaderboard') || '[]');
  lb.push({ name: 'Người chơi', score, date: new Date().toLocaleDateString('vi-VN') });
  lb.sort((a, b) => b.score - a.score);
  localStorage.setItem('gameht_leaderboard', JSON.stringify(lb.slice(0, 20)));
}
saveLeaderboard(target);

// Navigation
function playAgain() {
  const type = result.gameType || 'head';
  window.location.href = type === 'hand' ? 'hand-guide.html' : 'head-game.html';
}

function share() {
  if (navigator.share) {
    navigator.share({
      title: 'Tilt & Learn - Kết quả',
      text: `Tôi vừa đạt ${target} điểm trong game Tilt & Learn! 🎮`,
      url: window.location.origin
    });
  } else {
    navigator.clipboard?.writeText(`Tôi vừa đạt ${target} điểm trong game Tilt & Learn! 🎮`);
    alert('Đã copy kết quả vào clipboard!');
  }
}

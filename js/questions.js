// ===== QUESTIONS DATA & MANAGEMENT =====

const DEFAULT_QUESTIONS = {
  head: [
    { id: 1, question: "25 × 4 = 100?", correct: true, subject: "Toán" },
    { id: 2, question: "Hà Nội là thủ đô của Việt Nam?", correct: true, subject: "Địa lý" },
    { id: 3, question: "Nước sôi ở 80°C?", correct: false, subject: "Lý" },
    { id: 4, question: "Mặt trời là một hành tinh?", correct: false, subject: "Khoa học" },
    { id: 5, question: "12 × 12 = 144?", correct: true, subject: "Toán" },
    { id: 6, question: "Cá voi là loài cá?", correct: false, subject: "Sinh học" },
    { id: 7, question: "15 + 27 = 42?", correct: true, subject: "Toán" },
    { id: 8, question: "Ánh sáng chạy nhanh hơn âm thanh?", correct: true, subject: "Lý" },
    { id: 9, question: "Con mèo là động vật ăn thực vật?", correct: false, subject: "Sinh học" },
    { id: 10, question: "Việt Nam nằm ở Đông Nam Á?", correct: true, subject: "Địa lý" },
    { id: 11, question: "100 ÷ 5 = 25?", correct: false, subject: "Toán" },
    { id: 12, question: "Kim cương là khoáng vật cứng nhất?", correct: true, subject: "Khoa học" },
    { id: 13, question: "Mặt trăng tự phát sáng?", correct: false, subject: "Khoa học" },
    { id: 14, question: "Tiếng Anh là ngôn ngữ chính thức của Anh?", correct: true, subject: "Anh" },
    { id: 15, question: "Con người có 206 xương?", correct: true, subject: "Sinh học" },
  ],
  hand: [
    { id: 1, question: "Quốc gia nào có diện tích lớn nhất thế giới?", answers: ["Nga", "Canada", "Trung Quốc", "Mỹ"], correct: 0, subject: "Địa lý" },
    { id: 2, question: "Thủ đô của Pháp là?", answers: ["London", "Paris", "Berlin", "Rome"], correct: 1, subject: "Địa lý" },
    { id: 3, question: "Định luật bảo toàn năng lượng phát biểu điều gì?", answers: ["Năng lượng không tự sinh ra hoặc mất đi", "Năng lượng luôn tăng", "Năng lượng có thể tạo ra từ không", "Năng lượng luôn giảm"], correct: 0, subject: "Lý" },
    { id: 4, question: "Từ tiếng Anh của 'Con mèo' là?", answers: ["Dog", "Bird", "Cat", "Fish"], correct: 2, subject: "Anh" },
    { id: 5, question: "15 + 27 = ?", answers: ["40", "41", "42", "43"], correct: 2, subject: "Toán" },
    { id: 6, question: "Loài chim nào không biết bay?", answers: ["Đại bàng", "Hải âu", "Cú", "Đà điểu"], correct: 3, subject: "Sinh học" },
    { id: 7, question: "Năm nào Cách mạng tháng Tám Việt Nam thành công?", answers: ["1945", "1954", "1975", "1986"], correct: 0, subject: "Lịch sử" },
    { id: 8, question: "Nguyên tố hóa học nào có ký hiệu 'O'?", answers: ["Vàng", "Hydro", "Oxy", "Nitơ"], correct: 2, subject: "Hóa" },
    { id: 9, question: "Sông dài nhất thế giới là?", answers: ["Amazon", "Nile", "Yangtze", "Mississippi"], correct: 1, subject: "Địa lý" },
    { id: 10, question: "Bao nhiêu giây trong 1 giờ?", answers: ["360", "600", "3600", "36000"], correct: 2, subject: "Toán" },
  ]
};

// ===== CONFIG DEFAULTS =====
const DEFAULT_CONFIG = {
  sensitivity: 65,
  holdTime: 2,
  pointsPerCorrect: 50,
  soundEnabled: true,
  volume: 70,
  headGameEnabled: true,
  handGameEnabled: true,
};

// ===== API =====
const QuestionsDB = {
  getAll() {
    const stored = localStorage.getItem('gameht_questions');
    if (stored) return JSON.parse(stored);
    const data = {
      head: DEFAULT_QUESTIONS.head.map((q, i) => ({...q, id: Date.now() + i, createdAt: '15/05/2024', gameType: 'Nghiêng đầu'})),
      hand: DEFAULT_QUESTIONS.hand.map((q, i) => ({...q, id: Date.now() + 1000 + i, createdAt: '14/05/2024', gameType: 'Chỉ tay'})),
    };
    this.saveAll(data);
    return data;
  },
  saveAll(data) {
    localStorage.setItem('gameht_questions', JSON.stringify(data));
  },
  getHeadQuestions() { return this.getAll().head; },
  getHandQuestions() { return this.getAll().hand; },
  addQuestion(type, q) {
    const data = this.getAll();
    const newQ = { ...q, id: Date.now(), createdAt: new Date().toLocaleDateString('vi-VN'), gameType: type === 'head' ? 'Nghiêng đầu' : 'Chỉ tay' };
    data[type].push(newQ);
    this.saveAll(data);
    return newQ;
  },
  updateQuestion(type, id, q) {
    const data = this.getAll();
    const idx = data[type].findIndex(x => x.id === id);
    if (idx !== -1) { data[type][idx] = { ...data[type][idx], ...q }; this.saveAll(data); }
  },
  deleteQuestion(type, id) {
    const data = this.getAll();
    data[type] = data[type].filter(x => x.id !== id);
    this.saveAll(data);
  },
};

const ConfigDB = {
  get() {
    const stored = localStorage.getItem('gameht_config');
    return stored ? { ...DEFAULT_CONFIG, ...JSON.parse(stored) } : { ...DEFAULT_CONFIG };
  },
  save(cfg) { localStorage.setItem('gameht_config', JSON.stringify(cfg)); },
  reset() { localStorage.removeItem('gameht_config'); return { ...DEFAULT_CONFIG }; }
};

// ===== STATS =====
const StatsDB = {
  record(gameType, score, correct, total) {
    const stats = this.getAll();
    const today = new Date().toLocaleDateString('vi-VN');
    if (!stats[today]) stats[today] = { head: 0, hand: 0, total: 0 };
    stats[today][gameType] = (stats[today][gameType] || 0) + 1;
    stats[today].total = (stats[today].total || 0) + 1;
    localStorage.setItem('gameht_stats', JSON.stringify(stats));
    // Save last result
    localStorage.setItem('gameht_last_result', JSON.stringify({ gameType, score, correct, total, date: today }));
  },
  getAll() { return JSON.parse(localStorage.getItem('gameht_stats') || '{}'); },
  getWeekly() {
    const stats = this.getAll();
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const today = new Date();
    return days.map((d, i) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (today.getDay() === 0 ? 6 : today.getDay() - 1) + i);
      const key = date.toLocaleDateString('vi-VN');
      return { day: d, count: stats[key]?.total || 0 };
    });
  },
  getTodayPlayers() {
    const stats = this.getAll();
    const today = new Date().toLocaleDateString('vi-VN');
    return stats[today]?.total || 0;
  },
  getLastResult() { return JSON.parse(localStorage.getItem('gameht_last_result') || 'null'); }
};

// Shuffle array
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

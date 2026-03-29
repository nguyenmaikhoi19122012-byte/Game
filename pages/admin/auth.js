// ===== ADMIN AUTH GUARD =====
(function() {
  if (window.location.pathname.endsWith('login.html')) return;
  const auth = sessionStorage.getItem('gameht_admin_auth');
  if (auth !== 'ok') {
    window.location.replace('login.html');
    return;
  }

  // Inject nút đăng xuất vào sidebar sau khi trang load
  document.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('.sidebar-footer');
    if (footer) {
      footer.innerHTML = `
        <div style="font-size:0.75rem;color:rgba(255,255,255,0.5);margin-bottom:8px">Đã đăng nhập: Admin</div>
        <button onclick="adminLogout()" style="
          width:100%;padding:8px 14px;border-radius:10px;border:1.5px solid rgba(255,100,100,0.4);
          background:rgba(239,83,80,0.12);color:#ff8a80;font-size:0.8rem;font-weight:800;
          cursor:pointer;font-family:inherit;transition:all 0.2s
        " onmouseover="this.style.background='rgba(239,83,80,0.25)'" onmouseout="this.style.background='rgba(239,83,80,0.12)'">
          🚪 Đăng xuất
        </button>
      `;
    }
  });
})();

function adminLogout() {
  sessionStorage.removeItem('gameht_admin_auth');
  window.location.replace('login.html');
}

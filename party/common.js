// 1/4 파티 공용 코드: 명단 복호화 + Firebase
const FB = {
  apiKey: "AIzaSyAvyANB0e_bd78hv7viato-bkhRnTMAqmc",
  authDomain: "parking-3b761.firebaseapp.com",
  databaseURL: "https://parking-3b761-default-rtdb.firebaseio.com/",
  projectId: "parking-3b761",
  storageBucket: "parking-3b761.firebasestorage.app",
  messagingSenderId: "737089930127",
  appId: "1:737089930127:web:402f1ae8dfbfb495a741fa"
};
const PW_KEY = "party0104-pw";
const IN_PATH = "party0104/in";

const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function decryptPeople(pw) {
  const e = window.ENC;
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: ub64(e.salt), iterations: 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ub64(e.iv) }, key, ub64(e.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

// 비밀번호 화면. 한 번 맞히면 그 폰에 저장돼서 다음부턴 안 물어봄
function savePw(pw) {
  try { localStorage.setItem(PW_KEY, pw); } catch (e) {}
  document.cookie = PW_KEY + "=" + encodeURIComponent(pw) + ";max-age=31536000;path=/;SameSite=Lax";
}
function loadPw() {
  let v = null;
  try { v = localStorage.getItem(PW_KEY); } catch (e) {}
  if (!v) { const m = document.cookie.match(new RegExp(PW_KEY + "=([^;]+)")); if (m) v = decodeURIComponent(m[1]); }
  return v;
}
function forgetPw() {
  try { localStorage.removeItem(PW_KEY); } catch (e) {}
  document.cookie = PW_KEY + "=;max-age=0;path=/";
}
function gate(onOpen) {
  const box = document.getElementById("gate");
  const form = box.querySelector("form");
  const inp = box.querySelector("input");
  const msg = box.querySelector(".msg");
  const tryPw = async (pw, auto) => {
    msg.textContent = "여는 중입니다…";
    try {
      const people = await decryptPeople(pw);
      savePw(pw);
      box.hidden = true;
      onOpen(people);
    } catch (e) {
      form.hidden = false;
      msg.textContent = auto ? "" : "비밀번호가 틀렸습니다";
      if (auto) forgetPw();
    }
  };
  form.addEventListener("submit", e => { e.preventDefault(); tryPw(inp.value.trim(), false); });
  const saved = loadPw();
  if (saved) { form.hidden = true; tryPw(saved, true); }
}

function db() {
  if (!firebase.apps.length) firebase.initializeApp(FB);
  return firebase.database();
}

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const invText = p => p.inv[0] === "본인" ? "직접 신청" : p.inv.join(", ") + " 초대";
const hhmm = ts => { const d = new Date(ts); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

// 입장권 이미지(PNG): 번호 + QR. qrcode-generator 필요
async function ticketPng(no, t) {
  try { await document.fonts.load('800 120px Pretendard'); } catch (e) {}
  const q = qrcode(0, "M");
  q.addData("P0104-" + no + "-" + t);
  q.make();
  const n = q.getModuleCount(), W = 1080, H = 1350, qs = 820, cell = qs / n;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#0a0a0a";
  x.font = "800 150px Pretendard, -apple-system, sans-serif";
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillText("No. " + String(no).padStart(2, "0"), W / 2, 300);
  const ox = (W - qs) / 2, oy = 400;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
    if (q.isDark(r, k)) x.fillRect(Math.floor(ox + k * cell), Math.floor(oy + r * cell), Math.ceil(cell), Math.ceil(cell));
  return c.toDataURL("image/png");
}
function savePng(url, name) {
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}

// 역할 표시: 주최 / 공연 / 스태프
const roleTags = p => (p.role || []).map(r => `<span class="tag tag-${r === "주최" ? "host" : r === "공연" ? "act" : "staff"}">${esc(r)}</span>`).join("");

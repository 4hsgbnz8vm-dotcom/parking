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

// 비밀번호 화면. 성공하면 명단을 넘겨줌
function gate(onOpen) {
  const box = document.getElementById("gate");
  const form = box.querySelector("form");
  const inp = box.querySelector("input");
  const msg = box.querySelector(".msg");
  const tryPw = async pw => {
    msg.textContent = "여는 중…";
    try {
      const people = await decryptPeople(pw);
      try { localStorage.setItem(PW_KEY, pw); } catch (e) {}
      box.hidden = true;
      onOpen(people);
    } catch (e) {
      msg.textContent = "비밀번호가 틀림";
      try { localStorage.removeItem(PW_KEY); } catch (e) {}
    }
  };
  form.addEventListener("submit", e => { e.preventDefault(); tryPw(inp.value.trim()); });
  let saved = null;
  try { saved = localStorage.getItem(PW_KEY); } catch (e) {}
  if (saved) tryPw(saved);
}

function db() {
  if (!firebase.apps.length) firebase.initializeApp(FB);
  return firebase.database();
}

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const invText = p => p.inv[0] === "본인" ? "직접 신청" : p.inv.join(", ") + " 초대";
const hhmm = ts => { const d = new Date(ts); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

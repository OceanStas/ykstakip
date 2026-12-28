import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const config = window.YKS_FIREBASE_CONFIG || {};
const configured = ["apiKey", "authDomain", "projectId", "appId"].every(k => typeof config[k] === "string" && config[k].trim());
const area = () => document.querySelector("#accountArea");
let auth, db, provider, user = null, stopSnapshot = null, pending = null, lastCloudJson = "", accountMessage = "";

const safe = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function refreshAccount() {
  const el = area();
  if (!el) return;
  if (!configured) {
    el.innerHTML = '<button class="chip" id="googleSignIn" disabled>Google ile giriş</button><span class="mut">Hesap yedeği için Firebase bağlantısı gerekli; şimdilik bu cihazda saklanıyor.</span>';
  } else if (user) {
    el.innerHTML = `<span class="mut">☁ ${safe(user.displayName || user.email)} ile eşitlendi</span><button class="chip" id="googleSignOut">Çıkış yap</button>${accountMessage ? `<span class="mut">${accountMessage}</span>` : ""}`;
  } else {
    el.innerHTML = `<button class="chip" id="googleSignIn">Google ile giriş</button><span class="mut">${accountMessage || "Giriş yapınca kayıtların hesabında saklanır."}</span>`;
  }
}
window.yksRefreshAccount = refreshAccount;

function saveCloud(state) {
  if (!user || !db) return;
  const copy = JSON.parse(JSON.stringify(state));
  const json = JSON.stringify(copy);
  clearTimeout(pending);
  pending = setTimeout(async () => {
    try {
      await setDoc(doc(db, "users", user.uid), { state: copy, updatedAt: serverTimestamp() }, { merge: true });
      lastCloudJson = json;
      accountMessage = "Buluta kaydedildi.";
      refreshAccount();
    } catch (error) {
      accountMessage = "Bulut kaydı olmadı; bu cihazdaki kayıt duruyor.";
      refreshAccount();
    }
  }, 900);
}
window.YKS_APP.queueCloudSave = saveCloud;

if (configured) {
  try {
    const app = initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app);
    provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    onAuthStateChanged(auth, async nextUser => {
      user = nextUser;
      accountMessage = "";
      if (stopSnapshot) { stopSnapshot(); stopSnapshot = null; }
      if (!user) { lastCloudJson = ""; refreshAccount(); return; }
      refreshAccount();
      const ref = doc(db, "users", user.uid);
      try {
        const existing = await getDoc(ref);
        if (existing.exists() && existing.data().state) {
          const cloudState = existing.data().state;
          lastCloudJson = JSON.stringify(cloudState);
          window.YKS_APP.replaceCloudData(cloudState);
          accountMessage = "Kayıtların buluttan yüklendi.";
          refreshAccount();
        } else {
          const localState = window.YKS_APP.getData();
          lastCloudJson = JSON.stringify(localState);
          await setDoc(ref, { state: localState, updatedAt: serverTimestamp() });
          accountMessage = "Bu cihazdaki kayıtların hesabına aktarıldı.";
          refreshAccount();
        }
        stopSnapshot = onSnapshot(ref, snap => {
          const remote = snap.data()?.state;
          if (!remote) return;
          const json = JSON.stringify(remote);
          if (json !== lastCloudJson) {
            lastCloudJson = json;
            window.YKS_APP.replaceCloudData(remote);
            accountMessage = "Diğer cihazdaki son kayıtlar yüklendi.";
            refreshAccount();
          }
        });
      } catch (error) {
        accountMessage = "Bulut erişimi açılamadı; Firestore kuralları ve ayarları kontrol edilmeli.";
        refreshAccount();
      }
    });
  } catch (error) {
    accountMessage = "Firebase bağlantısı başlatılamadı; proje ayarlarını kontrol et.";
  }
} else {
  refreshAccount();
}

document.addEventListener("click", async event => {
  if (event.target.closest("#googleSignIn")) {
    if (!auth) return;
    try { await signInWithPopup(auth, provider); }
    catch (error) { accountMessage = "Google girişi tamamlanamadı; tekrar dene."; refreshAccount(); }
  }
  if (event.target.closest("#googleSignOut") && auth) {
    try { await signOut(auth); }
    catch (error) { accountMessage = "Çıkış yapılamadı."; refreshAccount(); }
  }
});

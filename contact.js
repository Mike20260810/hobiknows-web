import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";

import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";


// ===========================
// Firebase Configuration
// ===========================

const firebaseConfig = {
  apiKey: "AIzaSyAGWw-w9Z4MsNjG5Ilyoszpnlg1kVLD-6I",
  authDomain: "hobiknows.firebaseapp.com",
  projectId: "hobiknows",
  storageBucket: "hobiknows.firebasestorage.app",
  messagingSenderId: "966528591353",
  appId: "1:966528591353:web:b6dd5473b4c5af60aa0928",
  measurementId: "G-4NLNKX7B5P"
};

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec";


// ===========================
// Initialize Firebase
// ===========================

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);


// ===========================
// Contact Form
// ===========================

const form = document.querySelector(".contact-form");
const submitButton = form?.querySelector(".contact-submit");
const statusEl = document.getElementById("contact-form-status");


// ===========================
// Status Message
// ===========================

function setStatus(message, state = "") {
  if (!statusEl) return;

  statusEl.textContent = message;
  statusEl.dataset.state = state;
}


// ===========================
// Submit Button State
// ===========================

function setSubmitting(isSubmitting) {
  if (!submitButton) return;

  submitButton.disabled = isSubmitting;

  if (isSubmitting) {
    submitButton.dataset.originalText = submitButton.innerHTML;

    submitButton.innerHTML = `
      Sending...
      <span>→</span>
    `;
  } else if (submitButton.dataset.originalText) {
    submitButton.innerHTML = submitButton.dataset.originalText;
    delete submitButton.dataset.originalText;
  }
}


// ===========================
// Notify via Google Apps Script
// ===========================

async function sendEmailNotification(payload) {
  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("YOUR_DEPLOYMENT_ID")) {
    return;
  }

  await fetch(GAS_WEBAPP_URL, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      type: payload.type,
      subject: payload.subject,
      message: payload.message
    })
  });
}


// ===========================
// Submit Contact Form
// ===========================

if (form) {

  form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!form.reportValidity()) {
      return;
    }

    const formData = new FormData(form);

    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      type: String(formData.get("type") || "").trim(),
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim(),
      status: "new",
      createdAt: serverTimestamp()
    };

    if (
      !payload.name ||
      !payload.email ||
      !payload.type ||
      !payload.subject ||
      !payload.message
    ) {
      setStatus(
        "Please complete all required fields.",
        "error"
      );
      return;
    }

    try {

      setStatus("");
      setSubmitting(true);

      // 1. Save message to Firestore
      await addDoc(
        collection(db, "contactMessages"),
        payload
      );

      // 2. Send Gmail alert via Apps Script (do not block success if alert fails)
      try {
        await sendEmailNotification(payload);
      } catch (mailError) {
        console.warn("Email notification failed:", mailError);
      }

      form.reset();

      setStatus(
        "Message sent successfully. Thank you for getting in touch.",
        "success"
      );

    } catch (error) {

      console.error(
        "Contact form submission failed:",
        error
      );

      setStatus(
        "We couldn't send your message. Please try again in a moment.",
        "error"
      );

    } finally {

      setSubmitting(false);

    }

  });

}
```[cite: 29]

---

### 3단계: 동작 테스트 및 확인 기준

1. `contact.js`에 복사한 `GAS_WEBAPP_URL`을 넣고 저장·커밋·푸시해 Vercel 배포를 반영합니다.
2. 실제 사이트의 문의 페이지에서 테스트 문의를 한 건 전송합니다[cite: 30].
3. **확인 기준:**
   * Firebase 콘솔 → Firestore Database → `contactMessages` 컬렉션에 새 문서가 생성됩니다[cite: 29].
   * `RECIPIENT_EMAIL`로 지정한 Gmail 받은편지함(또는 스팸함)에 `[HOBIKNOWS 문의]` 제목의 메일이 도착하고, 답장(`Reply`) 시 문의자 `email`로 바로 회신할 수 있게 `replyTo`가 설정되어 있습니다.
   * Apps Script 코드나 웹앱 URL을 수정한 뒤에는 **배포 → 배포 관리 → 새 버전**으로 업데이트해야 실제 반영됩니다.

<ElicitationsGroup message="연동 후 추가로 다듬고 싶은 부분이 있다면 선택해 주세요:">
  <Elicitation label="스팸·봇 유입 줄이기" query="문의 폼에 봇 스팸이 들어오는 걸 줄이려면 어떻게 보완할 수 있을까?"/>
  <Elicitation label="Firestore 보안 규칙 점검" query="contactMessages 컬렉션용 Firestore 보안 규칙을 어떻게 설정하는 게 좋을까?"/>
  <Elicitation label="메일 본문 포맷 수정" query="Gmail로 오는 알림 메일 제목이나 본문 양식을 내 취향대로 바꾸고 싶어."/>
</ElicitationsGroup>
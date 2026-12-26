const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeAdminEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return email.length <= 254 && EMAIL_RE.test(email) ? email : "";
}

function base64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function base64Wrap(value) {
  const encoded = base64Utf8(value);
  return encoded.match(/.{1,76}/g)?.join("\r\n") || "";
}

function base64UrlUtf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function sendAdminOtp(env, recipient, code) {
  if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET || !env.GMAIL_REFRESH_TOKEN || !env.GMAIL_SENDER) {
    throw new Error("email_delivery_not_configured");
  }
  const sender = normalizeAdminEmail(env.GMAIL_SENDER);
  if (!sender) throw new Error("email_sender_invalid");
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token"
    })
  });
  if (!tokenResponse.ok) throw new Error("gmail_oauth_refresh_failed");
  const token = await tokenResponse.json();
  if (!token.access_token) throw new Error("gmail_access_token_missing");

  const subject = "کد ورود پنل مدیریت اسفیاء";
  const body = [
    "کد تأیید ورود به پنل مدیریت اسفیاء:",
    "",
    code,
    "",
    "این کد تا ۱۰ دقیقه معتبر است و فقط یک بار قابل استفاده است.",
    "اگر شما درخواست ورود نداده‌اید، این پیام را نادیده بگیرید."
  ].join("\r\n");
  const mime = [
    "From: Asfiyae Admin <" + sender + ">",
    "To: " + recipient,
    "Subject: =?UTF-8?B?" + base64Utf8(subject) + "?=",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64Wrap(body)
  ].join("\r\n");

  const sendResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      authorization: "Bearer " + token.access_token,
      "content-type": "application/json"
    },
    body: JSON.stringify({ raw: base64UrlUtf8(mime) })
  });
  if (!sendResponse.ok) {
    const detail = await sendResponse.text();
    console.error("ASFIYAE_GMAIL_SEND_FAILED", sendResponse.status, detail.slice(0, 300));
    throw new Error("gmail_send_failed");
  }
  return true;
}

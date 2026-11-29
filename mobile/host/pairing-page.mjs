import { networkInterfaces } from "node:os";
import QRCode from "qrcode";

export function pairingHostAddress(port, interfaces = networkInterfaces()) {
  const addresses = Object.values(interfaces)
    .flat()
    .filter((entry) => entry && entry.family === "IPv4" && !entry.internal);
  const preferred = addresses.find((entry) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address));
  return `http://${preferred?.address ?? "127.0.0.1"}:${port}`;
}

export async function renderPairingPage({
  baseUrl,
  code,
  expiresAt,
  ticket,
  hostName = "Your Mac",
  workspaceAvailable = false,
}) {
  const link = new URL("kronterm://pair");
  link.searchParams.set("host", baseUrl);
  link.searchParams.set("expires", String(expiresAt));
  if (ticket) link.searchParams.set("ticket", ticket);
  link.searchParams.set("name", hostName);
  const svg = await QRCode.toString(link.href, { type: "svg", errorCorrectionLevel: "M", margin: 2 });
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
    );
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Connect your iPhone · KronOS</title><style>*{box-sizing:border-box}body{margin:0;font:15px -apple-system,BlinkMacSystemFont,system-ui;background:#1c1c1e;color:#dedee2;display:grid;place-items:center;min-height:100vh}main{width:min(100% - 40px,400px);padding:32px;background:#26262b;border:1px solid #ffffff18;border-radius:20px;text-align:center}h1{font-size:24px;font-weight:550;letter-spacing:-.6px;margin:12px 0}svg{width:240px;height:240px;max-width:100%;background:white;border-radius:12px;padding:8px}strong{display:block;font:26px ui-monospace;letter-spacing:6px;margin:16px}p{line-height:1.6;font-size:13px;color:#aaaab3}a{color:#d2ceff}small{color:#aaaab3}details{margin-top:24px;text-align:left;font-size:12px}summary{cursor:pointer}.brand{font-size:14px;color:#b5b5bd}.state{margin-top:18px;color:#cbc7ff}.paired{color:#91dba6}.host{font-size:11px;overflow-wrap:anywhere}</style>
    <main><div class="brand">KronOS · ${escape(hostName)}</div><h1>Connect your iPhone</h1><p>Scan this QR code with your iPhone Camera.<br>KronOS opens and connects to this Mac.</p><p class="readiness">${workspaceAvailable ? "Canvas and browser sharing ready" : "Canvas sharing unavailable · start this connector inside a KronOS terminal"}</p><div id="qr">${svg}</div>
    <p id="status" class="state" role="status">Waiting for your iPhone…</p><small>Keep both devices on the same Wi-Fi.</small><p><a href="/pair">Refresh QR code</a></p>
    <p><a href="${escape(link.href)}">Open in KronOS</a></p>
    <details><summary>Connect manually instead · code expires after 15 minutes</summary><strong>${escape(code)}</strong><p class="host">${escape(baseUrl)}</p></details></main>
    ${ticket ? `<script>const ticket=${JSON.stringify(ticket).replace(/</g, "\\u003c")};let checking=false;const timer=setInterval(async()=>{if(checking)return;checking=true;try{const response=await fetch('/pair/status?ticket='+encodeURIComponent(ticket));if(!response.ok)return;const {state}=await response.json();if(state==='paired'){clearInterval(timer);document.querySelector('#status').textContent='Your iPhone is paired';document.querySelector('#status').classList.add('paired');document.querySelector('#qr').hidden=true;}else if(state==='expired'){clearInterval(timer);location.reload();}}catch{}finally{checking=false}},1500);</script>` : ""}</html>`;
}

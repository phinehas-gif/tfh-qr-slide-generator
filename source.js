import QRCode from "qrcode";

const WIDTH = 1920;
const HEIGHT = 1080;
const canvas = document.querySelector("#slide-canvas");
const ctx = canvas.getContext("2d");
const form = document.querySelector("#slide-form");
const linkInput = document.querySelector("#link");
const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const titleCount = document.querySelector("#title-count");
const descriptionCount = document.querySelector("#description-count");
const linkHelp = document.querySelector("#link-help");
const linkShell = document.querySelector("#link-shell");
const downloadButton = document.querySelector("#download-button");
const exampleButton = document.querySelector("#example-button");
const renderMessage = document.querySelector("#render-message");
let renderTimer;

function isValidWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function splitLines(context, text, maxWidth) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { lines.push(""); continue; }
    let line = words[0];
    for (const word of words.slice(1)) {
      const next = `${line} ${word}`;
      if (context.measureText(next).width <= maxWidth) line = next;
      else { lines.push(line); line = word; }
    }
    lines.push(line);
  }
  return lines;
}

function fitTitle(context, title, maxWidth, maxLines) {
  for (let size = 112; size >= 56; size -= 2) {
    context.font = `800 ${size}px Arial, Helvetica, sans-serif`;
    const lines = splitLines(context, title, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  context.font = "800 56px Arial, Helvetica, sans-serif";
  return { size: 56, lines: splitLines(context, title, maxWidth).slice(0, maxLines) };
}

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#2b050c");
  gradient.addColorStop(0.53, "#54131d");
  gradient.addColorStop(1, "#25040b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = context.createRadialGradient(440, 410, 40, 440, 410, 700);
  glow.addColorStop(0, "rgba(217,108,66,.22)");
  glow.addColorStop(1, "rgba(217,108,66,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, 1150, HEIGHT);
  context.save();
  context.globalAlpha = 0.1;
  context.strokeStyle = "#f2b37a";
  context.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    context.beginPath();
    context.arc(220 + i * 190, 975, 190 + i * 32, Math.PI * 1.06, Math.PI * 1.83);
    context.stroke();
  }
  context.restore();
  context.fillStyle = "#e4322b";
  context.fillRect(0, 0, WIDTH, 9);
}

function drawBrandMark(context, logoImage) {
  context.save();
  roundedRect(context, 88, 74, 240, 135, 24);
  context.clip();
  context.drawImage(logoImage, 84, 79, 151, 87, 88, 74, 240, 135);
  context.restore();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function renderSlide() {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const linkIsValid = isValidWebUrl(linkInput.value);
  const qrDataUrl = await QRCode.toDataURL(linkIsValid ? linkInput.value : "https://example.com", {
    errorCorrectionLevel: "H",
    margin: 3,
    width: 900,
    color: { dark: "#111923", light: "#fffdf9" },
  });
  const [qrImage, logoImage] = await Promise.all([
    loadImage(qrDataUrl),
    loadImage(new URL("brand-reference.png", document.baseURI).href),
  ]);

  drawBackground(ctx);
  drawBrandMark(ctx, logoImage);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const fitted = fitTitle(ctx, titleInput.value.trim() || "UNTITLED SLIDE", 820, 3);
  let y = 350;
  for (const line of fitted.lines) {
    ctx.shadowColor = "rgba(0,0,0,.2)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(line, 100, y);
    ctx.shadowColor = "transparent";
    y += fitted.size * 0.92;
  }
  y += 50;
  ctx.fillStyle = "#e9a162";
  ctx.fillRect(100, y, 112, 7);
  y += 63;
  ctx.font = "400 38px Arial, Helvetica, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,.88)";
  const lines = splitLines(ctx, descriptionInput.value.trim() || "Add a short description for your church slide.", 790).slice(0, 5);
  for (const line of lines) { ctx.fillText(line, 100, y); y += 51; }

  const cardX = 1058, cardY = 116, cardW = 762, cardH = 846;
  ctx.shadowColor = "rgba(10,0,4,.42)";
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = "#fffdf9";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#111923";
  ctx.font = "800 27px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCAN TO OPEN", cardX + cardW / 2, cardY + 69);
  ctx.fillStyle = "#e4322b";
  ctx.fillRect(cardX + cardW / 2 - 46, cardY + 91, 92, 5);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrImage, cardX + 71, cardY + 141, 620, 620);
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = "#6c5b5d";
  ctx.font = "500 20px Arial, Helvetica, sans-serif";
  ctx.fillText("Point your phone camera at the code", cardX + cardW / 2, cardY + 808);

  linkShell.classList.toggle("has-error", linkInput.value.length > 0 && !linkIsValid);
  linkHelp.className = linkInput.value.length > 0 && !linkIsValid ? "field-error" : "field-help";
  linkHelp.textContent = linkInput.value.length > 0 && !linkIsValid
    ? "Use a complete link beginning with http:// or https://"
    : "This destination is encoded directly into the QR code.";
  downloadButton.disabled = !linkIsValid || !titleInput.value.trim();
  renderMessage.textContent = linkIsValid ? "Preview ready" : "Enter a valid web link to update the QR code";
}

function scheduleRender() {
  titleCount.textContent = `${titleInput.value.length}/54`;
  descriptionCount.textContent = `${descriptionInput.value.length}/180`;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => renderSlide().catch(() => { renderMessage.textContent = "Could not refresh the preview"; }), 120);
}

for (const input of [linkInput, titleInput, descriptionInput]) input.addEventListener("input", scheduleRender);
exampleButton.addEventListener("click", () => {
  linkInput.value = "https://example.com/register";
  titleInput.value = "WELCOME HOME";
  descriptionInput.value = "New here? Scan the code to connect with our team and discover your next step.";
  scheduleRender();
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (downloadButton.disabled) return;
  downloadButton.querySelector("span").textContent = "Preparing…";
  await renderSlide();
  canvas.toBlob((blob) => {
    if (!blob) return;
    const anchor = document.createElement("a");
    const safeTitle = titleInput.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "church-slide";
    anchor.href = URL.createObjectURL(blob);
    anchor.download = `${safeTitle}-1920x1080.png`;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
    downloadButton.querySelector("span").textContent = "Download PNG";
    renderMessage.textContent = "Slide downloaded as a 1920 × 1080 PNG";
  }, "image/png");
});

scheduleRender();
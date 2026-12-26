const canvas = document.getElementById("art");
const ctx = canvas.getContext("2d");

const photoInput = document.getElementById("photo");
const densityInput = document.getElementById("density");
const contrastInput = document.getElementById("contrast");
const statusText = document.getElementById("status");
const codeView = document.getElementById("codeView");

const W = 1080;
const H = 1920;
const DURATION = 23.1;

let photo = new Image();
let photoReady = false;
let animationFrame = null;

const characters = " .:-=+*#%@";
const codeLines = [
  "import cv2",
  "import numpy as np",
  "from PIL import Image",
  "",
  "def load_face(path):",
  "    image = Image.open(path).convert('RGB')",
  "    return np.array(image)",
  "",
  "def create_ascii(image):",
  "    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)",
  "    chars = ' .:-=+*#%@'",
  "    result = []",
  "",
  "    for row in gray:",
  "        line = ''",
  "        for pixel in row:",
  "            index = pixel * (len(chars)-1) // 255",
  "            line += chars[index]",
  "        result.append(line)",
  "",
  "    return '\\n'.join(result)",
  "",
  "def main():",
  "    face = load_face('my_photo.jpg')",
  "    art = create_ascii(face)",
  "    print(art)",
  "",
  "if __name__ == '__main__':",
  "    main()"
];

function setStatus(message) {
  statusText.textContent = message;
}

function drawBackground() {
  ctx.fillStyle = "#050709";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#35e6a1";
  ctx.font = "bold 34px monospace";
  ctx.fillText("ASCII FACE STUDIO", 65, 65);

  ctx.fillStyle = "#758493";
  ctx.font = "20px monospace";
  ctx.fillText("CINEMATIC FACE GENERATION", 65, 100);
}

function drawEditor(progress) {
  const top = 1110;
  const left = 45;
  const width = 990;
  const height = 750;

  ctx.fillStyle = "#10151d";
  ctx.fillRect(left, top, width, height);

  ctx.fillStyle = "#1b222c";
  ctx.fillRect(left, top, width, 55);

  ctx.fillStyle = "#ff5f57";
  ctx.beginPath();
  ctx.arc(left + 25, top + 27, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#febc2e";
  ctx.beginPath();
  ctx.arc(left + 50, top + 27, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#28c840";
  ctx.beginPath();
  ctx.arc(left + 75, top + 27, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d2dae5";
  ctx.font = "20px monospace";
  ctx.fillText("ascii_eyes.py", left + 110, top + 35);

  const visibleLines = Math.floor(codeLines.length * progress);

  ctx.font = "17px monospace";
  ctx.textBaseline = "top";

  for (let i = 0; i < visibleLines; i++) {
    const y = top + 82 + i * 25;
    if (y > top + height - 35) break;

    ctx.fillStyle = "#667788";
    ctx.fillText(String(i + 1).padStart(2, " "), left + 20, y);

    const line = codeLines[i];
    ctx.fillStyle = line.includes("def ") ? "#dcdcaa" :
                    line.includes("import ") ? "#c586c0" :
                    line.includes("return") ? "#569cd6" : "#9cdcfe";

    ctx.fillText(line, left + 75, y);
  }

  ctx.fillStyle = "#087f68";
  ctx.fillRect(left, top + height - 28, width, 28);

  ctx.fillStyle = "#ffffff";
  ctx.font = "14px monospace";
  ctx.fillText("Python   UTF-8   ASCII FACE STUDIO", left + 15, top + height - 22);
}

function drawFace(progress) {
  if (!photoReady) {
    ctx.fillStyle = "#35e6a1";
    ctx.font = "30px monospace";
    ctx.fillText("UPLOAD YOUR FACE PHOTO", 180, 500);
    ctx.fillStyle = "#758493";
    ctx.font = "20px monospace";
    ctx.fillText("Your ASCII portrait will appear here", 190, 550);
    return;
  }

  const cols = Number(densityInput.value);
  const cellW = 9;
  const cellH = 12;
  const rows = 78;

  const off = document.createElement("canvas");
  off.width = cols;
  off.height = rows;

  const offCtx = off.getContext("2d");

  const sourceRatio = photo.width / photo.height;
  const targetRatio = cols / rows;

  let sx = 0, sy = 0, sw = photo.width, sh = photo.height;

  if (sourceRatio > targetRatio) {
    sw = photo.height * targetRatio;
    sx = (photo.width - sw) / 2;
  } else {
    sh = photo.width / targetRatio;
    sy = (photo.height - sh) / 2;
  }

  offCtx.drawImage(photo, sx, sy, sw, sh, 0, 0, cols, rows);

  const pixels = offCtx.getImageData(0, 0, cols, rows).data;
  const contrast = Number(contrastInput.value) / 100;

  ctx.save();
  ctx.beginPath();
  ctx.rect(45, 140, 990, 930);
  ctx.clip();

  ctx.font = "12px monospace";
  ctx.textBaseline = "top";

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;

      let brightness =
        (pixels[i] * 0.299 +
         pixels[i + 1] * 0.587 +
         pixels[i + 2] * 0.114);

      brightness = (brightness - 128) * contrast + 128;
      brightness = Math.max(0, Math.min(255, brightness));

      const charIndex = Math.floor(
        (brightness / 255) * (characters.length - 1)
      );

      const reveal = (y * cols + x) / (rows * cols);

      if (reveal > progress) continue;

      const char = characters[charIndex];

      ctx.fillStyle = brightness > 150 ? "#f2f5f2" :
                      brightness > 75 ? "#8da99b" : "#35e6a1";

      ctx.fillText(char, 45 + x * cellW, 145 + y * cellH);
    }
  }

  ctx.restore();
}

function render(progress) {
  drawBackground();
  drawFace(progress);
  drawEditor(progress);

  const visibleLines = Math.floor(codeLines.length * progress);
  codeView.textContent = codeLines.slice(0, visibleLines).join("\n");
}

photoInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);

  photo.onload = () => {
    photoReady = true;
    render(1);
    setStatus("Photo ready! Press CREATE VIDEO.");
    URL.revokeObjectURL(url);
  };

  photo.onerror = () => {
    setStatus("Could not load this photo. Please try another image.");
    URL.revokeObjectURL(url);
  };

  photo.src = url;
});

document.getElementById("previewBtn").addEventListener("click", () => {
  if (!photoReady) {
    setStatus("Please upload your face photo first.");
    return;
  }

  render(1);
  setStatus("Preview ready.");
});

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

document.getElementById("recordBtn").addEventListener("click", async () => {
  if (!photoReady) {
    setStatus("Please upload your face photo first.");
    return;
  }

  if (!canvas.captureStream || !window.MediaRecorder) {
    setStatus("Video recording is not supported in this browser. Try Chrome.");
    return;
  }

  const button = document.getElementById("recordBtn");
  button.disabled = true;

  const stream = canvas.captureStream(30);
  let recorder;

  try {
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";

    recorder = new MediaRecorder(stream, { mimeType: mime });
  } catch (error) {
    stream.getTracks().forEach(track => track.stop());
    button.disabled = false;
    setStatus("Recording could not start in this browser.");
    return;
  }

  const chunks = [];

  recorder.ondataavailable = event => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "ascii-face-cinematic.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 3000);
    stream.getTracks().forEach(track => track.stop());

    button.disabled = false;
    setStatus("Video created! Check your Downloads folder.");
  };

  let startTime = null;

  recorder.start();

  function animate(now) {
    if (startTime === null) startTime = now;

    const elapsed = (now - startTime) / 1000;
    const progress = Math.min(elapsed / DURATION, 1);

    render(progress);

    if (progress < 1) {
      animationFrame = requestAnimationFrame(animate);
    } else {
      recorder.stop();
    }
  }

  setStatus("Recording... Face and coding animation are synchronized.");
  animationFrame = requestAnimationFrame(animate);
});

render(0);

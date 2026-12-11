export const CERTIFICATE_FONTS = [
  { label: "Roboto (Clean Sans)", value: "Roboto" },
  { label: "Poppins (Modern Geometric)", value: "Poppins" },
  { label: "Montserrat (Bold Display)", value: "Montserrat" },
  { label: "Playfair Display (Classic Serif)", value: "Playfair Display" },
  { label: "Merriweather (Editorial Serif)", value: "Merriweather" },
  { label: "Lora (Elegant Serif)", value: "Lora" },
];

const HEADER_NAME_PATTERN =
  /^(full[\s_-]?name|name|recipient([\s_-]?name)?|participant([\s_-]?name)?|student([\s_-]?name)?)$/i;

/**
 * Parses a single CSV line respecting quoted commas and escaped quotes.
 */
function parseCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  cells.push(current.trim());
  return cells;
}

/**
 * Extracts names from a CSV file string (using a matching "name" column if present, or column 0).
 *
 * @param {string} csvText
 * @returns {string[]}
 */
export function parseCsvNames(csvText) {
  const lines = String(csvText || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [];
  }

  const parsedRows = lines.map(parseCsvLine);
  const firstRow = parsedRows[0];
  let columnIndex = firstRow.findIndex((cell) => HEADER_NAME_PATTERN.test(cell));
  let startIndex = 0;

  if (columnIndex !== -1) {
    startIndex = 1;
  } else {
    columnIndex = 0;
  }

  return parsedRows
    .slice(startIndex)
    .map((row) => (row[columnIndex] || "").trim())
    .filter(Boolean);
}

/**
 * Trims names, drops blank lines, and de-duplicates case-insensitively while tracking duplicates.
 *
 * @param {string} rawText
 * @returns {{ names: string[], duplicateNames: string[], totalLines: number }}
 */
export function cleanNamesList(rawText) {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set();
  const names = [];
  const duplicateNames = [];

  for (const name of lines) {
    const normalized = name.toLowerCase();
    if (seen.has(normalized)) {
      duplicateNames.push(name);
    } else {
      seen.add(normalized);
      names.push(name);
    }
  }

  return {
    names,
    duplicateNames,
    totalLines: lines.length,
  };
}

/**
 * Removes illegal path/filename characters and normalizes whitespace.
 *
 * @param {string} name
 * @returns {string}
 */
export function sanitizeFilenameBase(name) {
  const cleaned = String(name || "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f/\\:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");

  return cleaned || "certificate";
}

/**
 * Produces a unique `.png` filename (`Name.png`, `Name (2).png`, etc.).
 *
 * @param {string} name
 * @param {Map<string, number>} usedCounts
 * @returns {string}
 */
export function buildUniquePngFilename(name, usedCounts) {
  const base = sanitizeFilenameBase(name);
  const key = base.toLowerCase();
  const nextCount = (usedCounts.get(key) || 0) + 1;
  usedCounts.set(key, nextCount);

  if (nextCount === 1) {
    return `${base}.png`;
  }
  return `${base} (${nextCount}).png`;
}

/**
 * Waits for a Google Font to finish loading before drawing on a 2D canvas.
 *
 * @param {string} fontFamily
 * @param {number} fontSize
 * @param {string} [sampleText="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"]
 */
export async function ensureFontLoaded(
  fontFamily,
  fontSize,
  sampleText = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
) {
  if (typeof document === "undefined" || !document.fonts?.load) {
    return;
  }

  const px = Math.max(12, Math.round(Number(fontSize) || 48));
  await document.fonts.load(`600 ${px}px "${fontFamily}"`, sampleText);
  await document.fonts.ready;
}

/**
 * Draws the template image at natural size and renders `name` at fractional `(xRatio, yRatio)`,
 * shrinking the font size down as needed so the text fits within `maxWidthPx`.
 */
export function drawCertificateToCanvas(
  ctx,
  image,
  name,
  { xRatio, yRatio, font, fontSize, color, align, maxWidthRatio },
  { showGuides = false } = {}
) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const x = Math.max(0, Math.min(1, xRatio)) * width;
  const y = Math.max(0, Math.min(1, yRatio)) * height;
  const maxWidthPx = Math.max(40, (Number(maxWidthRatio) || 0.6) * width);

  let currentSize = Math.max(10, Number(fontSize) || 48);
  const minSize = 10;

  ctx.save();
  ctx.textAlign = align || "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color || "#202124";

  while (currentSize > minSize) {
    ctx.font = `600 ${currentSize}px "${font}", sans-serif`;
    if (ctx.measureText(name).width <= maxWidthPx) {
      break;
    }
    currentSize -= 1;
  }

  ctx.font = `600 ${currentSize}px "${font}", sans-serif`;
  ctx.fillText(name, x, y);

  if (showGuides) {
    let guideStart = x - maxWidthPx / 2;
    if (align === "left") guideStart = x;
    if (align === "right") guideStart = x - maxWidthPx;

    ctx.strokeStyle = "rgba(26, 115, 232, 0.7)";
    ctx.lineWidth = Math.max(2, Math.round(width / 600));
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(
      guideStart,
      y - currentSize * 0.75,
      maxWidthPx,
      currentSize * 1.5
    );
    ctx.setLineDash([]);

    ctx.fillStyle = "#1a73e8";
    ctx.beginPath();
    ctx.arc(x, y, Math.max(5, Math.round(width / 220)), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Converts a canvas element into a PNG Blob.
 *
 * @param {HTMLCanvasElement} canvas
 * @returns {Promise<Blob>}
 */
export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Failed to export certificate image as PNG."));
      }
    }, "image/png");
  });
}

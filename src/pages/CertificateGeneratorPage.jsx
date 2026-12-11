import JSZip from "jszip";
import { useEffect, useMemo, useRef, useState } from "react";
import Spinner from "../components/Spinner";
import {
  CERTIFICATE_FONTS,
  buildUniquePngFilename,
  canvasToPngBlob,
  cleanNamesList,
  drawCertificateToCanvas,
  ensureFontLoaded,
  parseCsvNames,
} from "../utils/certificateGenerator";

const ALIGN_OPTIONS = [
  { label: "Left", value: "left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "right" },
];

/**
 * Browser-only bulk certificate generator for admins at /admin/certificates.
 * Nothing is uploaded or stored in Firebase.
 */
export default function CertificateGeneratorPage() {
  const [templateImage, setTemplateImage] = useState(null);
  const [templateMeta, setTemplateMeta] = useState(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [templateError, setTemplateError] = useState("");

  const [xRatio, setXRatio] = useState(0.5);
  const [yRatio, setYRatio] = useState(0.5);
  const [font, setFont] = useState(CERTIFICATE_FONTS[0].value);
  const [fontSize, setFontSize] = useState(64);
  const [color, setColor] = useState("#202124");
  const [align, setAlign] = useState("center");
  const [maxWidthRatio, setMaxWidthRatio] = useState(0.6);
  const [sampleName, setSampleName] = useState("Aarav Sharma");

  const [rawNamesText, setRawNamesText] = useState("");
  const [csvError, setCsvError] = useState("");

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ phase: "", current: 0, total: 0 });
  const [generateError, setGenerateError] = useState("");
  const [generateSuccess, setGenerateSuccess] = useState("");

  const previewCanvasRef = useRef(null);
  const objectUrlRef = useRef("");
  const cancelledRef = useRef(false);

  const { names: cleanedNames, duplicateNames, totalLines } = useMemo(
    () => cleanNamesList(rawNamesText),
    [rawNamesText]
  );

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!templateImage || !previewCanvasRef.current) return;
    let active = true;

    async function renderPreview() {
      const previewText = sampleName.trim() || "Recipient Name";
      try {
        await ensureFontLoaded(font, fontSize, previewText);
      } catch {
        // Continue rendering with fallback if font loading fails offline.
      }

      if (!active || !previewCanvasRef.current) return;

      const canvas = previewCanvasRef.current;
      canvas.width = templateImage.naturalWidth;
      canvas.height = templateImage.naturalHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      drawCertificateToCanvas(
        ctx,
        templateImage,
        previewText,
        { xRatio, yRatio, font, fontSize, color, align, maxWidthRatio },
        { showGuides: true }
      );
    }

    renderPreview();

    return () => {
      active = false;
    };
  }, [
    templateImage,
    xRatio,
    yRatio,
    font,
    fontSize,
    color,
    align,
    maxWidthRatio,
    sampleName,
  ]);

  function handleTemplateUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setTemplateError("");
    setGenerateError("");
    setGenerateSuccess("");
    setLoadingTemplate(true);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = "";
    }

    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;

    const img = new Image();
    img.onload = () => {
      if (cancelledRef.current) return;
      if (!img.naturalWidth || !img.naturalHeight) {
        setTemplateError("Selected image has invalid dimensions.");
        setLoadingTemplate(false);
        return;
      }

      setTemplateImage(img);
      setTemplateMeta({
        name: file.name,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
      setFontSize(
        Math.max(24, Math.min(120, Math.round(img.naturalHeight * 0.06)))
      );
      setLoadingTemplate(false);
    };

    img.onerror = () => {
      if (cancelledRef.current) return;
      URL.revokeObjectURL(nextUrl);
      objectUrlRef.current = "";
      setTemplateImage(null);
      setTemplateMeta(null);
      setTemplateError(
        "Could not load that image. Please upload a PNG, JPG, or WebP file."
      );
      setLoadingTemplate(false);
    };

    img.src = nextUrl;
  }

  async function handleCsvUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setCsvError("");
    setGenerateError("");
    setGenerateSuccess("");

    try {
      const text = await file.text();
      const extracted = parseCsvNames(text);
      if (extracted.length === 0) {
        setCsvError("No names were found in that CSV file.");
        return;
      }
      setRawNamesText(extracted.join("\n"));
    } catch (err) {
      setCsvError(err?.message || "Failed to read CSV file.");
    } finally {
      event.target.value = "";
    }
  }

  function handleCleanListInPlace() {
    setRawNamesText(cleanedNames.join("\n"));
  }

  function handlePreviewClick(event) {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nextX = Math.max(
      0,
      Math.min(1, (event.clientX - rect.left) / rect.width)
    );
    const nextY = Math.max(
      0,
      Math.min(1, (event.clientY - rect.top) / rect.height)
    );

    setXRatio(nextX);
    setYRatio(nextY);
  }

  async function handleGenerateZip() {
    if (!templateImage) {
      setGenerateError("Upload a certificate template image first.");
      return;
    }
    if (cleanedNames.length === 0) {
      setGenerateError("Add at least one recipient name before generating.");
      return;
    }

    setGenerating(true);
    setGenerateError("");
    setGenerateSuccess("");
    setProgress({
      phase: "Loading font",
      current: 0,
      total: cleanedNames.length,
    });

    try {
      await ensureFontLoaded(
        font,
        fontSize,
        cleanedNames.slice(0, 15).join(" ")
      );

      const offscreen = document.createElement("canvas");
      offscreen.width = templateImage.naturalWidth;
      offscreen.height = templateImage.naturalHeight;
      const ctx = offscreen.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context.");
      }

      const zip = new JSZip();
      const usedFilenames = new Map();
      const settings = {
        xRatio,
        yRatio,
        font,
        fontSize,
        color,
        align,
        maxWidthRatio,
      };

      for (let i = 0; i < cleanedNames.length; i += 1) {
        if (cancelledRef.current) return;

        const recipientName = cleanedNames[i];
        drawCertificateToCanvas(ctx, templateImage, recipientName, settings, {
          showGuides: false,
        });

        const pngBlob = await canvasToPngBlob(offscreen);
        const filename = buildUniquePngFilename(recipientName, usedFilenames);
        zip.file(filename, pngBlob);

        setProgress({
          phase: "Generating certificates",
          current: i + 1,
          total: cleanedNames.length,
        });

        // Yield to the browser so progress updates paint smoothly on large batches.
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      if (cancelledRef.current) return;

      setProgress({
        phase: "Packaging ZIP archive",
        current: cleanedNames.length,
        total: cleanedNames.length,
      });

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const downloadUrl = URL.createObjectURL(zipBlob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "gdgc-certificates.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      setGenerateSuccess(
        `Generated ${cleanedNames.length} ${cleanedNames.length === 1 ? "certificate" : "certificates"} in gdgc-certificates.zip.`
      );
    } catch (err) {
      if (!cancelledRef.current) {
        setGenerateError(err?.message || "Failed to generate certificates.");
      }
    } finally {
      if (!cancelledRef.current) {
        setGenerating(false);
      }
    }
  }

  const maxWidthPx = templateMeta
    ? Math.round(maxWidthRatio * templateMeta.width)
    : 0;
  const progressPercent =
    progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0;

  return (
    <main className="container page-screen">
      <div className="detail-stack">
        <section className="card page-card">
          <div className="page-header">
            <h1>Certificate Generator</h1>
            <p className="auth-subtitle">
              Upload a template, click where the name goes, and export all
              certificates as a ZIP right in your browser.
            </p>
          </div>

          <div className="cert-editor-grid">
            <div className="cert-controls">
              <div className="form-field">
                <label className="field-label" htmlFor="cert-template-input">
                  Template Image
                </label>
                <input
                  id="cert-template-input"
                  type="file"
                  accept="image/*"
                  className="input"
                  disabled={generating}
                  onChange={handleTemplateUpload}
                />
                {templateMeta && (
                  <p className="field-helper">
                    {templateMeta.name} ({templateMeta.width} &times;{" "}
                    {templateMeta.height}px)
                  </p>
                )}
                {templateError && (
                  <p role="alert" className="alert-error">
                    {templateError}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label className="field-label" htmlFor="cert-sample-name">
                  Preview Sample Name
                </label>
                <input
                  id="cert-sample-name"
                  type="text"
                  className="input"
                  value={sampleName}
                  placeholder="Sample Recipient Name"
                  disabled={generating}
                  onChange={(e) => setSampleName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="field-label" htmlFor="cert-font">
                  Font
                </label>
                <select
                  id="cert-font"
                  className="input"
                  value={font}
                  disabled={generating}
                  onChange={(e) => setFont(e.target.value)}
                >
                  {CERTIFICATE_FONTS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cert-inline-fields">
                <div className="form-field">
                  <label className="field-label" htmlFor="cert-font-size">
                    Size (px)
                  </label>
                  <input
                    id="cert-font-size"
                    type="number"
                    min={10}
                    max={300}
                    step={1}
                    className="input"
                    value={fontSize}
                    disabled={generating}
                    onChange={(e) =>
                      setFontSize(Math.max(10, Number(e.target.value) || 10))
                    }
                  />
                </div>

                <div className="form-field">
                  <label className="field-label" htmlFor="cert-align">
                    Alignment
                  </label>
                  <select
                    id="cert-align"
                    className="input"
                    value={align}
                    disabled={generating}
                    onChange={(e) => setAlign(e.target.value)}
                  >
                    {ALIGN_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label className="field-label" htmlFor="cert-color">
                    Colour
                  </label>
                  <div className="cert-color-row">
                    <input
                      id="cert-color"
                      type="color"
                      className="cert-color-input"
                      value={color}
                      disabled={generating}
                      onChange={(e) => setColor(e.target.value)}
                    />
                    <span className="field-helper">{color}</span>
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label className="field-label" htmlFor="cert-max-width">
                  Max Width: {Math.round(maxWidthRatio * 100)}%
                  {maxWidthPx > 0 ? ` (${maxWidthPx}px)` : ""}
                </label>
                <input
                  id="cert-max-width"
                  type="range"
                  min={15}
                  max={95}
                  step={1}
                  value={Math.round(maxWidthRatio * 100)}
                  disabled={generating}
                  onChange={(e) =>
                    setMaxWidthRatio(Number(e.target.value) / 100)
                  }
                />
                <p className="field-helper">
                  Longer names automatically shrink to stay inside the dashed
                  box.
                </p>
              </div>
            </div>

            <div className="cert-preview-col">
              <div className="cert-preview-header">
                <span className="field-label">Click Preview to Place Name</span>
                <span className="field-helper">
                  X: {(xRatio * 100).toFixed(1)}% &middot; Y:{" "}
                  {(yRatio * 100).toFixed(1)}%
                </span>
              </div>

              {loadingTemplate ? (
                <div className="cert-preview-empty">
                  <Spinner label="Loading template image..." />
                </div>
              ) : !templateImage ? (
                <div className="cert-preview-empty">
                  <p className="auth-subtitle">
                    No template uploaded yet. Choose an image to preview and
                    position the name field.
                  </p>
                </div>
              ) : (
                <div className="cert-preview-box">
                  <canvas
                    ref={previewCanvasRef}
                    className="cert-preview-canvas"
                    onClick={handlePreviewClick}
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="card page-card">
          <div className="scoring-header">
            <div className="page-header">
              <h2>Recipient Names</h2>
              <p className="auth-subtitle">
                Paste names (one per line) or upload a CSV file. Blank lines and
                extra spaces are cleaned automatically.
              </p>
            </div>
            <span className="role-pill">
              {cleanedNames.length}{" "}
              {cleanedNames.length === 1 ? "recipient" : "recipients"}
            </span>
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="cert-csv-input">
              Upload CSV (optional)
            </label>
            <input
              id="cert-csv-input"
              type="file"
              accept=".csv,text/csv"
              className="input"
              disabled={generating}
              onChange={handleCsvUpload}
            />
            {csvError && (
              <p role="alert" className="alert-error">
                {csvError}
              </p>
            )}
          </div>

          <div className="form-field">
            <label className="field-label" htmlFor="cert-names-textarea">
              Names List (one per line)
            </label>
            <textarea
              id="cert-names-textarea"
              className="input textarea cert-names-textarea"
              value={rawNamesText}
              placeholder={"Aarav Sharma\nDiya Patel\nRohan Verma"}
              disabled={generating}
              onChange={(e) => {
                setRawNamesText(e.target.value);
                setGenerateError("");
                setGenerateSuccess("");
              }}
            />
          </div>

          {duplicateNames.length > 0 && (
            <div role="status" className="alert-warning cert-warning-row">
              <span>
                Removed {duplicateNames.length} duplicate{" "}
                {duplicateNames.length === 1 ? "name" : "names"} (
                {Array.from(new Set(duplicateNames)).slice(0, 5).join(", ")}
                {new Set(duplicateNames).size > 5 ? ", ..." : ""}) from{" "}
                {totalLines} lines.
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-compact"
                disabled={generating}
                onClick={handleCleanListInPlace}
              >
                Clean list
              </button>
            </div>
          )}

          {cleanedNames.length === 0 && (
            <p className="auth-subtitle">
              Add at least one name above or upload a CSV to generate
              certificates.
            </p>
          )}

          {generating && (
            <div className="cert-progress" role="status" aria-live="polite">
              <div className="cert-progress-label">
                <span>{progress.phase}</span>
                <span>
                  {progress.current} / {progress.total} ({progressPercent}%)
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {generateError && (
            <p role="alert" className="alert-error">
              {generateError}
            </p>
          )}

          {generateSuccess && (
            <p role="status" className="alert-success">
              {generateSuccess}
            </p>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!templateImage || cleanedNames.length === 0 || generating}
              onClick={handleGenerateZip}
            >
              {generating
                ? `Generating (${progress.current}/${progress.total})...`
                : `Generate ${cleanedNames.length || ""} Certificate${cleanedNames.length === 1 ? "" : "s"} (.zip)`}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

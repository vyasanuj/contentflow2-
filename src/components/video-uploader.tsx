"use client";

import { useState, useCallback } from "react";

interface UploadResult {
  success: boolean;
  rawVideo?: Record<string, unknown>;
  finalVideo?: Record<string, unknown>;
  error?: string;
}

interface VideoUploaderProps {
  projectId: string;
  projectName: string;
  type: "raw" | "final";
  disabled?: boolean;
}

export default function VideoUploader({
  projectId,
  projectName,
  type,
  disabled = false,
}: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<string>("");
  const [result, setResult] = useState<UploadResult | null>(null);

  const endpoint =
    type === "raw" ? "/api/Raw-video-route" : "/api/Final-video-route";

  const label = type === "raw" ? "Raw Video" : "Final Video";

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0] ?? null;
      setFile(selected);
      setResult(null);
    },
    []
  );

  const handleUpload = useCallback(async () => {
    if (!file) return;

    setUploading(true);
    setProgress("Preparing upload…");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("projectId", projectId);

      setProgress(`Uploading ${label} for "${projectName}"…`);

      const res = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setResult({ success: false, error: data.error ?? "Upload failed." });
      } else {
        setResult({ success: true, ...data });
      }
    } catch (err) {
      setResult({
        success: false,
        error: err instanceof Error ? err.message : "Network error.",
      });
    } finally {
      setUploading(false);
      setProgress("");
    }
  }, [file, projectId, projectName, endpoint, label]);

  return (
    <div className="video-uploader">
      <h3 className="video-uploader__title">
        <span className="video-uploader__icon">
          {type === "raw" ? "🎥" : "🎬"}
        </span>
        Upload {label}
      </h3>

      <div className="video-uploader__dropzone">
        <input
          id={`file-${type}-${projectId}`}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          disabled={uploading || disabled}
          className="video-uploader__input"
        />
        <label
          htmlFor={`file-${type}-${projectId}`}
          className="video-uploader__label"
        >
          {file ? (
            <span className="video-uploader__filename">{file.name}</span>
          ) : (
            <span className="video-uploader__placeholder">
              Click to select a video file
            </span>
          )}
        </label>
      </div>

      {file && (
        <p className="video-uploader__meta">
          Size: {(file.size / (1024 * 1024)).toFixed(2)} MB &middot; Type:{" "}
          {file.type}
        </p>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading || disabled}
        className="video-uploader__button"
      >
        {uploading ? "Uploading…" : `Upload ${label}`}
      </button>

      {progress && <p className="video-uploader__progress">{progress}</p>}

      {result && (
        <div
          className={`video-uploader__result ${
            result.success
              ? "video-uploader__result--success"
              : "video-uploader__result--error"
          }`}
        >
          {result.success ? (
            <>
              <p className="video-uploader__result-title">
                ✅ Upload successful!
              </p>
              <pre className="video-uploader__result-data">
                {JSON.stringify(
                  result.rawVideo ?? result.finalVideo,
                  null,
                  2
                )}
              </pre>
            </>
          ) : (
            <p className="video-uploader__result-title">❌ {result.error}</p>
          )}
        </div>
      )}
    </div>
  );
}

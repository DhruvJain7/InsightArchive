import { useState, useRef, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:8000";

const cx = (...classes) => classes.filter(Boolean).join(" ");

// ── Icons ─────────────────────────────────────────────────────────────────────
const IconCamera = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-5 h-5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z"
    />
  </svg>
);
const IconUpload = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-5 h-5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
    />
  </svg>
);
const IconChat = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-5 h-5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
    />
  </svg>
);
const IconTerminal = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-5 h-5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z"
    />
  </svg>
);
const IconSend = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    className="w-4 h-4"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
    />
  </svg>
);
const IconSpinner = () => (
  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
    />
  </svg>
);
const IconCapture = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-5 h-5"
  >
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4" fill="currentColor" />
  </svg>
);
const IconRefresh = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className="w-3.5 h-3.5"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
    />
  </svg>
);

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-[3px] ml-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-[5px] h-[5px] rounded-full bg-emerald-400 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.9s" }}
        />
      ))}
    </span>
  );
}

function StatusBadge({ text, variant = "neutral" }) {
  const colors = {
    success: "bg-emerald-500/20 border-emerald-500/40 text-emerald-400",
    error: "bg-red-500/20 border-red-500/40 text-red-400",
    loading: "bg-blue-500/20 border-blue-500/40 text-blue-400",
    neutral: "bg-zinc-700/50 border-zinc-600 text-zinc-400",
  };
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono",
        colors[variant],
      )}
    >
      {variant === "loading" && <IconSpinner />}
      {text}
    </span>
  );
}

// ── Suggested prompts shown on empty state ────────────────────────────────────
const SUGGESTED = [
  "What did I scan today?",
  "What menus have I scanned?",
  "Summarise all my scanned documents",
  "What books did I scan?",
];

// ── Chat Tab ──────────────────────────────────────────────────────────────────
function ChatTab() {
  const [chatHistory, setChatHistory] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isLoading]);

  const submit = async (question) => {
    const q = (question ?? input).trim();
    if (!q || isLoading) return;
    setInput("");
    setChatHistory((p) => [...p, { role: "user", content: q }]);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      setChatHistory((p) => [
        ...p,
        { role: "assistant", content: data.answer },
      ]);
    } catch (err) {
      setChatHistory((p) => [
        ...p,
        { role: "assistant", content: `⚠️ ${err.message}` },
      ]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const clearChat = () => {
    setChatHistory([]);
    setInput("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const isEmpty = chatHistory.length === 0 && !isLoading;

  return (
    <div className="flex flex-col h-full">
      {/* Clear button — only visible when there are messages */}
      {!isEmpty && (
        <div className="flex-shrink-0 flex justify-end px-4 pt-3 pb-1">
          <div className="max-w-3xl w-full mx-auto flex justify-end">
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 border border-transparent hover:border-zinc-700 transition-all active:scale-95"
            >
              <IconRefresh />
              New chat
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto">
          {/* ── Empty / welcome state ── */}
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center h-64 gap-6 select-none">
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <IconChat />
                </div>
                <p className="text-zinc-400 text-sm font-medium text-center">
                  Ask anything about your scanned documents
                </p>
                <p className="text-zinc-600 text-xs text-center">
                  Use the Scanner tab to capture documents first.
                </p>
              </div>

              {/* Suggested prompts */}
              <div className="flex flex-wrap justify-center gap-2 max-w-md">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    onClick={() => submit(s)}
                    className="px-3 py-1.5 rounded-full border border-zinc-700 bg-zinc-900 hover:border-emerald-500/40 hover:bg-zinc-800 hover:text-zinc-200 text-zinc-500 text-xs font-mono transition-all active:scale-95"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={cx(
                    "flex w-full mb-4",
                    msg.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mr-2 mt-0.5 flex-shrink-0">
                      <span className="text-emerald-400 text-[10px] font-mono font-bold">
                        IA
                      </span>
                    </div>
                  )}
                  <div
                    className={cx(
                      "max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words",
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-tr-sm"
                        : "bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-tl-sm font-mono",
                    )}
                  >
                    {msg.content}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center ml-2 mt-0.5 flex-shrink-0">
                      <span className="text-blue-400 text-[10px] font-bold">
                        You
                      </span>
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mr-2 mt-0.5">
                    <span className="text-emerald-400 text-[10px] font-mono font-bold">
                      IA
                    </span>
                  </div>
                  <div className="bg-zinc-800 border border-zinc-700 rounded-2xl rounded-tl-sm px-4 py-3 text-sm font-mono text-zinc-400">
                    Searching
                    <TypingDots />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 border-t border-zinc-800 px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <div
            className={cx(
              "flex items-end gap-2 rounded-xl border p-2 transition-colors bg-zinc-900",
              isLoading
                ? "border-zinc-700"
                : "border-zinc-700 focus-within:border-emerald-500/50",
            )}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              disabled={isLoading}
              rows={1}
              placeholder="Ask about your scanned documents…"
              className="flex-1 bg-transparent resize-none outline-none text-sm text-zinc-200 placeholder-zinc-600 font-mono px-2 py-1 disabled:opacity-50 max-h-32 overflow-y-auto"
            />
            <button
              onClick={() => submit()}
              disabled={isLoading || !input.trim()}
              className={cx(
                "w-9 h-9 rounded-lg flex items-center justify-center transition-all flex-shrink-0",
                isLoading || !input.trim()
                  ? "bg-zinc-700 text-zinc-500 cursor-not-allowed"
                  : "bg-emerald-500 hover:bg-emerald-400 text-zinc-900 active:scale-95",
              )}
            >
              {isLoading ? <IconSpinner /> : <IconSend />}
            </button>
          </div>
          <p className="text-center text-[10px] text-zinc-600 font-mono mt-2">
            Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Scanner Tab ───────────────────────────────────────────────────────────────
function ScannerTab() {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState(null);
  const [cameraMsg, setCameraMsg] = useState("");
  const [capturedImage, setCapturedImage] = useState(null);

  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [uploadMsg, setUploadMsg] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraActive(true);
      setCapturedImage(null);
      setCameraStatus(null);
      setCameraMsg("");
    } catch (err) {
      setCameraStatus("error");
      setCameraMsg(`Camera access denied: ${err.message}`);
    }
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const captureFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCapturedImage(dataUrl);
    stopCamera();
  };

  const scanCapture = async () => {
    if (!capturedImage) return;
    setCameraStatus("loading");
    setCameraMsg("Running OCR…");
    try {
      const res = await fetch(`${API_BASE}/api/scan-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: capturedImage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      setCameraStatus("success");
      setCameraMsg(
        `✓ Saved (id=${data.id}) — "${data.translated_text.slice(0, 80)}…"`,
      );
      setCapturedImage(null);
    } catch (err) {
      setCameraStatus("error");
      setCameraMsg(`Error: ${err.message}`);
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setCameraStatus(null);
    setCameraMsg("");
    startCamera();
  };

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    setUploadPreview(URL.createObjectURL(file));
    setUploadStatus(null);
    setUploadMsg("");
  };

  const scanUpload = async () => {
    if (!uploadFile) return;
    setUploadStatus("loading");
    setUploadMsg("Uploading & running OCR…");
    try {
      const form = new FormData();
      form.append("file", uploadFile);
      const res = await fetch(`${API_BASE}/api/scan-file`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      setUploadStatus("success");
      setUploadMsg(
        `✓ Saved (id=${data.id}) — "${data.translated_text.slice(0, 80)}…"`,
      );
      setUploadFile(null);
      setUploadPreview(null);
    } catch (err) {
      setUploadStatus("error");
      setUploadMsg(`Error: ${err.message}`);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* ── Live Camera ── */}
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <IconCamera />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">
                Live Camera Scan
              </h2>
              <p className="text-xs text-zinc-500">
                Use your device camera to scan a document
              </p>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div className="relative w-full aspect-video bg-zinc-950 rounded-xl overflow-hidden border border-zinc-800 flex items-center justify-center">
              {!cameraActive && !capturedImage && (
                <div className="flex flex-col items-center gap-3 text-zinc-600 select-none">
                  <IconCamera />
                  <span className="text-xs font-mono">Camera inactive</span>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cx(
                  "absolute inset-0 w-full h-full object-cover",
                  cameraActive ? "block" : "hidden",
                )}
              />
              {capturedImage && (
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              {(cameraActive || capturedImage) && (
                <div className="absolute inset-0 pointer-events-none">
                  {[
                    ["top-3 left-3", "border-t-2 border-l-2"],
                    ["top-3 right-3", "border-t-2 border-r-2"],
                    ["bottom-3 left-3", "border-b-2 border-l-2"],
                    ["bottom-3 right-3", "border-b-2 border-r-2"],
                  ].map(([pos, borders], i) => (
                    <div
                      key={i}
                      className={cx(
                        "absolute w-6 h-6 border-emerald-400/60 rounded-sm",
                        pos,
                        borders,
                      )}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {!cameraActive && !capturedImage && (
                <button
                  onClick={startCamera}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
                >
                  <IconCamera />
                  <span>Start Camera</span>
                </button>
              )}
              {cameraActive && (
                <>
                  <button
                    onClick={captureFrame}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-900 text-sm font-medium transition-colors"
                  >
                    <IconCapture />
                    <span>Capture</span>
                  </button>
                  <button
                    onClick={stopCamera}
                    className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
                  >
                    Cancel
                  </button>
                </>
              )}
              {capturedImage && !cameraActive && (
                <>
                  <button
                    onClick={scanCapture}
                    disabled={cameraStatus === "loading"}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-900 text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {cameraStatus === "loading" ? (
                      <IconSpinner />
                    ) : (
                      <IconSend />
                    )}
                    <span>Scan This Image</span>
                  </button>
                  <button
                    onClick={retakePhoto}
                    className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
                  >
                    Retake
                  </button>
                </>
              )}
              {cameraStatus && cameraStatus !== "loading" && (
                <StatusBadge
                  text={cameraMsg.slice(0, 60)}
                  variant={cameraStatus}
                />
              )}
            </div>
            {cameraStatus === "loading" && (
              <div className="flex items-center gap-2 text-xs text-blue-400 font-mono">
                <IconSpinner />
                <span>{cameraMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── File Upload ── */}
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <IconUpload />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">
                Image Upload
              </h2>
              <p className="text-xs text-zinc-500">
                Upload a photo or screenshot (JPEG, PNG, WEBP)
              </p>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files[0];
                if (f) {
                  setUploadFile(f);
                  setUploadPreview(URL.createObjectURL(f));
                  setUploadStatus(null);
                  setUploadMsg("");
                }
              }}
              className="relative w-full rounded-xl border-2 border-dashed border-zinc-700 hover:border-purple-500/50 bg-zinc-950 transition-colors cursor-pointer flex flex-col items-center justify-center gap-3 py-8"
            >
              {uploadPreview ? (
                <img
                  src={uploadPreview}
                  alt="Preview"
                  className="max-h-48 max-w-full rounded-lg object-contain"
                />
              ) : (
                <>
                  <div className="text-zinc-600">
                    <IconUpload />
                  </div>
                  <p className="text-xs text-zinc-500 font-mono">
                    Click or drag & drop an image here
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
              />
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {uploadPreview && (
                <>
                  <button
                    onClick={scanUpload}
                    disabled={uploadStatus === "loading"}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    {uploadStatus === "loading" ? (
                      <IconSpinner />
                    ) : (
                      <IconUpload />
                    )}
                    <span>Scan & Save</span>
                  </button>
                  <button
                    onClick={() => {
                      setUploadFile(null);
                      setUploadPreview(null);
                      setUploadStatus(null);
                      setUploadMsg("");
                    }}
                    className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
                  >
                    Clear
                  </button>
                </>
              )}
              {uploadStatus && uploadStatus !== "loading" && (
                <StatusBadge
                  text={uploadMsg.slice(0, 70)}
                  variant={uploadStatus}
                />
              )}
            </div>
            {uploadStatus === "loading" && (
              <div className="flex items-center gap-2 text-xs text-blue-400 font-mono">
                <IconSpinner />
                <span>{uploadMsg}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Local Scanner Tab ─────────────────────────────────────────────────────────
function LocalTab() {
  const steps = [
    {
      cmd: "cd Insightarchive/scanner",
      desc: "Navigate to the scanner folder",
    },
    {
      cmd: "source ../backend/venv/bin/activate",
      desc: "Activate the Python virtual environment",
    },
    { cmd: "python3 main.py", desc: "Start the local webcam scanner" },
  ];
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <IconTerminal />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">
                Local Python Scanner
              </h2>
              <p className="text-xs text-zinc-500">
                Run on your machine for YOLO + live webcam detection
              </p>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <p className="text-sm text-zinc-400">
              The local scanner uses YOLOv8 to detect documents/phone screens in
              your webcam feed, then runs EasyOCR to extract text.
            </p>
            <div className="space-y-3">
              {steps.map((s, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-mono flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-xs text-zinc-500 mb-1">{s.desc}</p>
                    <code className="block bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-emerald-300 font-mono">
                      {s.cmd}
                    </code>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-zinc-950 border border-zinc-800 p-4 space-y-2">
              <p className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
                Controls
              </p>
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-300">
                    T
                  </kbd>
                  <span className="text-xs text-zinc-400">Trigger scan</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs font-mono text-zinc-300">
                    Q
                  </kbd>
                  <span className="text-xs text-zinc-400">Quit</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-zinc-200">
              Mode Comparison
            </h2>
          </div>
          <div className="p-5">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="text-zinc-500 border-b border-zinc-800">
                  <th className="text-left pb-2 font-normal">Mode</th>
                  <th className="text-left pb-2 font-normal">OCR Quality</th>
                  <th className="text-left pb-2 font-normal">Requires</th>
                  <th className="text-left pb-2 font-normal">Best For</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {[
                  [
                    "Local Script",
                    "★★★★★",
                    "Webcam + Python",
                    "Real-time doc scanning",
                  ],
                  [
                    "Browser Camera",
                    "★★★★☆",
                    "Browser + backend",
                    "Mobile / remote use",
                  ],
                  [
                    "File Upload",
                    "★★★★☆",
                    "Any image file",
                    "Screenshots / photos",
                  ],
                ].map(([mode, quality, req, best], i) => (
                  <tr key={i} className="text-zinc-400">
                    <td className="py-2 text-zinc-300">{mode}</td>
                    <td className="py-2 text-yellow-500/80">{quality}</td>
                    <td className="py-2">{req}</td>
                    <td className="py-2">{best}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── App Shell ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: "chat", label: "Ask", Icon: IconChat },
  { id: "scanner", label: "Scanner", Icon: IconCamera },
  { id: "local", label: "Local", Icon: IconTerminal },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("chat");

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <header className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
            <span className="text-emerald-400 font-mono text-xs font-bold">
              IA
            </span>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-zinc-100 leading-none tracking-tight">
              InsightArchive
            </h1>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5 tracking-wide uppercase">
              RAG · Local · Offline
            </p>
          </div>
        </div>
        <nav className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cx(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                activeTab === id
                  ? "bg-zinc-700 text-zinc-100 shadow"
                  : "text-zinc-500 hover:text-zinc-300",
              )}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 overflow-hidden flex flex-col">
        {activeTab === "chat" && <ChatTab />}
        {activeTab === "scanner" && <ScannerTab />}
        {activeTab === "local" && <LocalTab />}
      </main>
    </div>
  );
}

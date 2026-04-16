"""
InsightArchive — AI Scanner
Captures webcam frames, detects documents/phone screens via YOLOv8,
extracts text with EasyOCR, translates to English, and POSTs to the backend.

Usage:
    python main.py

Controls:
    T  — Trigger scan on current frame
    Q  — Quit
"""

import sys
import time

import cv2
import easyocr
import requests
from deep_translator import GoogleTranslator

# ── YOLOv8 import (optional — graceful fallback if ultralytics not installed) ──
try:
    from ultralytics import YOLO

    _YOLO_AVAILABLE = True
except ImportError:
    _YOLO_AVAILABLE = False
    print(
        "[WARN] ultralytics not installed — will use full-frame fallback for every scan."
    )

# ──────────────────────────────────────────────────────────────────────────────
BACKEND_URL = "http://localhost:8000/api/scan"
YOLO_MODEL = "yolov8n.pt"  # nano model; auto-downloaded on first run
PHONE_CLASS = 67  # COCO class 67 = "cell phone"
CONF_THRESH = 0.30  # minimum confidence to accept a detection
TARGET_LANG = "en"  # translate everything to English
WINDOW_TITLE = "InsightArchive Scanner  |  T=Scan  Q=Quit"
# ──────────────────────────────────────────────────────────────────────────────


def load_yolo() -> "YOLO | None":
    if not _YOLO_AVAILABLE:
        return None
    try:
        model = YOLO(YOLO_MODEL)
        print(f"[INFO] YOLOv8 model loaded: {YOLO_MODEL}")
        return model
    except Exception as exc:
        print(f"[WARN] Could not load YOLO model ({exc}). Falling back to full frame.")
        return None


def load_ocr() -> easyocr.Reader:
    print("[INFO] Loading EasyOCR (first run downloads model weights) …")
    reader = easyocr.Reader(["en"], gpu=False, verbose=False)
    print("[INFO] EasyOCR ready.")
    return reader


def crop_roi(frame, model) -> tuple:
    """
    Run YOLO on *frame*; return (cropped_image, bbox_or_None).
    Falls back to the full frame if no phone/document is detected.
    """
    if model is None:
        return frame, None

    results = model(frame, verbose=False)[0]
    best_box = None
    best_conf = 0.0

    for box in results.boxes:
        cls = int(box.cls[0])
        conf = float(box.conf[0])
        if cls == PHONE_CLASS and conf >= CONF_THRESH and conf > best_conf:
            best_conf = conf
            best_box = box.xyxy[0].cpu().numpy().astype(int)

    if best_box is not None:
        x1, y1, x2, y2 = best_box
        # Add a small padding
        pad = 10
        h, w = frame.shape[:2]
        x1, y1 = max(0, x1 - pad), max(0, y1 - pad)
        x2, y2 = min(w, x2 + pad), min(h, y2 + pad)
        print(
            f"[INFO] Phone detected (conf={best_conf:.2f}). Cropping ROI [{x1},{y1}→{x2},{y2}]."
        )
        return frame[y1:y2, x1:x2], best_box

    print("[INFO] No phone detected — using full frame as ROI.")
    return frame, None


def run_ocr(reader: easyocr.Reader, image) -> str:
    """Return concatenated OCR text from *image*."""
    results = reader.readtext(image, detail=0, paragraph=True)
    text = " ".join(results).strip()
    return text


def translate_text(text: str) -> str:
    """Translate *text* to English; return original on failure or if already English."""
    if not text:
        return text
    try:
        translated = GoogleTranslator(source="auto", target=TARGET_LANG).translate(text)
        return translated or text
    except Exception as exc:
        print(f"[WARN] Translation failed ({exc}). Returning original.")
        return text


def post_to_backend(original: str, translated: str) -> bool:
    """POST scan payload to the backend. Returns True on success."""
    payload = {
        "original_text": original,
        "translated_text": translated,
    }
    try:
        resp = requests.post(BACKEND_URL, json=payload, timeout=60)
        resp.raise_for_status()
        print(f"[INFO] Saved to backend (id={resp.json().get('id', '?')}).")
        return True
    except requests.exceptions.ConnectionError:
        print(f"[ERROR] Cannot connect to backend at {BACKEND_URL}. Is it running?")
    except Exception as exc:
        print(f"[ERROR] Backend POST failed: {exc}")
    return False


def draw_overlay(frame, message: str = "", bbox=None):
    """Draw HUD overlay and optional bounding box onto *frame* (in-place)."""
    h, w = frame.shape[:2]

    # Semi-transparent top bar
    overlay = frame.copy()
    cv2.rectangle(overlay, (0, 0), (w, 36), (20, 20, 20), -1)
    cv2.addWeighted(overlay, 0.6, frame, 0.4, 0, frame)

    cv2.putText(
        frame,
        "InsightArchive | T=Scan  Q=Quit",
        (10, 24),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.6,
        (200, 230, 255),
        1,
        cv2.LINE_AA,
    )

    if message:
        # Bottom status bar
        overlay2 = frame.copy()
        cv2.rectangle(overlay2, (0, h - 36), (w, h), (20, 20, 20), -1)
        cv2.addWeighted(overlay2, 0.6, frame, 0.4, 0, frame)
        cv2.putText(
            frame,
            message,
            (10, h - 10),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (100, 255, 160),
            1,
            cv2.LINE_AA,
        )

    if bbox is not None:
        x1, y1, x2, y2 = bbox
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 220, 120), 2)


# ──────────────────────────────────────────────────────────────────────────────


def main():
    model = load_yolo()
    reader = load_ocr()

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[ERROR] Cannot open webcam (index 0). Check that it's connected.")
        sys.exit(1)

    print("[INFO] Webcam open. Press T to scan, Q to quit.")

    status_msg = ""
    status_time = 0.0
    last_bbox = None

    while True:
        ret, frame = cap.read()
        if not ret:
            print("[WARN] Failed to grab frame. Retrying…")
            time.sleep(0.05)
            continue

        # Clear status after 3 seconds
        if status_msg and (time.time() - status_time) > 3.0:
            status_msg = ""
            last_bbox = None

        display = frame.copy()
        draw_overlay(display, status_msg, last_bbox)
        cv2.imshow(WINDOW_TITLE, display)

        key = cv2.waitKey(1) & 0xFF

        if key == ord("q") or key == ord("Q"):
            print("[INFO] Quitting.")
            break

        elif key == ord("t") or key == ord("T"):
            print("[INFO] Scan triggered …")
            status_msg = "⏳ Scanning…"
            status_time = time.time()

            # 1. Detect ROI
            roi, bbox = crop_roi(frame, model)

            # 2. OCR
            original = run_ocr(reader, roi)
            if not original:
                status_msg = "⚠️  No text detected — try again."
                status_time = time.time()
                print("[WARN] OCR returned empty result.")
                continue

            print(f"[OCR]  {original[:120]}{'…' if len(original) > 120 else ''}")

            # 3. Translate
            translated = translate_text(original)
            print(f"[XLAT] {translated[:120]}{'…' if len(translated) > 120 else ''}")

            # 4. Send to backend
            success = post_to_backend(original, translated)

            last_bbox = bbox
            status_msg = (
                "✅ Saved!" if success else "❌ Backend error — check terminal."
            )
            status_time = time.time()

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()

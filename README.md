# InsightArchive

> **Continuous Knowledge Capture & RAG System — 100 % Local, No Cloud Required**

```
┌─────────────────────────────────────────────────────────────────┐
│                     System Architecture                         │
│                                                                 │
│  [Webcam] → scanner/main.py ──POST /api/scan──► backend/api.py  │
│                  ↓ OCR + Translate                   ↓          │
│             EasyOCR / YOLO                    PostgreSQL + Chroma│
│                                                      ↑          │
│  [Browser] → frontend (React/Vite) ──POST /api/ask──┘           │
└─────────────────────────────────────────────────────────────────┘
```

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Project Layout](#2-project-layout)
3. [Database Setup (PostgreSQL)](#3-database-setup-postgresql)
4. [Backend Setup (FastAPI)](#4-backend-setup-fastapi)
5. [Frontend Setup (React / Vite)](#5-frontend-setup-react--vite)
6. [Scanner Setup](#6-scanner-setup)
7. [Execution Order](#7-execution-order-critical)
8. [Verifying Each Component](#8-verifying-each-component)
9. [Troubleshooting](#9-troubleshooting)
10. [Environment Variables Reference](#10-environment-variables-reference)

---

## 1. Prerequisites

Install the following tools on your bare-metal machine **before** you begin.

### 1.1 System packages (Ubuntu / Debian)

```bash
sudo apt update && sudo apt install -y \
    python3.11 python3.11-venv python3-pip \
    postgresql postgresql-contrib \
    nodejs npm \
    libpq-dev \
    libgl1 libglib2.0-0          # OpenCV runtime deps
```

> **macOS (Homebrew)**
> ```bash
> brew install python@3.11 postgresql node
> ```

> **Windows**  
> Install [Python 3.11](https://python.org), [PostgreSQL 16](https://www.postgresql.org/download/windows/), and [Node.js LTS](https://nodejs.org) via their official installers. Use **PowerShell** for all commands below.

### 1.2 Version requirements

| Tool       | Minimum version | Check command          |
|------------|-----------------|------------------------|
| Python     | 3.10            | `python3 --version`    |
| pip        | 23.0            | `pip --version`        |
| Node.js    | 18.0            | `node --version`       |
| npm        | 9.0             | `npm --version`        |
| PostgreSQL | 14              | `psql --version`       |
| Webcam     | any USB/built-in| —                      |

---

## 2. Project Layout

After following this guide your directory tree will look like this:

```
insightarchive/
├── README.md
├── requirements.txt          ← shared Python deps
│
├── scanner/
│   └── main.py               ← AI Scanner script
│
├── backend/
│   ├── api.py                ← FastAPI application
│   ├── venv/                 ← Python virtual environment (created below)
│   └── chroma_db/            ← ChromaDB persistent store (auto-created)
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        └── index.css
```

---

## 3. Database Setup (PostgreSQL)

### 3.1 Start the PostgreSQL service

**Linux (systemd)**
```bash
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql   # should say "active (running)"
```

**macOS (Homebrew)**
```bash
brew services start postgresql@16
```

**Windows**  
Open *Services* (`services.msc`) and start **postgresql-x64-16** (or whichever version you installed).

---

### 3.2 Create the database, user, and grant privileges

Run the commands below **exactly as shown**. The backend uses these credentials by default.

```bash
# Open the postgres superuser shell
sudo -u postgres psql
```

Inside the `psql` prompt, run each line and confirm with Enter:

```sql
-- Create a dedicated user
CREATE USER iauser WITH PASSWORD 'iapassword';

-- Create the database owned by that user
CREATE DATABASE insightarchive OWNER iauser;

-- Grant all privileges (belt-and-suspenders)
GRANT ALL PRIVILEGES ON DATABASE insightarchive TO iauser;

-- Exit psql
\q
```

> **Want different credentials?**  
> Change them here and also set the matching environment variables described in [§10](#10-environment-variables-reference) before starting the backend.

### 3.3 Verify the connection

```bash
psql -h localhost -U iauser -d insightarchive -c "SELECT version();"
# Enter password: iapassword
# Expected: prints the PostgreSQL version string
```

---

## 4. Backend Setup (FastAPI)

All commands are run from the **project root** (`insightarchive/`).

### 4.1 Create a Python virtual environment

```bash
cd insightarchive          # your project root
python3.11 -m venv backend/venv
```

### 4.2 Activate the virtual environment

**Linux / macOS**
```bash
source backend/venv/bin/activate
```

**Windows (PowerShell)**
```powershell
backend\venv\Scripts\Activate.ps1
```

Your prompt should now start with `(venv)`.

### 4.3 Upgrade pip and install dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

> ⏱ **First install takes 3–10 minutes** — PyTorch (required by EasyOCR and YOLO) is large (~800 MB).  
> Subsequent installs from cache are fast.

### 4.4 Start the backend server

```bash
uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload
```

Expected output:
```
[DB] PostgreSQL tables verified / created.
[ChromaDB] Persistent store at './chroma_db'. Collection 'scans_collection' has 0 docs.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

> The `--reload` flag auto-restarts the server when you edit `api.py`. Remove it in production.

---

## 5. Frontend Setup (React / Vite)

Open a **new terminal** (keep the backend running).

### 5.1 Install Node dependencies

```bash
cd insightarchive/frontend
npm install
```

### 5.2 Start the Vite development server

```bash
npm run dev
```

Expected output:
```
  VITE v5.x.x  ready in 300 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open **http://localhost:5173** in your browser. You should see the InsightArchive chat interface.

---

## 6. Scanner Setup

Open a **third terminal** (keep backend + frontend running).

### 6.1 Activate the same virtual environment

**Linux / macOS**
```bash
source backend/venv/bin/activate
```

**Windows**
```powershell
backend\venv\Scripts\Activate.ps1
```

### 6.2 (First run only) Download YOLOv8 model weights

The model downloads automatically on first run. If you want to pre-download:

```bash
python3 -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"
# Downloads ~6 MB to ~/.config/Ultralytics/
```

### 6.3 Run the scanner

```bash
python scanner/main.py
```

A webcam window will open. Controls:

| Key | Action                                    |
|-----|-------------------------------------------|
| `T` | Trigger scan: detect → OCR → translate → POST to backend |
| `Q` | Quit                                      |

---

## 7. Execution Order *(CRITICAL)*

Always start services in this **exact order**:

```
Step 1: PostgreSQL (must be running first — backend connects on startup)
   ↓
Step 2: Backend  →  uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload
   ↓
Step 3: Frontend →  cd frontend && npm run dev
   ↓
Step 4: Scanner  →  python scanner/main.py   (only when you want to scan)
```

### Why this order matters

- **Backend needs Postgres** already accepting connections on port 5432 when it starts; otherwise SQLAlchemy raises `OperationalError` immediately.
- **Frontend** needs the backend's CORS headers to be registered; starting it after ensures the API is ready when you open the browser.
- **Scanner** must be last because it POSTs to the backend; if the backend isn't up yet, the scan is lost.

---

## 8. Verifying Each Component

### 8.1 Backend health check

```bash
curl http://localhost:8000/health
```

Expected response:
```json
{
  "status": "ok",
  "postgres": "connected",
  "chroma_docs": 0
}
```

### 8.2 Manual scan (no webcam needed)

```bash
curl -X POST http://localhost:8000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"original_text": "Hola mundo", "translated_text": "Hello world"}'
```

Expected:
```json
{"id": 1, "original_text": "Hola mundo", "translated_text": "Hello world", "message": "Scan saved successfully."}
```

### 8.3 Manual question

```bash
curl -X POST http://localhost:8000/api/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What did I scan?"}'
```

Expected: JSON containing `retrieved_docs` with your "Hello world" scan.

### 8.4 Interactive API docs

Visit **http://localhost:8000/docs** for the auto-generated Swagger UI.

---

## 9. Troubleshooting

### `OperationalError: could not connect to server` (Postgres)

```bash
# Check if postgres is running
sudo systemctl status postgresql

# Check which port it's on
sudo -u postgres psql -c "SHOW port;"

# Make sure pg_hba.conf allows password auth on localhost
# Usually at /etc/postgresql/16/main/pg_hba.conf
# Should have: host  all  all  127.0.0.1/32  md5
```

### `ModuleNotFoundError: No module named 'cv2'`

The virtual environment is not active. Run:
```bash
source backend/venv/bin/activate   # Linux/macOS
backend\venv\Scripts\Activate.ps1  # Windows
```

### `Camera index out of range` / blank webcam window

```bash
# List available cameras on Linux
ls /dev/video*

# Try a different index in scanner/main.py:
# cap = cv2.VideoCapture(1)   # or 2, 3, ...
```

### EasyOCR returns empty text

- Hold the document **still** and ensure good lighting.
- The script uses `paragraph=True` which merges nearby text blocks; try `paragraph=False` for finer results.
- If text is in a non-Latin script, add it to the reader: `easyocr.Reader(["en", "ch_sim"])`.

### CORS error in browser console

Make sure the backend is running on port 8000 *before* the browser makes its first request. Hard-refresh (`Ctrl+Shift+R`) to clear any cached preflight failures.

### `chromadb.errors.UniqueConstraintError`

The ChromaDB store is in a corrupted state. Delete it and restart the backend:
```bash
rm -rf backend/chroma_db
```

### Slow first scan (EasyOCR + YOLO downloading models)

Both EasyOCR and YOLOv8 download model weights on first use (~500 MB combined). This is a one-time cost; subsequent runs load from disk cache.

---

## 10. Environment Variables Reference

The backend reads these from environment or from a `.env` file in the project root (requires `python-dotenv`).

| Variable      | Default         | Description                          |
|---------------|-----------------|--------------------------------------|
| `DB_HOST`     | `localhost`     | PostgreSQL host                      |
| `DB_PORT`     | `5432`          | PostgreSQL port                      |
| `DB_NAME`     | `insightarchive`| Database name                        |
| `DB_USER`     | `iauser`        | Database user                        |
| `DB_PASS`     | `iapassword`    | Database password                    |
| `CHROMA_PATH` | `./chroma_db`   | Path for ChromaDB persistent storage |

**Example `.env` file** (place next to `requirements.txt`):
```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=insightarchive
DB_USER=iauser
DB_PASS=s3cur3p4ss!
CHROMA_PATH=./backend/chroma_db
```

Then load it before starting uvicorn:
```bash
export $(cat .env | xargs)
uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload
```

---

## Quick-Start Cheat Sheet

```bash
# ── Terminal 1: PostgreSQL (already running as a service) ──────────────────
sudo systemctl start postgresql

# ── Terminal 2: Backend ────────────────────────────────────────────────────
cd insightarchive
source backend/venv/bin/activate
uvicorn backend.api:app --host 0.0.0.0 --port 8000 --reload

# ── Terminal 3: Frontend ───────────────────────────────────────────────────
cd insightarchive/frontend
npm run dev
# → open http://localhost:5173

# ── Terminal 4: Scanner ────────────────────────────────────────────────────
cd insightarchive
source backend/venv/bin/activate
python scanner/main.py
# → press T to scan, Q to quit
```

---

## Next Steps (Production Hardening)

- **Real LLM**: Replace the mock answer in `POST /api/ask` with a call to [Ollama](https://ollama.com) running Llama 3 locally — `ollama run llama3`.
- **Sentence embeddings**: Swap ChromaDB's default embeddings for `sentence-transformers/all-MiniLM-L6-v2` for higher-quality retrieval.
- **Auth**: Add JWT middleware to FastAPI to protect the API.
- **HTTPS**: Put Nginx in front of both servers for TLS termination.
- **Multi-language OCR**: Add more language codes to `easyocr.Reader([...])`.

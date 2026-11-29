# EmoBot — Interactive CPU Scheduling Simulator

EmoBot is a React-based interface backed by a Python Flask scheduling engine. It implements FCFS, non-preemptive SJF, preemptive SRTF, and configurable Priority Scheduling.

## Requirements
- Python 3.9+
- Node.js 18+
- npm

## Run on macOS

### 1. Start the Python backend
Open Terminal in the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The API runs at `http://127.0.0.1:5000`.

### Optional: turn on Gemini answers in the chat
1. Get a free API key at https://aistudio.google.com/apikey.
2. Copy `backend/.env.example` to `backend/.env` and paste the key after `GEMINI_API_KEY=`.
3. Optional: add `GEMINI_MODEL=<model>` to pick a model. The default is `gemini-3.8-flash`.
4. Restart `python app.py`. `http://127.0.0.1:5000/api/health` now shows `"gemini": true` and the model name.

`backend/.env` is git-ignored; never commit the key. Without a key, or if Gemini fails, the chat falls back to its rule-based answers.

### 2. Start the React frontend
Open a second Terminal window/tab in the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Run in VS Code
1. Clone the repository and open the `EmoBot` folder in VS Code.
2. Open Terminal → New Terminal.
3. In the first terminal, start the backend using the commands above.
4. Open a second terminal and start the frontend.
5. Open the Vite URL in your browser.

## Run backend tests
From the project root:

```bash
cd backend
python3 -m unittest -v
```

## Algorithms and conventions
- FCFS: non-preemptive, ties follow input order.
- SJF: non-preemptive, shortest available burst first.
- SRTF: preemptive, shortest remaining time first.
- Priority: user-selectable preemptive or non-preemptive. The UI also lets the user choose whether lower or higher numeric values represent higher priority.
- Equal scheduling keys are resolved by earlier arrival, then original input order.
- Arrival times may be zero or greater; burst times must be positive whole numbers.
- Idle CPU intervals are included in the Gantt chart.

## Metrics
- CT = completion time
- TAT = CT − AT
- WT = TAT − BT
- RT = first CPU start − AT

## Project structure

```text
EmoBot/
├── backend/
│   ├── app.py              Flask API: /api/health, /api/simulate, /api/ask
│   ├── scheduler.py        FCFS, SJF, SRTF, Priority and all metrics
│   ├── assistant.py        Gemini helper (explains results, never computes them)
│   ├── test_scheduler.py   algorithm tests
│   ├── test_api.py         API tests
│   ├── requirements.txt
│   └── .env.example        copy to .env and add your key
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── public/bot/         EmoBot mascot images
│   └── src/
│       ├── App.jsx, main.jsx
│       ├── Landing.jsx     landing page
│       ├── Simulator.jsx   simulator, Gantt chart, metrics, assistant
│       ├── Controls.jsx    form controls
│       ├── data.js, prefs.js
│       └── styles.css
├── docs/
│   ├── USER_GUIDE.md
│   └── TEST_CASES.md
├── PRODUCT.md
└── README.md
```

## Notes for the group
- The scheduling algorithms and metric calculations are implemented in Python.
- React, HTML, CSS, and JavaScript are used for the user interface.
- The assistant panel can use Google Gemini (an external generative AI service) to explain results when `GEMINI_API_KEY` is set; otherwise it gives rule-based explanations. Gemini never computes schedules or metrics: those always come from `scheduler.py`, and Gemini receives them as context. Disclose this AI use according to the course policy.
- Before final submission, verify the instructor's expectations for priority scheduling and cite/disclose tools and references according to the course policy.

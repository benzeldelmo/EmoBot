# EmoBot Test Evidence Template

Run the backend unit tests with `cd backend && python3 -m unittest -v`.

| Test | Input / condition | Expected behavior | Actual result |
|---|---|---|---|
| FCFS | P1(AT=0,BT=5), P2(AT=1,BT=3), P3(AT=2,BT=1) | P1 → P2 → P3; CT values 5, 8, 9 | Fill after running |
| SJF | Same processes | P1 → P3 → P2 | Fill after running |
| SRTF | Same processes | P1(0–1), P2(1–2), P3(2–3), P2(3–5), P1(5–9) | Fill after running |
| Idle CPU | P1(AT=3,BT=2) | IDLE(0–3), then P1(3–5) | Fill after running |
| Validation | Duplicate process ID or BT=0 | Clear validation error; no simulation | Fill after running |

Record screenshots of the app, test output, and any corrections made. Do not mark expected results as actual results until the tests have been run.

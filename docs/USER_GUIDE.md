# User Guide

1. Start the Python backend and React frontend as described in the root README.
2. Choose FCFS, SJF, SRTF, or Priority Scheduling.
3. Add or edit processes. Each process needs a unique ID, non-negative arrival time, and positive burst time.
4. Priority values appear only after selecting Priority Scheduling. Choose preemptive/non-preemptive behavior and the priority-number convention.
5. Select **Run simulation**.
6. Review average turnaround, waiting, and response times; inspect the Gantt chart and per-process metrics.
7. Ask EmoBot about the selected algorithm, Gantt chart, or metric definitions.

The interface assistant uses predefined explanations. It does not make scheduling decisions; the Python engine does.

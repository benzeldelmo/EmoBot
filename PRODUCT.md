# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Students in the PT101 CPU scheduling course, often using the simulator for the first time. They need to understand how FCFS, SJF, SRTF and Priority scheduling behave on a set of processes.

## Product Purpose
EmoBot is an interactive CPU scheduling simulator. A user picks an algorithm, enters processes (ID, arrival time, burst time, and priority where relevant), runs the simulation, and reads a Gantt timeline plus per-process metrics. An in-app guide explains each step and each metric.

Success for one visit: the user understands why the timeline and metrics look the way they do for one algorithm.

## Positioning
Scheduling rules and metric formulas are computed by a Python engine, not by the interface. The guide answers from fixed rules about this simulator, not from a generative AI service. (Open: whether this positioning line should appear in the UI copy.)

## Constraints
- Nothing is fixed. Copy, labels, layout and metric wording may change.
- Scheduling behaviour must remain correct: FCFS non-preemptive, SJF non-preemptive, SRTF preemptive, Priority preemptive or non-preemptive with selectable number direction. Ties resolve by earlier arrival, then input order.
- Backend API contract (`/api/simulate`, `/api/health`) stays unchanged unless the backend changes too.

## Open decisions
- Course label "PT101 Project" in the header and footer: keep or drop. Currently unconfirmed.
- Whether the assistant guide should keep its current keyword-based answers or grow.

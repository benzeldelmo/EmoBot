"""EmoBot scheduling engine: FCFS, SJF, SRTF and Priority (preemptive or non-preemptive).

Follows PT 101 Chapter 2:
  CT  = time the process finishes
  TAT = CT - AT          (turnaround time)
  WT  = TAT - BT         (waiting time)
  RT  = first start - AT (response time)
Ties always go to the earlier arrival, then to the process listed first (FCFS order).
"""

ALGORITHMS = {"FCFS", "SJF", "SRTF", "PRIORITY"}
PRIORITY_MODES = {"preemptive", "non-preemptive"}
# Limits keep every run small: at most 20 x 100 time units, so even SRTF's unit-by-unit loop stays fast.
MAX_PROCESSES = 20
MAX_TIME = 100
MAX_PRIORITY = 99
MAX_PID = 10


# ---------- 1. Input checks ----------

def _whole(value):
    """Return value as an int only if it is a whole number (int or digit string); else None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, str) and value.strip().lstrip("-").isdigit() and len(value.strip()) <= 6:
        return int(value.strip())
    return None


def validate(processes, algorithm):
    """Check the user's process table and return clean rows: pid, arrivalTime, burstTime (+ priority)."""
    if algorithm not in ALGORITHMS:
        raise ValueError("Please select a supported scheduling algorithm.")
    if not isinstance(processes, list) or not processes:
        raise ValueError("Add at least one process before running the simulation.")
    if len(processes) > MAX_PROCESSES:
        raise ValueError(f"Use at most {MAX_PROCESSES} processes.")
    seen, cleaned = set(), []
    for index, item in enumerate(processes):
        if not isinstance(item, dict):
            raise ValueError(f"Process {index + 1}: invalid process data.")
        pid = str(item.get("pid", "")).strip()
        if not pid:
            raise ValueError(f"Process {index + 1}: Process ID is required.")
        if len(pid) > MAX_PID:
            raise ValueError(f"Process {index + 1}: Process ID must be at most {MAX_PID} characters.")
        if pid in seen:
            raise ValueError(f"Process ID '{pid}' is duplicated.")
        seen.add(pid)
        at, bt = _whole(item.get("arrivalTime")), _whole(item.get("burstTime"))
        if at is None or bt is None:
            raise ValueError(f"Process {pid}: arrival and burst times must be whole numbers.")
        if not 0 <= at <= MAX_TIME:
            raise ValueError(f"Process {pid}: arrival time must be from 0 to {MAX_TIME}.")
        if not 1 <= bt <= MAX_TIME:
            raise ValueError(f"Process {pid}: burst time must be from 1 to {MAX_TIME}.")
        row = {"pid": pid, "arrivalTime": at, "burstTime": bt}
        if algorithm == "PRIORITY":
            pr = _whole(item.get("priority"))
            if pr is None or not 0 <= pr <= MAX_PRIORITY:
                raise ValueError(f"Process {pid}: priority must be a whole number from 0 to {MAX_PRIORITY}.")
            row["priority"] = pr
        cleaned.append(row)
    return cleaned


# ---------- 2. Choosing the next process ----------

def _pick(ready, algorithm, remaining, order, lower_number_higher):
    """Return the ready process the algorithm runs next. The smallest key wins."""
    def key(p):
        if algorithm == "FCFS":
            rule = p["arrivalTime"]                    # first to arrive
        elif algorithm == "SJF":
            rule = p["burstTime"]                      # shortest whole burst
        elif algorithm == "SRTF":
            rule = remaining[p["pid"]]                 # shortest time left
        else:  # PRIORITY: by default a lower number means a higher priority
            rule = p["priority"] if lower_number_higher else -p["priority"]
        return (rule, p["arrivalTime"], order[p["pid"]])  # ties: earlier arrival, then listed first
    return min(ready, key=key)


# ---------- 3. Building the Gantt chart ----------

def _schedule(processes, algorithm, preemptive, lower_number_higher):
    """Run the processes and return Gantt segments: [{"pid", "start", "end"}, ...].

    Non-preemptive (FCFS, SJF, Priority): the chosen process runs to completion.
    Preemptive (SRTF, preemptive Priority): run 1 time unit, then choose again,
    so a better process that just arrived takes over (a context switch).
    """
    remaining = {p["pid"]: p["burstTime"] for p in processes}
    order = {p["pid"]: i for i, p in enumerate(processes)}
    time, segments = 0, []
    while any(remaining.values()):
        ready = [p for p in processes if p["arrivalTime"] <= time and remaining[p["pid"]] > 0]
        if not ready:  # CPU idle until the next arrival
            next_arrival = min(p["arrivalTime"] for p in processes if remaining[p["pid"]] > 0)
            segments.append({"pid": "IDLE", "start": time, "end": next_arrival})
            time = next_arrival
            continue
        chosen = _pick(ready, algorithm, remaining, order, lower_number_higher)
        run = 1 if preemptive else remaining[chosen["pid"]]
        segments.append({"pid": chosen["pid"], "start": time, "end": time + run})
        remaining[chosen["pid"]] -= run
        time += run
    return _merge(segments)


def _merge(segments):
    """Join back-to-back slices of the same process: P1 0-1, P1 1-2 becomes P1 0-2."""
    out = []
    for seg in segments:
        if out and out[-1]["pid"] == seg["pid"] and out[-1]["end"] == seg["start"]:
            out[-1]["end"] = seg["end"]
        else:
            out.append(dict(seg))
    return out


# ---------- 4. The four formulas ----------

def _metrics(processes, segments):
    """Apply CT, TAT, WT and RT to every process, plus the averages (2 decimals)."""
    first_start, completion = {}, {}
    for seg in segments:
        if seg["pid"] != "IDLE":
            first_start.setdefault(seg["pid"], seg["start"])  # first time it got the CPU
            completion[seg["pid"]] = seg["end"]              # last segment = when it finished
    rows = []
    for p in processes:
        ct = completion[p["pid"]]
        tat = ct - p["arrivalTime"]
        rows.append({
            **p,
            "completionTime": ct,
            "turnaroundTime": tat,
            "waitingTime": tat - p["burstTime"],
            "responseTime": first_start[p["pid"]] - p["arrivalTime"],
        })
    averages = {k: round(sum(r[k] for r in rows) / len(rows), 2)
                for k in ("turnaroundTime", "waitingTime", "responseTime")}
    return rows, averages


# ---------- 5. Entry point used by the API ----------

def run_schedule(algorithm, processes, priority_mode="non-preemptive", lower_number_higher=True):
    """Validate the input, build the Gantt chart and compute every metric for one algorithm."""
    algorithm = str(algorithm).upper()
    rows = validate(processes, algorithm)
    if priority_mode not in PRIORITY_MODES:
        raise ValueError("Priority mode must be preemptive or non-preemptive.")
    if not isinstance(lower_number_higher, bool):
        raise ValueError("Priority direction must be true or false.")
    preemptive = algorithm == "SRTF" or (algorithm == "PRIORITY" and priority_mode == "preemptive")
    segments = _schedule(rows, algorithm, preemptive, lower_number_higher)
    results, averages = _metrics(rows, segments)
    return {
        "algorithm": algorithm,
        "priorityMode": priority_mode if algorithm == "PRIORITY" else None,
        "segments": segments,
        "processes": results,
        "averages": averages,
        "makespan": max(s["end"] for s in segments),
    }

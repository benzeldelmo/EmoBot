from copy import deepcopy

ALGORITHMS = {"FCFS", "SJF", "SRTF", "PRIORITY"}
PRIORITY_MODES = {"preemptive", "non-preemptive"}
# Limits keep every run small: at most 20 x 100 time units, so even SRTF's unit-by-unit loop stays fast.
MAX_PROCESSES = 20
MAX_TIME = 100
MAX_PRIORITY = 99
MAX_PID = 10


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
    if algorithm not in ALGORITHMS:
        raise ValueError("Please select a supported scheduling algorithm.")
    if not isinstance(processes, list) or not processes:
        raise ValueError("Add at least one process before running the simulation.")
    if len(processes) > MAX_PROCESSES:
        raise ValueError(f"Use at most {MAX_PROCESSES} processes.")
    seen = set()
    cleaned = []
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

def _metrics(processes, segments):
    first_start, completion = {}, {}
    for seg in segments:
        if seg["pid"] == "IDLE":
            continue
        first_start.setdefault(seg["pid"], seg["start"])
        completion[seg["pid"]] = seg["end"]
    rows = []
    for p in processes:
        pid = p["pid"]
        ct = completion[pid]
        tat = ct - p["arrivalTime"]
        wt = tat - p["burstTime"]
        rt = first_start[pid] - p["arrivalTime"]
        rows.append({
            **p, "completionTime": ct, "turnaroundTime": tat,
            "waitingTime": wt, "responseTime": rt
        })
    n = len(rows)
    averages = {
        "turnaroundTime": round(sum(x["turnaroundTime"] for x in rows) / n, 2),
        "waitingTime": round(sum(x["waitingTime"] for x in rows) / n, 2),
        "responseTime": round(sum(x["responseTime"] for x in rows) / n, 2),
    }
    return rows, averages

def _compress(segments):
    out = []
    for seg in segments:
        if seg["end"] <= seg["start"]:
            continue
        if out and out[-1]["pid"] == seg["pid"] and out[-1]["end"] == seg["start"]:
            out[-1]["end"] = seg["end"]
        else:
            out.append(dict(seg))
    return out

def _nonpreemptive(processes, algorithm, priority_mode="non-preemptive", lower_number_higher=True):
    remaining = {p["pid"]: p["burstTime"] for p in processes}
    by_id = {p["pid"]: p for p in processes}
    time, done, segments = 0, set(), []
    while len(done) < len(processes):
        ready = [p for p in processes if p["pid"] not in done and p["arrivalTime"] <= time]
        if not ready:
            next_time = min(p["arrivalTime"] for p in processes if p["pid"] not in done)
            segments.append({"pid": "IDLE", "start": time, "end": next_time})
            time = next_time
            continue
        if algorithm == "FCFS":
            chosen = min(ready, key=lambda p: (p["arrivalTime"], processes.index(p)))
        elif algorithm == "SJF":
            chosen = min(ready, key=lambda p: (p["burstTime"], p["arrivalTime"], processes.index(p)))
        else:
            def prio_key(p):
                value = p["priority"] if lower_number_higher else -p["priority"]
                return (value, p["arrivalTime"], processes.index(p))
            chosen = min(ready, key=prio_key)
        start = time
        time += chosen["burstTime"]
        segments.append({"pid": chosen["pid"], "start": start, "end": time})
        done.add(chosen["pid"])
    return _compress(segments)

def _preemptive(processes, algorithm, lower_number_higher=True):
    remaining = {p["pid"]: p["burstTime"] for p in processes}
    by_id = {p["pid"]: p for p in processes}
    time, segments = 0, []
    completed = set()
    while len(completed) < len(processes):
        ready = [p for p in processes if p["arrivalTime"] <= time and remaining[p["pid"]] > 0]
        if not ready:
            next_time = min(p["arrivalTime"] for p in processes if remaining[p["pid"]] > 0)
            segments.append({"pid": "IDLE", "start": time, "end": next_time})
            time = next_time
            continue
        if algorithm == "SRTF":
            chosen = min(ready, key=lambda p: (remaining[p["pid"]], p["arrivalTime"], processes.index(p)))
        else:
            def prio_key(p):
                value = p["priority"] if lower_number_higher else -p["priority"]
                return (value, p["arrivalTime"], processes.index(p))
            chosen = min(ready, key=prio_key)
        pid = chosen["pid"]
        segments.append({"pid": pid, "start": time, "end": time + 1})
        remaining[pid] -= 1
        time += 1
        if remaining[pid] == 0:
            completed.add(pid)
    return _compress(segments)

def run_schedule(algorithm, processes, priority_mode="non-preemptive", lower_number_higher=True):
    algorithm = str(algorithm).upper()
    rows = validate(processes, algorithm)
    if priority_mode not in PRIORITY_MODES:
        raise ValueError("Priority mode must be preemptive or non-preemptive.")
    if not isinstance(lower_number_higher, bool):
        raise ValueError("Priority direction must be true or false.")
    if algorithm == "SRTF" or (algorithm == "PRIORITY" and priority_mode == "preemptive"):
        segments = _preemptive(rows, algorithm, lower_number_higher)
    else:
        segments = _nonpreemptive(rows, algorithm, priority_mode, lower_number_higher)
    results, averages = _metrics(rows, segments)
    return {
        "algorithm": algorithm,
        "priorityMode": priority_mode if algorithm == "PRIORITY" else None,
        "segments": segments,
        "processes": results,
        "averages": averages,
        "makespan": max(s["end"] for s in segments),
    }

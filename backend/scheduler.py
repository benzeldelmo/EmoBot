from copy import deepcopy

ALGORITHMS = {"FCFS", "SJF", "SRTF", "PRIORITY"}

def validate(processes, algorithm):
    if algorithm not in ALGORITHMS:
        raise ValueError("Please select a supported scheduling algorithm.")
    if not isinstance(processes, list) or not processes:
        raise ValueError("Add at least one process before running the simulation.")
    seen = set()
    cleaned = []
    for index, item in enumerate(processes):
        pid = str(item.get("pid", "")).strip()
        if not pid:
            raise ValueError(f"Process {index + 1}: Process ID is required.")
        if pid in seen:
            raise ValueError(f"Process ID '{pid}' is duplicated.")
        seen.add(pid)
        try:
            at, bt = int(item.get("arrivalTime")), int(item.get("burstTime"))
        except (TypeError, ValueError):
            raise ValueError(f"Process {pid}: arrival and burst times must be whole numbers.")
        if at < 0 or bt <= 0:
            raise ValueError(f"Process {pid}: arrival time must be 0 or greater and burst time must be greater than 0.")
        row = {"pid": pid, "arrivalTime": at, "burstTime": bt}
        if algorithm == "PRIORITY":
            try:
                row["priority"] = int(item.get("priority"))
            except (TypeError, ValueError):
                raise ValueError(f"Process {pid}: enter a whole-number priority.")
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

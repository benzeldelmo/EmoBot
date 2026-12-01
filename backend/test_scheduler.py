import unittest
from scheduler import run_schedule

class SchedulerTests(unittest.TestCase):
    def setUp(self):
        self.processes = [
            {"pid": "P1", "arrivalTime": 0, "burstTime": 5, "priority": 2},
            {"pid": "P2", "arrivalTime": 1, "burstTime": 3, "priority": 1},
            {"pid": "P3", "arrivalTime": 2, "burstTime": 1, "priority": 3},
        ]

    def test_fcfs(self):
        result = run_schedule("FCFS", self.processes)
        self.assertEqual([(s["pid"], s["start"], s["end"]) for s in result["segments"]],
                         [("P1", 0, 5), ("P2", 5, 8), ("P3", 8, 9)])
        self.assertEqual([p["completionTime"] for p in result["processes"]], [5, 8, 9])

    def test_sjf(self):
        result = run_schedule("SJF", self.processes)
        self.assertEqual([s["pid"] for s in result["segments"]], ["P1", "P3", "P2"])

    def test_srtf(self):
        result = run_schedule("SRTF", self.processes)
        self.assertEqual([(s["pid"], s["start"], s["end"]) for s in result["segments"]], [("P1", 0, 1), ("P2", 1, 2), ("P3", 2, 3), ("P2", 3, 5), ("P1", 5, 9)])

    def test_priority_only_uses_priority_for_selected_algorithm(self):
        result = run_schedule("PRIORITY", self.processes)
        self.assertEqual([s["pid"] for s in result["segments"]], ["P1", "P2", "P3"])

    def test_idle_time(self):
        result = run_schedule("FCFS", [
            {"pid": "P1", "arrivalTime": 3, "burstTime": 2}
        ])
        self.assertEqual(result["segments"][0], {"pid": "IDLE", "start": 0, "end": 3})


def P(pid, at, bt, pr=0):
    return {"pid": pid, "arrivalTime": at, "burstTime": bt, "priority": pr}


def gantt(result):
    return [(s["pid"], s["start"], s["end"]) for s in result["segments"]]


class ChapterTwoExamples(unittest.TestCase):
    """The worked examples from PT 101 Chapter 2 (CPU Scheduling), page numbers in the names."""

    def test_fcfs_p19_p20(self):
        r = run_schedule("FCFS", [P("P1", 0, 5), P("P2", 1, 3), P("P3", 2, 2)])
        self.assertEqual(gantt(r), [("P1", 0, 5), ("P2", 5, 8), ("P3", 8, 10)])
        self.assertEqual(r["averages"], {"turnaroundTime": 6.67, "waitingTime": 3.33, "responseTime": 3.33})

    def test_sjf_p22(self):
        r = run_schedule("SJF", [P("P1", 0, 7), P("P2", 0, 3), P("P3", 0, 2), P("P4", 0, 5)])
        self.assertEqual(gantt(r), [("P3", 0, 2), ("P2", 2, 5), ("P4", 5, 10), ("P1", 10, 17)])

    def test_srtf_p24(self):
        r = run_schedule("SRTF", [P("P1", 0, 8), P("P2", 1, 4), P("P3", 2, 2)])
        self.assertEqual(gantt(r), [("P1", 0, 1), ("P2", 1, 2), ("P3", 2, 4), ("P2", 4, 7), ("P1", 7, 14)])

    def test_nonpreemptive_priority_p26(self):
        r = run_schedule("PRIORITY", [P("P1", 0, 5, 3), P("P2", 0, 2, 1), P("P3", 0, 4, 2)])
        self.assertEqual(gantt(r), [("P2", 0, 2), ("P3", 2, 6), ("P1", 6, 11)])

    def test_preemptive_priority_p27(self):
        procs = [P("P1", 0, 8, 3), P("P2", 2, 3, 1), P("P3", 3, 2, 2)]
        r = run_schedule("PRIORITY", procs, priority_mode="preemptive")
        self.assertEqual(gantt(r), [("P1", 0, 2), ("P2", 2, 5), ("P3", 5, 7), ("P1", 7, 13)])
        # Same data without preemption: P1 keeps the CPU until it finishes.
        r = run_schedule("PRIORITY", procs)
        self.assertEqual(gantt(r), [("P1", 0, 8), ("P2", 8, 11), ("P3", 11, 13)])


if __name__ == "__main__":
    unittest.main()

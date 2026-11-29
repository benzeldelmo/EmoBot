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

if __name__ == "__main__":
    unittest.main()

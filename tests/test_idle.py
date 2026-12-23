"""아무도 없을 때 백그라운드 작업 쉬기: 사람이 있으면 짧은 간격, 없으면 긴 간격, 들어오면 바로 깨기."""
import os
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
os.environ.setdefault("DATA_DIR", tempfile.mkdtemp(prefix="boa3d_idle_"))

from boa3d import lib3d_activity as act, lib3d_discord as dc, lib3d_presence as pr  # noqa: E402


class Stop(BaseException):
    pass


class IdleTest(unittest.TestCase):
    def setUp(self):
        pr._STATE.clear()

    tearDown = setUp

    def timed(self, busy, idle):
        t = time.monotonic()
        pr.rest(busy, idle)
        return time.monotonic() - t

    def test_busy_and_idle(self):
        self.assertGreaterEqual(self.timed(0.05, 0.4), 0.39)      # 아무도 없음: 길게
        pr.update("a#1", {"floor": "general"}, "누리")
        self.assertLess(self.timed(0.05, 5), 2)                   # 사람 있음: 짧게
        pr._STATE["a#1"]["t"] -= pr.STALE_SEC + 1                 # 소식이 끊긴 사람은 없는 것
        self.assertGreaterEqual(self.timed(0.05, 0.4), 0.39)
        self.assertGreaterEqual(self.timed(0.4, 0.05), 0.39)      # 오류로 늘어난 간격이 더 길면 그쪽

    def test_wakes_all_on_arrival(self):
        took = []
        ts = [threading.Thread(target=lambda: took.append(self.timed(0.05, 20)), daemon=True) for _ in range(2)]
        for t in ts:
            t.start()
        time.sleep(0.3)
        self.assertEqual(took, [])
        pr.update("a#1", {"floor": "general"}, "누리")
        for t in ts:
            t.join(5)
        self.assertEqual(len(took), 2)
        self.assertLess(max(took), 5)

    def test_loops_use_rest(self):
        with mock.patch.object(pr, "rest", side_effect=Stop) as rest, mock.patch.object(act.time, "sleep"), \
                mock.patch.object(act, "poll_once"), mock.patch.dict(os.environ, {"LIB3D_DISCORD_POLL_SEC": "3"}):
            with self.assertRaises(Stop):
                act._loop()
            rest.assert_called_with(act.POLL_SEC, act.IDLE_SEC)
            with self.assertRaises(Stop):
                dc._recv_loop()
            rest.assert_called_with(3.0, dc.IDLE_SEC)


if __name__ == "__main__":
    unittest.main()

import unittest
from datetime import datetime, timedelta, time

from scripts.newsletter_schedule_wait import BRUSSELS, wait_seconds, wait_until_start


class ScheduleWaitTests(unittest.TestCase):
    def test_preparation_waits_until_8_in_winter_and_summer(self):
        for day in ((2026, 12, 7), (2027, 7, 7)):
            current = [datetime(*day, 7, 30, tzinfo=BRUSSELS)]
            def sleep(seconds):
                current[0] += timedelta(seconds=seconds)
            wait_until_start(lambda: current[0], sleep, target_time=time(8))
            self.assertEqual(current[0].time(), time(8))

    def test_manual_send_waits_until_9_and_can_run_later(self):
        current = [datetime(2026, 12, 7, 8, 59, tzinfo=BRUSSELS)]
        def sleep(seconds):
            current[0] += timedelta(seconds=seconds)
        wait_until_start(lambda: current[0], sleep, end_time=None)
        self.assertEqual(current[0].time(), time(9))
        wait_until_start(lambda: datetime(2026, 12, 7, 17, tzinfo=BRUSSELS), sleep, end_time=None)

    def test_waits_until_brussels_time_in_winter_and_summer(self):
        for day in ((2026, 12, 4), (2027, 7, 4)):
            early = datetime(*day, 8, 39, tzinfo=BRUSSELS)
            self.assertEqual(wait_seconds(early), 21 * 60)
            self.assertEqual(wait_seconds(early + timedelta(minutes=21)), 0)
            self.assertEqual(wait_seconds(early + timedelta(hours=2)), 0)

    def test_waits_without_sending_or_requiring_real_time(self):
        current = [datetime(2026, 12, 4, 8, 59, tzinfo=BRUSSELS)]
        def sleep(seconds):
            current[0] += timedelta(seconds=seconds)
        wait_until_start(lambda: current[0], sleep)
        self.assertEqual(current[0].hour, 9)
        self.assertEqual(current[0].minute, 0)

    def test_late_run_is_not_sent(self):
        with self.assertRaises(RuntimeError):
            wait_until_start(lambda: datetime(2026, 12, 4, 10, 0, tzinfo=BRUSSELS), lambda _: None)

    def test_rejects_an_excessively_early_start(self):
        with self.assertRaises(RuntimeError):
            wait_until_start(lambda: datetime(2026, 12, 4, 1, tzinfo=BRUSSELS), lambda _: None)

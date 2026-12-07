"""Wait for the intended Brussels send window when a schedule starts early."""
from datetime import datetime, time
import argparse
import time as clock
from zoneinfo import ZoneInfo

BRUSSELS = ZoneInfo('Europe/Brussels')
START = time(9, 0)
END = time(10, 0)
MAX_WAIT = 5 * 60 * 60


def wait_seconds(now, target_time=START):
    local = now.astimezone(BRUSSELS)
    target = datetime.combine(local.date(), target_time, BRUSSELS)
    return max(0, int((target.timestamp() - local.timestamp()) + 0.999))


def wait_until_start(now_fn=None, sleep_fn=None, target_time=START, end_time=END):
    now_fn = now_fn or (lambda: datetime.now(BRUSSELS))
    sleep_fn = sleep_fn or clock.sleep
    start = now_fn()
    if wait_seconds(start, target_time) > MAX_WAIT:
        raise RuntimeError('Scheduled start is more than five hours early; no newsletter sent.')
    deadline = start.timestamp() + MAX_WAIT
    while True:
        now = now_fn()
        if end_time is not None and now.astimezone(BRUSSELS).time().replace(tzinfo=None) >= end_time:
            raise RuntimeError('Scheduled run is too late; send manually if needed.')
        remaining = wait_seconds(now, target_time)
        if remaining == 0:
            print(f'The Brussels window from {target_time:%H:%M} has started.')
            return
        if now.timestamp() >= deadline:
            raise RuntimeError('Waiting limit reached; no newsletter sent.')
        print(f'Waiting for {target_time:%H:%M} Brussels time ({remaining} seconds remaining).', flush=True)
        sleep_fn(min(remaining, 60))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--manual', action='store_true')
    args = parser.parse_args()
    wait_until_start(target_time=time(8, 0) if args.prepare else START,
                     end_time=None if args.manual else END)

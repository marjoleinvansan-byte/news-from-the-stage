"""Wait for the intended Brussels send window when a schedule starts early."""
from datetime import datetime, time
import time as clock
from zoneinfo import ZoneInfo

BRUSSELS = ZoneInfo('Europe/Brussels')
START = time(9, 0)
END = time(10, 0)
MAX_WAIT = 5 * 60 * 60


def wait_seconds(now):
    local = now.astimezone(BRUSSELS)
    target = datetime.combine(local.date(), START, BRUSSELS)
    return max(0, int((target.timestamp() - local.timestamp()) + 0.999))


def wait_until_start(now_fn=None, sleep_fn=None):
    now_fn = now_fn or (lambda: datetime.now(BRUSSELS))
    sleep_fn = sleep_fn or clock.sleep
    start = now_fn()
    if wait_seconds(start) > MAX_WAIT:
        raise RuntimeError('Scheduled start is more than five hours early; no newsletter sent.')
    deadline = start.timestamp() + MAX_WAIT
    while True:
        now = now_fn()
        if now.astimezone(BRUSSELS).time().replace(tzinfo=None) >= END:
            raise RuntimeError('Scheduled run is too late; send manually if needed.')
        remaining = wait_seconds(now)
        if remaining == 0:
            print('The Brussels sending window has started.')
            return
        if now.timestamp() >= deadline:
            raise RuntimeError('Waiting limit reached; no newsletter sent.')
        print(f'Waiting for 09:00 Brussels time ({remaining} seconds remaining).', flush=True)
        sleep_fn(min(remaining, 60))


if __name__ == '__main__':
    wait_until_start()

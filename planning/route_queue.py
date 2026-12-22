"""Illustrative precision machining queue experiment. Python 3.10+, standard library.
Run: python3 route_queue.py. Writes route_queue.csv beside this script.
Times are hours from Monday 00:00. No machine or customer data is used.
"""

from __future__ import annotations
import csv
from collections import namedtuple
import heapq
from math import ceil, inf
from pathlib import Path
from random import Random
from statistics import mean, stdev

Job = namedtuple("Job", "at hours home eligible_draw rush")
BURN = 52 * 7 * 24
END = BURN + 260 * 7 * 24
REPS = 12
SEED = 3000


def draw(load, seed):
    r = Random(seed)
    t = 0.0
    jobs = []
    while True:
        t += r.expovariate(2 * load / 4.0)
        if t >= END + 4 * 7 * 24:
            return jobs  # protect sample against end effects
        # 40% one hour, 40% four hours, 20% ten hours. Mean lot time 4 h.
        u = r.random()
        jobs.append(
            Job(
                t,
                1 if u < 0.4 else 4 if u < 0.8 else 10,
                r.randrange(2),
                r.random(),
                r.random() < 0.10,
            )
        )


def machine(jobs, pool, priority):
    """Nonpreemptive. Select highest priority eligible waiting job for any idle mill.
    Ties by arrival. When both mills are idle, prefer the selected lot's home mill.
    """
    free = [0.0, 0.0]
    i = 0
    q = []
    out = []
    while i < len(jobs) or q:
        next_at = jobs[i].at if i < len(jobs) else inf
        t = min(
            next_at,
            min(
                (
                    free[k]
                    for _, j in q
                    for k in (
                        [0, 1] if jobs[j].eligible_draw < pool else [jobs[j].home]
                    )
                ),
                default=inf,
            ),
        )
        while i < len(jobs) and jobs[i].at <= t:
            q.append((int(priority and not jobs[i].rush), i))
            i += 1
        while q:
            # The loop only enters when a new job arrives or a resource is ready.
            best = min(
                (
                    x
                    for x in q
                    if free[jobs[x[1]].home] <= t
                    or (jobs[x[1]].eligible_draw < pool and min(free) <= t)
                ),
                default=None,
            )
            if best is None:
                break
            q.remove(best)
            j = best[1]
            job = jobs[j]
            k = job.home if free[job.home] <= t else 1 - job.home
            assert (
                free[k] <= t
                and (k == job.home or job.eligible_draw < pool)
                and t >= job.at
            )
            free[k] = t + job.hours
            out.append((free[k], j))
    return sorted(out)


def inspection_start(t, weekend):
    """Single inspector, weekdays 09:00–17:00 plus stated hours each Sat/Sun at 09:00."""
    d = int(t // 24)
    while True:
        available = 8 if d % 7 < 5 else weekend
        if available and t <= 24 * d + 9 + available - 0.5:
            return max(t, 24 * d + 9)
        d += 1


def release(jobs, completed, weekend, priority):
    t = 0.0
    i = 0
    q = []
    results = ([], [])
    while i < len(completed) or q:
        if not q:
            t = max(t, completed[i][0])
        t = inspection_start(t, weekend)
        while i < len(completed) and completed[i][0] <= t:
            ready, j = completed[i]
            heapq.heappush(q, (int(priority and not jobs[j].rush), ready, j))
            i += 1
        _, ready, j = heapq.heappop(q)
        t += 0.5
        assert ready <= t - 0.5 + 1e-8
        if BURN <= jobs[j].at < END:
            results[int(jobs[j].rush)].append(t - jobs[j].at)
    return results


def stats(data):
    regular, rush = data
    pct = lambda arr, h: 100 * sum(x <= h for x in arr) / len(arr)
    p95 = lambda arr: sorted(arr)[ceil(0.95 * len(arr)) - 1]
    return dict(
        urgent_24_pct=pct(rush, 24),
        urgent_48_pct=pct(rush, 48),
        urgent_p95_h=p95(rush),
        regular_72_pct=pct(regular, 72),
        regular_p95_h=p95(regular),
        regular_jobs=len(regular),
        urgent_jobs=len(rush),
    )


def tests():
    assert inspection_start(16.5, 0) == 16.5
    assert inspection_start(16.51, 0) == 33
    assert inspection_start(24 * 4 + 17, 0) == 24 * 7 + 9
    assert inspection_start(24 * 4 + 17, 8) == 24 * 5 + 9
    assert inspection_start(24 * 5 + 10.6, 2) == 24 * 6 + 9
    a = [
        Job(0, 10, 0, 0.0, False),
        Job(0.1, 1, 0, 0.0, False),
        Job(0.5, 1, 0, 0.0, True),
    ]
    assert machine(a, 0, False) == [(10, 0), (11, 1), (12, 2)]
    assert machine(a, 0, True) == [(10, 0), (11, 2), (12, 1)]
    assert machine(a, 1, True) == [(1.1, 1), (2.1, 2), (10, 0)]
    b = [Job(BURN + 23, 1, 0, 0.0, False), Job(BURN + 24, 1, 0, 0.0, True)]
    assert release(b, machine(b, 0, True), 0, True) == ([11.0], [9.5])


def run():
    tests()
    rows = []
    for load in [0.40, 0.60, 0.75, 0.85]:
        runs = {}
        for rep in range(REPS):
            jobs = draw(load, SEED + rep)
            for pool, priority in [(0.0, True), (0.5, True), (1.0, True), (1.0, False)]:
                done = machine(jobs, pool, priority)
                assert len(done) == len(jobs)
                for weekend in (0, 2, 8):
                    runs.setdefault((pool, priority, weekend), []).append(
                        stats(release(jobs, done, weekend, priority))
                    )
        for (pool, priority, weekend), v in runs.items():
            row = dict(
                offered_load=load,
                dual_eligible_share=pool,
                rush_priority=priority,
                qa_hours_per_weekend_day=weekend,
                replications=REPS,
            )
            for metric in v[0]:
                obs = [x[metric] for x in v]
                row[metric] = round(mean(obs), 3)
                row[metric + "_replicate_sd"] = round(stdev(obs), 3)
            rows.append(row)
    with Path(__file__).with_suffix(".csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    run()

def solve(p, now):
    start = max(now, p.get("start", 0))
    minutes = max(0, (p["deadline"] - start) // 60 - p["buffer"])
    sheets = p["sheets"]
    beds = {b["id"]: b for b in p["beds"] if b["id"] not in p["done"]}
    ids = sorted(beds)

    def total(group, key):
        return sum(beds[i][key] for i in group)

    def score(i):
        b = beds[i]
        return b["value"] * p["weights"][b["risk"]] * b["priority"]

    def rank(group):
        return (
            -sum(map(score, group)),
            total(group, "minutes"),
            total(group, "sheets"),
            group,
        )

    def fits(group):
        return total(group, "minutes") <= minutes and total(group, "sheets") <= sheets

    groups = (
        [i for j, i in enumerate(ids) if mask >> j & 1] for mask in range(1 << len(ids))
    )
    best = min(filter(fits, groups), key=rank)
    greedy = []
    for i in sorted(ids, key=lambda i: -beds[i]["value"]):
        if fits(greedy + [i]):
            greedy.append(i)

    def summary(g):
        return dict(ids=g, points=-rank(g)[0] / 1000, value=total(g, "value"))

    spare = minutes - total(best, "minutes")
    schedule = []
    t = start
    excluded = {}
    for i in sorted(ids, key=lambda i: (-score(i), i)):
        b = beds[i]
        if i in best:
            end = t + b["minutes"] * 60
            schedule.append(
                dict(
                    **b, start=t, end=end, latest=t + spare * 60, points=score(i) / 1000
                )
            )
            t = end
        else:
            reasons = []
            for key, limit in [("minutes", minutes), ("sheets", sheets)]:
                if b[key] > limit:
                    reasons.append(f"needs {b[key]} {key}, only {limit} available")
            excluded[i] = (
                " and ".join(reasons)
                or "Another combination wins on points or tie-breaks"
            )
    return dict(
        **summary(best),
        baseline=summary(greedy),
        minutes=minutes,
        spare=spare,
        left=sheets - total(best, "sheets"),
        schedule=schedule,
        excluded=excluded,
    )

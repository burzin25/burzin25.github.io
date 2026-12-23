"""Run the repo's own deterministic engine on the real UCI dataset and save the
results the demo page replays. The LLM steps (planner, report) are NOT run here:
the plans below are written by hand and validated against the repo's AnalysisPlan schema."""
import os, sys, json, types
REPO = os.environ.get("OPS_REPO", "autonomous-manufacturing-intelligence-platform")  # a clone of burzin25/autonomous-manufacturing-intelligence-platform
DATA = os.environ.get("OPS_DATA", "Steel_industry_data.csv")  # UCI dataset 851, CC BY 4.0
OUT = sys.argv[1]
sys.path.insert(0, REPO)

# stub the two packages that need an API key / network, so the repo's own helpers import
agents = types.ModuleType("agents")
class _Agent:
    def __init__(self, *a, **k): pass
agents.Agent = _Agent; agents.Runner = object; agents.trace = lambda *a, **k: None; agents.gen_trace_id = lambda: "x"
sys.modules["agents"] = agents
dot = types.ModuleType("dotenv"); dot.load_dotenv = lambda *a, **k: None; sys.modules["dotenv"] = dot

import numpy as np, pandas as pd
from src.agents.schemas import AnalysisPlan
from src import orchestrator as O
from src.tools.data_tools import load_dataset, filter_df
from src.tools import metrics as M

df = load_dataset(DATA)
GLOBAL = M.baseline_summary(df)

def r(x, n=2):
    if isinstance(x, str): return x
    return None if x is None or (isinstance(x, float) and np.isnan(x)) else round(float(x), n)

def run(question, plan_dict, top_n=20):
    plan = AnalysisPlan.model_validate(plan_dict)           # real schema validation
    plan.top_n = top_n
    plan = O._clamp_plan(plan, question, ui_forced=False)    # real guardrail
    f = plan.filters
    df_f = filter_df(df, f.start_ts, f.end_ts, f.load_type, f.week_status, f.day_of_week)
    prev_s, prev_e = O._build_previous_window(f.start_ts, f.end_ts)
    cmpw = plan.comparison
    if cmpw.start_ts and cmpw.end_ts:                         # same override rule as the orchestrator
        prev_s, prev_e = cmpw.start_ts, cmpw.end_ts
    df_c = filter_df(df, start_ts=prev_s, end_ts=prev_e)
    an = M.compute_anomalies(df_f, top_n=plan.top_n)
    corr = M.compute_correlations(df_f)
    ctx = M.anomaly_context(df_f, an, tolerance_seconds=120)
    a2 = an.copy(); a2["ts"] = pd.to_datetime(a2["ts"]).astype(str)
    a2 = M.add_global_rarity(a2, df_global=df)
    loc = M.baseline_summary(df_f)
    wc = M.compare_windows(df_f, df_c)
    ok = "a_p95" in wc
    deltas = {"mean_delta": wc.get("mean_delta"), "mean_pct_change": wc.get("mean_delta_pct"),
              "p95_delta": wc["a_p95"] - wc["b_p95"] if ok else None, "p99_delta": wc["a_p99"] - wc["b_p99"] if ok else None}
    # daily mean usage for the chart
    def daily(d):
        s = d.groupby("date").usage_kwh.mean(); return [r(v) for v in s.values], [str(k) for k in s.index]
    da, da_l = daily(df_f); db, db_l = daily(df_c)
    # extra check (not in the repo): robust z inside each spike's own load type
    top = []
    for i, row in a2.head(5).iterrows():
        s = df_f[df_f.load_type == row.load_type].usage_kwh
        med = s.median(); mad = (s - med).abs().median()
        top.append({"ts": row.ts[:16], "usage": r(row.usage_kwh), "z": r(row.z, 1), "load": row.load_type,
                    "day": row.day_of_week, "pct": r(row.global_percentile_0_100, 3),
                    "z_in_type": r(0.6745 * (row.usage_kwh - med) / mad, 1) if mad else None})
    elevated = []
    for c in sorted(ctx, key=lambda c: -c["usage_kwh"])[:3]:
        ev = []
        for d in ["co2_tco2","lagging_reactive_kvarh","leading_reactive_kvarh","lagging_pf","leading_pf","nsm"]:
            if d in c and c[d] > c[d+"_p95_window"]:
                ev.append({"name": d, "value": r(c[d], 4), "p95": r(c[d+"_p95_window"], 4)})
        elevated.append({"ts": c["ts"][:16], "usage": r(c["usage_kwh"]), "over": ev})
    return {
        "question": question, "plan": plan.model_dump(),
        "rows_total": int(df.shape[0]), "rows_window": int(df_f.shape[0]),
        "windows": {"a": [f.start_ts, f.end_ts], "b": [prev_s, prev_e], "rows_b": int(df_c.shape[0])},
        "local": {k: r(v) for k, v in loc.items()}, "global": {k: r(v) for k, v in GLOBAL.items()},
        "by_load": {k: r(v) for k, v in M.group_means(df_f, "load_type").items()},
        "by_week": {k: r(v) for k, v in M.group_means(df_f, "week_status").items()},
        "compare": {k: r(v) for k, v in wc.items()}, "deltas": {k: r(v) for k, v in deltas.items()},
        "top": top, "corr": [[k, r(v, 3)] for k, v in list(corr.items())[:6]],
        "elevated": elevated,
        "spike_section": O.build_spike_elevation_section(ctx, top_k=3),
        "daily_a": da, "daily_a_labels": da_l, "daily_b": db, "daily_b_labels": db_l,
    }

mk = lambda s, e, cmp=None, **k: {"intent": "performance_investigation", "filters": {"start_ts": s, "end_ts": e, **k},
                         "comparison": {"mode": "previous_window", **(cmp or {})}}
runs = {
  "nov": run("Investigate November 2018 performance. Compare it to October and explain what was elevated during the top spikes.", mk("2018-11-01", "2018-11-30")),
  "jul": run("Investigate July 2018 and compare it with June.", mk("2018-07-01", "2018-07-31")),
  "feb": run("Investigate February 2018 and compare it with January.", mk("2018-02-01", "2018-02-28")),
  "readme": run("Investigate November 2018 maximum_load weekday tuesday performance and explain what was elevated during the top spikes.",
                mk("2018-11-01", "2018-11-30", cmp={"start_ts": "2022-12-01 00:00", "end_ts": "2022-12-31 23:59"}, load_type="Maximum_Load", week_status="Weekday", day_of_week="Tuesday")),
}

# ---- guardrails: run the real _clamp_plan on messy plans ----
def clamp(question, plan_dict, top_n):
    p = AnalysisPlan.model_validate(plan_dict); p.top_n = top_n
    before = p.model_dump()
    after = O._clamp_plan(p, question, ui_forced=False).model_dump()
    return before, after
g = []
b, a = clamp("Investigate November 2018.", {"top_n": 15, "baseline_scope": "local", "filters": {"start_ts": "2018-11-01", "end_ts": "2018-11-30", "load_type": "Maximum_Load", "week_status": "Weekday"}}, 15)
g.append({"id": "invented", "title": "The planner invents filters nobody asked for",
          "question": "Investigate November 2018.",
          "before": {"load_type": b["filters"]["load_type"], "week_status": b["filters"]["week_status"], "baseline_scope": b["baseline_scope"], "start": b["filters"]["start_ts"], "end": b["filters"]["end_ts"]},
          "after": {"load_type": a["filters"]["load_type"], "week_status": a["filters"]["week_status"], "baseline_scope": a["baseline_scope"], "start": a["filters"]["start_ts"], "end": a["filters"]["end_ts"]}})
b, a = clamp("Investigate November 2018 on weekends.", {"filters": {"start_ts": "2018-11-01", "end_ts": "2018-11-30", "week_status": "Weekend"}}, 15)
g.append({"id": "asked", "title": "...but a filter the question asks for is kept",
          "question": "Investigate November 2018 on weekends.",
          "before": {"week_status": b["filters"]["week_status"]}, "after": {"week_status": a["filters"]["week_status"]}})
tn = []
for n in (5, 12, 50):
    b, a = clamp("q", {}, n) if False else (None, None)
    p = AnalysisPlan.model_validate({}); p.top_n = n
    tn.append({"asked": n, "kept": O._clamp_plan(p, "q", ui_forced=True).top_n})
g.append({"id": "topn", "title": "Plan clamping keeps reports readable", "tn": tn})
# schema rejection: a made-up load type never gets past the schema
try:
    AnalysisPlan.model_validate({"filters": {"load_type": "Ultra_Load"}}); rej = None
except Exception as e:
    rej = str(e).splitlines()[0] + " " + str(e).splitlines()[1].strip()
g.append({"id": "schema", "title": "A made-up value is rejected by the schema", "error": rej})
# the gap: planner picks a comparison window outside the data
f = filter_df(df, "2018-11-01", "2018-11-30"); c = filter_df(df, start_ts="2022-12-01 00:00", end_ts="2022-12-31 23:59")
g.append({"id": "gap", "title": "A comparison window outside the data", "rows_b": int(c.shape[0]), "result": M.compare_windows(f, c)})
z = filter_df(df, start_ts="2019-08-01", end_ts="2019-08-31")
g.append({"id": "empty", "title": "No matching rows", "rows": int(z.shape[0]), "message": "No rows match the selected filters."})

# the hyphen miss: the question says "maximum-load", the guard looks for "maximum load" / "maximum_load"
b, a = clamp("How did maximum-load operation in July 2018 compare with June?", {"filters": {"start_ts": "2018-07-01", "end_ts": "2018-07-31", "load_type": "Maximum_Load"}}, 15)
g.append({"id": "hyphen", "title": "A filter the question did ask for gets dropped", "question": "How did maximum-load operation in July 2018 compare with June?",
          "before": {"load_type": b["filters"]["load_type"]}, "after": {"load_type": a["filters"]["load_type"]}})
# the unlike comparison: filtered window A vs an unfiltered previous window B
ps, pe = O._build_previous_window("2018-02-01 00:00", "2018-02-28 23:59")   # the window the orchestrator would use
feb_we = filter_df(df, "2018-02-01", "2018-02-28", week_status="Weekend")
b_all = filter_df(df, start_ts=ps, end_ts=pe); b_like = filter_df(df, start_ts=ps, end_ts=pe, week_status="Weekend")
g.append({"id": "unlike", "title": "The comparison window is not filtered the same way",
          "a": r(feb_we.usage_kwh.mean()), "b_all": r(b_all.usage_kwh.mean()), "b_like": r(b_like.usage_kwh.mean()),
          "pct_all": r((feb_we.usage_kwh.mean()-b_all.usage_kwh.mean())/b_all.usage_kwh.mean()*100, 1),
          "pct_like": r((feb_we.usage_kwh.mean()-b_like.usage_kwh.mean())/b_like.usage_kwh.mean()*100, 1),
          "window_b": [ps, pe]})

# ---- distribution (why 'anomaly' is slippery) ----
bins = np.arange(0, 165, 10)
hist = np.histogram(df.usage_kwh, bins=bins)[0].tolist()
bytype = {t: np.histogram(d.usage_kwh, bins=bins)[0].tolist() for t, d in df.groupby("load_type")}
nov = filter_df(df, "2018-11-01", "2018-11-30")
top20 = M.compute_anomalies(nov, 20)
slope = float(np.polyfit(df.usage_kwh[df.usage_kwh > 50], df.co2_tco2[df.co2_tco2.index.isin(df.index[df.usage_kwh > 50])], 1)[0])
extra = {"hist": hist, "bins": bins.tolist(), "bytype": bytype,
         "top20_types": top20.load_type.value_counts().to_dict(),
         "corr_co2_full": r(df.usage_kwh.corr(df.co2_tco2), 3), "co2_zero_rows": int((df.co2_tco2 == 0).sum()),
         "co2_slope": round(slope, 5), "rows": int(len(df)), "span": [str(df.ts.min())[:10], str(df.ts.max())[:10]]}
json.dump({"runs": runs, "guards": g, "extra": extra}, open(OUT, "w"), separators=(",", ":"))
print("ok", OUT)
for k, v in runs.items():
    print(k, v["rows_window"], v["local"]["usage_mean"], v["compare"].get("mean_delta_pct"), v["top"][0], v["corr"][:2])
print(json.dumps(g[:5], indent=1)[:1800]); print(extra["top20_types"], extra["co2_slope"], extra["corr_co2_full"])

import json
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
CLEAN_DIR = ROOT / "data" / "cleaned"
OUT_PATH = ROOT / "docs" / "data" / "telemetry_summary.json"

HUB_COORDS = {
    "Dallas Main Hub": (32.7767, -96.7970),
    "Houston Hub": (29.7604, -95.3698),
    "Austin Hub": (30.2672, -97.7431),
    "San Antonio Hub": (29.4241, -98.4936),
    "Fort Worth Hub": (32.7555, -97.3308),
    "El Paso Hub": (31.7619, -106.4850),
}

def clean_df(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [str(c).replace("\r", "").strip() for c in df.columns]
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].astype(str).str.replace("\r", "", regex=False).str.strip()
        df.loc[df[col].isin(["nan", "None", "NaT", ""]), col] = pd.NA
    return df

def main():
    orders = clean_df(pd.read_csv(CLEAN_DIR / "orders.csv"))
    hubs = clean_df(pd.read_csv(CLEAN_DIR / "hubs.csv")).dropna(subset=["hub_id", "hubname"])
    vehicles = clean_df(pd.read_csv(CLEAN_DIR / "vehicles.csv")).dropna(subset=["vehicle_id", "vehicle_code"])
    drivers = clean_df(pd.read_csv(CLEAN_DIR / "drivers.csv")).dropna(subset=["driverid", "drivername"])

    orders = orders.dropna(subset=["order_id"])
    orders["order_date"] = pd.to_datetime(orders["order_date"], errors="coerce")
    orders["is_on_time_bool"] = orders["is_on_time"].astype(str).str.upper() == "TRUE"
    orders["is_delayed_bool"] = orders["is_delayed"].astype(str).str.upper() == "TRUE"

    delivered = orders[orders["order_status"] == "Delivered"].copy()
    total_days = max(1, orders["order_date"].dt.date.nunique())
    max_date = orders["order_date"].max()

    tot_orders = int(len(orders))
    deliv_orders = int(len(delivered))
    on_time_cnt = int(delivered["is_on_time_bool"].sum())
    delayed_cnt = int(delivered["is_delayed_bool"].sum())

    vehicles["breakdown_num"] = pd.to_numeric(vehicles["breakdown"], errors="coerce").fillna(0).astype(int)
    vehicles["alert_num"] = pd.to_numeric(vehicles["maintenance_count_alert"], errors="coerce").fillna(0).astype(int)
    vehicles["purchase_dt"] = pd.to_datetime(vehicles["purchase_date"], dayfirst=True, errors="coerce")
    vehicles["age_years"] = ((max_date - vehicles["purchase_dt"]).dt.days / 365.25).round(1).fillna(3.5)

    active_veh = int((vehicles["vehicle_status"] == "Active").sum())
    maint_veh = int((vehicles["vehicle_status"] == "Maintenance").sum())

    summary = {
        "total_orders": tot_orders,
        "delivered_orders": deliv_orders,
        "otd_pct": round((on_time_cnt / deliv_orders) * 100, 1) if deliv_orders else 0.0,
        "delay_rate_pct": round((delayed_cnt / deliv_orders) * 100, 1) if deliv_orders else 0.0,
        "avg_delivery_hours": round(float(orders["delivery_time_hours"].mean()), 1),
        "avg_hub_proc_hours": round(float(orders["hub_processing_time_hours"].mean()), 2),
        "avg_csat": round(float(orders["customer_satisfaction_score"].mean()), 2),
        "active_hubs": int(len(hubs)),
        "total_hub_capacity": int(pd.to_numeric(hubs["hub_capacity"], errors="coerce").sum()),
        "active_vehicles": active_veh,
        "maintenance_vehicles": maint_veh,
        "total_vehicles": int(len(vehicles)),
        "active_drivers": int(len(drivers)),
    }

    hub_rows = []
    for _, h in hubs.iterrows():
        hname = h["hubname"]
        ho = orders[orders["hub_name"] == hname]
        hd = delivered[delivered["hub_name"] == hname]
        h_deliv = len(hd)
        lat, lon = HUB_COORDS.get(hname, (31.0, -98.0))
        hub_rows.append({
            "hubname": hname,
            "hub_capacity": int(float(h["hub_capacity"])),
            "total_orders": int(len(ho)),
            "avg_daily_orders": round(len(ho) / total_days, 1),
            "otd_pct": round((hd["is_on_time_bool"].sum() / h_deliv) * 100, 1) if h_deliv else 0.0,
            "delay_rate_pct": round((hd["is_delayed_bool"].sum() / h_deliv) * 100, 1) if h_deliv else 0.0,
            "avg_proc_hours": round(float(ho["hub_processing_time_hours"].mean()), 2) if len(ho) else 0.0,
            "avg_delivery_hours": round(float(ho["delivery_time_hours"].mean()), 1) if len(ho) else 0.0,
            "avg_csat": round(float(ho["customer_satisfaction_score"].mean()), 2) if len(ho) else 0.0,
            "lat": lat,
            "lon": lon,
        })

    veh_rows = []
    for _, v in vehicles.iterrows():
        vcode = v["vehicle_code"]
        vo = orders[orders["vehicle_name"] == vcode]
        vd = delivered[delivered["vehicle_name"] == vcode]
        v_deliv = len(vd)
        veh_rows.append({
            "vehicle_code": vcode,
            "vehicle_model": v["vehicle_model"],
            "vehicle_status": v["vehicle_status"],
            "breakdown": int(v["breakdown_num"]),
            "maintenance_count_alert": int(v["alert_num"]),
            "age_years": float(v["age_years"]),
            "total_orders": int(len(vo)),
            "otd_pct": round((vd["is_on_time_bool"].sum() / v_deliv) * 100, 1) if v_deliv else 0.0,
            "avg_delivery_hours": round(float(vo["delivery_time_hours"].mean()), 1) if len(vo) else 0.0,
        })

    drv_rows = []
    for _, d in drivers.iterrows():
        did = int(float(d["driverid"]))
        do = orders[orders["driver_id"] == did]
        dd = delivered[delivered["driver_id"] == did]
        d_deliv = len(dd)
        drv_rows.append({
            "driverid": did,
            "drivername": d["drivername"],
            "employment_type": d["employment_type"],
            "experience_years": int(float(d["experience_years"])),
            "performance_rating": int(float(d["performance_rating"])),
            "total_orders": int(len(do)),
            "otd_pct": round((dd["is_on_time_bool"].sum() / d_deliv) * 100, 1) if d_deliv else 0.0,
            "avg_csat": round(float(do["customer_satisfaction_score"].mean()), 2) if len(do) else 0.0,
        })

    orders["ym"] = orders["order_date"].dt.to_period("M")
    delivered["ym"] = delivered["order_date"].dt.to_period("M")
    monthly_rows = []
    for ym in sorted(orders["ym"].dropna().unique()):
        mo = orders[orders["ym"] == ym]
        md = delivered[delivered["ym"] == ym]
        m_deliv = len(md)
        monthly_rows.append({
            "month": ym.strftime("%b %Y"),
            "year_month": str(ym),
            "total_orders": int(len(mo)),
            "otd_pct": round((md["is_on_time_bool"].sum() / m_deliv) * 100, 1) if m_deliv else 0.0,
            "delayed_orders": int(md["is_delayed_bool"].sum()),
        })

    delay_df = delivered[delivered["is_delayed_bool"] & delivered["delay_reason"].notna()]
    delay_rows = []
    for reason, grp in delay_df.groupby("delay_reason"):
        delay_rows.append({
            "delay_reason": reason,
            "delayed_orders": int(len(grp)),
            "avg_delivery_hours": round(float(grp["delivery_time_hours"].mean()), 1),
        })
    delay_rows.sort(key=lambda x: x["delayed_orders"], reverse=True)

    def tier_of(h):
        if pd.isna(h): return None
        if h <= 12: return "1. Express (<=12h)"
        if h <= 24: return "2. Next-Day (12-24h)"
        if h <= 48: return "3. Standard (24-48h)"
        return "4. Delayed (>48h)"

    delivered["tier"] = delivered["delivery_time_hours"].apply(tier_of)
    speed_rows = []
    for t in ["1. Express (<=12h)", "2. Next-Day (12-24h)", "3. Standard (24-48h)", "4. Delayed (>48h)"]:
        sg = delivered[delivered["tier"] == t]
        speed_rows.append({
            "tier": t,
            "total_orders": int(len(sg)),
            "avg_csat": round(float(sg["customer_satisfaction_score"].mean()), 2) if len(sg) else 0.0,
            "otd_pct": round((sg["is_on_time_bool"].sum() / len(sg)) * 100, 1) if len(sg) else 0.0,
        })

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "summary": summary,
        "hubs": hub_rows,
        "vehicles": veh_rows,
        "drivers": drv_rows,
        "monthly_trend": monthly_rows,
        "delay_causes": delay_rows[:10],
        "speed_tiers": speed_rows,
    }
    OUT_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print("Saved telemetry_summary.json:", summary)

if __name__ == "__main__":
    main()
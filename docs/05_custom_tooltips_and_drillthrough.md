# 05 // Custom Interactive Tooltips & Granular Drill-Through Architecture

**Prepared by:** Seam Analytics  
**Scope:** `8` Bespoke HTML Report-Page Tooltips + `1` Unified Order-Level Audit Page (`Order_Deep_Dive`)  

---

## Why Custom Tooltips & Unified Drill-Through?

Standard Power BI tooltips only display flat two-line numbers. For executive decision-making, Seam Analytics engineered **two distinct custom HTML/SVG tooltip families** (zero-lag native report pages) paired with a **cross-dashboard Drill-Through ledger** so leadership can move from a `27,979`-order macro KPI down to an individual shipment ID in two clicks.

---

## 1. Custom Tooltip Suite (`8` Interactive Hover Cards)

### Style A — Dark Anodized Telemetry Cards (`Top KPI Grid + Top-3 Progress Bars`)
Used for **time-series, categorical, and cohort breakdowns**:

| Tooltip Page | Triggered From | Executive Insights Delivered on Hover | Preview |
| :--- | :--- | :--- | :---: |
| **`TT_Monthly`** | Executive Monthly Trend | Month Orders, OTD %, Delayed, CSAT + **Top 3 Hubs** & `#1 Delay Driver` | ![TT Monthly](../powerbi/images/TT_Monthly.png) |
| **`TT_Delay`** | Executive Delay Causes | Cause Delays, **Share % of Network Delays**, Avg Transit, CSAT + **Top 3 Affected Hubs** | ![TT Delay](../powerbi/images/TT_Delay.png) |
| **`TT_VehicleModel`** | Fleet Model Reliability | Model Units, Availability %, Avg Breakdowns, OTD % + **Top 3 Worst Units** | ![TT Vehicle Model](../powerbi/images/TT_VehicleModel.png) |
| **`TT_DriverCohort`** | Employment & Experience Charts | Cohort Drivers, Orders, OTD %, Rating + **Top 3 Performers in Cohort** | ![TT Driver Cohort](../powerbi/images/TT_DriverCohort.png) |

---

### Style B — Split Bento Cards (`Radial SVG Gauge Ring + 2×2 Metrics + 24M Sparkline`)
Used for **entity-level diagnostics (Hubs, Speed Tiers, Individual Trucks, Individual Drivers)**:

| Tooltip Page | Triggered From | Executive Insights Delivered on Hover | Preview |
| :--- | :--- | :--- | :---: |
| **`TT_Hub`** | Executive Scorecard & Hubs Page | Live **OTD % Radial Ring**, Delay Risk %, Capacity, Proc Hrs + **24M Hub OTD Trend** | ![TT Hub](../powerbi/images/TT_Hub.png) |
| **`TT_Speed`** | Executive Speed Tier Chart | Live **CSAT Radial Ring**, Tier Share %, Avg Transit, Delayed + **24M Volume Trend** | ![TT Speed](../powerbi/images/TT_Speed.png) |
| **`TT_VehicleUnit`** | Fleet Risk Quadrant & Watchlist | Live **Unit OTD Ring**, Status (`Active/Maint`), Breakdowns, Age + **24M Dispatch Trend** | ![TT Vehicle Unit](../powerbi/images/TT_VehicleUnite.png) |
| **`TT_Driver`** | Driver Leaderboard | Live **Driver OTD Ring**, Tier Badge, Orders, Tenure, CSAT + **24M Driver OTD Trend** | ![TT Driver](../powerbi/images/TT_Driver.png) |

---

## 2. Unified Master Drill-Through (`Order_Deep_Dive`)

![Order Deep Dive Drill-Through](../powerbi/images/Order_Deep_Dive.png)

* **Universal Coverage:** Right-clicking any bar, bubble, matrix cell, or table row across **all 4 dashboards** (`Executive`, `Hubs`, `Fleet`, `Drivers`) opens **`Drill through → Order_Deep_Dive`**.
* **Dynamic Context Banner:** Automatically displays the active drill path (e.g., `Hub: Dallas Main Hub • Fleet: Truck`) alongside a 1-click **`← Back`** navigation button.
* **Star-Schema Integrity:** Uses `RELATED()` lookups directly on `orders` so every drilled row maps 1-to-1 to an exact `order_id`, `Driver`, `Vehicle Unit`, `Status` (`Delivered` / `Cancelled` color-coded), `Transit Hours` (`≤48h` green vs. `>48h` red), `Delay Reason`, and `CSAT`.
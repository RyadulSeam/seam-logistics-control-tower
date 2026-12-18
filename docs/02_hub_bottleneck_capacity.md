# 02 // Hub Bottleneck & Capacity Analysis — Texas Network Brief

**Prepared by:** Seam Analytics  
**Audience:** Chief Executive Officer & VP of Operations  
**Scope:** 6 Texas Distribution Hubs (`1,380` Rated Daily Capacity Units)  

![Hub Bottleneck and Capacity Dashboard](../powerbi/images/Hubs_dashboard.png)

---

## Executive Summary

The **Hub Bottleneck & Capacity** dashboard evaluates whether physical facility constraints, warehouse dock turnaround times, or fleet-type mismatches are slowing down regional distribution across Texas.

> **Bottom Line Up Front:** Texas hubs are **not out of physical capacity** (`2.8%` average utilization across `1,380` rated units; peak network day reached `87` orders). Instead, delays are driven by **hub-specific vehicle bottlenecks**—specifically **Trucks at Fort Worth (`22.8%` delay)** and **Vans at Austin (`21.9%` delay)**.

---

## Core Hub KPIs

| Metric | Current Value | Context | Operational Meaning |
| :--- | :---: | :--- | :--- |
| **Active Texas Hubs** | **6** | Top Vol: `Dallas Main` / Best OTD: `El Paso (81.2%)` | Balanced regional coverage across major TX metros |
| **Rated Hub Capacity** | **1,380 units** | Avg/Day: `38.3` / Peak Day: `87` (`2.8%` Util) | Significant headroom to scale volume without CapEx |
| **Avg Hub Processing** | **1.97 hrs** | ▲ `2.9%` MoM / ▲ `0.1%` YoY | Dock turnaround is uniform (`1.95h–1.99h`) across hubs |
| **Avg Daily Throughput** | **38.3 /day** | ▲ `7.6%` MoM / ▼ `0.1%` YoY | Daily demand growing; Dallas absorbs highest share |

---

## Visual-by-Visual Diagnostic Breakdown

### 1. Hub Volume, Dock Turnaround & OTD Comparison
* **Key Finding:** `Dallas Main Hub` (`7,345` orders) and `Houston Hub` (`6,875` orders) handle **`50.8%` of total company volume**. Despite the heavier load, Dallas maintains the fastest dock processing time (`1.95h`), proving dock congestion is not limited to high-volume hubs.

### 2. Hub Daily Load vs. Rated Capacity (4-Quadrant Matrix)
* **Key Finding:**
  * **Dallas (`250` cap | `4.0%` util):** Runs the highest load-to-capacity ratio in the network (`10.1` avg daily orders).
  * **Houston (`380` cap | `2.5%` util):** Holds the largest unused capacity buffer (`380` rated units) and maintains a strong `79.9%` OTD.
  * **Austin (`220` cap), San Antonio (`200`), Fort Worth (`180`), El Paso (`150`):** All sit near `2.6%` utilization.

### 3. Delay % by Hub & Vehicle Type (`Truck` vs. `Van`)
* **Key Finding:** Separating performance by fleet type exposes hidden route inefficiencies:
  * **Fort Worth Hub:** **Trucks fail `22.8%` of the time** vs. Vans at `20.6%` (`+2.2pp` gap).
  * **Austin Hub:** **Vans fail `21.9%` of the time** vs. Trucks at `18.1%` (`+3.8pp` gap — largest split in Texas).
  * **Houston & Dallas:** Trucks underperform Vans (`21.4%` vs. `19.9%` and `21.1%` vs. `19.9%`).
  * **El Paso Hub:** Balanced excellence across both Trucks (`18.3%`) and Vans (`18.4%`).

---

## Recommended CEO Actions
1. **Defer Hub Expansion CapEx:** With `2.8%` average utilization (`87` peak day vs. `1,380` capacity), redirect capital away from new warehouse construction toward fleet reliability and route optimization.
2. **Fix Fleet-to-Hub Mismatch:** Investigate last-mile Van routing congestion in **Austin (`21.9%` delay)** and heavy Truck dispatch scheduling in **Fort Worth (`22.8%` delay)**.
3. **Shift Overflow to Houston:** Route overflow regional freight through **Houston Hub (`380` capacity, `79.9%` OTD)** to relieve pressure on Dallas (`4.0%` utilization).
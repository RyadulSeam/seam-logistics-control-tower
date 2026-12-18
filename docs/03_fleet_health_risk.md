# 03 // Fleet Health & Maintenance Risk — Asset Reliability Brief

**Prepared by:** Seam Analytics  
**Audience:** Chief Executive Officer & Fleet Director  
**Scope:** `45` Commercial Vehicles (`Active` & `Maintenance` Units)  

![Fleet Health and Maintenance Risk Dashboard](../powerbi/images/Fleet_dashboard.png)

---

## Executive Summary

The **Fleet Health & Maintenance Risk** dashboard connects physical vehicle maintenance records directly to delivery SLA performance, exposing high-risk units before they cause mid-route breakdowns.

> **Bottom Line Up Front:** **`26.7%` of the fleet (`12` of `45` vehicles) is currently offline in Maintenance** (`73.3%` fleet availability), while `Vehicle Breakdown` is the **#1 delay driver across the entire company (`594` delayed orders)**. Most urgently, **`FT-010` (`Freightliner M2`, `28` breakdowns) remains Active on the road**, carrying `839` orders despite having the worst breakdown history in the fleet.

---

## Core Fleet KPIs

| Metric | Current Value | Breakdown | Strategic Readout |
| :--- | :---: | :--- | :--- |
| **Total Fleet Size** | **45 Units** | `33` Active • `12` Maintenance | Significant portion of capital assets offline |
| **Fleet Availability %** | **73.3%** | Fleet OTD: `79.6%` • Avg Age: `3.9 yrs` | Below industry best-practice target (`≥ 90%` active) |
| **Maintenance Alerts** | **12 Flagged** | `26.7%` Alert Rate • `594` Breakdown Delays | Breakdowns directly erode customer SLA |
| **Avg Breakdowns / Unit** | **11.9** | Max Unit: `28` • Top Risk: `Freightliner M2` | Heavy maintenance burden concentrated in aging units |

---

## Visual-by-Visual Diagnostic Breakdown

### 1. Fleet Status & Model Reliability
* **Top Performers (Zero Maintenance Downtime):**
  * **Mercedes Sprinter (`9` units):** `9 Active / 0 Maintenance` (**`100%` availability**).
  * **Isuzu NPR (`3` units):** `3 Active / 0 Maintenance` (**`100%` availability**).
* **High-Downtime Risk Models:**
  * **Freightliner M2 (`9` units):** `6 Active / 3 Maintenance` (`33.3%` down — drives majority of critical alerts).
  * **Ford F-150 (`3` units) & Ram ProMaster (`3` units):** Only `1 Active / 2 Maintenance` each (**`66.7%` offline**).

### 2. Vehicle Age vs. Breakdown Risk Quadrant
* **Key Finding:** A sharp aging threshold appears at **`5.0+` years** and **`20+` breakdowns**. Units clustering in the upper-right critical quadrant (`FT-010`, `FT-002`, `FT-020`, `FT-025`, `FT-030`, `FT-043`) drive disproportionate repair costs and route disruptions.

### 3. Priority Maintenance Watchlist
| Unit | Model | Status | Risk Tier | Age | Breakdowns | Orders Served | OTD % | Avg Transit |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **FT-010** | Freightliner M2 | **Active** | **● Critical** | 5.0 yrs | **28** | **839** | 79.2% | 35.5h |
| **FT-002** | Freightliner M2 | Maintenance | ● Critical | 5.2 yrs | 25 | 681 | **77.2%** | 37.1h |
| **FT-020** | Freightliner M2 | Maintenance | ● Critical | 6.8 yrs | 24 | 670 | 81.9% | 34.9h |
| **FT-025** | Ram ProMaster | Maintenance | ● Critical | 5.8 yrs | 23 | 696 | 78.5% | 35.6h |
| **FT-030** | Ford F-150 | Maintenance | ● Critical | 6.7 yrs | 22 | 658 | **76.6%** | 37.2h |

---

## Recommended CEO Actions
1. **Immediate Dispatch Pull (`FT-010`):** Pull **`FT-010`** (`28` breakdowns, `839` orders) off active routes for preventive overhaul or retirement before an inevitable in-transit failure.
2. **Standardize Procurement on Proven Models:** Shift upcoming fleet replacement budgets toward **`Mercedes Sprinter`** (`100%` active across `9` units) and phase out aging `Freightliner M2`, `Ford F-150`, and `Ram ProMaster` units older than `5.5` years.
3. **Retire vs. Repair Rule:** Set an automatic CapEx replacement trigger for any asset crossing **`22+` cumulative breakdowns and `5.5+` years of age** (`FT-002`, `FT-020`, `FT-025`, `FT-030`).
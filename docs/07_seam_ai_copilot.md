# 07 // Seam AI Copilot — Executive Intelligence Brief

**Prepared by:** Seam Analytics  
**Audience:** Chief Executive Officer, COO, CFO & Operations Leadership  
**Live Module:** [#ai — Open Seam AI Copilot](https://ryadulseam.github.io/seam-logistics-control-tower/#ai)  
**Scope:** Natural-language analyst grounded on `27,979` Texas orders • `6` hubs • `45` vehicles • `55` drivers

![Seam AI Copilot Dashboard](../powerbi/images/AI_Copilot_dashboard.png)

---

## Executive Summary

**Seam AI Copilot** is a zero-cost, data-grounded executive analyst built directly into the Seam Analytics control tower. Ask a question in plain English — about a Texas hub, a specific truck like `FT-010`, a driver like `Karen Smith`, the 24-month OTD trend, or a turnaround plan — and it responds instantly with audited metrics, a plain-English diagnosis, an interactive Chart.js visual, and clickable follow-up questions.

> **Bottom Line Up Front:** Unlike generic AI chatbots, Seam AI is **deterministic and 100% grounded** on the cleaned `telemetry_summary.json` dataset (`27,979` orders). There is **no external LLM API, no API key, no per-query cost, and no operational query data leaving the page** — a CEO can ask *"Which Texas hub has the worst bottleneck?"* in a board meeting and get a defensible, audited answer with a live chart in under a second.

---

## What the CEO Sees on Screen

* **Executive Quick Prompts sidebar:** Branded `✦ SEAM AI • Executive Copilot` panel with `Operations Intelligence` guidance and **six one-click prompts** covering the questions CEOs ask most.
* **Live analyst chat workspace:** Header `SEAM AI ANALYST • Grounded on 27,979 Texas Orders`, `Clear Chat` reset, accessible live message log, text input (`Ask Seam AI...`) and the `Ask Seam AI ✦` send action.
* **Grounded answer cards:** Every response includes a bold diagnosis headline, concise key figures, bullet takeaways, optional chart, and context-aware follow-up chips.
* **Interactive visuals:** Chart.js `bar` and `line` charts with hover tooltips and proper units (`%`, `★`, `BD`), rendered inline with the answer.
* **Distraction-free mode:** Add `"no chart"`, `"without chart"`, `"text only"`, or `"hide chart"` to any question for a fast verbal briefing without visuals.

---

## Six One-Click Executive Prompts (All Grounded in Live Telemetry)

| # | Quick Prompt | Seam AI Response (Verified Data) | Visual |
| :---: | :--- | :--- | :---: |
| 1 | 📍 **Which Texas hub has the worst bottleneck?** | Identifies **Austin Hub** as the lowest OTD (`78.7%`, `21.3%` delay across `4,065` orders) vs. benchmark **El Paso Hub** (`81.2%`), notes `2.8%` average utilization across `1,380` rated units, and issues the turnaround plan (`FT-010`, Mercedes Sprinter, Contract capacity). | 6-hub OTD bar chart |
| 2 | 🚛 **Show critical breakdown units &amp; model reliability** | `12 of 45` vehicles are in Maintenance (`73.3%` availability); **Vehicle Breakdown** is the #1 delay driver (`594` delays); **FT-010** (`Freightliner M2`) is still **Active** with `28` breakdowns across `839` orders; **Mercedes Sprinter** leads with `100%` active availability across `9` units. | Top-7 vehicles by breakdowns |
| 3 | 👤 **Compare Contract vs Full-time driver OTD** | **Contract** drivers lead on-time execution; `Full-time` (`47` drivers) and `Part-time` (`6`) trail; top performer **Joseph Thompson** posts `82.9%` OTD at `4.0 ★`; flags `4` drivers at `≤ 2 ★`, including **Karen Smith** (`1.0 ★`) despite `81.5%` OTD. | Avg OTD by employment tier |
| 4 | 📈 **Show 24-month OTD % trend** | 24-month OTD ranges from **`77.3%`** to **`82.0%`** with volume steady near `~1,165` orders/month; peak is **Jun 2023** (`82.0%`), weakest is **Nov 2024** (`77.3%`, `248` delayed orders). | 24-month OTD line chart |
| 5 | ⭐ **Impact of >48h delays on CSAT** | CSAT holds at **`4.29–4.32 ★`** for deliveries within 48 hours, then drops to **`3.94 ★`** beyond 48 hours — a **-0.35 ★ cliff** that directly threatens repeat business. | CSAT by speed-tier bar chart |
| 6 | 🎯 **3-Point CEO Plan to lift OTD > 85%** | Delivers the turnaround plan anchored on three levers: pull **FT-010** (`28` breakdowns), standardize purchases on **Mercedes Sprinter**, and expand **Contract** driver capacity (`81.5%` OTD) — while deferring warehouse CapEx at `2.8%` utilization. | 6-hub OTD bar chart |

---

## Natural-Language Lookups & Coverage

| Question Type | Example Query | What Seam AI Delivers |
| :--- | :--- | :--- |
| **Specific Vehicle** | `Tell me about FT-010` | `Active` (Freightliner M2), `28` cumulative breakdowns over `5.0` years, `839` orders, `79.2%` OTD, `35.5h` avg transit + immediate overhaul recommendation; chart vs. fleet average (`11.9` BD) and max alert threshold (`20`). |
| **Specific Driver** | `Tell me about Karen Smith` | `Full-time`, `1` year tenure, `81.5%` OTD across `412` orders, `4.23 ★` CSAT, internal rating `1.0 ★` flagged for supervisor coaching; OTD vs. network average chart. |
| **Specific Hub** | `How is Houston Hub doing?` | `6,875` orders (`9.4/day`), `79.9%` OTD, `20.1%` delay rate, `2.5%` utilization of `380` rated capacity, `1.99h` dock processing, `35.8h` avg transit, `4.17 ★` CSAT; OTD vs. network & El Paso benchmark chart. |
| **Root Causes** | `Show top delay root causes` | `5,656` delays (`20.4%`), led by **Vehicle Breakdown (`594`)**, **Road Construction (`588`)**, **Package Sorting Error (`585`)**, plus Driver Unavailable, Hub Processing, Severe Weather; Top-6 bar chart. |
| **Fleet / Models** | `Show critical breakdown units & model reliability` | Fleet availability, top breakdown units, model benchmark, and watchlist with bar chart. |
| **Workforce / Drivers** | `Compare Contract vs Full-time driver OTD` | Tier performance averages, top performer, coaching watchlist, and bar chart. |
| **Trends &amp; CSAT** | `Show the 24-month OTD % trend` / `48h CSAT impact` | Time-series or speed-tier analysis with line/bar chart. |
| **Greetings &amp; Help** | `hi`, `what can you do` | Rotating executive welcome, capability summary, and suggested next questions (no chart). |
| **Text-Only Briefing** | `No chart: best driver` | Same grounded answer and metrics with all chart rendering suppressed. |

---

## Executive Value & Business Case

| Business Pain | How Seam AI Copilot Solves It | Measurable Value |
| :--- | :--- | :--- |
| **Analyst bottleneck** | Executives ask questions directly; no ad-hoc SQL, dashboard tickets, or waiting for Monday's report. | Minutes-to-answer becomes seconds; analysts focus on high-value modeling. |
| **AI trust &amp; hallucination risk** | Deterministic rules read only the audited telemetry file — every metric is traceable to the `27,979`-order dataset. | Board-defensible answers; no invented numbers, no prompt leakage. |
| **Software &amp; API cost** | Pure client-side JavaScript + static JSON; no LLM tokens, no servers, no keys. | **$0 hosting and $0 per-query cost** on GitHub Pages / inside Power BI. |
| **Data governance** | Query data never leaves the browser or iframe, and there is no third-party analytics call. | Sensitive operational data stays inside your Power BI / web perimeter. |
| **Field-to-boardroom speed** | `"no chart"` mode gives a quick verbal briefing; chart mode gives a projector-ready visual. | One tool fits stand-ups, exec reviews, and customer SLA conversations. |

---

## Engineering Reliability Notes (For CIO / IT Due Diligence)

* **Power BI iframe sandbox safe:** The module was specifically hardened for Power BI's HTML Content sandbox, which blocks native form submission (`allow-forms` absent). Chat send is triggered by a direct `type="button"` click handler and an Enter `keydown` handler on a `role="group"` container — verified inside the live Power BI Desktop page and standalone browser.
* **Resilient UX:** `isThinking` state prevents duplicate submissions, button shows `Thinking...`, input refocuses automatically, `Clear Chat` restores the welcome state, and both telemetry-load and query exceptions render a clear fallback message.
* **Accessibility:** `role="log"` / `aria-live="polite"` conversation region, labeled input and action buttons, keyboard send with Enter, and high-contrast Day/Night theming.
* **Same data as the 3D Twin &amp; Power BI suite:** All modules read the same cleaned dataset (`27,979` orders / `6` hubs / `45` vehicles / `55` drivers), so the AI, 3D Twin, and Power BI report never disagree.

---

## 5-Minute CEO Demo Flow (AI Copilot Script)

1. **0:00–0:45 — Open `#ai`:** Show the single-shell polish; point out `Grounded on 27,979 Texas Orders` and six executive quick prompts.
2. **0:45–1:45 — Click prompt #1:** *"Austin Hub is the worst at 78.7% OTD — and only 2.8% of warehouse capacity is used. We don't need new buildings; we need to fix execution."*
3. **1:45–2:45 — Type `Tell me about FT-010`:** *"Seam AI immediately finds the single riskiest truck — 28 breakdowns, still Active, 839 orders. That is a board-level risk surfaced in one second."*
4. **2:45–3:30 — Type `Tell me about Karen Smith`:** *"It also connects people metrics — 81.5% OTD and 4.23 CSAT, but a 1.0★ internal rating. It flags the coaching conversation before turnover happens."*
5. **3:30–4:15 — Click prompt #5 (CSAT cliff):** *"Every delivery past 48 hours costs 0.35 stars of customer satisfaction. This is why SLA compliance is a revenue metric, not just an ops metric."*
6. **4:15–5:00 — Type `No chart: compare drivers`:** Show the text-only answer, then close: *"Same audited data as Power BI, zero API cost, zero operational data leaving your environment — ready to run on your data."*

---

## Recommended Next Steps
1. **Run the 5-minute live demo:** Open `#ai` and walk through prompts #1, #2, #5, and `FT-010` — the highest-impact sequence for an executive audience.
2. **Pilot on your data:** Replace `telemetry_summary.json` with one region or lane extract from your TMS/WMS to demonstrate your own hubs, fleet, and drivers.
3. **Pair with the 3D Twin &amp; Power BI suite:** Use the 3D World for visual storytelling, the AI Copilot for instant Q&amp;A, and Power BI `Order_Deep_Dive` for order-level proof.

---

## Explore Next
* ✦ **[Open the Live Seam AI Copilot →](https://ryadulseam.github.io/seam-logistics-control-tower/#ai)**
* 🌐 **[06 // 3D Texas Operations World — Digital Twin Brief →](06_3d_twin_operations_world.md)**
* 📊 **[Back to the Full Seam Analytics Control Tower →](../README.md)**

*Next step: [Connect on LinkedIn](https://www.linkedin.com/in/ryadulseam-data) to schedule a 15-minute executive walkthrough on your own operational data.*

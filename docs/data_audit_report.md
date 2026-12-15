Data Audit & Cleaning Report - Seam Analytics
============================================================

1. SET-MATCH COUNTS
----------------------------------------
   Orders[driver_id] in Drivers[driverid]: 56 matching IDs
   Orders[driver_id] non-matching: 0
   Orders[vehicle_name] in Vehicles[vehicle_code]: 42 matching names
   Orders[vehicle_name] non-matching: 0
   Orders[hub_name] in Hubs[hubname]: 7 matching names
   Orders[hub_name] non-matching: 0
   Orders unique values count: 3
     '': 0
     'Cancelled': 252
     'Delivered': 27727
   Missing Actual Delivery Date: 0/27980 (0.0%)
   Consistency: INCONSISTENT

2. DATA CLEANING SUMMARY
----------------------------------------
   Parsed dates to ISO format (YYYY-MM-DD)
   Cleaned headers to snake_case
   Dropped Driver Name from orders (keeping Driver ID as FK)
   Saved 4 cleaned CSVs to data/cleaned/

3. KEY FINDINGS
----------------------------------------
   • Only 56 / 55 Driver IDs match between Orders and Drivers
   • Only 42 / 41 Vehicle Names match between Orders and Vehicles
   • Only 7 / 6 Hub Names match between Orders and Hubs
   • Date format in Orders: DD-MM-YYYY, parsed to ISO YYYY-MM-DD
   • 0 missing delivery dates, consistently for inconsistent non-delivered orders
   • 27979 orders have valid Driver IDs (1-55) but mismatched names
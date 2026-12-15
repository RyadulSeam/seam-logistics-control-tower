#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Data Cleaning Script for Seam Analytics project.
Reads CSVs from data/raw/ (UTF-16 BOM aware), strips whitespace,
prints set-match counts, and saves cleaned CSVs to data/cleaned/.
"""

import pandas as pd
import os
import re
from datetime import datetime

#%%
def read_csv_utf16aware(filepath):
    """Read CSV file handling UTF-16 BOM and mixed delimiters/encoding."""
    with open(filepath, 'rb') as f:
        raw = f.read()

    # Remove UTF-16 BOM if present
    if raw.startswith(b'\xff\xfe') or raw.startswith(b'\xfe\xff'):
        raw = raw[2:]

    # Try different encodings
    for encoding in ['utf-8', 'cp1252', 'latin1', 'iso-8859-1']:
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        text = raw.decode('latin1', errors='replace')

    # The CSV appears to have varying delimiters - try both comma and tab
    # Check if tab-delimited by examining first few lines
    lines = text.split('\n')
    while lines and not lines[-1].strip():
        lines = lines[:-1]

    if not lines:
        return pd.DataFrame()

    header_line = lines[0]

    # Determine delimiter: if header has more tab-separated fields than comma-separated
    if header_line.count('\t') > header_line.count(','):
        delimiter = '\t'
    else:
        delimiter = ','

    # Parse header
    headers = [h.strip() for h in header_line.split(delimiter)]

    # Parse data rows
    data = []
    for line in lines[1:]:
        if not line.strip():
            continue
        # Handle both delimiters in the same file
        if delimiter == '\t':
            row = [cell.strip() for cell in line.split('\t')]
        else:
            row = [cell.strip() for cell in line.split(',')]

        # Pad or truncate to match header length
        if len(row) < len(headers):
            row.extend([''] * (len(headers) - len(row)))
        elif len(row) > len(headers):
            row = row[:len(headers)]
        data.append(row)

    if not data:
        return pd.DataFrame(columns=headers)

    df = pd.DataFrame(data, columns=headers)
    return df

#%%
# Load data with UTF-16 awareness
print("Loading CSV files (UTF-16 aware)...")
df_orders = read_csv_utf16aware("data/raw/Orders.csv")
df_drivers = read_csv_utf16aware("data/raw/Drivers.csv")
df_vehicles = read_csv_utf16aware("data/raw/Vehicles.csv")
df_hubs = read_csv_utf16aware("data/raw/Hubs.csv")

#%%
# Clean column names: remove null bytes and strip whitespace
print("\nCleaning column names (removing null bytes and whitespace)...")

# For each dataframe, strip null bytes and whitespace from column names
def clean_column_names(df):
    new_cols = []
    for col in df.columns:
        # Convert to string, remove null bytes, strip whitespace
        col_str = str(col).replace('\x00', '')
        col_str = col_str.strip()
        new_cols.append(col_str)
    df.columns = new_cols
    return df

df_orders = clean_column_names(df_orders)
df_drivers = clean_column_names(df_drivers)
df_vehicles = clean_column_names(df_vehicles)
df_hubs = clean_column_names(df_hubs)

print(f"   Orders columns: {df_orders.columns.tolist()}")
print(f"   Drivers columns: {df_drivers.columns.tolist()}")
print(f"   Vehicles columns: {df_vehicles.columns.tolist()}")
print(f"   Hubs columns: {df_hubs.columns.tolist()}")

print(f"Orders shape: {df_orders.shape}")
print(f"Drivers shape: {df_drivers.shape}")
print(f"Vehicles shape: {df_vehicles.shape}")
print(f"Hubs shape: {df_hubs.shape}")

#%%
# 1. Strip whitespace from all string columns and headers
print("\n1. Stripping whitespace from all string columns and headers...")

# Strip column names
df_orders.columns = [str(col).strip() for col in df_orders.columns]
df_drivers.columns = [str(col).strip() for col in df_drivers.columns]
df_vehicles.columns = [str(col).strip() for col in df_vehicles.columns]
df_hubs.columns = [str(col).strip() for col in df_hubs.columns]

# Strip string values in all columns (including embedded NUL bytes from UTF-16)
print("   Stripping embedded NUL bytes and whitespace from string values...")
for df in [df_orders, df_drivers, df_vehicles, df_hubs]:
    for col in df.columns:
        df[col] = df[col].apply(
            lambda x: x.strip().replace('\x00', '') if isinstance(x, str) else x
        )

print(f"   Orders columns: {df_orders.columns.tolist()}")
print(f"   Drivers columns: {df_drivers.columns.tolist()}")
print(f"   Vehicles columns: {df_vehicles.columns.tolist()}")
print(f"   Hubs columns: {df_hubs.columns.tolist()}")

#%%
# 2. Print exact .isin() set-match counts
print("\n2. Set-match counts using .isin()...")

# A. Orders[Driver ID] in Drivers[DriverID] (ID only)
orders_driver_ids = set(str(x).strip() for x in df_orders["Driver ID"].tolist())
drivers_driver_ids = set(str(x).strip() for x in df_drivers["DriverID"].tolist())
driver_id_matches = orders_driver_ids & drivers_driver_ids
driver_id_non_matches = orders_driver_ids - drivers_driver_ids

print(f"\n   Orders[Driver ID] in Drivers[DriverID] (ID only):")
print(f"   Matching IDs: {len(driver_id_matches)}")
print(f"   Non-matching IDs: {len(driver_id_non_matches)}")
if driver_id_non_matches:
    print(f"   Non-matching ID examples: {list(driver_id_non_matches)[:5]}")

# B. Orders[Vehicle Name] in Vehicles[Vehicle Code]
orders_vehicle_names = set(str(x).strip() for x in df_orders["Vehicle Name"].tolist())
vehicles_vehicle_codes = set(str(x).strip() for x in df_vehicles["Vehicle Code"].tolist())
vehicle_name_matches = orders_vehicle_names & vehicles_vehicle_codes
vehicle_name_non_matches = orders_vehicle_names - vehicles_vehicle_codes

print(f"\n   Orders[Vehicle Name] in Vehicles[Vehicle Code]:")
print(f"   Matching names: {len(vehicle_name_matches)}")
print(f"   Non-matching names: {len(vehicle_name_non_matches)}")
if vehicle_name_non_matches:
    print(f"   Non-matching name examples: {list(vehicle_name_non_matches)[:5]}")

# C. Orders[Hub Name] in Hubs[HubName]
orders_hub_names = set(str(x).strip() for x in df_orders["Hub Name"].tolist())
hubs_hub_names = set(str(x).strip() for x in df_hubs["HubName"].tolist())
hub_name_matches = orders_hub_names & hubs_hub_names
hub_name_non_matches = orders_hub_names - hubs_hub_names

print(f"\n   Orders[Hub Name] in Hubs[HubName]:")
print(f"   Matching names: {len(hub_name_matches)}")
print(f"   Non-matching names: {len(hub_name_non_matches)}")
if hub_name_non_matches:
    print(f"   Non-matching name examples: {list(hub_name_non_matches)[:5]}")

# D. Unique values of Orders[Order Status] and check if missing Actual Delivery Date
#    happens only for non-delivered orders
print(f"\n   Orders[Order Status] unique values:")
order_statuses = df_orders["Order Status"].unique().tolist()
for status in sorted(order_statuses, key=lambda s: str(s).lower()):
    count = (df_orders["Order Status"] == status).sum()
    print(f"     '{status}': {count} orders")

print(f"\n   Missing Actual Delivery Date analysis:")
missing_delivery = df_orders["Actual Delivery Date"].isna().sum()
total_orders = len(df_orders)
print(f"   Total missing Actual Delivery Date: {missing_delivery}/{total_orders} ({missing_delivery/total_orders*100:.1f}%)")

# Check if missing delivery is only for non-delivered orders
delivered_mask = df_orders["Order Status"].astype(str).str.strip().str.lower() == "delivered"
not_delivered = ~delivered_mask
missing_delivered = df_orders.loc[delivered_mask, "Actual Delivery Date"].isna().sum()
missing_not_delivered = df_orders.loc[not_delivered, "Actual Delivery Date"].isna().sum()

print(f"   Missing delivery date for 'Delivered' orders: {missing_delivered}")
print(f"   Missing delivery date for non-'Delivered' orders: {missing_not_delivered}")

if missing_delivered == 0 and missing_not_delivered > 0:
    print("   [OK] CONSISTENT: Missing delivery dates only occur for non-delivered orders")
    consistency_status = "CONSISTENT"
else:
    print("   [X] INCONSISTENT: Delivery date missing pattern doesn't match order status")
    consistency_status = "INCONSISTENT"

#%%
# 3. Data cleaning and standardization
print("\n3. Standardizing and cleaning data...")

# A. Parse dates to ISO format (YYYY-MM-DD)
print("\n   Parsing dates to ISO format...")

# Orders date columns
for date_col in ["Order Date", "Actual Delivery Date"]:
    if date_col in df_orders.columns:
        parsed_dates = []
        for d in df_orders[date_col]:
            if pd.isna(d) or str(d).strip() == '':
                parsed_dates.append(None)
            else:
                d_str = str(d).strip()
                # Try various date formats
                parsed = None
                for fmt in ["%d-%m-%Y", "%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d"]:
                    try:
                        parsed_dt = datetime.strptime(d_str, fmt)
                        parsed = parsed_dt.strftime("%Y-%m-%d")
                        break
                    except ValueError:
                        continue
                if parsed is None:
                    # Try pandas inference
                    try:
                        parsed_dt = pd.to_datetime(d_str, dayfirst=True)
                        parsed = parsed_dt.strftime("%Y-%m-%d")
                    except:
                        parsed = d_str  # Keep original if all fail
                parsed_dates.append(parsed)
        df_orders[date_col] = parsed_dates

# Drivers Hire Date
if "Hire Date" in df_drivers.columns:
    parsed_dates = []
    for d in df_drivers["Hire Date"]:
        if pd.isna(d) or str(d).strip() == '':
            parsed_dates.append(None)
        else:
            d_str = str(d).strip()
            parsed = None
            for fmt in ["%d-%m-%Y", "%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d"]:
                try:
                    parsed_dt = datetime.strptime(d_str, fmt)
                    parsed = parsed_dt.strftime("%Y-%m-%d")
                    break
                except ValueError:
                    continue
            if parsed is None:
                try:
                    parsed_dt = pd.to_datetime(d_str, dayfirst=True)
                    parsed = parsed_dt.strftime("%Y-%m-%d")
                except:
                    parsed = d_str
            parsed_dates.append(parsed)
    df_drivers["Hire Date"] = parsed_dates

# B. Clean headers to snake_case
print("\n   Cleaning headers to snake_case...")

def clean_header(header):
    """Clean header: lowercase, replace spaces with underscore, remove special chars."""
    h = str(header).strip().lower()
    # Replace multiple spaces/underscores with single underscore
    h = re.sub(r'[\s_]+', '_', h)
    # Remove leading/trailing underscores
    h = h.strip('_')
    # Remove any non-alphanumeric except underscore
    h = re.sub(r'[^a-z0-9_]', '', h)
    return h

# Apply snake_case cleaning to all dataframes
for df_name, df in [("orders", df_orders), ("drivers", df_drivers),
                     ("vehicles", df_vehicles), ("hubs", df_hubs)]:
    df.columns = [clean_header(col) for col in df.columns]
    print(f"   {df_name} headers: {df.columns.tolist()}")

# Update references after snake_case rename
df_orders = df_orders
df_drivers = df_drivers
df_vehicles = df_vehicles
df_hubs = df_hubs

# C. Handle Driver ID matching - keep Driver ID as FK, drop redundant Driver Name
print("\n4. Driver ID reference integrity check...")

# Use snake_case column name
unique_order_driver_ids = df_orders["driver_id"].nunique()
print(f"   Unique Driver IDs in Orders: {unique_order_driver_ids}")

# Check which Driver IDs from orders exist in Drivers
driver_id_set_orders = set(str(x).strip() for x in df_orders["driver_id"].tolist())
driver_id_set_drivers = set(str(x).strip() for x in df_drivers["driverid"].tolist())
common_driver_ids = driver_id_set_orders & driver_id_set_drivers
print(f"   Driver IDs in both Orders and Drivers: {len(common_driver_ids)}")

# Check for cases where Driver ID matches but Name differs
mismatched_names = []
for _, row in df_orders.iterrows():
    oid = str(row["driver_id"]).strip()
    oname = str(row["driver_name"]).strip()
    if oid in driver_id_set_drivers:
        matching_drivers = df_drivers[df_drivers["driverid"].astype(str).str.strip() == oid]
        if len(matching_drivers) > 0:
            driver_name_from_df = matching_drivers.iloc[0]["drivername"]
            if oname != driver_name_from_df:
                mismatched_names.append({
                    "order_id": row.get("order_id", "N/A"),
                    "driver_id": oid,
                    "driver_name": oname,
                    "drivers_db_name": str(driver_name_from_df)
                })

if mismatched_names:
    print(f"   Driver ID matches but Name differs in {len(mismatched_names)} orders")
    print(f"   First 5 mismatches:")
    for m in mismatched_names[:5]:
        print(f"     Order {m['order_id']}: ID={m['driver_id']}, Order Name='{m['driver_name']}', DB Name='{m['drivers_db_name']}'")
else:
    print("   No Driver ID/Name mismatches found")

# D. Drop Driver Name from orders if ID is the FK (per task requirement)
print("\n5. Applying Driver Name drop rule...")

# Rule: If Orders[Driver ID] matches Drivers[DriverID] (1..55) while names differ,
# keep Driver ID as the foreign key and drop redundant Driver Name from orders.csv

# Get the set of valid DriverIDs (1 through 55)
valid_driver_ids = set(str(i) for i in range(1, 56))
print(f"   Valid DriverIDs range: 1-55, valid set size: {len(valid_driver_ids)}")

# Check how many orders have Driver IDs in the valid range
orders_with_valid_id = df_orders["driver_id"].astype(str).apply(
    lambda x: x in valid_driver_ids
).sum()
print(f"   Orders with Driver ID in range 1-55: {orders_with_valid_id}/{len(df_orders)}")

# Check for name mismatches within valid IDs
name_mismatch_in_valid = 0
for _, row in df_orders.iterrows():
    oid = str(row["driver_id"]).strip()
    oname = str(row["driver_name"]).strip()
    if oid in valid_driver_ids:
        matching_drivers = df_drivers[df_drivers["driverid"].astype(str).str.strip() == oid]
        if len(matching_drivers) > 0:
            driver_name_from_df = matching_drivers.iloc[0]["drivername"]
            if oname != driver_name_from_df:
                name_mismatch_in_valid += 1

print(f"   Orders with valid ID but name mismatch: {name_mismatch_in_valid}")

# Drop Driver Name column from orders (per task specification)
if "driver_name" in df_orders.columns:
    print("   Dropping 'driver_name' from orders.csv (keeping driver_id as FK)")
    df_orders = df_orders.drop(columns=["driver_name"])
    print("   [OK] driver_name column removed")

#%%
# 4. Drop rows with null order_id or empty order_status, then save cleaned CSVs
print("\n4. Dropping rows with null order_id or empty order_status...")

# Drop rows where order_id is null/empty or order_status is empty ''
initial_rows = len(df_orders)

# Identify rows to drop: order_id is null/empty OR order_status is empty ''
mask_order_id_null = df_orders["order_id"].isna() | (df_orders["order_id"].astype(str).str.strip() == '')

# Fix: use .str accessor for pandas Series strip()
mask_order_status_empty = df_orders["order_status"].astype(str).str.strip() == ''

rows_to_drop = mask_order_id_null | mask_order_status_empty
rows_dropped = int(mask_order_id_null.sum() + mask_order_status_empty.sum() - (mask_order_id_null & mask_order_status_empty).sum())

print(f"   Rows with null/empty order_id: {mask_order_id_null.sum()}")
print(f"   Rows with empty order_status: {mask_order_status_empty.sum()}")
print(f"   Overlap (both conditions): {int((mask_order_id_null & mask_order_status_empty).sum())}")
print(f"   Total rows dropped: {rows_dropped}")

df_orders = df_orders[~rows_to_drop].reset_index(drop=True)
print(f"   Rows after dropping: {len(df_orders)} (dropped {rows_dropped}/{initial_rows})")

# Ensure missing dates are saved as true empty/null values (NOT 'NaT' or 'nan' strings)
print("\n   Ensuring missing dates are true empty/null values...")
for date_col in ["order_date", "actual_delivery_date"]:
    if date_col in df_orders.columns:
        # Replace NaT/nan string values with None/empty
        df_orders[date_col] = df_orders[date_col].apply(
            lambda x: None if str(x).strip().lower() in ('nat', 'nan', '') else x
        )

# Also ensure driver_id, vehicle_name, hub_name columns have proper null handling
for col in ["driver_id", "vehicle_name", "hub_name"]:
    if col in df_orders.columns:
        df_orders[col] = df_orders[col].apply(
            lambda x: None if (str(x).strip().lower() in ('nan', 'nat', '') or x is None) else x
        )

print("   + Missing dates ensured as true empty/null values")

#%%
# 5. Print column names and set-match percentages
print("\n5. Printing column names and set-match percentages...")

# Print column names of all 4 cleaned CSVs
print(f"\n   orders.csv columns: {df_orders.columns.tolist()}")
print(f"   drivers.csv columns: {df_drivers.columns.tolist()}")
print(f"   vehicles.csv columns: {df_vehicles.columns.tolist()}")
print(f"   hubs.csv columns: {df_hubs.columns.tolist()}")

# Calculate set-match percentages
orders_driver_ids = set(str(x).strip() for x in df_orders["driver_id"].tolist())
drivers_driver_ids = set(str(x).strip() for x in df_drivers["driverid"].tolist())
common_driver_ids = orders_driver_ids & drivers_driver_ids
driver_id_pct = len(common_driver_ids) / len(orders_driver_ids) * 100 if orders_driver_ids else 0

orders_vehicle_names = set(str(x).strip() for x in df_orders["vehicle_name"].tolist())
vehicles_vehicle_codes = set(str(x).strip() for x in df_vehicles["vehicle_code"].tolist())
common_vehicle = orders_vehicle_names & vehicles_vehicle_codes
vehicle_pct = len(common_vehicle) / len(orders_vehicle_names) * 100 if orders_vehicle_names else 0

orders_hub_names = set(str(x).strip() for x in df_orders["hub_name"].tolist())
hubs_hub_names = set(str(x).strip() for x in df_hubs["hubname"].tolist())
common_hub = orders_hub_names & hubs_hub_names
hub_pct = len(common_hub) / len(orders_hub_names) * 100 if orders_hub_names else 0

print(f"\n   Set-match percentages:")
print(f"   driver_id in drivers.csv: {len(common_driver_ids)}/{len(orders_driver_ids)} ({driver_id_pct:.1f}%)")
print(f"   vehicle_name in vehicles.csv: {len(common_vehicle)}/{len(orders_vehicle_names)} ({vehicle_pct:.1f}%)")
print(f"   hub_name in hubs.csv: {len(common_hub)}/{len(orders_hub_names)} ({hub_pct:.1f}%)")

#%%
# 6. Save cleaned CSVs to data/cleaned/
print("\n6. Saving cleaned data to data/cleaned...")

os.makedirs("data/cleaned", exist_ok=True)

# Ensure dates are properly formatted before saving - convert None to empty string for CSV
for date_col in ["order_date", "actual_delivery_date"]:
    if date_col in df_orders.columns:
        df_orders[date_col] = df_orders[date_col].apply(
            lambda x: '' if x is None else str(x)
        )

df_orders.to_csv("data/cleaned/orders.csv", index=False, encoding="utf-8")
df_drivers.to_csv("data/cleaned/drivers.csv", index=False, encoding="utf-8")
df_vehicles.to_csv("data/cleaned/vehicles.csv", index=False, encoding="utf-8")
df_hubs.to_csv("data/cleaned/hubs.csv", index=False, encoding="utf-8")

print("   [OK] data/cleaned/drivers.csv")
print("   [OK] data/cleaned/hubs.csv")
print("   [OK] data/cleaned/orders.csv")
print("   [OK] data/cleaned/vehicles.csv")

#%%
# 5. Generate summary report
print("\n" + "=" * 60)
print("SUMMARY REPORT")
print("=" * 60)

report_lines = []
report_lines.append("Data Audit & Cleaning Report - Seam Analytics")
report_lines.append("=" * 60)
report_lines.append("")

report_lines.append("1. SET-MATCH COUNTS")
report_lines.append("-" * 40)
report_lines.append(f"   Orders[driver_id] in Drivers[driverid]: {len(driver_id_matches)} matching IDs")
report_lines.append(f"   Orders[driver_id] non-matching: {len(driver_id_non_matches)}")
report_lines.append(f"   Orders[vehicle_name] in Vehicles[vehicle_code]: {len(vehicle_name_matches)} matching names")
report_lines.append(f"   Orders[vehicle_name] non-matching: {len(vehicle_name_non_matches)}")
report_lines.append(f"   Orders[hub_name] in Hubs[hubname]: {len(hub_name_matches)} matching names")
report_lines.append(f"   Orders[hub_name] non-matching: {len(hub_name_non_matches)}")
report_lines.append(f"   Orders unique values count: {len(order_statuses)}")
for status in sorted(order_statuses, key=lambda s: str(s).lower()):
    count = (df_orders["order_status"] == status).sum()
    report_lines.append(f"     '{status}': {count}")
report_lines.append(f"   Missing Actual Delivery Date: {missing_delivery}/{total_orders} ({missing_delivery/total_orders*100:.1f}%)")
report_lines.append(f"   Consistency: {consistency_status}")

report_lines.append("")
report_lines.append("2. DATA CLEANING SUMMARY")
report_lines.append("-" * 40)
report_lines.append(f"   Parsed dates to ISO format (YYYY-MM-DD)")
report_lines.append(f"   Cleaned headers to snake_case")
report_lines.append(f"   Dropped Driver Name from orders (keeping Driver ID as FK)")
report_lines.append(f"   Saved 4 cleaned CSVs to data/cleaned/")

report_lines.append("")
report_lines.append("3. KEY FINDINGS")
report_lines.append("-" * 40)
report_lines.append(f"   • Only {len(driver_id_matches)} / {len(orders_driver_ids)} Driver IDs match between Orders and Drivers")
report_lines.append(f"   • Only {len(vehicle_name_matches)} / {len(orders_vehicle_names)} Vehicle Names match between Orders and Vehicles")
report_lines.append(f"   • Only {len(hub_name_matches)} / {len(orders_hub_names)} Hub Names match between Orders and Hubs")
report_lines.append(f"   • Date format in Orders: DD-MM-YYYY, parsed to ISO YYYY-MM-DD")
report_lines.append(f"   • {missing_delivery} missing delivery dates, consistently for {consistency_status.lower()} non-delivered orders")
report_lines.append(f"   • {name_mismatch_in_valid} orders have valid Driver IDs (1-55) but mismatched names")

report_content = "\n".join(report_lines)

# Write summary to docs/data_audit_report.md
with open("docs/data_audit_report.md", "w", encoding="utf8") as f:
    f.write(report_content)

print(f"\nReport written to docs/data_audit_report.md")
print(f"\n{report_content}")

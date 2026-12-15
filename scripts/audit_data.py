#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Data Audit Script for Seam Analytics project.
Inspects all files in data/raw/ and generates summary statistics.
"""

import sys
import os
import pandas as pd
from datetime import datetime
from io import StringIO

def read_csv_file(filepath):
    """Read CSV file handling UTF-16 BOM and encoding issues."""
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

    # Parse CSV
    lines = text.split('\n')
    # Remove empty trailing lines
    while lines and not lines[-1].strip():
        lines = lines[:-1]

    if not lines:
        return pd.DataFrame()

    # First line is header
    header = lines[0].split(',')
    data_lines = []
    for line in lines[1:]:
        if line.strip():
            data_lines.append(line.split(','))

    if not data_lines:
        return pd.DataFrame(columns=header)

    df = pd.DataFrame(data_lines, columns=header)
    # Strip whitespace from column names
    df.columns = [col.strip() for col in df.columns]
    return df

# Load data
df_orders = read_csv_file("data/raw/Orders.csv")
df_drivers = read_csv_file("data/raw/Drivers.csv")
df_vehicles = read_csv_file("data/raw/Vehicles.csv")

report_lines = []
report_lines.append("Data Audit Report")
report_lines.append("=" * 40)
report_lines.append("")

# Summary statistics
report_lines.append("1. Summary Statistics")
report_lines.append("-" * 40)
report_lines.append(f"Orders rows: {len(df_orders)}")
report_lines.append(f"Orders columns: {len(df_orders.columns)}")
report_lines.append(f"Drivers rows: {len(df_drivers)}")
report_lines.append(f"Drivers columns: {len(df_drivers.columns)}")
report_lines.append(f"Vehicles rows: {len(df_vehicles)}")
report_lines.append(f"Vehicles columns: {len(df_vehicles.columns)}")
report_lines.append("")

report_lines.append("2. Column Names")
report_lines.append("-" * 40)
report_lines.append("Orders: " + ", ".join(df_orders.columns.tolist()))
report_lines.append("Drivers: " + ", ".join(df_drivers.columns.tolist()))
report_lines.append("Vehicles: " + ", ".join(df_vehicles.columns.tolist()))
report_lines.append("")

report_lines.append("3. Date Format Patterns")
report_lines.append("-" * 40)
# Parse dates from Orders
order_dates = df_orders["Order Date"].dropna()
actual_delivery_dates = df_orders["Actual Delivery Date"].dropna()
report_lines.append(f"Order Date sample values: {order_dates.head(3).tolist()}")
report_lines.append(f"Actual Delivery Date sample values: {actual_delivery_dates.head(3).tolist()}")

# Try to infer format
date_format_patterns = set()
for d in order_dates.head(10):
    if isinstance(d, str) and d.strip():
        try:
            parsed = datetime.strptime(d.strip(), "%d-%m-%Y")
            date_format_patterns.add("%d-%m-%Y")
        except ValueError:
            try:
                parsed = datetime.strptime(d.strip(), "%Y-%m-%d")
                date_format_patterns.add("%Y-%m-%d")
            except ValueError:
                date_format_patterns.add(f"unrecognized: {d.strip()}")
report_lines.append(f"Order Date format patterns found: {date_format_patterns}")
report_lines.append("")

report_lines.append("4. Null Counts")
report_lines.append("-" * 40)
report_lines.append(f"Orders null counts:\n{df_orders.isnull().sum().to_string()}")
report_lines.append(f"Drivers null counts:\n{df_drivers.isnull().sum().to_string()}")
report_lines.append(f"Vehicles null counts:\n{df_vehicles.isnull().sum().to_string()}")
report_lines.append("")

# Check 1: Orders[Driver ID] + Orders[Driver Name] matches Drivers[DriverID] + Drivers[DriverName]
report_lines.append("5. Driver Cross-Reference Check")
report_lines.append("-" * 40)

# Create sets for comparison
orders_driver_ids = set(str(x).strip() for x in df_orders["Driver ID"].tolist())
orders_driver_names = set(str(x).strip() for x in df_orders["Driver Name"].tolist())
drivers_driver_ids = set(str(x).strip() for x in df_drivers["DriverID"].tolist())
drivers_driver_names = set(str(x).strip() for x in df_drivers["DriverName"].tolist())

# Check if each order's Driver ID + Driver Name matches a driver
matching_pairs = []
non_matching_pairs = []

for _, row in df_orders.iterrows():
    driver_id_str = str(row["Driver ID"]).strip()
    driver_name = str(row["Driver Name"]).strip()
    if driver_id_str in drivers_driver_ids and driver_name in drivers_driver_names:
        # Find matching driver row
        matching_driver = df_drivers[
            (df_drivers["DriverID"].astype(str).str.strip() == driver_id_str) &
            (df_drivers["DriverName"] == driver_name)
        ]
        if len(matching_driver) > 0:
            matching_pairs.append({
                "Order ID": row.get("Order ID", "N/A"),
                "Driver ID": driver_id_str,
                "Driver Name": driver_name
            })
        else:
            non_matching_pairs.append({
                "Order ID": row.get("Order ID", "N/A"),
                "Driver ID": driver_id_str,
                "Driver Name": driver_name
            })
    else:
        non_matching_pairs.append({
            "Order ID": row.get("Order ID", "N/A"),
            "Driver ID": driver_id_str,
            "Driver Name": driver_name
        })

report_lines.append(f"Matching Orders[Driver ID] + Driver Name with Drivers: {len(matching_pairs)} / {len(df_orders)}")
report_lines.append(f"Non-matching: {len(non_matching_pairs)} / {len(df_orders)}")

if non_matching_pairs:
    report_lines.append("\nNon-matching entries:")
    for entry in non_matching_pairs[:10]:  # Show first 10
        report_lines.append(f"  Order {entry['Order ID']}: Driver ID={entry['Driver ID']}, Driver Name={entry['Driver Name']}")

report_lines.append("")

# Check 2: Orders[Vehicle Name] matches Vehicles[Vehicle Code]
report_lines.append("6. Vehicle Cross-Reference Check")
report_lines.append("-" * 40)

orders_vehicle_names = set(str(x).strip() for x in df_orders["Vehicle Name"].tolist())
vehicles_vehicle_codes = set(str(x).strip() for x in df_vehicles["Vehicle Code"].tolist())

matching_vehicles = []
non_matching_vehicles = []

for _, row in df_orders.iterrows():
    vehicle_name = str(row["Vehicle Name"]).strip()
    if vehicle_name in vehicles_vehicle_codes:
        matching_vehicles.append({
            "Order ID": row.get("Order ID", "N/A"),
            "Vehicle Name": vehicle_name
        })
    else:
        non_matching_vehicles.append({
            "Order ID": row.get("Order ID", "N/A"),
            "Vehicle Name": vehicle_name
        })

report_lines.append(f"Matching Orders[Vehicle Name] with Vehicles[Vehicle Code]: {len(matching_vehicles)} / {len(df_orders)}")
report_lines.append(f"Non-matching: {len(non_matching_vehicles)} / {len(df_orders)}")

if non_matching_vehicles:
    report_lines.append("\nNon-matching entries:")
    for entry in non_matching_vehicles[:10]:  # Show first 10
        report_lines.append(f"  Order {entry['Order ID']}: Vehicle Name={entry['Vehicle Name']}")

report_lines.append("")
report_lines.append("7. Summary")
report_lines.append("-" * 40)
report_lines.append(f"Total rows in Orders: {len(df_orders)}")
report_lines.append(f"Total rows in Drivers: {len(df_drivers)}")
report_lines.append(f"Total rows in Vehicles: {len(df_vehicles)}")
report_lines.append(f"Driver ID+Name match rate: {len(matching_pairs)}/{len(df_orders)} ({len(matching_pairs)/len(df_orders)*100:.1f}%)")
report_lines.append(f"Vehicle Name match rate: {len(matching_vehicles)}/{len(df_orders)} ({len(matching_vehicles)/len(df_orders)*100:.1f}%)")

report_content = "\n".join(report_lines)

# Write to docs/data_audit_report.md (avoid local paths in content)
with open("docs/data_audit_report.md", "w", encoding="utf8") as f:
    f.write(report_content)

print("Report written to docs/data_audit_report.md")
print(f"\nReport content (first 800 chars):\n{report_content[:800]}")

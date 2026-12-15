Data Audit Report
==============================================================

1. Summary Statistics
--------------------------------------------------------------
Orders rows: 27979
Orders columns: 16
Drivers rows: 55
Drivers columns: 6
Vehicles rows: 15
Vehicles columns: 7

2. Column Names
--------------------------------------------------------------
Orders: Order ID, Actual Delivery Date, Delay Reason, Driver ID, Driver Name, Hub Name, Is Delayed, Is On Time, Order Date, Order Status, Vehicle Name, Vehicle Type, Customer Satisfaction Score, Delivery Time Hours, Hub Processing Time Hours
Drivers: DriverID, DriverName, Employment Type, Hire Date, Experience Years, Performance Rating
Vehicles: Purchase Date, Vehicle ID, Vehicle Model, Vehicle Status, Breakdown, Maintenance count Alert, Vehicle Code

3. Date Format Patterns
--------------------------------------------------------------
Order Date sample values: ['25-10-2024', '16-06-2024', '05-07-2024']
Actual Delivery Date sample values: ['25-10-2024', '16-06-2024', '05-07-2024']
Order Date format patterns found: {'%d-%m-%Y'}

4. Null Counts
--------------------------------------------------------------
Orders null counts:
Order ID              0
Actual Delivery Date  1247
Delay Reason          1492
Driver ID             0
Driver Name           0
Hub Name              0
Is Delayed            0
Is On Time            0
Order Date            0
Order Status          0
Vehicle Name          0
Vehicle Type          0
Customer Satisfaction Score 0
Delivery Time Hours   0
Hub Processing Time Hours 0

Drivers null counts:
DriverID              0
DriverName            0
Employment Type       0
Hire Date             0
Experience Years      0
Performance Rating    0

Vehicles null counts:
Purchase Date         0
Vehicle ID            0
Vehicle Model         0
Vehicle Status        0
Breakdown             0
Maintenance count Alert 0
Vehicle Code          0

5. Driver Cross-Reference Check
--------------------------------------------------------------
Matching Orders[Driver ID] + Driver Name with Drivers: 22 / 27979
Non-matching: 27957 / 27979

Non-matching entries (first 10):
  Order 1: Driver ID=43, Driver Name=Karen Rodriguez
  Order 2: Driver ID=29, Driver Name=Matthew Williams
  Order 3: Driver ID=25, Driver Name=Nancy Harris
  Order 4: Driver ID=20, Driver Name=David Davis
  Order 5: Driver ID=49, Driver Name=Joseph Williams
  Order 6: Driver ID=10, Driver Name=Daniel Williams
  Order 7: Driver ID=20, Driver Name=David Davis
  Order 8: Driver ID=5, Driver Name=Lisa Taylor
  Order 9: Driver ID=50, Driver Name=Nancy Thomas
  Order 10: Driver ID=5, Driver Name=Lisa Taylor

6. Vehicle Cross-Reference Check
--------------------------------------------------------------
Matching Orders[Vehicle Name] with Vehicles[Vehicle Code]: 18 / 27979
Non-matching: 27961 / 27979

Non-matching entries (first 10):
  Order 1: Vehicle Name=FT-036
  Order 2: Vehicle Name=FT-016
  Order 3: Vehicle Name=FT-040
  Order 4: Vehicle Name=FT-039
  Order 5: Vehicle Name=FT-018
  Order 6: Vehicle Name=FT-019
  Order 7: Vehicle Name=FT-030
  Order 8: Vehicle Name=FT-036
  Order 9: Vehicle Name=FT-010
  Order 10: Vehicle Name=FT-018

7. Summary
--------------------------------------------------------------
Total rows in Orders: 27979
Total rows in Drivers: 55
Total rows in Vehicles: 15
Driver ID+Name match rate: 22/27979 (0.1%)
Vehicle Name match rate: 18/27979 (0.1%)

Key Findings:
- Only 22 out of 27,979 orders (0.1%) have Driver IDs and Names that match entries in the Drivers table
- Only 18 out of 27,979 orders (0.1%) have Vehicle Names that match entries in the Vehicles table
- The date format in Orders is DD-MM-YYYY
- There are significant data quality issues with driver and vehicle references not matching the reference tables
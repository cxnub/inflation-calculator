# [Singapore Inflation Calculator Website](https://cxnub.github.io/inflation-calculator/)

A simple HTML/CSS/JavaScript website that calculates and visualizes how inflation affects the purchasing power of money over time in Singapore, using official data from Singapore's Department of Statistics (SingStat).

## Features

- **Interactive Input**: Enter any amount and select a starting year
- **Income Group Selection**: Choose between All Households, Highest 20%, Middle 60%, or Lowest 20% income groups
- **Real-time Calculation**: Calculates equivalent values based on Consumer Price Index (CPI) data for specific income groups
- **Interactive Chart**: Plotly.js powered chart showing money value over time with income group context
- **Summary Statistics**: Shows total inflation, average annual inflation rate, and purchasing power comparison by income group
- **Responsive Design**: Works on desktop and mobile devices

## Files

- `index.html` - Main webpage with user interface
- `style.css` - Styling and responsive design
- `script.js` - JavaScript logic for API calls, calculations, and charting

## How to Use
1. Go to https://cxnub.github.io/inflation-calculator/

2. **Local Server (Recommended)**:
   ```bash
   # Navigate to the project directory
   cd inflation-calculator
   
   # Start a local HTTP server (Python 3)
   python -m http.server 8000
   
   # Or using Node.js
   npx http-server -p 8000
   ```
   
   Then open your browser to `http://localhost:8000`

3. **Direct File Opening**: 
   You can try opening `index.html` directly in your browser.
## Using the Calculator

1. Enter the amount of money (in SGD)
2. Select the income group (All Households, Highest 20%, Middle 60%, or Lowest 20%)
3. Select the starting year (data available from 1961 onwards)
4. Click "Calculate Inflation Impact"
5. View the interactive chart showing how your money's value changes over time for that income group
6. Read the summary for key statistics specific to the selected income group

## Example

If you enter SGD $1,000 from the year 2000 for the "Middle 60%" income group:
- The chart will show how much that $1,000 would be equivalent to in each subsequent year based on middle-income household inflation patterns
- The summary will show the total inflation rate and average annual inflation specific to middle-income households
- You can compare different income groups to see how inflation affects different economic segments differently
- You can hover over the chart to see exact values for any year

## Technical Details

### Data Source
- Uses Singapore Department of Statistics (SingStat) TableBuilder API
- Fetches Consumer Price Index (CPI) data with 2024 as the base year
- Supports different household income groups:
  - All Households: Overall CPI for all income levels
  - Highest 20%: CPI specific to highest income households
  - Middle 60%: CPI specific to middle-income households  
  - Lowest 20%: CPI specific to lowest income households
- Data covers annual CPI values from 1961 to present

### API Endpoints Used
- Resource ID lookup: `https://tablebuilder.singstat.gov.sg/api/table/resourceid`
- CPI data: `https://tablebuilder.singstat.gov.sg/api/table/tabledata/{resourceId}`

### Calculation Method
The inflation calculation uses the standard CPI formula:
```
Equivalent Value = Original Amount × (CPI in Target Year / CPI in Base Year)
```

- Data: [Singapore Department of Statistics (SingStat)](https://www.singstat.gov.sg/)

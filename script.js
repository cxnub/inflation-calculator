// Constants
const SINGSTAT_API_BASE_URL = "https://tablebuilder.singstat.gov.sg/api/table";
const BASE_YEAR = "2024";

// Cache for API responses
let cpiDataCache = {};
let resourceIdCache = {};

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    initializeYearSelector();
    loadCPIResourceId();
});

function initializeYearSelector() {
    const startYearSelect = document.getElementById('startYear');
    const currentYear = new Date().getFullYear();
    
    // Populate years from 1961 to current year (SingStat has data from 1961)
    for (let year = 1961; year <= currentYear; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        
        // Default to 2020
        if (year === 2020) {
            option.selected = true;
        }
        
        startYearSelect.appendChild(option);
    }
}

function getDatasetTitle(incomeGroup) {
    const titles = {
        'all': `Consumer Price Index (CPI), ${BASE_YEAR} As Base Year, Annual`,
        'highest20': `Consumer Price Index (CPI) By Household Income Group, Highest 20%, ${BASE_YEAR} As Base Year, Annual`,
        'middle60': `Consumer Price Index (CPI) By Household Income Group, Middle 60%, ${BASE_YEAR} As Base Year, Annual`,
        'lowest20': `Consumer Price Index (CPI) By Household Income Group, Lowest 20%, ${BASE_YEAR} As Base Year, Annual`
    };
    return titles[incomeGroup] || titles['all'];
}

function getIncomeGroupLabel(incomeGroup) {
    const labels = {
        'all': 'All Households',
        'highest20': 'Highest 20% Income',
        'middle60': 'Middle 60% Income', 
        'lowest20': 'Lowest 20% Income'
    };
    return labels[incomeGroup] || labels['all'];
}

async function loadCPIResourceId(incomeGroup = 'all') {
    if (resourceIdCache[incomeGroup]) return resourceIdCache[incomeGroup];
    
    try {
        const url = `${SINGSTAT_API_BASE_URL}/resourceid?keyword=cpi&searchoption=title`;
        const response = await fetchWithCORS(url);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const title = getDatasetTitle(incomeGroup);
        
        for (const item of data.Data.records) {
            if (item.title === title) {
                resourceIdCache[incomeGroup] = item.id;
                return resourceIdCache[incomeGroup];
            }
        }
        
        throw new Error('CPI resource not found');
    } catch (error) {
        showError('Failed to load CPI resource ID. This might be due to CORS restrictions. Please see the console for more details.');
        console.error('Error loading resource ID:', error);
        return null;
    }
}

async function fetchWithCORS(url) {
    // Try direct fetch first
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        return response;
    } catch (error) {
        // If CORS fails, try with a CORS proxy
        try {
            const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
            const response = await fetch(proxyUrl);
            return response;
        } catch (proxyError) {
            throw new Error('CORS error: Unable to fetch data. Please run from a local server or use a CORS proxy.');
        }
    }
}

async function loadCPIData(incomeGroup = 'all') {
    if (cpiDataCache[incomeGroup]) return cpiDataCache[incomeGroup];
    
    const id = await loadCPIResourceId(incomeGroup);
    if (!id) return null;
    
    try {
        const url = `${SINGSTAT_API_BASE_URL}/tabledata/${id}`;
        const response = await fetchWithCORS(url);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        // Parse CPI data
        const columns = data.Data.row[0].columns;
        const parsedData = columns.map(item => ({
            year: parseInt(item.key),
            cpi: parseFloat(item.value)
        })).filter(item => !isNaN(item.year) && !isNaN(item.cpi))
          .sort((a, b) => a.year - b.year);
        
        cpiDataCache[incomeGroup] = parsedData;
        return cpiDataCache[incomeGroup];
    } catch (error) {
        showError('Failed to load CPI data. This might be due to CORS restrictions.');
        console.error('Error loading CPI data:', error);
        return null;
    }
}

async function calculateInflation() {
    const amount = parseFloat(document.getElementById('amount').value);
    const startYear = parseInt(document.getElementById('startYear').value);
    const incomeGroup = document.getElementById('incomeGroup').value;
    const loading = document.getElementById('loading');
    const calculateBtn = document.getElementById('calculateBtn');
    
    if (!amount || amount <= 0) {
        showError('Please enter a valid amount.');
        return;
    }
    
    // Show loading
    loading.style.display = 'block';
    calculateBtn.disabled = true;
    hideError();
    
    try {
        const data = await loadCPIData(incomeGroup);
        if (!data || data.length === 0) {
            throw new Error('No CPI data available');
        }
        
        // Find the CPI for the start year
        const startYearData = data.find(item => item.year === startYear);
        if (!startYearData) {
            throw new Error(`CPI data not available for ${startYear}`);
        }
        
        // Calculate equivalent values for each year
        const chartData = data
            .filter(item => item.year >= startYear)
            .map(item => ({
                year: item.year,
                equivalentValue: (amount * item.cpi) / startYearData.cpi
            }));
        
        // Create the chart
        createChart(chartData, amount, startYear, incomeGroup);
        
        // Show summary
        showSummary(chartData, amount, startYear, incomeGroup);
        
    } catch (error) {
        showError(`Error calculating inflation: ${error.message}`);
        console.error('Calculation error:', error);
    } finally {
        loading.style.display = 'none';
        calculateBtn.disabled = false;
    }
}

function createChart(data, originalAmount, startYear, incomeGroup) {
    const years = data.map(d => d.year);
    const values = data.map(d => d.equivalentValue);
    const incomeGroupLabel = getIncomeGroupLabel(incomeGroup);
    
    const trace = {
        x: years,
        y: values,
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Equivalent Value',
        line: {
            color: '#007acc',
            width: 3
        },
        marker: {
            color: '#007acc',
            size: 6
        }
    };
    
    const layout = {
        title: {
            text: `Value of SGD $${originalAmount.toLocaleString()} from ${startYear} Over Time<br><sub>${incomeGroupLabel} CPI</sub>`,
            font: { size: 18 }
        },
        xaxis: {
            title: 'Year',
            gridcolor: '#f0f0f0'
        },
        yaxis: {
            title: 'Equivalent Value (SGD)',
            tickformat: '$,.0f',
            gridcolor: '#f0f0f0'
        },
        plot_bgcolor: 'white',
        paper_bgcolor: 'white',
        hovermode: 'x unified',
        hovertemplate: 'Year: %{x}<br>Value: SGD $%{y:,.2f}<extra></extra>'
    };
    
    const config = {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ['pan2d', 'select2d', 'lasso2d', 'autoScale2d']
    };
    
    Plotly.newPlot('chart', [trace], layout, config);
}

function showSummary(data, originalAmount, startYear, incomeGroup) {
    const latestData = data[data.length - 1];
    const totalInflation = ((latestData.equivalentValue - originalAmount) / originalAmount) * 100;
    const years = latestData.year - startYear;
    const annualInflationRate = Math.pow(latestData.equivalentValue / originalAmount, 1/years) - 1;
    const incomeGroupLabel = getIncomeGroupLabel(incomeGroup);
    
    const summaryText = `
        <strong>Income Group:</strong> ${incomeGroupLabel}<br><br>
        
        SGD $${originalAmount.toLocaleString()} in ${startYear} would be equivalent to 
        <strong>SGD $${latestData.equivalentValue.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong> 
        in ${latestData.year} based on ${incomeGroupLabel.toLowerCase()} inflation patterns.<br><br>
        
        This represents a <strong>${totalInflation.toFixed(1)}%</strong> increase over ${years} years, 
        with an average annual inflation rate of <strong>${(annualInflationRate * 100).toFixed(2)}%</strong>.
        
        ${totalInflation > 0 ? 
            `<br><br>Due to inflation, you would need <strong>${(totalInflation + 100).toFixed(1)}%</strong> more money in ${latestData.year} to have the same purchasing power as SGD $${originalAmount.toLocaleString()} in ${startYear}.` :
            ''
        }
    `;
    
    document.getElementById('summaryText').innerHTML = summaryText;
    document.getElementById('summary').style.display = 'block';
}

function showError(message) {
    hideError(); // Remove any existing error
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.innerHTML = `<strong>Error:</strong> ${message}`;
    
    const inputSection = document.querySelector('.input-section');
    inputSection.parentNode.insertBefore(errorDiv, inputSection.nextSibling);
}

function hideError() {
    const existingError = document.querySelector('.error');
    if (existingError) {
        existingError.remove();
    }
}

// Allow Enter key to trigger calculation
document.getElementById('amount').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        calculateInflation();
    }
});
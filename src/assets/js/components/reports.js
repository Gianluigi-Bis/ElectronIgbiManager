// Componente Reports - Analytics e Statistiche per IGBI Manager
window.ReportsModule = (function() {
    'use strict';
    
    let reportsData = null;
    let plannerData = null;
    let currentView = 'overview';
    let selectedMonth = new Date().getMonth();
    let selectedYear = new Date().getFullYear();
    let chartInstances = {};
    let isInitialized = false;
    
    // Template HTML per il modulo Reports
    const reportsTemplate = `
        <div class="reports-module">
            <div class="reports-header">
                <h1 class="reports-title">Analytics & Reports</h1>
                <p class="reports-subtitle">Analizza la tua produttività e i pattern di lavoro</p>
                
                <div class="reports-controls">
                    <div class="period-selector">
                        <label>Periodo:</label>
                        <select id="monthSelector" class="form-select">
                            <option value="0">Gennaio</option>
                            <option value="1">Febbraio</option>
                            <option value="2">Marzo</option>
                            <option value="3">Aprile</option>
                            <option value="4">Maggio</option>
                            <option value="5">Giugno</option>
                            <option value="6">Luglio</option>
                            <option value="7">Agosto</option>
                            <option value="8">Settembre</option>
                            <option value="9">Ottobre</option>
                            <option value="10">Novembre</option>
                            <option value="11">Dicembre</option>
                        </select>
                        <select id="yearSelector" class="form-select"></select>
                    </div>
                    
                    <div class="view-selector">
                        <button class="view-btn active" data-view="overview" type="button">Panoramica</button>
                        <button class="view-btn" data-view="productivity" type="button">Produttività</button>
                        <button class="view-btn" data-view="patterns" type="button">Pattern</button>
                        <button class="view-btn" data-view="activities" type="button">Attività</button>
                    </div>
                    
                    <div class="export-controls">
                        <button class="export-btn" id="refreshBtn" type="button">Aggiorna</button>
                        <button class="export-btn" id="exportCsvBtn" type="button">Esporta CSV</button>
                    </div>
                </div>
            </div>
            
            <div class="reports-content">
                <!-- Overview Tab -->
                <div class="report-view active" id="overview-view">
                    <div class="kpi-cards">
                        <div class="kpi-card">
                            <div class="kpi-icon">⏱</div>
                            <div class="kpi-content">
                                <div class="kpi-number" id="totalHours">0h</div>
                                <div class="kpi-label">Ore Totali Pianificate</div>
                                <div class="kpi-trend" id="hoursTrend">-</div>
                            </div>
                        </div>
                        
                        <div class="kpi-card">
                            <div class="kpi-icon">✓</div>
                            <div class="kpi-content">
                                <div class="kpi-number" id="completionRate">0%</div>
                                <div class="kpi-label">Tasso di Completamento</div>
                                <div class="kpi-trend" id="completionTrend">-</div>
                            </div>
                        </div>
                        
                        <div class="kpi-card">
                            <div class="kpi-icon">⚡</div>
                            <div class="kpi-content">
                                <div class="kpi-number" id="productivity">0%</div>
                                <div class="kpi-label">Indice Produttività</div>
                                <div class="kpi-trend" id="productivityTrend">-</div>
                            </div>
                        </div>
                        
                        <div class="kpi-card">
                            <div class="kpi-icon">📊</div>
                            <div class="kpi-content">
                                <div class="kpi-number" id="avgDaily">0h</div>
                                <div class="kpi-label">Media Ore/Giorno</div>
                                <div class="kpi-trend" id="dailyTrend">-</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="charts-grid">
                        <div class="chart-container">
                            <h3 class="chart-title">Andamento Giornaliero</h3>
                            <canvas id="dailyTrendChart"></canvas>
                        </div>
                        
                        <div class="chart-container">
                            <h3 class="chart-title">Distribuzione per Attività</h3>
                            <canvas id="activitiesChart"></canvas>
                        </div>
                    </div>
                </div>
                
                <!-- Productivity Tab -->
                <div class="report-view" id="productivity-view">
                    <div class="productivity-metrics">
                        <div class="metric-box">
                            <h3>Efficienza per Giorno</h3>
                            <div class="efficiency-bars" id="dailyEfficiency">
                                <!-- Generato dinamicamente -->
                            </div>
                        </div>
                        
                        <div class="metric-box">
                            <h3>Statistiche Orarie</h3>
                            <div class="hourly-stats" id="hourlyStats">
                                <!-- Generato dinamicamente -->
                            </div>
                        </div>
                    </div>
                    
                    <div class="charts-grid">
                        <div class="chart-container">
                            <h3 class="chart-title">Completamento per Fascia Oraria</h3>
                            <canvas id="hourlyCompletionChart"></canvas>
                        </div>
                        
                        <div class="chart-container">
                            <h3 class="chart-title">Pianificato vs Completato</h3>
                            <canvas id="plannedVsCompletedChart"></canvas>
                        </div>
                    </div>
                </div>
                
                <!-- Patterns Tab -->
                <div class="report-view" id="patterns-view">
                    <div class="pattern-insights">
                        <div class="insight-card">
                            <h3>Pattern Identificati</h3>
                            <div id="timePatterns" class="patterns-content">
                                <!-- Generato dinamicamente -->
                            </div>
                        </div>
                        
                        <div class="insight-card">
                            <h3>Raccomandazioni</h3>
                            <div id="recommendations" class="recommendations-content">
                                <!-- Generato dinamicamente -->
                            </div>
                        </div>
                    </div>
                    
                    <div class="charts-grid">
                        <div class="chart-container full-width">
                            <h3 class="chart-title">Heatmap Produttività (Ore x Giorni)</h3>
                            <div class="heatmap-container" id="productivityHeatmap">
                                <!-- Generato dinamicamente -->
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Activities Tab -->
                <div class="report-view" id="activities-view">
                    <div class="activities-stats">
                        <div class="activity-rankings" id="activityRankings">
                            <!-- Generato dinamicamente -->
                        </div>
                    </div>
                    
                    <div class="charts-grid">
                        <div class="chart-container">
                            <h3 class="chart-title">Performance per Attività</h3>
                            <canvas id="activityPerformanceChart"></canvas>
                        </div>
                        
                        <div class="chart-container">
                            <h3 class="chart-title">Distribuzione Settimanale</h3>
                            <canvas id="activityDistributionChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="no-data-message" id="noDataMessage" style="display: none;">
                <div class="no-data-content">
                    <div class="no-data-icon">📊</div>
                    <h3>Nessun dato disponibile</h3>
                    <p>Inizia a pianificare e consuntivare le attività nel Pianificatore per visualizzare le statistiche.</p>
                    <button class="btn btn-primary" onclick="window.AppAPI?.navigateToModule('planner')">
                        Vai al Pianificatore
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Inizializzazione del modulo
    async function init(data) {
        try {
            reportsData = data || {};
            
            // Ottieni i dati del planner
            if (window.AppAPI && typeof window.AppAPI.appData === 'function') {
                const appData = window.AppAPI.appData();
                plannerData = appData?.planner || null;
            }
            
            const container = document.getElementById('reports-container');
            if (!container) {
                console.error('Container reports-container non trovato');
                return;
            }
            
            container.innerHTML = reportsTemplate;
            
            // Inizializza componenti
            initializeDateSelectors();
            setupEventListeners();
            
            // Carica la vista iniziale
            await loadReportView('overview');
            
            isInitialized = true;
            console.log('Reports module inizializzato correttamente');
            
        } catch (error) {
            console.error('Errore inizializzazione reports:', error);
            showError('Errore caricamento reports');
        }
    }
    
    // Inizializzazione selettori data
    function initializeDateSelectors() {
        const monthSelector = document.getElementById('monthSelector');
        const yearSelector = document.getElementById('yearSelector');
        
        if (monthSelector) {
            monthSelector.value = selectedMonth.toString();
        }
        
        if (yearSelector) {
            const years = getAvailableYears();
            yearSelector.innerHTML = '';
            
            years.forEach(year => {
                const option = document.createElement('option');
                option.value = year.toString();
                option.textContent = year.toString();
                if (year === selectedYear) option.selected = true;
                yearSelector.appendChild(option);
            });
        }
    }
    
    function getAvailableYears() {
        const years = new Set();
        const currentYear = new Date().getFullYear();
        
        years.add(currentYear);
        
        if (plannerData?.weekData) {
            Object.keys(plannerData.weekData).forEach(cellId => {
                const [weekKey] = cellId.split('-');
                if (weekKey) {
                    try {
                        const year = new Date(weekKey).getFullYear();
                        if (!isNaN(year)) years.add(year);
                    } catch (e) {
                        // Ignora errori di parsing date
                    }
                }
            });
        }
        
        if (years.size === 1) {
            years.add(currentYear - 1);
        }
        
        return Array.from(years).sort((a, b) => b - a);
    }
    
    // Caricamento delle viste
    async function loadReportView(viewName) {
        currentView = viewName;
        
        // Aggiorna UI
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === viewName);
        });
        
        document.querySelectorAll('.report-view').forEach(view => {
            view.classList.remove('active');
        });
        
        const targetView = document.getElementById(`${viewName}-view`);
        if (targetView) {
            targetView.classList.add('active');
        }
        
        // Carica i dati
        await loadViewData(viewName);
    }
    
    async function loadViewData(viewName) {
        const analysis = analyzeData();
        
        const hasData = analysis.totalHours > 0;
        console.log('has data' + hasData);
        const noDataEl = document.getElementById('noDataMessage');
        const contentEl = document.querySelector('.reports-content');

        console.log('contentEl' + contentEl);
        
        if (noDataEl && contentEl) {
            if (hasData) {
        
                noDataEl.style.display = 'none';
                contentEl.style.display = 'block';
            } else {
        
                noDataEl.style.display = 'flex';
                contentEl.style.display = 'none';
                return;
            }
        }
        
        try {
            switch (viewName) {
                case 'overview':
                    updateOverviewMetrics(analysis);
                    createDailyTrendChart(analysis);
                    createActivitiesChart(analysis);
                    break;
                case 'productivity':
                    updateProductivityMetrics(analysis);
                    createProductivityCharts(analysis);
                    break;
                case 'patterns':
                    updatePatternInsights(analysis);
                    createHeatmap(analysis);
                    break;
                case 'activities':
                    updateActivitiesStats(analysis);
                    createActivityCharts(analysis);
                    break;
            }
        } catch (error) {
            console.error(`Errore caricamento vista ${viewName}:`, error);
            showError(`Errore caricamento dati per ${viewName}`);
        }
    }
    
    // Analisi dati
   // Sostituisci la funzione analyzeData() esistente con questa versione corretta
function analyzeData() {
    console.log('=== DEBUG ANALYZE DATA ===');
    console.log('plannerData:', plannerData);
    console.log('weekData:', plannerData?.weekData);
    console.log('activities:', plannerData?.activities);
    console.log('completionData:', plannerData?.completionData);
    
    if (!plannerData?.weekData || !plannerData?.activities) {
        console.log('PROBLEMA: Dati mancanti');
        return getEmptyAnalysis();
    }
    
    const analysis = {
        totalHours: 0,
        completedHours: 0,
        completionRate: 0,
        dailyStats: {},
        activityStats: {},
        hourlyStats: {},
        recommendations: []
    };
    
    // Inizializza stats giornaliere
    const daysOfWeek = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
    daysOfWeek.forEach(day => {
        analysis.dailyStats[day] = { total: 0, completed: 0 };
    });
    
    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);
    
    console.log('Periodo selezionato:', { monthStart, monthEnd, selectedMonth, selectedYear });
    
    Object.entries(plannerData.weekData).forEach(([cellId, activityId]) => {
        try {
            console.log('Processando cellId:', cellId);
            
            // Il formato è: YYYY-MM-DD-dayIndex-startHour-endHour
            // Estrai solo la parte della data (primi 10 caratteri)
            const dateStr = cellId.substring(0, 10); // "2025-08-25"
            const remainingParts = cellId.substring(11).split('-'); // ["0", "9", "10"]
            
            if (remainingParts.length < 3) {
                console.warn('Formato cellId non valido:', cellId);
                return;
            }
            
            const dayIndex = parseInt(remainingParts[0]);
            const startHour = remainingParts[1];
            const endHour = remainingParts[2];
            const timeSlot = `${startHour}-${endHour}`;
            
            console.log('Parsed:', { dateStr, dayIndex, timeSlot });
            
            // Calcola la data specifica della cella
            const weekDate = new Date(dateStr);
            const cellDate = new Date(weekDate);
            cellDate.setDate(cellDate.getDate() + dayIndex);
            
            console.log('Date calcolate:', { weekDate, cellDate, inRange: cellDate >= monthStart && cellDate <= monthEnd });
            
            // Verifica se la data rientra nel mese selezionato
            if (cellDate >= monthStart && cellDate <= monthEnd) {
                const activity = plannerData.activities.find(a => a.id === activityId);
                const isCompleted = plannerData.completionData?.[cellId] || false;
                
                console.log('Attività trovata:', activity?.name, 'Completata:', isCompleted);
                
                if (activity) {
                    analysis.totalHours++;
                    if (isCompleted) analysis.completedHours++;
                    
                    // Stats per attività
                    if (!analysis.activityStats[activity.name]) {
                        analysis.activityStats[activity.name] = {
                            total: 0,
                            completed: 0,
                            color: activity.color,
                            icon: activity.icon,
                            id: activity.id
                        };
                    }
                    analysis.activityStats[activity.name].total++;
                    if (isCompleted) analysis.activityStats[activity.name].completed++;
                    
                    // Stats orarie
                    if (!analysis.hourlyStats[timeSlot]) {
                        analysis.hourlyStats[timeSlot] = { total: 0, completed: 0 };
                    }
                    analysis.hourlyStats[timeSlot].total++;
                    if (isCompleted) analysis.hourlyStats[timeSlot].completed++;
                    
                    // Stats giornaliere
                    const dayName = daysOfWeek[dayIndex];
                    if (dayName && analysis.dailyStats[dayName]) {
                        analysis.dailyStats[dayName].total++;
                        if (isCompleted) analysis.dailyStats[dayName].completed++;
                    }
                }
            }
        } catch (error) {
            console.warn('Errore parsing cellId:', cellId, error);
        }
    });
    
    analysis.completionRate = analysis.totalHours > 0 ? 
        Math.round((analysis.completedHours / analysis.totalHours) * 100) : 0;
    
    analysis.recommendations = generateRecommendations(analysis);
    
    console.log('Analisi completata:', {
        totalHours: analysis.totalHours,
        completedHours: analysis.completedHours,
        completionRate: analysis.completionRate,
        activitiesCount: Object.keys(analysis.activityStats).length
    });
    
    return analysis;
}
    function generateRecommendations(analysis) {
        const recommendations = [];
        
        if (analysis.totalHours === 0) {
            recommendations.push({
                type: 'info',
                text: 'Inizia a pianificare le tue attività per ottenere insight sulla produttività.'
            });
            return recommendations;
        }
        
        if (analysis.completionRate < 60) {
            recommendations.push({
                type: 'warning',
                text: `Tasso di completamento del ${analysis.completionRate}%. Considera di ridurre il carico di lavoro.`
            });
        } else if (analysis.completionRate > 85) {
            recommendations.push({
                type: 'success',
                text: `Ottimo tasso di completamento del ${analysis.completionRate}%!`
            });
        }
        
        // Trova fascia oraria più produttiva
        const hourlyRates = Object.entries(analysis.hourlyStats)
            .filter(([, stats]) => stats.total >= 3)
            .map(([hour, stats]) => ({
                hour,
                rate: stats.completed / stats.total
            }))
            .sort((a, b) => b.rate - a.rate);
        
        if (hourlyRates.length > 0 && hourlyRates[0].rate > 0.8) {
            recommendations.push({
                type: 'info',
                text: `Sei più produttivo nella fascia ${hourlyRates[0].hour} (${Math.round(hourlyRates[0].rate * 100)}% completamento).`
            });
        }
        
        // Analizza giorno più produttivo
        const dailyRates = Object.entries(analysis.dailyStats)
            .filter(([, stats]) => stats.total >= 2)
            .map(([day, stats]) => ({
                day,
                rate: stats.completed / stats.total
            }))
            .sort((a, b) => b.rate - a.rate);
        
        if (dailyRates.length > 1) {
            const best = dailyRates[0];
            const worst = dailyRates[dailyRates.length - 1];
            
            if (best.rate - worst.rate > 0.3) {
                recommendations.push({
                    type: 'info',
                    text: `${best.day} è il tuo giorno più produttivo, ${worst.day} il meno produttivo.`
                });
            }
        }
        
        return recommendations;
    }
    
    function getEmptyAnalysis() {
        return {
            totalHours: 0,
            completedHours: 0,
            completionRate: 0,
            dailyStats: {},
            activityStats: {},
            hourlyStats: {},
            recommendations: []
        };
    }
    
    // UI Updates
    function updateOverviewMetrics(analysis) {
        const elements = {
            totalHours: document.getElementById('totalHours'),
            completionRate: document.getElementById('completionRate'),
            productivity: document.getElementById('productivity'),
            avgDaily: document.getElementById('avgDaily')
        };
        
        if (elements.totalHours) elements.totalHours.textContent = `${analysis.totalHours}h`;
        if (elements.completionRate) elements.completionRate.textContent = `${analysis.completionRate}%`;
        if (elements.productivity) elements.productivity.textContent = `${Math.min(analysis.completionRate + 10, 100)}%`;
        if (elements.avgDaily) {
            const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
            const avgDaily = daysInMonth > 0 ? (analysis.totalHours / daysInMonth) : 0;
            elements.avgDaily.textContent = `${avgDaily.toFixed(1)}h`;
        }
        
        updateTrends(analysis);
    }
    
    function updateTrends(analysis) {
        const trends = [
            { id: 'hoursTrend', value: '+12%', type: 'positive' },
            { id: 'completionTrend', value: analysis.completionRate > 70 ? '+5%' : '-3%', type: analysis.completionRate > 70 ? 'positive' : 'negative' },
            { id: 'productivityTrend', value: '+8%', type: 'positive' },
            { id: 'dailyTrend', value: '+2%', type: 'positive' }
        ];
        
        trends.forEach(trend => {
            const element = document.getElementById(trend.id);
            if (element) {
                element.textContent = trend.value;
                element.className = `kpi-trend ${trend.type}`;
            }
        });
    }
    
    // Chart Creation
    function createDailyTrendChart(analysis) {
        const ctx = document.getElementById('dailyTrendChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.dailyTrend) {
            chartInstances.dailyTrend.destroy();
        }
        
        const days = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
        const plannedData = days.map(day => analysis.dailyStats[day]?.total || 0);
        const completedData = days.map(day => analysis.dailyStats[day]?.completed || 0);
        
        chartInstances.dailyTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: days,
                datasets: [{
                    label: 'Ore Pianificate',
                    data: plannedData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }, {
                    label: 'Ore Completate',
                    data: completedData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true, position: 'top' }
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });
    }
    
    function createActivitiesChart(analysis) {
        const ctx = document.getElementById('activitiesChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.activities) {
            chartInstances.activities.destroy();
        }
        
        const activities = Object.keys(analysis.activityStats);
        if (activities.length === 0) return;
        
        const data = activities.map(name => analysis.activityStats[name].total);
        const colors = activities.map(name => {
            const colorMap = {
                1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#22c55e',
                5: '#06b6d4', 6: '#3b82f6', 7: '#8b5cf6', 8: '#ec4899'
            };
            return colorMap[analysis.activityStats[name].color] || '#6b7280';
        });
        
        chartInstances.activities = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: activities,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { usePointStyle: true, padding: 20 }
                    }
                }
            }
        });
    }
    
    function updateProductivityMetrics(analysis) {
        updateDailyEfficiency(analysis);
        updateHourlyStats(analysis);
    }
    
    function updateDailyEfficiency(analysis) {
        const container = document.getElementById('dailyEfficiency');
        if (!container) return;
        
        const days = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
        let html = '';
        
        days.forEach(day => {
            const stats = analysis.dailyStats[day];
            const efficiency = stats && stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
            
            html += `
                <div class="efficiency-bar">
                    <div class="bar-label">${day}</div>
                    <div class="bar-container">
                        <div class="bar-fill" style="width: ${efficiency}%"></div>
                    </div>
                    <div class="bar-value">${efficiency}%</div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    function updateHourlyStats(analysis) {
        const container = document.getElementById('hourlyStats');
        if (!container) return;
        
        const hours = Object.keys(analysis.hourlyStats).sort();
        let html = '';
        
        if (hours.length === 0) {
            html = '<div class="no-data">Nessun dato orario disponibile</div>';
        } else {
            hours.forEach(hour => {
                const stats = analysis.hourlyStats[hour];
                const rate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
                
                html += `
                    <div class="hourly-stat-item">
                        <div class="hour-label">${hour}</div>
                        <div class="hour-stats">
                            <span class="hour-total">${stats.total}h pianificate</span>
                            <span class="hour-rate">${rate}% completate</span>
                        </div>
                    </div>
                `;
            });
        }
        
        container.innerHTML = html;
    }
    
    function createProductivityCharts(analysis) {
        createHourlyCompletionChart(analysis);
        createPlannedVsCompletedChart(analysis);
    }
    
    function createHourlyCompletionChart(analysis) {
        const ctx = document.getElementById('hourlyCompletionChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.hourlyCompletion) {
            chartInstances.hourlyCompletion.destroy();
        }
        
        const hours = Object.keys(analysis.hourlyStats).sort();
        const completionRates = hours.map(hour => {
            const stats = analysis.hourlyStats[hour];
            return stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
        });
        
        chartInstances.hourlyCompletion = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: hours,
                datasets: [{
                    label: 'Tasso Completamento %',
                    data: completionRates,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)',
                    borderColor: 'rgba(16, 185, 129, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, max: 100 }
                }
            }
        });
    }
    
    function createPlannedVsCompletedChart(analysis) {
        const ctx = document.getElementById('plannedVsCompletedChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.plannedVsCompleted) {
            chartInstances.plannedVsCompleted.destroy();
        }
        
        const activities = Object.keys(analysis.activityStats);
        const plannedData = activities.map(name => analysis.activityStats[name].total);
        const completedData = activities.map(name => analysis.activityStats[name].completed);
        
        chartInstances.plannedVsCompleted = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: activities,
                datasets: [{
                    label: 'Pianificate',
                    data: plannedData,
                    backgroundColor: 'rgba(59, 130, 246, 0.8)'
                }, {
                    label: 'Completate',
                    data: completedData,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { beginAtZero: true } }
            }
        });
    }
    
    function updatePatternInsights(analysis) {
        const patternsContainer = document.getElementById('timePatterns');
        if (patternsContainer) {
            let html = '';
            
            if (analysis.totalHours === 0) {
                html = '<div class="no-data">Nessun pattern identificato</div>';
            } else {
                // Migliore giorno
                const bestDay = Object.entries(analysis.dailyStats)
                    .filter(([, stats]) => stats.total > 0)
                    .reduce((best, [day, stats]) => {
                        const rate = stats.completed / stats.total;
                        const bestRate = best[1].total > 0 ? best[1].completed / best[1].total : 0;
                        return rate > bestRate ? [day, stats] : best;
                    }, ['Nessuno', { total: 0, completed: 0 }]);
                
                // Migliore fascia oraria
                const bestHour = Object.entries(analysis.hourlyStats)
                    .filter(([, stats]) => stats.total > 0)
                    .reduce((best, [hour, stats]) => {
                        const rate = stats.completed / stats.total;
                        const bestRate = best[1].total > 0 ? best[1].completed / best[1].total : 0;
                        return rate > bestRate ? [hour, stats] : best;
                    }, ['Nessuna', { total: 0, completed: 0 }]);
                
                if (bestDay[0] !== 'Nessuno') {
                    const dayRate = Math.round((bestDay[1].completed / bestDay[1].total) * 100);
                    html += `
                        <div class="pattern-item">
                            <strong>Giorno più produttivo:</strong> ${bestDay[0]}
                            <div class="pattern-value">${dayRate}% completamento</div>
                        </div>
                    `;
                }
                
                if (bestHour[0] !== 'Nessuna') {
                    const hourRate = Math.round((bestHour[1].completed / bestHour[1].total) * 100);
                    html += `
                        <div class="pattern-item">
                            <strong>Fascia oraria migliore:</strong> ${bestHour[0]}
                            <div class="pattern-value">${hourRate}% completamento</div>
                        </div>
                    `;
                }
                
                // Statistiche generali
                html += `
                    <div class="pattern-item">
                        <strong>Tasso completamento globale:</strong> ${analysis.completionRate}%
                        <div class="pattern-value">${analysis.completedHours} su ${analysis.totalHours} ore completate</div>
                    </div>
                `;
            }
            
            patternsContainer.innerHTML = html;
        }
        
        // Aggiorna raccomandazioni
        const recommendationsContainer = document.getElementById('recommendations');
        if (recommendationsContainer) {
            let html = '';
            
            if (analysis.recommendations.length === 0) {
                html = '<div class="no-data">Nessuna raccomandazione disponibile</div>';
            } else {
                analysis.recommendations.forEach(rec => {
                    const icon = rec.type === 'success' ? '✓' : rec.type === 'warning' ? '⚠' : 'ℹ';
                    html += `
                        <div class="recommendation-item ${rec.type}">
                            <div class="rec-icon">${icon}</div>
                            <div class="rec-text">${rec.text}</div>
                        </div>
                    `;
                });
            }
            
            recommendationsContainer.innerHTML = html;
        }
    }
    
    function createHeatmap(analysis) {
        const container = document.getElementById('productivityHeatmap');
        if (!container) return;
        
        const hours = Object.keys(analysis.hourlyStats).sort();
        const days = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
        
        if (hours.length === 0) {
            container.innerHTML = '<div class="no-data">Nessun dato per la heatmap</div>';
            return;
        }
        
        let html = '<div class="heatmap-grid">';
        
        // Header vuoto e ore
        html += '<div class="heatmap-header"></div>';
        hours.forEach(hour => {
            html += `<div class="heatmap-hour">${hour}</div>`;
        });
        
        // Righe per giorni
        days.forEach((dayLetter, dayIndex) => {
            html += `<div class="heatmap-day">${dayLetter}</div>`;
            
            hours.forEach(hour => {
                // Calcola intensità basata sui dati reali
                const dayName = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'][dayIndex];
                const dayStats = analysis.dailyStats[dayName];
                const hourStats = analysis.hourlyStats[hour];
                
                let intensity = 0;
                if (dayStats && dayStats.total > 0 && hourStats && hourStats.total > 0) {
                    // Combina efficienza giornaliera e oraria
                    const dayEfficiency = dayStats.completed / dayStats.total;
                    const hourEfficiency = hourStats.completed / hourStats.total;
                    intensity = (dayEfficiency + hourEfficiency) / 2;
                }
                
                const opacity = Math.max(0.1, Math.min(1, intensity));
                const percentage = Math.round(intensity * 100);
                
                html += `
                    <div class="heatmap-cell" 
                         style="opacity: ${opacity}" 
                         title="${dayName} ${hour}: ${percentage}% produttività">
                    </div>
                `;
            });
        });
        
        html += '</div>';
        
        // Aggiungi legenda
        html += `
            <div class="heatmap-legend">
                <span class="legend-label">Meno produttivo</span>
                <div class="legend-gradient"></div>
                <span class="legend-label">Più produttivo</span>
            </div>
        `;
        
        container.innerHTML = html;
    }
    
    function updateActivitiesStats(analysis) {
        const container = document.getElementById('activityRankings');
        if (!container) return;
        
        const activities = Object.entries(analysis.activityStats)
            .map(([name, stats]) => ({
                name,
                ...stats,
                completionRate: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
            }))
            .sort((a, b) => b.completionRate - a.completionRate);
        
        if (activities.length === 0) {
            container.innerHTML = '<div class="no-data">Nessuna attività disponibile</div>';
            return;
        }
        
        let html = '<div class="activity-ranking-list">';
        
        activities.forEach((activity, index) => {
            const rankIcon = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}°`;
            
            html += `
                <div class="activity-rank-item color-${activity.color}">
                    <div class="rank-position">${rankIcon}</div>
                    <div class="activity-info">
                        <div class="activity-name">${activity.icon} ${activity.name}</div>
                        <div class="activity-stats">
                            ${activity.completed}/${activity.total} ore • ${activity.completionRate}% completamento
                        </div>
                    </div>
                    <div class="completion-bar">
                        <div class="completion-fill" style="width: ${activity.completionRate}%"></div>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        container.innerHTML = html;
    }
    
    function createActivityCharts(analysis) {
        createActivityPerformanceChart(analysis);
        createActivityDistributionChart(analysis);
    }
    
    function createActivityPerformanceChart(analysis) {
        const ctx = document.getElementById('activityPerformanceChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.activityPerformance) {
            chartInstances.activityPerformance.destroy();
        }
        
        const activities = Object.keys(analysis.activityStats);
        const completionRates = activities.map(name => {
            const stats = analysis.activityStats[name];
            return stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
        });
        
        if (activities.length === 0) return;
        
        chartInstances.activityPerformance = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: activities,
                datasets: [{
                    label: 'Tasso Completamento %',
                    data: completionRates,
                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    pointBackgroundColor: 'rgba(59, 130, 246, 1)',
                    pointBorderColor: '#fff',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { display: true },
                        suggestedMin: 0,
                        suggestedMax: 100,
                        ticks: { stepSize: 20 }
                    }
                }
            }
        });
    }
    
    function createActivityDistributionChart(analysis) {
        const ctx = document.getElementById('activityDistributionChart');
        if (!ctx || typeof Chart === 'undefined') return;
        
        if (chartInstances.activityDistribution) {
            chartInstances.activityDistribution.destroy();
        }
        
        const activities = Object.keys(analysis.activityStats);
        const data = activities.map(name => analysis.activityStats[name].total);
        
        if (activities.length === 0) return;
        
        chartInstances.activityDistribution = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: activities,
                datasets: [{
                    label: 'Ore Totali',
                    data: data,
                    backgroundColor: activities.map(name => {
                        const colorMap = {
                            1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#22c55e',
                            5: '#06b6d4', 6: '#3b82f6', 7: '#8b5cf6', 8: '#ec4899'
                        };
                        return colorMap[analysis.activityStats[name].color] || '#6b7280';
                    }),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
    
    // Export functions
 // Sostituisci la funzione exportToCsv() con questa versione per il formato giornaliero
async function exportToCsv() {
    const analysis = analyzeData();
    
    if (analysis.totalHours === 0) {
        showError('Nessun dato da esportare per il periodo selezionato');
        return;
    }
    
    const monthNames = [
        'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
        'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
    ];
    
    const monthName = monthNames[selectedMonth];
    const fileName = `programma-${monthName}-${selectedYear}.csv`;
    
    // Raccogli tutti i dati del mese
    const monthStart = new Date(selectedYear, selectedMonth, 1);
    const monthEnd = new Date(selectedYear, selectedMonth + 1, 0);
    
    // Mappa per organizzare le attività per giorno
    const dailySchedule = new Map();
    
    if (plannerData?.weekData && plannerData?.activities) {
        Object.entries(plannerData.weekData).forEach(([cellId, activityId]) => {
            try {
                const dateStr = cellId.substring(0, 10);
                const remainingParts = cellId.substring(11).split('-');
                
                if (remainingParts.length >= 3) {
                    const dayIndex = parseInt(remainingParts[0]);
                    const startHour = parseInt(remainingParts[1]);
                    const endHour = parseInt(remainingParts[2]);
                    
                    const weekDate = new Date(dateStr);
                    const cellDate = new Date(weekDate);
                    cellDate.setDate(cellDate.getDate() + dayIndex);
                    
                    // Verifica se la data rientra nel mese selezionato
                    if (cellDate >= monthStart && cellDate <= monthEnd) {
                        const activity = plannerData.activities.find(a => a.id === activityId);
                        
                        if (activity) {
                            const dateKey = cellDate.toLocaleDateString('it-IT');
                            
                            if (!dailySchedule.has(dateKey)) {
                                dailySchedule.set(dateKey, {
                                    date: cellDate,
                                    morning: new Set(),
                                    afternoon: new Set()
                                });
                            }
                            
                            const dayData = dailySchedule.get(dateKey);
                            
                            // Determina se è mattina o pomeriggio
                            // Consideriamo mattina: 6-13, pomeriggio: 14-22
                            if (startHour >= 6 && startHour <= 13) {
                                dayData.morning.add(activity.name);
                            } else if (startHour >= 14 && startHour <= 22) {
                                dayData.afternoon.add(activity.name);
                            } else {
                                // Per orari fuori dal range standard, aggiungi basandoti sull'ora di inizio
                                if (startHour < 14) {
                                    dayData.morning.add(activity.name);
                                } else {
                                    dayData.afternoon.add(activity.name);
                                }
                            }
                        }
                    }
                }
            } catch (error) {
                console.warn('Errore parsing sessione per CSV giornaliero:', cellId, error);
            }
        });
    }
    
    // Genera il contenuto CSV
    let csvContent = '';
    
    // Header
    csvContent += 'Data,AttivitaMattina,AttivitaPomeriggio\n';
    
    // Ordina le date
    const sortedDates = Array.from(dailySchedule.entries())
        .sort((a, b) => a[1].date.getTime() - b[1].date.getTime());
    
    // Genera le righe del CSV
    sortedDates.forEach(([dateKey, dayData]) => {
        const morningActivities = Array.from(dayData.morning).join('/');
        const afternoonActivities = Array.from(dayData.afternoon).join('/');
        
        // Sostituisci le virgole nelle attività per evitare problemi nel CSV
        const morningCleaned = morningActivities.replace(/,/g, ';');
        const afternoonCleaned = afternoonActivities.replace(/,/g, ';');
        
        csvContent += `${dateKey},"${morningCleaned}","${afternoonCleaned}"\n`;
    });
    
    // Esporta il file
    if (window.AppAPI?.exportCsv) {
        try {
            const result = await window.AppAPI.exportCsv(csvContent, fileName);
            
            if (result.success) {
                showSuccess(`Programma giornaliero esportato: ${fileName}`);
            } else {
                showError('Errore durante l\'esportazione del programma');
            }
        } catch (error) {
            console.error('Errore esportazione CSV:', error);
            showError('Errore durante l\'esportazione del CSV');
        }
    } else {
        // Fallback: download diretto nel browser
        try {
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            
            if (link.download !== undefined) {
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', fileName);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                showSuccess(`Programma giornaliero scaricato: ${fileName}`);
            } else {
                showError('Download CSV non supportato in questo browser');
            }
        } catch (error) {
            console.error('Errore download CSV:', error);
            showError('Errore durante il download del CSV');
        }
    }
}
    
    // Event listeners
    function setupEventListeners() {
        const monthSelector = document.getElementById('monthSelector');
        const yearSelector = document.getElementById('yearSelector');
        const refreshBtn = document.getElementById('refreshBtn');
        const exportCsvBtn = document.getElementById('exportCsvBtn');
        
        if (monthSelector) {
            monthSelector.addEventListener('change', (e) => {
                selectedMonth = parseInt(e.target.value);
                loadReportView(currentView);
            });
        }
        
        if (yearSelector) {
            yearSelector.addEventListener('change', (e) => {
                selectedYear = parseInt(e.target.value);
                loadReportView(currentView);
            });
        }
        
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                // Ricarica i dati del planner
                if (window.AppAPI?.appData) {
                    const appData = window.AppAPI.appData();
                    plannerData = appData?.planner || null;
                }
                loadReportView(currentView);
                showSuccess('Dati aggiornati');
            });
        }
        
        if (exportCsvBtn) {
            exportCsvBtn.addEventListener('click', exportToCsv);
        }
        
        // Pulsanti vista
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const view = e.target.dataset.view;
                if (view) loadReportView(view);
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (!e.target.matches('input, textarea, select')) {
                if (e.ctrlKey || e.metaKey) {
                    switch (e.key) {
                        case 'e':
                            e.preventDefault();
                            exportToCsv();
                            break;
                        case 'r':
                            e.preventDefault();
                            document.getElementById('refreshBtn')?.click();
                            break;
                    }
                }
                
                // Navigazione viste con numeri 1-4
                if (['1', '2', '3', '4'].includes(e.key)) {
                    e.preventDefault();
                    const views = ['overview', 'productivity', 'patterns', 'activities'];
                    const viewIndex = parseInt(e.key) - 1;
                    if (views[viewIndex]) loadReportView(views[viewIndex]);
                }
            }
        });
    }
    
    // Utility functions
    function showError(message) {
        if (window.AppAPI?.showNotification) {
            window.AppAPI.showNotification(message, 'error');
        } else {
            console.error(message);
        }
    }
    
    function showSuccess(message) {
        if (window.AppAPI?.showNotification) {
            window.AppAPI.showNotification(message, 'success');
        } else {
            console.log(message);
        }
    }
    
    // Cleanup charts
    function cleanup() {
        Object.values(chartInstances).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        chartInstances = {};
    }
    
    // Auto-refresh quando si ritorna al modulo
    function refresh() {
        if (isInitialized && window.AppAPI?.appData) {
            const appData = window.AppAPI.appData();
            plannerData = appData?.planner || null;
            loadReportView(currentView);
        }
    }
  
    // API pubblica del modulo
    return {
        init,
        loadReportView,
        exportToCsv,
        cleanup,
        refresh
    };

})();



// Auto-caricamento Chart.js se non presente
if (typeof Chart === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js';
    script.onload = () => {
        console.log('Chart.js caricato correttamente');
    };
    script.onerror = () => {
        console.warn('Errore caricamento Chart.js - i grafici non saranno disponibili');
    };
    document.head.appendChild(script);
}
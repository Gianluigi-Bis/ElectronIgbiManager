// Componente Pianificatore Settimanale - Versione con Consuntivazione
window.PlannerModule = (function() {
    'use strict';
    
    let plannerData = null;
    let currentWeekStart = new Date();
    let selectedActivityType = null;
    let selectedColor = 1;
    let isInitialized = false;
    let hasUnsavedChanges = false;
    
    // Template HTML completo per il pianificatore con consuntivazione
    const plannerTemplate = `
        <div class="planner-module">
            <div class="planner-header">
                <h1 class="planner-title">Pianificatore Settimanale</h1>
                <p class="planner-subtitle">Organizza le tue attività su base settimanale con slot orari personalizzabili</p>
                
                <div class="week-navigation">
                    <div class="week-selector">
                        <button class="week-nav-btn" id="prevWeekBtn" type="button">← Precedente</button>
                        <div class="current-week" id="currentWeek">Caricamento...</div>
                        <button class="week-nav-btn" id="nextWeekBtn" type="button">Successiva →</button>
                    </div>
                    
                    <div class="planner-actions">
                        <button class="week-nav-btn" id="newActivityBtn" type="button">+ Nuova Attività</button>
                        <button class="week-nav-btn save-btn" id="saveBtn" type="button">💾 Salva</button>
                        <button class="week-nav-btn settings-btn" id="plannerSettingsBtn" type="button">⚙️ Configurazione</button>
                    </div>
                </div>
                
                <div class="save-indicator" id="saveIndicator" style="display: none;">
                    <span class="indicator-text">Modifiche non salvate</span>
                </div>
            </div>
            
            <div class="planner-content">
                <div class="activities-toolbar">
                    <div class="activity-buttons" id="activityButtons">
                        <div class="empty-activities">
                            Nessuna attività disponibile. Clicca su "Nuova Attività" per iniziare.
                        </div>
                    </div>
                    <div class="toolbar-actions">
                        <button class="activity-btn btn-clear" id="clearBtn" type="button">🗑️ Cancella</button>
                    </div>
                </div>
                
                <div class="calendar-container">
                    <div class="calendar-legend">
                        <div class="legend-item">
                            <div class="legend-indicator completed"></div>
                            <span class="legend-text">Consuntivata</span>
                        </div>
                        <div class="legend-item">
                            <div class="legend-indicator pending"></div>
                            <span class="legend-text">Da consuntivare</span>
                        </div>
                    </div>
                    <div class="calendar-grid" id="calendar">
                        <!-- Il calendario verrà generato dinamicamente -->
                    </div>
                </div>
                
                <div class="stats-container" id="stats">
                    <!-- Le statistiche verranno generate dinamicamente -->
                </div>
            </div>
        </div>
        
        <!-- Modal Nuova Attività -->
        <div id="activityModal" class="modal">
            <div class="modal-content">
                <span class="close" id="modalCloseBtn">&times;</span>
                <h2>Nuova Attività</h2>
                <form id="activityForm">
                    <div class="form-group">
                        <label for="activityName">Nome Attività:</label>
                        <input type="text" id="activityName" placeholder="es. Meeting Progetto" maxlength="50" required>
                    </div>
                    <div class="form-group">
                        <label for="activityIcon">Icona (emoji):</label>
                        <input type="text" id="activityIcon" placeholder="es. 💼" maxlength="2">
                    </div>
                    <div class="form-group">
                        <label>Colore:</label>
                        <div class="color-picker" id="colorPicker">
                            <div class="color-option color-1" data-color="1"></div>
                            <div class="color-option color-2" data-color="2"></div>
                            <div class="color-option color-3" data-color="3"></div>
                            <div class="color-option color-4" data-color="4"></div>
                            <div class="color-option color-5" data-color="5"></div>
                            <div class="color-option color-6" data-color="6"></div>
                            <div class="color-option color-7" data-color="7"></div>
                            <div class="color-option color-8" data-color="8"></div>
                        </div>
                    </div>
                    <div class="btn-group">
                        <button type="button" class="btn btn-secondary" id="modalCancelBtn">Annulla</button>
                        <button type="submit" class="btn btn-primary" id="modalSubmitBtn">Aggiungi Attività</button>
                    </div>
                </form>
            </div>
        </div>
        
        <!-- Modal Configurazione Pianificatore -->
        <div id="plannerConfigModal" class="modal">
            <div class="modal-content">
                <span class="close" id="configModalCloseBtn">&times;</span>
                <h2>Configurazione Pianificatore</h2>
                <form id="configForm">
                    <div class="form-group">
                        <label for="workingHours">Orari di lavoro:</label>
                        <select id="workingHours" required>
                            <option value="standard">Standard (9-10, 10-11, 11-12, 12-13, 14-15, 15-16, 16-17, 17-18)</option>
                            <option value="morning">Solo mattina (9-10, 10-11, 11-12, 12-13)</option>
                            <option value="afternoon">Solo pomeriggio (14-15, 15-16, 16-17, 17-18)</option>
                            <option value="custom">Personalizzato</option>
                        </select>
                    </div>
                    <div class="form-group" id="customHoursGroup" style="display: none;">
                        <label for="customHours">Slot orari personalizzati:</label>
                        <input type="text" id="customHours" placeholder="es. 9-10,10-11,14-15,15-16">
                        <small style="color: var(--label-secondary); font-size: 12px;">Separare gli slot con virgole, formato: HH-HH</small>
                    </div>
                    
                    <h3 style="margin-top: 20px; margin-bottom: 15px;">Gestione Attività</h3>
                    <div class="activities-list" id="configActivitiesList">
                        <!-- Lista attività per gestione -->
                    </div>
                    
                    <div class="btn-group">
                        <button type="button" class="btn btn-secondary" id="configModalCancelBtn">Annulla</button>
                        <button type="submit" class="btn btn-primary" id="configModalSubmitBtn">Salva Configurazione</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    // Inizializzazione del modulo
    async function init(data) {
        try {
            plannerData = data || {
                workingHours: 'standard',
                activities: [],
                weekData: {},
                completionData: {}, // Nuovo campo per tracciare lo stato di consuntivazione
                activityCounter: 1
            };
            
            // Assicurati che completionData esista
            if (!plannerData.completionData) {
                plannerData.completionData = {};
            }
            
            const container = document.getElementById('planner-container');
            if (!container) {
                console.error('Container planner-container non trovato');
                return;
            }
            
            // Inserisci solo il template HTML
            container.innerHTML = plannerTemplate;
            
            // Inizializza settimana
            initializeWeek();
            
            // Genera interfaccia
            generateActivityButtons();
            generateCalendar();
            updateStats();
            
            // Imposta event listeners
            setupEventListeners();
            
            // Reset indicator modifiche
            hasUnsavedChanges = false;
            updateSaveIndicator();
            
            isInitialized = true;
            console.log('Planner module inizializzato correttamente');
            
        } catch (error) {
            console.error('Errore inizializzazione planner:', error);
            if (window.AppAPI) {
                window.AppAPI.showNotification('Errore caricamento pianificatore', 'error');
            }
        }
    }
    
    // Gestione indicatore modifiche
    function markAsModified() {
        hasUnsavedChanges = true;
        updateSaveIndicator();
    }
    
    function updateSaveIndicator() {
        const indicator = document.getElementById('saveIndicator');
        const saveBtn = document.getElementById('saveBtn');
        
        if (indicator) {
            indicator.style.display = hasUnsavedChanges ? 'block' : 'none';
        }
        
        if (saveBtn) {
            saveBtn.disabled = !hasUnsavedChanges;
        }
    }
    
    // Gestione settimane
    function getMonday(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.setDate(diff));
    }
    
    function initializeWeek() {
        currentWeekStart = getMonday(new Date());
        updateWeekDisplay();
    }
    
    function updateWeekDisplay() {
        const weekEnd = new Date(currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        
        const options = { day: '2-digit', month: '2-digit', year: 'numeric' };
        const startStr = currentWeekStart.toLocaleDateString('it-IT', options);
        const endStr = weekEnd.toLocaleDateString('it-IT', options);
        
        const currentWeekEl = document.getElementById('currentWeek');
        if (currentWeekEl) {
            currentWeekEl.textContent = `${startStr} - ${endStr}`;
        }
    }
    
    function changeWeek(direction) {
        currentWeekStart.setDate(currentWeekStart.getDate() + (direction * 7));
        updateWeekDisplay();
        generateCalendar();
        updateStats();
    }
    
    // Gestione slot orari
    function getTimeSlots() {
        const workingHours = plannerData.workingHours || 'standard';
        let slots = [];
        
        switch (workingHours) {
            case 'standard':
                slots = ['9-10', '10-11', '11-12', '12-13', '14-15', '15-16', '16-17', '17-18'];
                break;
            case 'morning':
                slots = ['9-10', '10-11', '11-12', '12-13'];
                break;
            case 'afternoon':
                slots = ['14-15', '15-16', '16-17', '17-18'];
                break;
            case 'custom':
                const customHours = plannerData.customHours || '9-10,10-11,14-15,15-16';
                slots = customHours.split(',').map(slot => slot.trim()).filter(slot => slot);
                break;
        }
        
        return slots;
    }
    
    // Generazione interfaccia
    function generateActivityButtons() {
        const container = document.getElementById('activityButtons');
        if (!container) return;
        
        if (!plannerData.activities || plannerData.activities.length === 0) {
            container.innerHTML = `
                <div class="empty-activities">
                    Nessuna attività disponibile. Clicca su "Nuova Attività" per iniziare.
                </div>
            `;
            return;
        }
        
        let html = '';
        plannerData.activities.forEach(activity => {
            html += `
                <button class="activity-btn color-${activity.color}" 
                        data-activity-id="${activity.id}"
                        title="${activity.name}">
                    ${activity.icon} ${activity.name}
                </button>
            `;
        });
        
        container.innerHTML = html;
        
        // Aggiungi event listeners per i pulsanti attività
        container.querySelectorAll('.activity-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const activityId = parseInt(e.currentTarget.dataset.activityId);
                selectActivity(activityId);
            });
        });
    }
    
    function generateCalendar() {
        const calendar = document.getElementById('calendar');
        if (!calendar) return;
        
        const timeSlots = getTimeSlots();
        const days = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
        
        let html = '<div class="time-header">Orario</div>';
        
        // Intestazioni dei giorni
        days.forEach((day, index) => {
            const date = new Date(currentWeekStart);
            date.setDate(date.getDate() + index);
            const dateStr = date.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
            html += `<div class="day-header">${day}<br><small>${dateStr}</small></div>`;
        });

        // Righe orarie
        timeSlots.forEach(timeSlot => {
            html += `<div class="time-slot">${timeSlot}</div>`;
            
            days.forEach((day, dayIndex) => {
                const cellId = `${getWeekKey()}-${dayIndex}-${timeSlot}`;
                const activityId = plannerData.weekData[cellId];
                const isCompleted = plannerData.completionData[cellId] || false;
                
                let cellClass = '';
                let cellText = '';
                let completionIndicator = '';
                
                if (activityId) {
                    const activity = plannerData.activities.find(a => a.id === activityId);
                    if (activity) {
                        cellClass = 'filled color-' + activity.color;
                        cellText = `${activity.icon}<br><small>${activity.name}</small>`;
                        
                        // Indicatore di consuntivazione
                        completionIndicator = `
                            <div class="completion-indicator ${isCompleted ? 'completed' : 'pending'}"
                                 onclick="event.stopPropagation(); PlannerModule.toggleCompletion('${cellId}')"
                                 title="${isCompleted ? 'Consuntivata - clicca per segnare come non consuntivata' : 'Da consuntivare - clicca per segnare come consuntivata'}">
                            </div>
                        `;
                    }
                }
                
                html += `
                    <div class="activity-cell ${cellClass}" 
                         data-cell-id="${cellId}"
                         title="${activityId ? plannerData.activities.find(a => a.id === activityId)?.name || '' : 'Cella vuota'}">
                        ${cellText}
                        ${completionIndicator}
                    </div>
                `;
            });
        });

        calendar.innerHTML = html;
        
        // Aggiungi event listeners per le celle del calendario
        calendar.querySelectorAll('.activity-cell').forEach(cell => {
            cell.addEventListener('click', (e) => {
                const cellId = e.currentTarget.dataset.cellId;
                setCellActivity(cellId);
            });
        });
    }
    
    // Gestione consuntivazione
    function toggleCompletion(cellId) {
        if (!plannerData.completionData) {
            plannerData.completionData = {};
        }
        
        const currentStatus = plannerData.completionData[cellId] || false;
        plannerData.completionData[cellId] = !currentStatus;
        
        markAsModified();
        generateCalendar();
        updateStats();
        
        const newStatus = !currentStatus;
        if (window.AppAPI) {
            window.AppAPI.showNotification(
                newStatus ? 'Attività consuntivata' : 'Attività da consuntivare', 
                newStatus ? 'success' : 'info', 
                1500
            );
        }
    }
    
    function updateStats() {
        const statsContainer = document.getElementById('stats');
        if (!statsContainer) return;
        
        const stats = {};
        const completionStats = {};
        
        plannerData.activities.forEach(activity => {
            stats[activity.id] = 0;
            completionStats[activity.id] = { completed: 0, pending: 0 };
        });

        const weekKey = getWeekKey();
        Object.keys(plannerData.weekData).forEach(key => {
            if (key.startsWith(weekKey)) {
                const activityId = plannerData.weekData[key];
                if (stats[activityId] !== undefined) {
                    stats[activityId]++;
                    
                    const isCompleted = plannerData.completionData[key] || false;
                    if (isCompleted) {
                        completionStats[activityId].completed++;
                    } else {
                        completionStats[activityId].pending++;
                    }
                }
            }
        });

        let html = '';
        
        if (plannerData.activities.length === 0) {
            html = `
                <div class="stat-card">
                    <div class="stat-number">0</div>
                    <div class="stat-label">Nessuna attività creata</div>
                </div>
            `;
        } else {
            plannerData.activities.forEach(activity => {
                const hours = stats[activity.id] || 0;
                const completed = completionStats[activity.id].completed;
                const pending = completionStats[activity.id].pending;
                
                html += `
                    <div class="stat-card">
                        <div class="stat-number">${hours}h</div>
                        <div class="stat-label">${activity.name}</div>
                        <div class="stat-completion">
                            <span class="stat-completed">Consuntivate: ${completed}</span>
                            <span class="stat-pending">Da consuntivare: ${pending}</span>
                        </div>
                    </div>
                `;
            });
        }

        statsContainer.innerHTML = html;
    }
    
    // Gestione attività
    function selectActivity(id) {
        document.querySelectorAll('.activity-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        selectedActivityType = id;
        
        if (id === 'clear') {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Modalità cancellazione attivata', 'info');
            }
        } else {
            const activity = plannerData.activities.find(a => a.id === id);
            if (activity) {
                const btn = document.querySelector(`[data-activity-id="${id}"]`);
                if (btn) btn.classList.add('active');
                
                if (window.AppAPI) {
                    window.AppAPI.showNotification(`Selezionata: ${activity.name}`, 'info');
                }
            }
        }
    }
    
    function setCellActivity(cellId) {
        if (!selectedActivityType) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Seleziona prima un\'attività', 'error');
            }
            return;
        }
        
        if (selectedActivityType === 'clear') {
            delete plannerData.weekData[cellId];
            delete plannerData.completionData[cellId]; // Rimuovi anche lo stato di consuntivazione
            if (window.AppAPI) {
                window.AppAPI.showNotification('Cella cancellata', 'success', 1000);
            }
        } else {
            plannerData.weekData[cellId] = selectedActivityType;
            // Imposta come non consuntivata di default per le nuove attività
            plannerData.completionData[cellId] = false;
            
            const activity = plannerData.activities.find(a => a.id === selectedActivityType);
            if (window.AppAPI && activity) {
                window.AppAPI.showNotification(`Assegnata: ${activity.name}`, 'success', 1000);
            }
        }
        
        markAsModified();
        generateCalendar();
        updateStats();
    }
    
    // Modal gestione attività
    function openActivityModal() {
        const modal = document.getElementById('activityModal');
        if (!modal) return;
        
        modal.style.display = 'block';
        
        const form = document.getElementById('activityForm');
        if (form) form.reset();
        
        selectedColor = 1;
        updateColorSelection();
        
        const nameInput = document.getElementById('activityName');
        if (nameInput) nameInput.focus();
    }
    
    function closeActivityModal() {
        const modal = document.getElementById('activityModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    function updateColorSelection() {
        const colorOptions = document.querySelectorAll('.color-option');
        colorOptions.forEach(option => {
            option.classList.remove('selected');
        });
        
        const selectedOption = document.querySelector(`[data-color="${selectedColor}"]`);
        if (selectedOption) {
            selectedOption.classList.add('selected');
        }
    }
    
    function addActivity(event) {
        event.preventDefault();
        
        const nameInput = document.getElementById('activityName');
        const iconInput = document.getElementById('activityIcon');
        
        const name = nameInput?.value.trim();
        const icon = iconInput?.value.trim();
        
        if (!name) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Inserisci il nome dell\'attività', 'error');
            }
            return;
        }
        
        const newActivity = {
            id: plannerData.activityCounter++,
            name: name,
            icon: icon || '📋',
            color: selectedColor
        };
        
        plannerData.activities.push(newActivity);
        markAsModified();
        generateActivityButtons();
        closeActivityModal();
        
        if (window.AppAPI) {
            window.AppAPI.showNotification(`Attività "${name}" aggiunta con successo`, 'success');
        }
    }
    
    // Modal configurazione pianificatore
    function openPlannerConfigModal() {
        const modal = document.getElementById('plannerConfigModal');
        if (!modal) return;
        
        modal.style.display = 'block';
        
        const workingHoursSelect = document.getElementById('workingHours');
        const customHoursInput = document.getElementById('customHours');
        
        if (workingHoursSelect) {
            workingHoursSelect.value = plannerData.workingHours || 'standard';
        }
        
        if (customHoursInput) {
            customHoursInput.value = plannerData.customHours || '';
        }
        
        updateCustomHoursVisibility();
        updateConfigActivitiesList();
    }
    
    function closePlannerConfigModal() {
        const modal = document.getElementById('plannerConfigModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    function updateCustomHoursVisibility() {
        const workingHoursSelect = document.getElementById('workingHours');
        const customHoursGroup = document.getElementById('customHoursGroup');
        
        if (workingHoursSelect && customHoursGroup) {
            customHoursGroup.style.display = 
                workingHoursSelect.value === 'custom' ? 'block' : 'none';
        }
    }
    
    function updateConfigActivitiesList() {
        const container = document.getElementById('configActivitiesList');
        if (!container) return;
        
        if (!plannerData.activities || plannerData.activities.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; color: var(--label-secondary); padding: 20px; font-style: italic;">
                    Nessuna attività creata
                </div>
            `;
            return;
        }
        
        let html = '';
        plannerData.activities.forEach(activity => {
            html += `
                <div class="activity-config-item">
                    <div class="activity-config-info">
                        <span style="background: var(--color-${activity.color}); padding: 4px 8px; border-radius: 4px; color: white; font-size: 12px;">
                            ${activity.icon} ${activity.name}
                        </span>
                    </div>
                    <button class="activity-delete-btn" onclick="PlannerModule.deleteActivity(${activity.id})">
                        Elimina
                    </button>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    function deleteActivity(activityId) {
        if (confirm('Sei sicuro di voler eliminare questa attività? Verranno rimosse anche tutte le assegnazioni nel calendario.')) {
            plannerData.activities = plannerData.activities.filter(a => a.id !== activityId);
            
            // Rimuovi tutte le assegnazioni di questa attività e i relativi stati di consuntivazione
            Object.keys(plannerData.weekData).forEach(key => {
                if (plannerData.weekData[key] === activityId) {
                    delete plannerData.weekData[key];
                    delete plannerData.completionData[key];
                }
            });
            
            markAsModified();
            generateActivityButtons();
            generateCalendar();
            updateStats();
            updateConfigActivitiesList();
            
            if (window.AppAPI) {
                window.AppAPI.showNotification('Attività eliminata', 'success');
            }
        }
    }
    
    function savePlannerConfig(event) {
        event.preventDefault();
        
        const workingHours = document.getElementById('workingHours').value;
        const customHours = document.getElementById('customHours').value;
        
        plannerData.workingHours = workingHours;
        
        if (workingHours === 'custom') {
            if (!customHours.trim()) {
                if (window.AppAPI) {
                    window.AppAPI.showNotification('Inserisci gli slot orari personalizzati', 'error');
                }
                return;
            }
            plannerData.customHours = customHours;
        }
        
        markAsModified();
        generateCalendar();
        updateStats();
        closePlannerConfigModal();
        
        if (window.AppAPI) {
            window.AppAPI.showNotification('Configurazione salvata', 'success');
        }
    }
    
    // Utility functions
    function getWeekKey() {
        return currentWeekStart.toISOString().split('T')[0];
    }
    
    function saveData() {
        console.log('Tentativo salvataggio dati pianificatore...');
        
        if (!hasUnsavedChanges) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Nessuna modifica da salvare', 'info');
            }
            return;
        }
        
        if (window.AppAPI) {
            window.AppAPI.saveModuleData('planner', plannerData);
            window.AppAPI.showNotification('Pianificatore salvato con successo', 'success');
        }
        
        hasUnsavedChanges = false;
        updateSaveIndicator();
    }
    
    // Event listeners
    function setupEventListeners() {
        const prevBtn = document.getElementById('prevWeekBtn');
        const nextBtn = document.getElementById('nextWeekBtn');
        const newActivityBtn = document.getElementById('newActivityBtn');
        const clearBtn = document.getElementById('clearBtn');
        const saveBtn = document.getElementById('saveBtn');
        const plannerSettingsBtn = document.getElementById('plannerSettingsBtn');
        
        if (prevBtn) prevBtn.addEventListener('click', () => changeWeek(-1));
        if (nextBtn) nextBtn.addEventListener('click', () => changeWeek(1));
        if (newActivityBtn) newActivityBtn.addEventListener('click', openActivityModal);
        if (clearBtn) clearBtn.addEventListener('click', () => selectActivity('clear'));
        if (saveBtn) saveBtn.addEventListener('click', saveData);
        if (plannerSettingsBtn) plannerSettingsBtn.addEventListener('click', openPlannerConfigModal);
        
        // Modal controls
        const modalCloseBtn = document.getElementById('modalCloseBtn');
        const modalCancelBtn = document.getElementById('modalCancelBtn');
        const activityForm = document.getElementById('activityForm');
        
        if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeActivityModal);
        if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeActivityModal);
        if (activityForm) activityForm.addEventListener('submit', addActivity);
        
        const configModalCloseBtn = document.getElementById('configModalCloseBtn');
        const configModalCancelBtn = document.getElementById('configModalCancelBtn');
        const configForm = document.getElementById('configForm');
        const workingHoursSelect = document.getElementById('workingHours');
        
        if (configModalCloseBtn) configModalCloseBtn.addEventListener('click', closePlannerConfigModal);
        if (configModalCancelBtn) configModalCancelBtn.addEventListener('click', closePlannerConfigModal);
        if (configForm) configForm.addEventListener('submit', savePlannerConfig);
        if (workingHoursSelect) workingHoursSelect.addEventListener('change', updateCustomHoursVisibility);
        
const colorPicker = document.getElementById('colorPicker');
        if (colorPicker) {
            colorPicker.addEventListener('click', (e) => {
                if (e.target.classList.contains('color-option')) {
                    selectedColor = parseInt(e.target.dataset.color);
                    updateColorSelection();
                }
            });
        }
        
        // Modal close on outside click
        const activityModal = document.getElementById('activityModal');
        const configModal = document.getElementById('plannerConfigModal');
        
        if (activityModal) {
            activityModal.addEventListener('click', (e) => {
                if (e.target === activityModal) {
                    closeActivityModal();
                }
            });
        }
        
        if (configModal) {
            configModal.addEventListener('click', (e) => {
                if (e.target === configModal) {
                    closePlannerConfigModal();
                }
            });
        }
        
        // ESC key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeActivityModal();
                closePlannerConfigModal();
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (!e.target.matches('input, textarea, select')) {
                if (e.ctrlKey || e.metaKey) {
                    switch (e.key) {
                        case 's':
                            e.preventDefault();
                            saveData();
                            break;
                        case 'n':
                            e.preventDefault();
                            openActivityModal();
                            break;
                    }
                }
            }
        });
        
        // Warning before leaving with unsaved changes
        window.addEventListener('beforeunload', (e) => {
            if (hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = 'Hai modifiche non salvate. Sei sicuro di voler uscire?';
                return e.returnValue;
            }
        });
    }
    
    // API pubblica del modulo
    return {
        init,
        changeWeek,
        selectActivity,
        setCellActivity,
        toggleCompletion,
        openActivityModal,
        closeActivityModal,
        addActivity,
        openPlannerConfigModal,
        closePlannerConfigModal,
        deleteActivity,
        saveData
    };

})();
// Componente Applicazioni - Lettura da file XML di configurazione
window.ApplicationsModule = (function() {
    'use strict';
    
    let applicationsData = [];
    let isInitialized = false;
    
    // Template HTML semplificato
    const applicationsTemplate = `
        <div class="applications-module">
            <div class="applications-header">
                <h1 class="applications-title">Applicazioni IGBI</h1>
                <p class="applications-subtitle">Accesso rapido agli strumenti di lavoro</p>
                
                <div class="quick-launch-section">
                    <input type="text" 
                           id="quickLaunchInput" 
                           class="quick-launch-input" 
                           placeholder="Digita il numero dell'applicazione e premi Invio..."
                           maxlength="2">
                </div>
            </div>
            
            <div class="applications-content">
                <div class="applications-grid" id="applicationsGrid">
                    <!-- Le applicazioni verranno generate qui -->
                </div>
                
                <div class="config-info">
                    <p class="config-text">
                        Configurazione caricata da: <code>config/applications.xml</code>
                    </p>
                </div>
            </div>
        </div>
    `;

    // CSS semplificato
    const applicationsStyles = `
        <style>
            .applications-module {
                height: 100%;
                display: flex;
                flex-direction: column;
                background: var(--system-background);
            }
            
            .applications-header {
                background: var(--system-background-secondary);
                border-bottom: 1px solid var(--separator);
                padding: 24px 32px;
            }
            
            .applications-title {
                font-size: 28px;
                font-weight: 700;
                color: var(--label-primary);
                margin-bottom: 8px;
                letter-spacing: -0.01em;
            }
            
            .applications-subtitle {
                font-size: 16px;
                color: var(--label-secondary);
                margin-bottom: 20px;
            }
            
            .quick-launch-section {
                max-width: 400px;
            }
            
            .quick-launch-input {
                width: 100%;
                padding: 12px 16px;
                border: 1px solid var(--separator);
                border-radius: 8px;
                background: var(--system-background);
                color: var(--label-primary);
                font-size: 14px;
                font-family: inherit;
                text-align: center;
                font-weight: 600;
                transition: all 0.2s var(--animation-timing);
            }
            
            .quick-launch-input:focus {
                outline: none;
                border-color: var(--system-blue);
                box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
            }
            
            .applications-content {
                flex: 1;
                padding: 24px 32px;
                overflow-y: auto;
            }
            
            .applications-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                gap: 20px;
                margin-bottom: 32px;
            }
            
            .app-card {
                background: var(--system-background-tertiary);
                border: 1px solid var(--separator);
                border-radius: 12px;
                padding: 24px;
                cursor: pointer;
                transition: all 0.2s var(--animation-timing);
                position: relative;
                border-left: 4px solid var(--system-blue);
            }
            
            .app-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
                border-color: var(--system-blue);
            }
            
            .app-number {
                position: absolute;
                top: 12px;
                right: 12px;
                background: var(--system-blue);
                color: white;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 14px;
                font-weight: 700;
            }
            
            .app-icon {
                font-size: 36px;
                margin-bottom: 12px;
                display: block;
            }
            
            .app-name {
                font-size: 18px;
                font-weight: 600;
                color: var(--label-primary);
                margin-bottom: 8px;
            }
            
            .app-description {
                font-size: 14px;
                color: var(--label-secondary);
                margin-bottom: 12px;
                line-height: 1.4;
            }
            
            .app-path {
                font-size: 12px;
                color: var(--label-tertiary);
                font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Roboto Mono', monospace;
                background: var(--system-fill);
                padding: 6px 8px;
                border-radius: 4px;
                word-break: break-all;
            }
            
            .config-info {
                text-align: center;
                padding: 20px;
                border-top: 1px solid var(--separator);
                margin-top: 20px;
            }
            
            .config-text {
                color: var(--label-secondary);
                font-size: 12px;
            }
            
            .config-text code {
                background: var(--system-fill);
                padding: 2px 6px;
                border-radius: 3px;
                font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Roboto Mono', monospace;
            }
            
            .error-state {
                text-align: center;
                padding: 60px 20px;
                color: var(--label-secondary);
            }
            
            .error-icon {
                font-size: 48px;
                margin-bottom: 16px;
                opacity: 0.6;
            }
            
            .error-title {
                font-size: 18px;
                font-weight: 600;
                margin-bottom: 8px;
                color: var(--system-red);
            }
            
            .error-message {
                font-size: 14px;
                line-height: 1.5;
            }
            
            @media (max-width: 768px) {
                .applications-grid {
                    grid-template-columns: 1fr;
                }
                
                .applications-header {
                    padding: 16px 20px;
                }
                
                .applications-content {
                    padding: 16px 20px;
                }
            }
        </style>
    `;
    
    // Caricamento configurazione da file XML
    async function loadConfigurationFromXML() {
        try {
            // Percorso del file XML di configurazione
            const configPath = './config/applications.xml';
            
            // Leggi il file XML
            const response = await fetch(configPath);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const xmlText = await response.text();
            
            // Parse del file XML
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
            
            // Controlla errori di parsing
            const parseError = xmlDoc.querySelector('parsererror');
            if (parseError) {
                throw new Error('Errore parsing XML: ' + parseError.textContent);
            }
            
            // Estrai le applicazioni
            const applications = [];
            const appNodes = xmlDoc.querySelectorAll('application');
            
            appNodes.forEach((appNode, index) => {
                const app = {
                    id: parseInt(appNode.getAttribute('id')) || (index + 1),
                    number: appNode.getAttribute('number') || (index + 1).toString(),
                    name: appNode.querySelector('name')?.textContent || 'Applicazione senza nome',
                    path: appNode.querySelector('path')?.textContent || '',
                    icon: appNode.querySelector('icon')?.textContent || '📁',
                    description: appNode.querySelector('description')?.textContent || ''
                };
                
                applications.push(app);
            });
            
            console.log(`Caricate ${applications.length} applicazioni dal file XML`);
            return applications;
            
        } catch (error) {
            console.error('Errore caricamento configurazione XML:', error);
            
            // Fallback: usa configurazione di default
            return [
                {
                    id: 1,
                    number: "1",
                    name: "Credenziali IGBI",
                    path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\credenziali.xlsx",
                    icon: "🔐",
                    description: "File Excel con credenziali e accessi"
                },
                {
                    id: 2,
                    number: "2",
                    name: "Tickets + Attività",
                    path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\tickets+attività.xlsx",
                    icon: "🎫",
                    description: "Gestione ticket e attività lavorative"
                },
                {
                    id: 3,
                    number: "3",
                    name: "Query Ticket Vecchi",
                    path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\Query + tips\\cercare tra i ticket vecchi.sql",
                    icon: "🔍",
                    description: "Script SQL per cercare nei ticket precedenti"
                },
                {
                    id: 4,
                    number: "4",
                    name: "SurroundList Tool",
                    path: "C:\\Users\\gbistocchi\\Desktop\\SurroundList\\bin\\Debug\\SurroundList.exe",
                    icon: "📝",
                    description: "Strumento per gestione liste"
                },
                {
                    id: 5,
                    number: "5",
                    name: "Upgrade Encrypted Fields",
                    path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\PROGRAMMI\\UpgradeEncryptedFields.exe",
                    icon: "🔒",
                    description: "Tool per upgrade campi crittografati"
                }
            ];
        }
    }
    
    // Inizializzazione del modulo
    async function init(data) {
        try {
            const container = document.getElementById('applications-container');
            if (!container) {
                console.error('Container applications-container non trovato');
                return;
            }
            
            // Inserisci template e stili
            container.innerHTML = applicationsStyles + applicationsTemplate;
            
            // Carica configurazione dal file XML
            applicationsData = await loadConfigurationFromXML();
            
            // Genera interfaccia
            generateApplicationsGrid();
            
            // Imposta event listeners
            setupEventListeners();
            
            isInitialized = true;
            console.log('Applications module inizializzato con successo');
            
        } catch (error) {
            console.error('Errore inizializzazione applications:', error);
            showErrorState('Errore caricamento applicazioni', error.message);
        }
    }
    
    // Generazione griglia applicazioni
    function generateApplicationsGrid() {
        const container = document.getElementById('applicationsGrid');
        if (!container) return;
        
        if (!applicationsData || applicationsData.length === 0) {
            showErrorState('Nessuna applicazione configurata', 'Verifica il file config/applications.xml');
            return;
        }
        
        let html = '';
        applicationsData.forEach(app => {
            html += `
                <div class="app-card" onclick="ApplicationsModule.launchApp('${app.path}', '${app.name}')" 
                     title="Clicca per aprire: ${app.path}">
                    <div class="app-number">${app.number}</div>
                    <span class="app-icon">${app.icon}</span>
                    <div class="app-name">${app.name}</div>
                    <div class="app-description">${app.description}</div>
                    <div class="app-path">${app.path}</div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    // Mostra stato di errore
    function showErrorState(title, message) {
        const container = document.getElementById('applicationsGrid');
        if (!container) return;
        
        container.innerHTML = `
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <div class="error-title">${title}</div>
                <div class="error-message">${message}</div>
            </div>
        `;
    }
    
  
  // Nel tuo ApplicationsModule, modifica la funzione launchApp:
async function launchApp(appPath, appName) {
    try {
        console.log(`Tentativo apertura: ${appPath}`);
        
        if (window.AppAPI && window.AppAPI.launchApplication) {
            const result = await window.AppAPI.launchApplication(appPath);
            
            if (result.success) {
                if (window.AppAPI.showNotification) {
                    window.AppAPI.showNotification(`${appName} avviato con successo`, 'success', 2000);
                }
            } else {
                console.error('Errore lancio applicazione:', result.error);
                if (window.AppAPI.showNotification) {
                    window.AppAPI.showNotification(`Errore: ${result.error}`, 'error');
                }
            }
        } else {
            console.error('API non disponibile per il lancio applicazioni');
        }
    } catch (error) {
        console.error('Errore lancio applicazione:', error);
        if (window.AppAPI && window.AppAPI.showNotification) {
            window.AppAPI.showNotification(`Errore: ${error.message}`, 'error');
        }
    }
}
    // Gestione input rapido
    function handleQuickLaunch(input) {
        const query = input.trim();
        
        if (!query) return;
        
        // Cerca per numero
        const app = applicationsData.find(app => app.number === query);
        if (app) {
            launchApp(app.path, app.name);
            return;
        }
        
        // Nessuna corrispondenza trovata
        if (window.AppAPI && window.AppAPI.showNotification) {
            window.AppAPI.showNotification(`Nessuna applicazione trovata per: "${input}"`, 'error');
        }
    }
    
    // Event listeners
    function setupEventListeners() {
        // Quick launch input
        const quickLaunchInput = document.getElementById('quickLaunchInput');
        if (quickLaunchInput) {
            quickLaunchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    handleQuickLaunch(e.target.value);
                    e.target.value = '';
                }
            });
        }
        
        // Keyboard shortcuts per accesso diretto
        document.addEventListener('keydown', (e) => {
            if (!e.target.matches('input, textarea, select')) {
                // Accesso rapido con tasti numerici (1-9)
                if (e.key >= '1' && e.key <= '9' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    const app = applicationsData.find(app => app.number === e.key);
                    if (app) {
                        e.preventDefault();
                        launchApp(app.path, app.name);
                    }
                }
            }
        });
        
        // Focus input con tasto '/'
        document.addEventListener('keydown', (e) => {
            if (e.key === '/' && !e.target.matches('input, textarea, select')) {
                e.preventDefault();
                const quickLaunchInput = document.getElementById('quickLaunchInput');
                if (quickLaunchInput) {
                    quickLaunchInput.focus();
                }
            }
        });
    }
    
    // API pubblica del modulo
    return {
        init,
        launchApp,
        handleQuickLaunch
    };
})();
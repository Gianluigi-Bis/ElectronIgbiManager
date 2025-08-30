// Main App Logic for IGBI Manager
const { ipcRenderer } = require('electron');

let appData = null;
let currentModule = 'welcome';

// Initialize the application
async function init() {
    try {
        appData = await ipcRenderer.invoke('get-app-data');
        setupNavigation();
        updateUserInfo();
        applyTheme();
        console.log('🚀 IGBI Manager inizializzato con successo');
    } catch (error) {
        console.error('❌ Errore inizializzazione:', error);
        showNotification('Errore caricamento dati', 'error');
    }
}

// Setup navigation event listeners
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const module = item.dataset.module;
            navigateToModule(module);
        });
    });
}

// Navigate to a specific module
function navigateToModule(moduleName) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const targetNavItem = document.querySelector(`[data-module="${moduleName}"]`);
    if (targetNavItem) {
        targetNavItem.classList.add('active');
    }
    
    // Hide all module contents
    document.querySelectorAll('.module-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Show target module content
    const targetContent = document.getElementById(`${moduleName}-content`);
    if (targetContent) {
        targetContent.classList.add('active');
    }
    
    currentModule = moduleName;
    
    // Load module-specific content
    loadModuleContent(moduleName);
}

// Load content for specific module
async function loadModuleContent(moduleName) {
    try {
        switch (moduleName) {
            case 'planner':
                if (window.PlannerModule) {
                    await window.PlannerModule.init(appData.planner);
                }
                break;
            case 'applications':
                if (window.ApplicationsModule) {
                    await window.ApplicationsModule.init(appData.applications);
                }
                break;
            case 'contacts':
                if (window.ContactsModule) {
                    await window.ContactsModule.init(appData.contacts);
                }
                break;
                
            case 'reports':
            if (window.ReportsModule) {
                await window.ReportsModule.init(appData.reports);
            }
            break;
        }
    } catch (error) {
        console.error(`Errore caricamento modulo ${moduleName}:`, error);
        showNotification(`Errore caricamento ${moduleName}`, 'error');
    }
}

// Update user information in sidebar
function updateUserInfo() {
    if (appData && appData.config && appData.config.user) {
        const userName = document.getElementById('userName');
        const userRole = document.getElementById('userRole');
        
        if (userName) userName.textContent = appData.config.user.name || 'IGBI';
        if (userRole) userRole.textContent = appData.config.user.role || 'Developer';
    }
}

function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.body.setAttribute('data-theme', newTheme);
    
    if (appData) {
        appData.config.theme = newTheme;
        saveAppData();
    }
    
    showNotification(`Tema ${newTheme === 'dark' ? 'scuro' : 'chiaro'} attivato`, 'success');
}

function applyTheme() {
    if (appData && appData.config && appData.config.theme) {
        document.body.setAttribute('data-theme', appData.config.theme);
    }
}

// Settings modal
function openSettings() {
    const settingsModal = createSettingsModal();
    document.body.appendChild(settingsModal);
}

function createSettingsModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'settingsModal';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="closeSettingsModal()">&times;</span>
            <h2>Impostazioni IGBI Manager</h2>
            <div class="form-group">
                <label for="userName">Nome Utente:</label>
                <input type="text" id="userNameInput" value="${appData?.config?.user?.name || 'IGBI'}">
            </div>
            <div class="form-group">
                <label for="userRole">Ruolo:</label>
                <input type="text" id="userRoleInput" value="${appData?.config?.user?.role || 'Developer'}">
            </div>
            <div class="form-group">
                <label for="userCompany">Azienda:</label>
                <input type="text" id="userCompanyInput" value="${appData?.config?.user?.company || 'IGBI'}">
            </div>
            <div class="btn-group">
                <button class="btn btn-secondary" onclick="closeSettingsModal()">Annulla</button>
                <button class="btn btn-primary" onclick="saveSettings()">Salva</button>
            </div>
        </div>
    `;
    return modal;
}

function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) modal.remove();
}

function saveSettings() {
    const userName = document.getElementById('userNameInput')?.value;
    const userRole = document.getElementById('userRoleInput')?.value;
    const userCompany = document.getElementById('userCompanyInput')?.value;
    
    if (appData) {
        appData.config.user.name = userName;
        appData.config.user.role = userRole;
        appData.config.user.company = userCompany;
        saveAppData();
        updateUserInfo();
    }
    
    showNotification('Impostazioni salvate', 'success');
    closeSettingsModal();
}

// Data management
async function saveAppData() {
    try {
        const result = await ipcRenderer.invoke('save-app-data', appData);
        if (!result.success) {
            console.error('Errore salvataggio dati');
        }
    } catch (error) {
        console.error('Errore salvataggio:', error);
    }
}

async function saveModuleData(moduleName, moduleData) {
    try {
        if (appData) {
            appData[moduleName] = { ...appData[moduleName], ...moduleData };
        }
        
        const result = await ipcRenderer.invoke('update-module-data', moduleName, moduleData);
        if (!result.success) {
            console.error(`Errore salvataggio modulo ${moduleName}`);
        }
    } catch (error) {
        console.error(`Errore salvataggio modulo ${moduleName}:`, error);
    }
}

// Funzione per lanciare applicazioni (specifica per il modulo applicazioni)
async function launchApplication(appPath) {
    try {
        const result = await ipcRenderer.invoke('launch-application', appPath);
        if (result.success) {
            return { success: true };
        } else {
            console.error('Errore lancio applicazione:', result.error);
            return { success: false, error: result.error };
        }
    } catch (error) {
        console.error('Errore lancio applicazione:', error);
        return { success: false, error: error.message };
    }
}

// Funzione per aprire dialog file browser
async function showOpenDialog(options) {
    try {
        const result = await ipcRenderer.invoke('show-open-dialog', options);
        return result;
    } catch (error) {
        console.error('Errore apertura dialog:', error);
        return { success: false, error: error.message };
    }
}

// Notification system
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 60px;
        right: 20px;
        background: var(--system-background-tertiary);
        color: var(--label-primary);
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        z-index: 2000;
        transform: translateX(400px);
        transition: transform 0.3s var(--animation-timing);
        border-left: 4px solid ${type === 'success' ? 'var(--system-green)' : type === 'error' ? 'var(--system-red)' : 'var(--system-blue)'};
        max-width: 300px;
        font-size: 14px;
        border: 1px solid var(--separator);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, duration);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
            case '1':
                e.preventDefault();
                navigateToModule('welcome');
                break;
            case '2':
                e.preventDefault();
                navigateToModule('planner');
                break;
            case '3':
                e.preventDefault();
                navigateToModule('applications');
                break;
            case '4':
                e.preventDefault();
                navigateToModule('contacts');
                break;
            case ',':
                e.preventDefault();
                openSettings();
                break;
        }
    }
});

// Auto-save notification listener
ipcRenderer.on('data-auto-saved', () => {
    showNotification('Dati salvati automaticamente', 'success', 1500);
});

// Mobile menu toggle
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('open');
}

// Expose global functions for module access
window.AppAPI = {
    saveModuleData,
    showNotification,
    appData: () => appData,
    navigateToModule,
    launchApplication,
    showOpenDialog
};

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);

document.addEventListener('DOMContentLoaded', function() {
    const themeBtn = document.querySelector('.header-btn[title="Cambia Tema"]');
    const settingsBtn = document.querySelector('.header-btn[title="Impostazioni"]');
    
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
    if (settingsBtn) settingsBtn.addEventListener('click', openSettings);
});
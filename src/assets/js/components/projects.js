// Componente Gestione Progetti - Versione Riscritta
window.ProjectsModule = (function() {
    'use strict';
    
    let projectsData = null;
    let isInitialized = false;
    
    const projectsTemplate = `
        <div class="projects-module">
            <div class="projects-header">
                <h1 class="projects-title">Gestione Progetti</h1>
                <p class="projects-subtitle">Organizza e monitora i tuoi progetti con timeline e milestone</p>
                
                <div class="projects-actions">
                    <button class="action-btn" id="newProjectBtn" type="button">+ Nuovo Progetto</button>
                    <button class="action-btn secondary" id="exportProjectsBtn" type="button">📊 Esporta Report</button>
                </div>
            </div>
            
            <div class="projects-content">
                <div class="projects-grid" id="projectsGrid">
                    <!-- I progetti verranno generati dinamicamente -->
                </div>
            </div>
        </div>
        
        <!-- Modal Nuovo Progetto -->
        <div id="projectModal" class="modal">
            <div class="modal-content">
                <span class="close" id="projectModalCloseBtn">&times;</span>
                <h2 id="projectModalTitle">Nuovo Progetto</h2>
                <form id="projectForm">
                    <div class="form-group">
                        <label for="projectName">Nome Progetto:</label>
                        <input type="text" id="projectName" placeholder="es. Sviluppo App Mobile" maxlength="100" required>
                    </div>
                    <div class="form-group">
                        <label for="projectDescription">Descrizione:</label>
                        <textarea id="projectDescription" placeholder="Descrizione del progetto (opzionale)" rows="3"></textarea>
                    </div>
                    <div class="form-group">
                        <label for="projectStatus">Stato:</label>
                        <select id="projectStatus" required>
                            <option value="active">Attivo</option>
                            <option value="pending">In Attesa</option>
                            <option value="paused">In Pausa</option>
                            <option value="completed">Completato</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="projectPriority">Priorità:</label>
                        <select id="projectPriority">
                            <option value="low">Bassa</option>
                            <option value="medium" selected>Media</option>
                            <option value="high">Alta</option>
                            <option value="critical">Critica</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="projectDeadline">Scadenza (opzionale):</label>
                        <input type="date" id="projectDeadline">
                    </div>
                    <div class="btn-group">
                        <button type="button" class="btn btn-secondary" id="projectModalCancelBtn">Annulla</button>
                        <button type="submit" class="btn btn-primary" id="projectModalSubmitBtn">
                            <span id="submitBtnText">Crea Progetto</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const projectsStyles = `
        <style>
            .projects-module {
                height: 100%;
                display: flex;
                flex-direction: column;
                background: var(--system-background);
            }
            
            .projects-header {
                background: var(--system-background-secondary);
                border-bottom: 1px solid var(--separator);
                padding: 24px 32px;
            }
            
            .projects-title {
                font-size: 28px;
                font-weight: 700;
                color: var(--label-primary);
                margin-bottom: 8px;
                letter-spacing: -0.01em;
            }
            
            .projects-subtitle {
                font-size: 16px;
                color: var(--label-secondary);
            }
            
            .projects-actions {
                margin-top: 20px;
                display: flex;
                gap: 12px;
                flex-wrap: wrap;
            }
            
            .action-btn {
                background: var(--system-blue);
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s var(--animation-timing);
                font-family: inherit;
            }
            
            .action-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(0, 122, 255, 0.3);
            }
            
            .action-btn.secondary {
                background: var(--system-fill);
                color: var(--label-primary);
                border: 1px solid var(--separator);
            }
            
            .action-btn.secondary:hover {
                background: var(--system-fill-secondary);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }
            
            .projects-content {
                flex: 1;
                padding: 24px 32px;
                overflow-y: auto;
            }
            
            .projects-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                gap: 20px;
                margin-bottom: 24px;
            }
            
            .project-card {
                background: var(--system-background-tertiary);
                border: 1px solid var(--separator);
                border-radius: 12px;
                padding: 20px;
                transition: all 0.2s var(--animation-timing);
                cursor: pointer;
            }
            
            .project-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
            }
            
            .project-header {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 12px;
            }
            
            .project-title {
                font-size: 18px;
                font-weight: 600;
                color: var(--label-primary);
                margin-bottom: 4px;
                flex: 1;
                margin-right: 12px;
            }
            
            .project-status {
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 11px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                white-space: nowrap;
            }
            
            .project-description {
                color: var(--label-secondary);
                font-size: 14px;
                line-height: 1.4;
                margin-bottom: 16px;
                display: -webkit-box;
                -webkit-line-clamp: 3;
                -webkit-box-orient: vertical;
                overflow: hidden;
            }
            
            .project-meta {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 12px;
                color: var(--label-tertiary);
                margin-bottom: 12px;
            }
            
            .project-priority {
                padding: 2px 6px;
                border-radius: 4px;
                font-size: 10px;
                font-weight: 600;
                text-transform: uppercase;
            }
            
            .project-actions {
                display: flex;
                gap: 8px;
                justify-content: flex-end;
            }
            
            .project-btn {
                padding: 6px 12px;
                border: none;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s var(--animation-timing);
            }
            
            .project-btn.edit {
                background: var(--system-blue);
                color: white;
            }
            
            .project-btn.delete {
                background: var(--system-red);
                color: white;
            }
            
            .project-btn:hover {
                transform: translateY(-1px);
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
            }
            
            /* Status Colors */
            .status-active { 
                background: var(--system-green); 
                color: white; 
            }
            .status-pending { 
                background: var(--system-orange); 
                color: white; 
            }
            .status-completed { 
                background: var(--system-blue); 
                color: white; 
            }
            .status-paused { 
                background: var(--system-gray); 
                color: white; 
            }
            
            /* Priority Colors */
            .priority-low {
                background: var(--system-fill);
                color: var(--label-secondary);
            }
            .priority-medium {
                background: var(--system-orange);
                color: white;
            }
            .priority-high {
                background: var(--system-red);
                color: white;
            }
            .priority-critical {
                background: var(--system-purple);
                color: white;
            }
            
            .empty-state {
                text-align: center;
                padding: 60px 20px;
                color: var(--label-secondary);
                grid-column: 1 / -1;
            }
            
            .empty-icon {
                font-size: 64px;
                margin-bottom: 16px;
                opacity: 0.5;
            }
            
            .empty-title {
                font-size: 20px;
                font-weight: 600;
                margin-bottom: 8px;
                color: var(--label-primary);
            }
            
            .empty-description {
                font-size: 14px;
                line-height: 1.4;
                max-width: 400px;
                margin: 0 auto;
            }
            
            @media (max-width: 768px) {
                .projects-grid {
                    grid-template-columns: 1fr;
                }
                
                .projects-actions {
                    flex-direction: column;
                }
                
                .project-header {
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 8px;
                }
            }
        </style>
    `;

    async function init(data) {
        try {
            projectsData = data || {
                list: [],
                counter: 1
            };
            
            const container = document.getElementById('projects-container');
            if (!container) {
                console.error('Container projects-container non trovato');
                return;
            }
            
            // Inserisci template e stili
            container.innerHTML = projectsStyles + projectsTemplate;
            
            // Genera interfaccia
            renderProjects();
            
            // Imposta event listeners
            setupEventListeners();
            
            isInitialized = true;
            console.log('Projects module inizializzato correttamente');
            
        } catch (error) {
            console.error('Errore inizializzazione projects:', error);
            if (window.AppAPI) {
                window.AppAPI.showNotification('Errore caricamento progetti', 'error');
            }
        }
    }
    
    function renderProjects() {
        const grid = document.getElementById('projectsGrid');
        if (!grid) return;
        
        if (!projectsData.list || projectsData.list.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📋</div>
                    <h3 class="empty-title">Nessun progetto trovato</h3>
                    <p class="empty-description">
                        Inizia creando il tuo primo progetto per organizzare le tue attività e monitorare i progressi.
                    </p>
                </div>
            `;
            return;
        }
        
        let html = '';
        projectsData.list.forEach(project => {
            const createdDate = new Date(project.createdAt).toLocaleDateString('it-IT');
            const deadlineText = project.deadline ? 
                `Scadenza: ${new Date(project.deadline).toLocaleDateString('it-IT')}` : 
                'Nessuna scadenza';
            
            html += `
                <div class="project-card" data-project-id="${project.id}">
                    <div class="project-header">
                        <h3 class="project-title">${escapeHtml(project.name)}</h3>
                        <span class="project-status status-${project.status}">${getStatusLabel(project.status)}</span>
                    </div>
                    
                    ${project.description ? `<p class="project-description">${escapeHtml(project.description)}</p>` : ''}
                    
                    <div class="project-meta">
                        <span>Creato il ${createdDate}</span>
                        <span class="project-priority priority-${project.priority || 'medium'}">${getPriorityLabel(project.priority || 'medium')}</span>
                    </div>
                    
                    <div class="project-meta">
                        <span>${deadlineText}</span>
                        <span>ID: #${project.id}</span>
                    </div>
                    
                    <div class="project-actions">
                        <button class="project-btn edit" data-action="edit" data-project-id="${project.id}">Modifica</button>
                        <button class="project-btn delete" data-action="delete" data-project-id="${project.id}">Elimina</button>
                    </div>
                </div>
            `;
        });
        
        grid.innerHTML = html;
        
        // Aggiungi event listeners per le cards dei progetti
        grid.querySelectorAll('.project-card').forEach(card => {
            // Click su card per dettagli
            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('project-btn')) {
                    const projectId = parseInt(card.dataset.projectId);
                    showProjectDetails(projectId);
                }
            });
            
            // Click sui pulsanti azioni
            card.querySelectorAll('.project-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    const projectId = parseInt(btn.dataset.projectId);
                    
                    if (action === 'edit') {
                        editProject(projectId);
                    } else if (action === 'delete') {
                        deleteProject(projectId);
                    }
                });
            });
        });
    }
    
    function getStatusLabel(status) {
        const labels = {
            active: 'Attivo',
            pending: 'In Attesa',
            completed: 'Completato',
            paused: 'In Pausa'
        };
        return labels[status] || 'Sconosciuto';
    }
    
    function getPriorityLabel(priority) {
        const labels = {
            low: 'Bassa',
            medium: 'Media',
            high: 'Alta',
            critical: 'Critica'
        };
        return labels[priority] || 'Media';
    }
    
    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, function(m) { return map[m]; });
    }
    
    function openProjectModal(project = null) {
        const modal = document.getElementById('projectModal');
        const form = document.getElementById('projectForm');
        const title = document.getElementById('projectModalTitle');
        const submitBtn = document.getElementById('submitBtnText');
        
        if (!modal || !form) return;
        
        // Reset form
        form.reset();
        
        if (project) {
            // Modalità modifica
            title.textContent = 'Modifica Progetto';
            submitBtn.textContent = 'Salva Modifiche';
            
            document.getElementById('projectName').value = project.name || '';
            document.getElementById('projectDescription').value = project.description || '';
            document.getElementById('projectStatus').value = project.status || 'active';
            document.getElementById('projectPriority').value = project.priority || 'medium';
            document.getElementById('projectDeadline').value = project.deadline || '';
            
            form.dataset.editId = project.id;
        } else {
            // Modalità creazione
            title.textContent = 'Nuovo Progetto';
            submitBtn.textContent = 'Crea Progetto';
            delete form.dataset.editId;
        }
        
        modal.style.display = 'block';
        
        const nameInput = document.getElementById('projectName');
        if (nameInput) nameInput.focus();
    }
    
    function closeProjectModal() {
        const modal = document.getElementById('projectModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }
    
    function saveProject(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const name = document.getElementById('projectName').value.trim();
        const description = document.getElementById('projectDescription').value.trim();
        const status = document.getElementById('projectStatus').value;
        const priority = document.getElementById('projectPriority').value;
        const deadline = document.getElementById('projectDeadline').value;
        
        if (!name) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Inserisci il nome del progetto', 'error');
            }
            return;
        }
        
        const projectData = {
            name,
            description,
            status,
            priority,
            deadline: deadline || null
        };
        
        if (form.dataset.editId) {
            // Modifica progetto esistente
            const projectId = parseInt(form.dataset.editId);
            const projectIndex = projectsData.list.findIndex(p => p.id === projectId);
            
            if (projectIndex !== -1) {
                projectsData.list[projectIndex] = {
                    ...projectsData.list[projectIndex],
                    ...projectData,
                    updatedAt: new Date().toISOString()
                };
                
                if (window.AppAPI) {
                    window.AppAPI.showNotification(`Progetto "${name}" modificato con successo`, 'success');
                }
            }
        } else {
            // Nuovo progetto
            const newProject = {
                id: projectsData.counter++,
                ...projectData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            projectsData.list.push(newProject);
            
            if (window.AppAPI) {
                window.AppAPI.showNotification(`Progetto "${name}" creato con successo`, 'success');
            }
        }
        
        renderProjects();
        closeProjectModal();
        saveData();
    }
    
    function editProject(projectId) {
        const project = projectsData.list.find(p => p.id === projectId);
        if (project) {
            openProjectModal(project);
        }
    }
    
    function deleteProject(projectId) {
        const project = projectsData.list.find(p => p.id === projectId);
        if (!project) return;
        
        if (confirm(`Sei sicuro di voler eliminare il progetto "${project.name}"?`)) {
            projectsData.list = projectsData.list.filter(p => p.id !== projectId);
            renderProjects();
            saveData();
            
            if (window.AppAPI) {
                window.AppAPI.showNotification(`Progetto "${project.name}" eliminato`, 'success');
            }
        }
    }
    
    function showProjectDetails(projectId) {
        const project = projectsData.list.find(p => p.id === projectId);
        if (!project) return;
        
        const createdDate = new Date(project.createdAt).toLocaleDateString('it-IT');
        const updatedDate = project.updatedAt ? new Date(project.updatedAt).toLocaleDateString('it-IT') : 'Mai';
        const deadlineText = project.deadline ? 
            new Date(project.deadline).toLocaleDateString('it-IT') : 
            'Nessuna scadenza';
        
        const details = `
Nome: ${project.name}
Stato: ${getStatusLabel(project.status)}
Priorità: ${getPriorityLabel(project.priority)}
Creato: ${createdDate}
Aggiornato: ${updatedDate}
Scadenza: ${deadlineText}
${project.description ? '\nDescrizione:\n' + project.description : ''}
        `;
        
        alert(details);
    }
    
    function exportProjects() {
        if (!projectsData.list || projectsData.list.length === 0) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Nessun progetto da esportare', 'info');
            }
            return;
        }
        
        let csvContent = "Nome,Descrizione,Stato,Priorità,Data Creazione,Scadenza\n";
        
        projectsData.list.forEach(project => {
            const createdDate = new Date(project.createdAt).toLocaleDateString('it-IT');
            const deadline = project.deadline ? new Date(project.deadline).toLocaleDateString('it-IT') : '';
            
            const row = [
                `"${project.name.replace(/"/g, '""')}"`,
                `"${(project.description || '').replace(/"/g, '""')}"`,
                `"${getStatusLabel(project.status)}"`,
                `"${getPriorityLabel(project.priority || 'medium')}"`,
                `"${createdDate}"`,
                `"${deadline}"`
            ].join(',');
            csvContent += row + "\n";
        });
        
        // Usa l'API dell'app per esportare
        if (typeof require !== 'undefined') {
            const { ipcRenderer } = require('electron');
            ipcRenderer.invoke('export-csv', csvContent, `progetti-${new Date().toISOString().split('T')[0]}.csv`)
                .then(result => {
                    if (result.success && window.AppAPI) {
                        window.AppAPI.showNotification('Report progetti esportato con successo', 'success');
                    }
                })
                .catch(error => {
                    console.error('Errore esportazione:', error);
                    if (window.AppAPI) {
                        window.AppAPI.showNotification('Errore durante l\'esportazione', 'error');
                    }
                });
        } else {
            // Fallback per ambienti senza Electron
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `progetti-${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            
            if (window.AppAPI) {
                window.AppAPI.showNotification('File CSV scaricato', 'success');
            }
        }
    }
    
    function saveData() {
        if (window.AppAPI) {
            window.AppAPI.saveModuleData('projects', projectsData);
        }
    }
    
    function setupEventListeners() {
        // Pulsanti header
        const newProjectBtn = document.getElementById('newProjectBtn');
        const exportProjectsBtn = document.getElementById('exportProjectsBtn');
        
        if (newProjectBtn) newProjectBtn.addEventListener('click', () => openProjectModal());
        if (exportProjectsBtn) exportProjectsBtn.addEventListener('click', exportProjects);
        
        // Modal controls
        const modalCloseBtn = document.getElementById('projectModalCloseBtn');
        const modalCancelBtn = document.getElementById('projectModalCancelBtn');
        const projectForm = document.getElementById('projectForm');
        
        if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProjectModal);
        if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeProjectModal);
        if (projectForm) projectForm.addEventListener('submit', saveProject);
        
        // Modal close on outside click
        const modal = document.getElementById('projectModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    closeProjectModal();
                }
            });
        }
        
        // ESC key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProjectModal();
            }
        });
    }
    
    return {
        init,
        openProjectModal,
        closeProjectModal,
        saveProject,
        editProject,
        deleteProject,
        exportProjects
    };
})();
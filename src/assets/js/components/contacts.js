// Modulo Contatti per IGBI Manager
window.ContactsModule = (function() {
    'use strict';
    
    let contactsData = null;
    let hasUnsavedChanges = false;
    
    const contactsTemplate = `
        <div class="contacts-module">
            <div class="contacts-header">
                <h1>Contatti</h1>
                <div class="contacts-actions">
                    <input type="text" id="searchInput" placeholder="Cerca..." class="search-input">
                    <button id="newContactBtn" class="btn-primary">Nuovo</button>
                    <button id="saveContactsBtn" class="btn-save">Salva</button>
                </div>
            </div>
            
            <div class="save-indicator" id="saveIndicator">
                Modifiche non salvate
            </div>
            
            <div class="contacts-list" id="contactsList">
                <!-- Lista contatti -->
            </div>
        </div>
        
        <!-- Modal Contatto -->
        <div id="contactModal" class="modal">
            <div class="modal-content">
                <h2 id="modalTitle">Nuovo Contatto</h2>
                <form id="contactForm">
                    <input type="text" id="contactName" placeholder="Nome" required>
                    <input type="email" id="contactEmail" placeholder="Email">
                    <input type="tel" id="contactPhone" placeholder="Telefono">
                    <input type="text" id="contactCompany" placeholder="Azienda">
                    <textarea id="contactNotes" placeholder="Note" rows="3"></textarea>
                    
                    <div class="modal-buttons">
                        <button type="button" id="cancelBtn">Annulla</button>
                        <button type="submit" id="submitBtn">Salva</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    let currentEditingId = null;
    
    async function init(data) {
        try {
            contactsData = data || { list: [], counter: 1 };
            
            const container = document.getElementById('contacts-container');
            if (!container) return;
            
            container.innerHTML = contactsTemplate;
            
            setupEventListeners();
            renderContacts();
            updateSaveIndicator();
            
            console.log('Contacts module inizializzato');
            
        } catch (error) {
            console.error('Errore inizializzazione contatti:', error);
        }
    }
    
    function setupEventListeners() {
        // Search
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                renderContacts(e.target.value);
            });
        }
        
        // New contact
        const newBtn = document.getElementById('newContactBtn');
        if (newBtn) {
            newBtn.addEventListener('click', () => openModal());
        }
        
        // Save
        const saveBtn = document.getElementById('saveContactsBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', saveData);
        }
        
        // Modal
        const form = document.getElementById('contactForm');
        if (form) {
            form.addEventListener('submit', handleSubmit);
        }
        
        const cancelBtn = document.getElementById('cancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', closeModal);
        }
        
        // Modal close on outside click
        const modal = document.getElementById('contactModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeModal();
            });
        }
    }
    
    function renderContacts(searchTerm = '') {
        const container = document.getElementById('contactsList');
        if (!container) return;
        
        let contacts = contactsData.list;
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            contacts = contacts.filter(contact => 
                contact.name.toLowerCase().includes(term) ||
                (contact.email && contact.email.toLowerCase().includes(term)) ||
                (contact.company && contact.company.toLowerCase().includes(term))
            );
        }
        
        if (contacts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>${searchTerm ? 'Nessun risultato' : 'Nessun contatto'}</p>
                </div>
            `;
            return;
        }
        
        const html = contacts.map(contact => `
            <div class="contact-item" data-id="${contact.id}">
                <div class="contact-avatar">
                    ${getInitials(contact.name)}
                </div>
                <div class="contact-info">
                    <div class="contact-name">${contact.name}</div>
                    <div class="contact-details">
                        ${contact.email || ''}
                        ${contact.email && contact.phone ? ' • ' : ''}
                        ${contact.phone || ''}
                    </div>
                    ${contact.company ? `<div class="contact-company">${contact.company}</div>` : ''}
                </div>
                <div class="contact-actions">
                    <button onclick="ContactsModule.editContact(${contact.id})" class="btn-edit">Modifica</button>
                    <button onclick="ContactsModule.deleteContact(${contact.id})" class="btn-delete">Elimina</button>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = html;
    }
    
    function getInitials(name) {
        if (!name) return '?';
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return parts[0][0].toUpperCase() + parts[parts.length-1][0].toUpperCase();
        }
        return name[0].toUpperCase();
    }
    
    function openModal(contact = null) {
        const modal = document.getElementById('contactModal');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('contactForm');
        
        if (contact) {
            title.textContent = 'Modifica Contatto';
            document.getElementById('contactName').value = contact.name || '';
            document.getElementById('contactEmail').value = contact.email || '';
            document.getElementById('contactPhone').value = contact.phone || '';
            document.getElementById('contactCompany').value = contact.company || '';
            document.getElementById('contactNotes').value = contact.notes || '';
            currentEditingId = contact.id;
        } else {
            title.textContent = 'Nuovo Contatto';
            form.reset();
            currentEditingId = null;
        }
        
        modal.style.display = 'block';
        document.getElementById('contactName').focus();
    }
    
    function closeModal() {
        const modal = document.getElementById('contactModal');
        modal.style.display = 'none';
        currentEditingId = null;
    }
    
    function handleSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('contactName').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const phone = document.getElementById('contactPhone').value.trim();
        const company = document.getElementById('contactCompany').value.trim();
        const notes = document.getElementById('contactNotes').value.trim();
        
        if (!name) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Nome obbligatorio', 'error');
            }
            return;
        }
        
        const contactData = {
            name,
            email,
            phone,
            company,
            notes,
            modified: new Date().toISOString()
        };
        
        if (currentEditingId) {
            // Modifica
            const index = contactsData.list.findIndex(c => c.id === currentEditingId);
            if (index !== -1) {
                contactsData.list[index] = { 
                    ...contactsData.list[index], 
                    ...contactData 
                };
            }
        } else {
            // Nuovo
            contactData.id = contactsData.counter++;
            contactData.created = new Date().toISOString();
            contactsData.list.push(contactData);
        }
        
        markAsModified();
        renderContacts();
        closeModal();
        
        if (window.AppAPI) {
            window.AppAPI.showNotification(
                currentEditingId ? 'Contatto modificato' : 'Contatto aggiunto', 
                'success'
            );
        }
    }
    
    function editContact(id) {
        const contact = contactsData.list.find(c => c.id === id);
        if (contact) {
            openModal(contact);
        }
    }
    
    function deleteContact(id) {
        if (confirm('Eliminare questo contatto?')) {
            contactsData.list = contactsData.list.filter(c => c.id !== id);
            markAsModified();
            renderContacts();
            
            if (window.AppAPI) {
                window.AppAPI.showNotification('Contatto eliminato', 'success');
            }
        }
    }
    
    function markAsModified() {
        hasUnsavedChanges = true;
        updateSaveIndicator();
    }
    
    function updateSaveIndicator() {
        const indicator = document.getElementById('saveIndicator');
        const saveBtn = document.getElementById('saveContactsBtn');
        
        if (indicator) {
            indicator.style.display = hasUnsavedChanges ? 'block' : 'none';
        }
        
        if (saveBtn) {
            saveBtn.disabled = !hasUnsavedChanges;
        }
    }
    
    function saveData() {
        if (!hasUnsavedChanges) {
            if (window.AppAPI) {
                window.AppAPI.showNotification('Nessuna modifica da salvare', 'info');
            }
            return;
        }
        
        if (window.AppAPI) {
            window.AppAPI.saveModuleData('contacts', contactsData);
            window.AppAPI.showNotification('Contatti salvati', 'success');
        }
        
        hasUnsavedChanges = false;
        updateSaveIndicator();
    }
    
    return {
        init,
        editContact,
        deleteContact,
        saveData
    };

})();
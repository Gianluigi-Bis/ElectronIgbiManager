const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const { spawn } = require('child_process');

let mainWindow;
let isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

// Percorsi per i file di dati
const isDevelopment = isDev;
let userDataPath, dataFilePath, backupPath;

if (isDevelopment) {
  userDataPath = path.join(__dirname, '..', 'data');
  dataFilePath = path.join(userDataPath, 'gestionale-data.json');
  backupPath = path.join(userDataPath, 'backups');
} else {
  userDataPath = app.getPath('userData');
  dataFilePath = path.join(userDataPath, 'gestionale-data.json');
  backupPath = path.join(userDataPath, 'backups');
}

// Dati di default aggiornati per IGBI Manager
const defaultData = {
  config: {
    theme: 'dark',
    user: {
      name: 'Utente',
      company: 'IGBI',
      role: 'Developer'
    },
    modules: {
      planner: { enabled: true, name: 'Pianificatore Settimanale' },
      applications: { enabled: true, name: 'Applicazioni' },
      contacts: { enabled: true, name: 'Rubrica Contatti' },
      settings: { enabled: true, name: 'Impostazioni' }
    }
  },
  planner: {
    workingHours: 'standard',
    activities: [],
    weekData: {},
    activityCounter: 1
  },
  applications: {
    quickAccessApps: [
      {
        id: 1,
        number: "1",
        name: "Credenziali IGBI",
        path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\credenziali.xlsx",
        icon: "🔐",
        description: "File Excel con credenziali e accessi",
        type: "quick",
        keyword: "cred"
      },
      {
        id: 2,
        number: "2", 
        name: "Tickets + Attività",
        path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\tickets+attività.xlsx",
        icon: "🎫",
        description: "Gestione ticket e attività lavorative",
        type: "quick",
        keyword: "ticket"
      },
      {
        id: 3,
        number: "3",
        name: "Query Ticket Vecchi",
        path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\Query + tips\\cercare tra i ticket vecchi.sql",
        icon: "🔍",
        description: "Script SQL per cercare nei ticket precedenti",
        type: "quick",
        keyword: "query"
      },
      {
        id: 4,
        number: "4",
        name: "SurroundList Tool",
        path: "C:\\Users\\gbistocchi\\Desktop\\SurroundList\\bin\\Debug\\SurroundList.exe",
        icon: "📝",
        description: "Strumento per gestione liste",
        type: "quick",
        keyword: "surround"
      },
      {
        id: 5,
        number: "5",
        name: "Upgrade Encrypted Fields",
        path: "\\\\Solgst-nas\\n\\TEMP\\IGBI\\PROGRAMMI\\UpgradeEncryptedFields.exe",
        icon: "🔒",
        description: "Tool per upgrade campi crittografati",
        type: "quick",
        keyword: "encrypt"
      }
    ],
    customApps: [],
    recentApps: [],
    appCounter: 6
  },
  contacts: {
    list: [],
    counter: 1
  },
  lastSaved: new Date().toISOString(),
  appVersion: '3.1.0'
};

let appData = { ...defaultData };

// Funzioni di gestione dati (identiche a prima)
async function ensureDataDirectory() {
  try {
    await fs.mkdir(userDataPath, { recursive: true });
    await fs.mkdir(backupPath, { recursive: true });
    
    console.log('📁 Directory dati creata:', userDataPath);
    console.log('📁 Directory backup creata:', backupPath);
    
    if (isDevelopment) {
      const gitignorePath = path.join(userDataPath, '.gitignore');
      if (!fsSync.existsSync(gitignorePath)) {
        await fs.writeFile(gitignorePath, '# Ignora i dati locali\n*.json\nbackups/\n!.gitignore\n!README.md\n', 'utf8');
        console.log('📝 File .gitignore creato in data/');
      }
    }
    
  } catch (error) {
    console.error('Errore creazione directory:', error);
  }
}

async function loadDataFromFile() {
  try {
    console.log('📂 Caricamento dati da:', dataFilePath);

    if (fsSync.existsSync(dataFilePath)) {
      const stats = fsSync.statSync(dataFilePath);
      console.log(`📏 Dimensione file: ${stats.size} bytes`);

      const fileContent = await fs.readFile(dataFilePath, 'utf8');

      if (!fileContent.trim()) {
        console.warn('⚠️ File vuoto! Ripristino dati di default.');
        appData = { ...defaultData };
        await saveDataToFile();
        return false;
      }

      let loadedData;
      try {
        loadedData = JSON.parse(fileContent);
      } catch (parseError) {
        console.error('❌ Errore parse JSON:', parseError.message);
        appData = { ...defaultData };
        await saveDataToFile();
        return false;
      }

      // Migrazione automatica da versioni precedenti
      if (loadedData.config && !loadedData.config.modules) {
        loadedData.planner = {
          workingHours: loadedData.config.workingHours || 'standard',
          activities: loadedData.config.activities || [],
          weekData: loadedData.weekData || {},
          activityCounter: loadedData.activityCounter || 1
        };
        loadedData.config.modules = defaultData.config.modules;
      }

      // Migrazione per il nuovo modulo applications
      if (!loadedData.applications) {
        loadedData.applications = { ...defaultData.applications };
      }

      // Rimozione moduli progetti e report se esistenti
      if (loadedData.projects) {
        delete loadedData.projects;
      }
      if (loadedData.reports) {
        delete loadedData.reports;
      }
      if (loadedData.config.modules.projects) {
        delete loadedData.config.modules.projects;
      }
      if (loadedData.config.modules.reports) {
        delete loadedData.config.modules.reports;
      }

      appData = {
        ...defaultData,
        ...loadedData,
        config: {
          ...defaultData.config,
          ...loadedData.config
        }
      };

      console.log('✅ Dati caricati correttamente dal file JSON');
      return true;
    } else {
      console.log('🆕 Primo avvio - creazione file dati');
      await saveDataToFile();
      return false;
    }
  } catch (error) {
    console.error('❌ Errore caricamento dati:', error);
    appData = { ...defaultData };
    await saveDataToFile();
    return false;
  }
}

// async function saveDataToFile() {
//   try {
//     appData.lastSaved = new Date().toISOString();
//     appData.appVersion = defaultData.appVersion;
//     const jsonData = JSON.stringify(appData, null, 2);

//     const tempPath = `${dataFilePath}.tmp`;
//     await fs.writeFile(tempPath, jsonData, 'utf8');
//     await fs.rename(tempPath, dataFilePath);

//     await createBackupIfNeeded();
//     console.log('💾 Dati salvati in modo atomico:', dataFilePath);
//     return true;
//   } catch (error) {
//     console.error('❌ Errore salvataggio dati:', error);
//     return false;
//   }
// }


async function saveDataToFile() {
  try {
    appData.lastSaved = new Date().toISOString();
    appData.appVersion = defaultData.appVersion;
    const jsonData = JSON.stringify(appData, null, 2);

    // Assicurati che la directory esista
    await fs.mkdir(path.dirname(dataFilePath), { recursive: true });

    const tempPath = `${dataFilePath}.tmp`;
    await fs.writeFile(tempPath, jsonData, 'utf8');
    
    // Se il file di destinazione non esiste, crealo prima
    if (!fsSync.existsSync(dataFilePath)) {
      await fs.writeFile(dataFilePath, '{}', 'utf8');
    }
    
    await fs.rename(tempPath, dataFilePath);

    await createBackupIfNeeded();
    console.log('💾 Dati salvati in modo atomico:', dataFilePath);
    return true;
  } catch (error) {
    console.error('❌ Errore salvataggio dati:', error);
    
    // Tentativo di salvataggio diretto se il rename fallisce
    try {
      const jsonData = JSON.stringify(appData, null, 2);
      await fs.writeFile(dataFilePath, jsonData, 'utf8');
      console.log('💾 Dati salvati con metodo fallback:', dataFilePath);
      await createBackupIfNeeded();
      return true;
    } catch (fallbackError) {
      console.error('❌ Errore anche con fallback:', fallbackError);
      return false;
    }
  }
}


async function createBackupIfNeeded() {
  try {
    const now = new Date();
    const backupFileName = `backup-${now.getFullYear()}-${(now.getMonth()+1).toString().padStart(2,'0')}-${now.getDate().toString().padStart(2,'0')}-${now.getHours().toString().padStart(2,'0')}.json`;
    const backupFilePath = path.join(backupPath, backupFileName);
    
    if (!fsSync.existsSync(backupFilePath)) {
      await fs.writeFile(backupFilePath, JSON.stringify(appData, null, 2), 'utf8');
      console.log('🔄 Backup creato:', backupFileName);
    }
    
    await cleanOldBackups();
  } catch (error) {
    console.error('Errore creazione backup:', error);
  }
}

async function cleanOldBackups() {
  try {
    const files = await fs.readdir(backupPath);
    const backupFiles = files
      .filter(file => file.startsWith('backup-') && file.endsWith('.json'))
      .sort()
      .reverse();
    
    if (backupFiles.length > 50) {
      const filesToDelete = backupFiles.slice(50);
      for (const file of filesToDelete) {
        await fs.unlink(path.join(backupPath, file));
      }
      console.log(`🗑️ Eliminati ${filesToDelete.length} backup vecchi`);
    }
  } catch (error) {
    console.error('Errore pulizia backup:', error);
  }
}

async function createWindow() {
  await ensureDataDirectory();
  await loadDataFromFile();

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: false,
      webSecurity: false
    },
    icon: __dirname + '/assets/icons/app-icon.png' ,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false,
    vibrancy: process.platform === 'darwin' ? 'under-window' : null,
    icon: getIconPath()
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    console.log('🚀 IGBI Manager avviato - Dati in:', dataFilePath);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('close', async (event) => {
    if (!app.isQuittingElectron) {
      await saveDataToFile();
      console.log('💾 Dati salvati prima della chiusura');
    }
  });

  if (isDev) {
    // mainWindow.webContents.openDevTools();
  }
}

// Funzione per ottenere il percorso icona corretto per ogni OS
function getIconPath() {
  if (process.platform === 'win32') {
    return path.join(__dirname, 'assets/icon/icon.ico');
  } else if (process.platform === 'darwin') {
    return path.join(__dirname, 'assets/icon/icon.icns');
  } else {
    return path.join(__dirname, 'assets/icon/icon.png');
  }
}

// IPC Handlers per IGBI Manager
ipcMain.handle('get-app-data', () => {
  console.log('📤 Invio dati app al renderer');
  return appData;
});

ipcMain.handle('save-app-data', async (event, data) => {
  console.log('📥 Ricevuti dati app dal renderer');
  appData = {
    ...appData,
    ...data,
    lastSaved: new Date().toISOString()
  };
  
  const success = await saveDataToFile();
  return { success, path: dataFilePath };
});

ipcMain.handle('update-module-data', async (event, moduleName, moduleData) => {
  console.log(`📥 Aggiornamento modulo ${moduleName}`);
  appData[moduleName] = {
    ...appData[moduleName],
    ...moduleData
  };
  
  const success = await saveDataToFile();
  return { success };
});

// Handler specifico per lanciare applicazioni
// Sostituisci il tuo handler 'launch-application' esistente con questo:
ipcMain.handle('launch-application', async (event, appPath) => {
  try {
    console.log(`🚀 Tentativo apertura applicazione: ${appPath} su ${process.platform}`);
    
    // Gestione speciale per Chrome
    if (appPath === 'Google Chrome' || appPath.toLowerCase().includes('chrome')) {
      return await launchChrome();
    }
    
    // Gestione per altri tipi di file/applicazioni
    if (process.platform === 'win32') {
      return await launchOnWindows(appPath);
    } else if (process.platform === 'darwin') {
      return await launchOnMac(appPath);
    } else if (process.platform === 'linux') {
      return await launchOnLinux(appPath);
    }
    
    return { success: false, error: 'Piattaforma non supportata' };
    
  } catch (error) {
    console.error('❌ Errore apertura applicazione:', error);
    return { success: false, error: error.message };
  }
});

// Aggiungi queste nuove funzioni dopo l'handler esistente:

// Lancio Chrome multipiattaforma
async function launchChrome(url = '') {
  return new Promise((resolve) => {
    let command, args;
    
    switch (process.platform) {
      case 'win32':
        // Windows - prova diversi approcci
        const { exec } = require('child_process');
        exec('start chrome', (error) => {
          if (error) {
            // Fallback: prova con il percorso completo
            exec('"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"', (fallbackError) => {
              if (fallbackError) {
                resolve({ success: false, error: `Errore lancio Chrome Windows: ${fallbackError.message}` });
              } else {
                resolve({ success: true, message: 'Chrome lanciato su Windows (fallback)' });
              }
            });
          } else {
            resolve({ success: true, message: 'Chrome lanciato su Windows' });
          }
        });
        return;
        
      case 'darwin':
        // macOS
        command = 'open';
        args = url ? ['-a', 'Google Chrome', url] : ['-a', 'Google Chrome'];
        break;
        
      case 'linux':
        // Linux
        command = 'google-chrome';
        args = url ? [url] : [];
        break;
        
      default:
        resolve({ success: false, error: 'Piattaforma non supportata per Chrome' });
        return;
    }
    
    // Per macOS e Linux
    const child = spawn(command, args, {
      detached: true,
      stdio: 'ignore'
    });
    
    child.unref();
    
    // Considera il lancio riuscito se non ci sono errori immediati
    setTimeout(() => {
      resolve({ success: true, message: `Chrome lanciato su ${process.platform}` });
    }, 500);
    
    child.on('error', (error) => {
      resolve({ success: false, error: `Errore lancio Chrome: ${error.message}` });
    });
  });
}

// Lancio su Windows
async function launchOnWindows(appPath) {
  const { exec } = require('child_process');
  
  return new Promise((resolve) => {
    // Gestione percorsi di rete UNC
    if (appPath.startsWith('\\\\')) {
      exec(`start "" "${appPath}"`, (error) => {
        if (error) {
          resolve({ success: false, error: error.message });
        } else {
          resolve({ success: true, message: 'Applicazione lanciata (UNC path)' });
        }
      });
      return;
    }
    
    // File/applicazioni locali
    if (appPath.endsWith('.xlsx') || appPath.endsWith('.xls')) {
      // Excel files
      exec(`start "" "${appPath}"`, (error) => {
        resolve(error ? 
          { success: false, error: error.message } : 
          { success: true, message: 'File Excel aperto' }
        );
      });
    } else if (appPath.endsWith('.exe')) {
      // Eseguibili
      spawn(appPath, [], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'Eseguibile lanciato' });
    } else if (appPath.endsWith('.sql')) {
      // File SQL - apri con editor predefinito
      shell.openPath(appPath).then(() => {
        resolve({ success: true, message: 'File SQL aperto' });
      }).catch(error => {
        resolve({ success: false, error: error.message });
      });
    } else {
      // Altri file - usa shell
      shell.openPath(appPath).then(() => {
        resolve({ success: true, message: 'File aperto con applicazione di default' });
      }).catch(error => {
        resolve({ success: false, error: error.message });
      });
    }
  });
}

// Lancio su macOS
async function launchOnMac(appPath) {
  return new Promise((resolve) => {
    if (appPath.endsWith('.app')) {
      // Applicazioni native Mac
      spawn('open', ['-a', appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'App lanciata su macOS' });
    } else if (appPath.endsWith('.xlsx') || appPath.endsWith('.xls')) {
      // Excel files
      spawn('open', [appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File Excel aperto su macOS' });
    } else if (appPath.endsWith('.sql')) {
      // File SQL
      spawn('open', [appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File SQL aperto su macOS' });
    } else if (appPath.endsWith('.exe')) {
      // File .exe su Mac - non supportati nativamente
      resolve({ success: false, error: 'File .exe non supportati su macOS' });
    } else {
      // Altri file
      spawn('open', [appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File aperto su macOS' });
    }
  });
}

// Lancio su Linux
async function launchOnLinux(appPath) {
  return new Promise((resolve) => {
    if (appPath.endsWith('.xlsx') || appPath.endsWith('.xls')) {
      // Prova LibreOffice Calc
      spawn('libreoffice', ['--calc', appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File Excel aperto con LibreOffice' });
    } else if (appPath.endsWith('.sql')) {
      // File SQL - editor di testo
      spawn('xdg-open', [appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File SQL aperto su Linux' });
    } else if (appPath.endsWith('.exe')) {
      // File .exe su Linux - prova con Wine se disponibile
      spawn('wine', [appPath], { detached: true, stdio: 'ignore' })
        .on('error', () => {
          resolve({ success: false, error: 'File .exe non supportato (Wine non installato)' });
        })
        .on('spawn', () => {
          resolve({ success: true, message: 'File .exe aperto con Wine' });
        });
    } else {
      // Altri file - usa xdg-open
      spawn('xdg-open', [appPath], { detached: true, stdio: 'ignore' });
      resolve({ success: true, message: 'File aperto su Linux' });
    }
  });
}

// Handler per aprire file browser
ipcMain.handle('show-open-dialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, options);
    return { success: true, filePaths: result.filePaths, canceled: result.canceled };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-data-path', () => {
  return {
    dataFile: dataFilePath,
    backupDir: backupPath,
    userDataDir: userDataPath
  };
});

ipcMain.handle('open-data-folder', async () => {
  try {
    await shell.openPath(userDataPath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-backup-list', async () => {
  try {
    const files = await fs.readdir(backupPath);
    const backups = files
      .filter(file => file.startsWith('backup-') && file.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 20);
    
    const backupInfo = await Promise.all(backups.map(async (file) => {
      const filePath = path.join(backupPath, file);
      const stats = await fs.stat(filePath);
      return {
        name: file,
        path: filePath,
        size: stats.size,
        date: stats.mtime.toISOString()
      };
    }));
    
    return { success: true, backups: backupInfo };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('export-json', async (event, data) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [{ name: 'File JSON', extensions: ['json'] }],
      defaultPath: `igbi-backup-${new Date().toISOString().split('T')[0]}.json`
    });
    
    if (!result.canceled) {
      await fs.writeFile(result.filePath, JSON.stringify(data, null, 2));
      return { success: true, path: result.filePath };
    }
    
    return { success: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('import-json', async (event, filePath) => {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    const parsedData = JSON.parse(data);
    
    if (parsedData.config) {
      return { success: true, data: parsedData };
    } else {
      return { success: false, error: 'File JSON non valido' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('export-csv', async (event, csvData, fileName) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [{ name: 'File CSV', extensions: ['csv'] }],
      defaultPath: fileName || `export-${new Date().toISOString().split('T')[0]}.csv`
    });
    
    if (!result.canceled) {
      await fs.writeFile(result.filePath, csvData);
      return { success: true, path: result.filePath };
    }
    
    return { success: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Funzioni auto-launch
ipcMain.handle('set-auto-launch', async (event, enabled) => {
  return { success: true };
});

ipcMain.handle('get-auto-launch', async () => {
  return { success: true, enabled: false };
});

// Gestione segnali di terminazione
async function gracefulShutdown(signal) {
    console.log(`🛑 Ricevuto segnale ${signal}, salvataggio dati...`);
    
    await saveDataToFile();
    console.log('💾 Dati salvati durante shutdown forzato');
    
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.destroy();
    }
    
    process.exit(0);
}

// Intercetta i segnali di terminazione
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGUSR2', () => gracefulShutdown('SIGUSR2'));

// Gestione errori non catturati
process.on('uncaughtException', async (error) => {
    console.error('❌ Errore non gestito:', error);
    await saveDataToFile();
    process.exit(1);
});

process.on('unhandledRejection', async (reason, promise) => {
    console.error('❌ Promise rifiutata non gestita:', reason);
    await saveDataToFile();
    process.exit(1);
});

app.whenReady().then(async () => {
  await createWindow();
  
  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  await saveDataToFile();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', (event) => {
  if (!app.isQuittingElectron) {
    event.preventDefault();
    app.isQuittingElectron = true;
    saveDataToFile().then(() => {
      app.quit();
    });
  }
});
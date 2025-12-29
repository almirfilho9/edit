const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const fs = require('fs');

let mainWindow = null;

let file = {
  name: 'novo-arquivo.txt',
  content: '',
  saved: false,
  path: null
};

// ----------------------
// CRIAR JANELA PRINCIPAL
// ----------------------
async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  await mainWindow.loadFile('src/pages/index.html');
}

// ----------------------
//  FUNÇÕES DE ARQUIVO
// ----------------------

function newFile() {
  file = {
    name: 'novo-arquivo.txt',
    content: '',
    saved: false,
    path: null
  };

  mainWindow.webContents.send('file-new', file);
}

async function openFile() {
  const dialogFile = await dialog.showOpenDialog({
    title: 'Abrir arquivo',
    filters: [{ name: 'Textos', extensions: ['txt', 'md', 'json'] }],
    properties: ['openFile']
  });

  if (dialogFile.canceled) return;

  const filePath = dialogFile.filePaths[0];
  const content = fs.readFileSync(filePath, 'utf8');

  file = {
    name: filePath.split('/').pop(),
    content,
    saved: true,
    path: filePath
  };

  mainWindow.webContents.send('file-opened', file);
}

async function saveFile(contentFromRenderer) {

  if (!file.path) {
    return saveFileAs(contentFromRenderer);
  }

  fs.writeFileSync(file.path, contentFromRenderer);

  file.saved = true;

  return true;
}

async function saveFileAs(contentFromRenderer) {
  const dialogSave = await dialog.showSaveDialog({
    title: 'Salvar arquivo como',
    defaultPath: app.getPath('documents') + '/novo-arquivo.txt',
    filters: [{ name: 'Textos', extensions: ['txt', 'md', 'json'] }]
  });

  if (dialogSave.canceled) return false;

  fs.writeFileSync(dialogSave.filePath, contentFromRenderer);

  file = {
    name: dialogSave.filePath.split('/').pop(),
    content: contentFromRenderer,
    saved: true,
    path: dialogSave.filePath
  };

  mainWindow.webContents.send('file-saved-as', file);

  return true;
}

// ----------------------
// MENU
// ----------------------

const templateMenu = [
  {
    label: 'Arquivo',
    submenu: [
      {
        label: 'Novo',
        click: () => newFile()
      },
      {
        label: 'Abrir',
        click: () => openFile()
      },
      {
        label: 'Salvar',
        click: () => { 
          mainWindow.webContents.send('request-content-save');
        }
      },
      {
        label: 'Salvar como',
        click: () => {
          mainWindow.webContents.send('request-content-save-as');
        }
      },
      { type: 'separator' },
      {
        label: 'Sair',
        role: process.platform === 'darwin' ? 'close' : 'quit'
      }
    ]
  }
];

const menu = Menu.buildFromTemplate(templateMenu);
Menu.setApplicationMenu(menu);

// ----------------------
// EVENTOS do RENDERER
// ----------------------

ipcMain.handle('save-file', async (event, content) => {
  return saveFile(content);
});

ipcMain.handle('save-file-as', async (event, content) => {
  return saveFileAs(content);
});

// ----------------------
// APP
// ----------------------

app.whenReady().then(createWindow);

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

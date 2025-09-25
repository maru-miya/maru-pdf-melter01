import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

console.log(`[Main] 実行環境: ${isDev ? '開発モード' : 'プロダクションモード'}`)

function createWindow() {
  console.log('[Main] ウィンドウ作成開始')
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js')
    },
    title: 'まるPDF溶解機 v1.0',
    show: false
  })
  console.log('[Main] ウィンドウ作成完了')

  mainWindow.once('ready-to-show', () => {
    console.log('[Main] ウィンドウを表示')
    mainWindow.show()
  })

  mainWindow.webContents.once('dom-ready', () => {
    console.log('[Main] DOM読み込み完了')
  })

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Main] ページ読み込み失敗: ${errorCode} - ${errorDescription} - ${validatedURL}`)
  })

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] ページ読み込み完了')
  })

  if (isDev) {
    console.log('[Main] 開発モード: localhost:5173に接続')
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    const htmlPath = join(__dirname, '../renderer/index.html')
    console.log(`[Main] プロダクションモード: ${htmlPath}を読み込み`)
    console.log(`[Main] HTMLファイル存在確認: ${existsSync(htmlPath)}`)

    if (existsSync(htmlPath)) {
      mainWindow.loadFile(htmlPath)
    } else {
      console.error(`[Main] HTMLファイルが見つかりません: ${htmlPath}`)
      // フォールバック: 基本的なHTMLを直接読み込み
      mainWindow.loadURL(`data:text/html,<h1>まるPDF溶解機</h1><p>HTMLファイルが見つかりませんでした</p>`)
    }
  }

  // セキュリティ設定
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl)
    if (parsedUrl.origin !== 'http://localhost:5173' && parsedUrl.protocol !== 'file:') {
      event.preventDefault()
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    return { action: 'deny' }
  })
}

// IPCハンドラー設定
function setupIpcHandlers() {
  console.log('[Main] select-file ハンドラー設定')
  ipcMain.handle('select-file', async () => {
    console.log('[Main] select-file ハンドラー呼び出し')
    const result = await dialog.showOpenDialog({
      filters: [
        { name: 'PDF Files', extensions: ['pdf'] }
      ],
      properties: ['openFile']
    })

    if (!result.canceled && result.filePaths.length > 0) {
      console.log(`[Main] ファイル選択: ${result.filePaths[0]}`)
      return result.filePaths[0]
    }
    console.log('[Main] ファイル選択キャンセル')
    return null
  })

  console.log('[Main] select-output-folder ハンドラー設定')
  ipcMain.handle('select-output-folder', async () => {
    console.log('[Main] select-output-folder ハンドラー呼び出し')
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })

    if (!result.canceled && result.filePaths.length > 0) {
      console.log(`[Main] フォルダ選択: ${result.filePaths[0]}`)
      return result.filePaths[0]
    }
    console.log('[Main] フォルダ選択キャンセル')
    return null
  })

  console.log('[Main] convert-pdf ハンドラー設定')
  ipcMain.handle('convert-pdf', async (event, filePath: string, outputPath: string, format: string) => {
    console.log(`[Main] 変換リクエスト受信:`)
    console.log(`  - PDF: ${filePath}`)
    console.log(`  - 出力先: ${outputPath}`)
    console.log(`  - フォーマット: ${format}`)

    try {
      const { PDFConverter } = await import('../converter/pdfConverter')
      console.log(`[Main] PDFConverter読み込み完了`)

      // 進捗コールバックを設定
      const converter = new PDFConverter((progress) => {
        console.log(`[Main] 進捗更新: ${progress.step} - ${progress.progress}% - ${progress.message}`)
        event.sender.send('conversion-progress', progress)
      })

      let result
      if (format === 'word') {
        console.log(`[Main] Word変換開始`)
        result = await converter.convertToWord(filePath, outputPath)
        console.log(`[Main] Word変換結果:`, result)
      } else {
        // PowerPoint変換は後で実装
        console.log(`[Main] PowerPoint変換は未実装`)
        throw new Error('PowerPoint変換は現在実装中です')
      }

      console.log(`[Main] 変換処理完了:`, result)
      return result
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '変換中にエラーが発生しました'
      console.error(`[Main] 変換エラー:`, error)
      return {
        success: false,
        error: errorMessage
      }
    }
  })
}

// アプリの初期化
app.whenReady().then(() => {
  console.log('[Main] アプリ初期化開始')

  // 設定とテンポラリディレクトリの作成
  const configDir = join(process.cwd(), 'config')
  const tempDir = join(process.cwd(), 'temp')

  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true })
    console.log(`[Main] 設定ディレクトリを作成: ${configDir}`)
  }
  if (!existsSync(tempDir)) {
    mkdirSync(tempDir, { recursive: true })
    console.log(`[Main] テンポラリディレクトリを作成: ${tempDir}`)
  }

  // IPC ハンドラーを設定
  console.log('[Main] IPCハンドラー設定開始')
  setupIpcHandlers()
  console.log('[Main] IPCハンドラー設定完了')

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // テンポラリファイルのクリーンアップ
  cleanupTempFiles()

  if (process.platform !== 'darwin') {
    app.quit()
  }
})

function cleanupTempFiles() {
  // TODO: テンポラリファイルの削除処理を実装
  console.log('[Main] Cleaning up temporary files...')
}
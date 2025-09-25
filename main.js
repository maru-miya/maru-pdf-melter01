const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const path = require('path')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  // HTMLファイルを作成して読み込む
  const fs = require('fs')
  const htmlPath = path.join(__dirname, 'temp.html')

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>maru-pdf-melter</title>
    <style>
        body {
            font-family: 'MS Gothic', 'Meiryo', Arial, sans-serif;
            margin: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 20px;
            border-bottom: 1px solid #eee;
            padding-bottom: 10px;
        }
        .drop-zone {
            border: 2px dashed #ccc;
            padding: 40px;
            text-align: center;
            margin: 20px 0;
            border-radius: 8px;
            transition: border-color 0.2s;
        }
        .drop-zone:hover { border-color: #007bff; background-color: #f8f9fa; }
        button {
            padding: 10px 20px;
            margin: 10px;
            background: #007bff;
            color: white;
            border: none;
            cursor: pointer;
            border-radius: 4px;
            font-size: 14px;
        }
        button:hover { background: #0056b3; }
        button:disabled { background: #ccc; cursor: not-allowed; }
        .format-options {
            margin: 20px 0;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 4px;
        }
        .format-options label {
            display: block;
            margin: 10px 0;
            cursor: pointer;
        }
        .info-box {
            padding: 10px;
            margin: 10px 0;
            border-radius: 4px;
            background: #e7f3ff;
            border: 1px solid #b3d9ff;
        }
        .status {
            margin-top: 20px;
            padding: 10px;
            border-radius: 4px;
        }
        .status.success { background: #d4edda; color: #155724; }
        .status.error { background: #f8d7da; color: #721c24; }
        .status.processing { background: #fff3cd; color: #856404; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>maru-pdf-melter</h1>
            <p>🔒 オフライン動作中</p>
        </div>

        <div class="drop-zone" id="dropzone">
            <p>PDFファイルをドラッグ&ドロップ</p>
            <p>または</p>
            <button onclick="selectFile()">ファイル選択</button>
        </div>

        <div id="selected-file" class="info-box" style="display:none;"></div>

        <div class="format-options">
            <p><strong>変換形式を選択:</strong></p>
            <label>
                <input type="radio" name="format" value="word" checked> Word (.docx)
            </label>
            <label>
                <input type="radio" name="format" value="powerpoint"> PowerPoint (.pptx)
            </label>
        </div>

        <div>
            <button onclick="selectOutputFolder()">保存先を選択</button>
            <div id="output-path" class="info-box" style="display:none;"></div>
        </div>

        <div style="text-align: center; margin: 20px 0;">
            <button onclick="convert()" id="convert-btn" disabled style="font-size: 16px; padding: 15px 30px;">
                🔄 変換開始
            </button>
        </div>

        <div id="status" class="status" style="display:none;"></div>

        <div style="margin-top: 20px; padding: 10px; background: #fff3cd; border-radius: 4px; text-align: center;">
            <small>⚠️ 注意: 処理は完全にローカルで実行されます</small>
        </div>
    </div>

    <script>
        let selectedFile = '';
        let outputPath = '';

        const { ipcRenderer } = require('electron');

        function selectFile() {
            ipcRenderer.invoke('select-file').then(filePath => {
                if (filePath) {
                    selectedFile = filePath;
                    const fileNameDiv = document.getElementById('selected-file');
                    const fileName = filePath.includes('\\\\') ?
                        filePath.split('\\\\').pop() : filePath.split('/').pop();
                    fileNameDiv.innerHTML = '<p><strong>選択されたファイル:</strong><br>' + fileName + '</p>';
                    fileNameDiv.style.display = 'block';
                    updateConvertButton();
                }
            }).catch(error => {
                console.error('ファイル選択エラー:', error);
                alert('ファイル選択でエラーが発生しました');
            });
        }

        function selectOutputFolder() {
            ipcRenderer.invoke('select-output-folder').then(folderPath => {
                if (folderPath) {
                    outputPath = folderPath;
                    const pathDiv = document.getElementById('output-path');
                    pathDiv.innerHTML = '<p><strong>保存先:</strong><br>' + folderPath + '</p>';
                    pathDiv.style.display = 'block';
                    updateConvertButton();
                }
            });
        }

        function updateConvertButton() {
            document.getElementById('convert-btn').disabled = !(selectedFile && outputPath);
        }

        function convert() {
            if (!selectedFile || !outputPath) {
                alert('PDFファイルと保存先を選択してください');
                return;
            }

            const format = document.querySelector('input[name="format"]:checked').value;
            const statusDiv = document.getElementById('status');

            statusDiv.className = 'status processing';
            statusDiv.innerHTML = '<p>変換中...</p>';
            statusDiv.style.display = 'block';

            console.log('変換開始:', selectedFile, outputPath, format);

            ipcRenderer.invoke('convert-pdf', selectedFile, outputPath, format)
                .then(result => {
                    console.log('変換結果:', result);
                    if (result.success) {
                        statusDiv.className = 'status success';
                        statusDiv.innerHTML = '<p><strong>変換完了！</strong><br>ファイルが保存されました:<br>' +
                            result.outputPath + '</p>';
                    } else {
                        statusDiv.className = 'status error';
                        statusDiv.innerHTML = '<p><strong>エラー:</strong><br>' + result.error + '</p>';
                    }
                })
                .catch(error => {
                    console.error('変換エラー:', error);
                    statusDiv.className = 'status error';
                    statusDiv.innerHTML = '<p><strong>変換でエラーが発生しました:</strong><br>' + error.message + '</p>';
                });
        }

        // ドラッグ&ドロップ
        const dropzone = document.getElementById('dropzone');
        dropzone.ondragover = (e) => {
            e.preventDefault();
            dropzone.style.borderColor = '#007bff';
            dropzone.style.backgroundColor = '#f8f9fa';
        };
        dropzone.ondragleave = (e) => {
            dropzone.style.borderColor = '#ccc';
            dropzone.style.backgroundColor = 'transparent';
        };
        dropzone.ondrop = (e) => {
            e.preventDefault();
            dropzone.style.borderColor = '#ccc';
            dropzone.style.backgroundColor = 'transparent';

            const files = e.dataTransfer.files;
            if (files.length > 0 && files[0].name.toLowerCase().endsWith('.pdf')) {
                selectedFile = files[0].path;
                const fileNameDiv = document.getElementById('selected-file');
                fileNameDiv.innerHTML = '<p><strong>選択されたファイル:</strong><br>' + files[0].name + '</p>';
                fileNameDiv.style.display = 'block';
                updateConvertButton();
            } else {
                alert('PDFファイルを選択してください');
            }
        };
    </script>
</body>
</html>`

  // HTMLファイルをUTF-8で書き出し
  fs.writeFileSync(htmlPath, html, 'utf8')

  mainWindow.loadFile(htmlPath)
  mainWindow.webContents.openDevTools()
}

// IPC handlers
ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
    properties: ['openFile']
  })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('select-output-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('convert-pdf', async (event, filePath, outputPath, format) => {
  console.log('変換リクエスト:', filePath, outputPath, format)

  try {
    const fs = require('fs')
    const pdfParse = require('pdf-parse')
    const { Document, Packer, Paragraph, TextRun } = require('docx')

    // PDFファイルを読み込み
    console.log('PDFファイル読み込み中...')
    const dataBuffer = fs.readFileSync(filePath)

    // PDFからテキストを抽出
    console.log('テキスト抽出中...')
    const data = await pdfParse(dataBuffer)

    if (!data.text || data.text.trim().length === 0) {
      return {
        success: false,
        error: 'PDFからテキストを抽出できませんでした。画像のみのPDFの可能性があります。'
      }
    }

    console.log(`抽出されたテキスト: ${data.text.length}文字`)

    if (format === 'word') {
      // テキストをスマートに処理してレイアウトを保持
      console.log('レイアウト解析中...')
      const structuredParagraphs = analyzeAndStructureText(data.text)

      // Word文書を作成
      console.log('Word文書作成中...')
      const docParagraphs = structuredParagraphs.map(paragraph =>
        createStyledParagraph(paragraph)
      )

      const doc = new Document({
        sections: [{
          properties: {},
          children: docParagraphs
        }]
      })

      // ファイル名を生成
      const baseName = path.basename(filePath, '.pdf')
      const outputFileName = `${baseName}_converted_${Date.now()}.docx`
      const fullOutputPath = path.join(outputPath, outputFileName)

      // Word文書を保存
      console.log('ファイル保存中...')
      const buffer = await Packer.toBuffer(doc)
      fs.writeFileSync(fullOutputPath, buffer)

      console.log('変換完了:', fullOutputPath)

      return {
        success: true,
        outputPath: fullOutputPath
      }

    } else {
      return {
        success: false,
        error: 'PowerPoint変換は現在実装中です'
      }
    }

  } catch (error) {
    console.error('変換エラー:', error)
    return {
      success: false,
      error: `変換中にエラーが発生しました: ${error.message}`
    }
  }
})

// テキスト解析とレイアウト保持のための関数
function analyzeAndStructureText(text) {
  const lines = text.split('\n').map(line => line.replace(/\r/g, ''));
  const paragraphs = [];
  let currentParagraph = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmedLine = line.trim();

    // 空行の処理（段落区切り）
    if (trimmedLine === '') {
      if (currentParagraph.length > 0) {
        paragraphs.push(analyzeParagraphType(currentParagraph.join(' ').trim()));
        currentParagraph = [];
      }
      continue;
    }

    // 短い行（見出しの可能性）をチェック
    const isHeading = isLikelyHeading(trimmedLine, i > 0 ? lines[i-1] : '', i < lines.length-1 ? lines[i+1] : '');

    // リスト項目をチェック
    const isListItem = isLikelyListItem(trimmedLine);

    if (isHeading || isListItem) {
      // 現在の段落を完成させる
      if (currentParagraph.length > 0) {
        paragraphs.push(analyzeParagraphType(currentParagraph.join(' ').trim()));
        currentParagraph = [];
      }

      // 見出しまたはリスト項目として追加
      if (isHeading) {
        paragraphs.push({ type: 'heading', text: trimmedLine, level: getHeadingLevel(trimmedLine) });
      } else {
        paragraphs.push({ type: 'list', text: trimmedLine, listType: getListType(trimmedLine) });
      }
    } else {
      // 通常の行として現在の段落に追加
      currentParagraph.push(line);
    }
  }

  // 最後の段落を処理
  if (currentParagraph.length > 0) {
    paragraphs.push(analyzeParagraphType(currentParagraph.join(' ').trim()));
  }

  return paragraphs.filter(p => p.text && p.text.length > 0);
}

function isLikelyHeading(line, prevLine, nextLine) {
  const trimmed = line.trim();

  // 短すぎる行（3文字以下）は見出しではない
  if (trimmed.length <= 3) return false;

  // 長すぎる行（100文字以上）は通常見出しではない
  if (trimmed.length > 100) return false;

  // 数字で始まる章番号
  if (/^[\d\.]+[\s\u3000]/.test(trimmed)) return true;

  // 全角文字で始まり、句点で終わらない短めの行
  if (/^[一二三四五六七八九十第\u4e00-\u9faf]/.test(trimmed) &&
      !trimmed.endsWith('。') &&
      !trimmed.endsWith('.') &&
      trimmed.length < 50) return true;

  // 前後の行が空行または前の行が短い場合
  if (prevLine.trim() === '' && trimmed.length < 60) return true;

  // 英語の見出しパターン
  if (/^[A-Z][a-zA-Z\s]+$/.test(trimmed) && trimmed.length < 50) return true;

  return false;
}

function isLikelyListItem(line) {
  const trimmed = line.trim();

  // 箇条書き記号
  if (/^[・•·‣⁃▪▫◦‾][\s\u3000]/.test(trimmed)) return true;

  // 数字付きリスト
  if (/^[\d]+[\.）][\s\u3000]/.test(trimmed)) return true;

  // アルファベット付きリスト
  if (/^[a-zA-Z][\.）][\s\u3000]/.test(trimmed)) return true;

  // 全角数字
  if (/^[１２３４５６７８９０]+[．）][\s\u3000]/.test(trimmed)) return true;

  // ハイフンやアスタリスク
  if (/^[-*][\s\u3000]/.test(trimmed)) return true;

  return false;
}

function getHeadingLevel(text) {
  // 数字レベルから見出しレベルを推定
  const numberMatch = text.match(/^(\d+)[\.\s]/);
  if (numberMatch) {
    const num = parseInt(numberMatch[1]);
    if (num <= 3) return 1;
    if (num <= 6) return 2;
    return 3;
  }

  // デフォルトは見出し2
  return 2;
}

function getListType(text) {
  const trimmed = text.trim();
  if (/^[\d]+[\.）]/.test(trimmed)) return 'numbered';
  if (/^[a-zA-Z][\.）]/.test(trimmed)) return 'lettered';
  return 'bulleted';
}

function analyzeParagraphType(text) {
  if (!text) return { type: 'normal', text: '' };

  // 段落の特徴を分析
  const length = text.length;

  if (length < 30 && !text.endsWith('。') && !text.endsWith('.')) {
    return { type: 'short', text: text };
  }

  return { type: 'normal', text: text };
}

function createStyledParagraph(paragraph) {
  const { TextRun, Paragraph, HeadingLevel } = require('docx');

  switch (paragraph.type) {
    case 'heading':
      return new Paragraph({
        children: [
          new TextRun({
            text: paragraph.text,
            font: 'MS Gothic',
            size: paragraph.level === 1 ? 32 : paragraph.level === 2 ? 28 : 26, // 16pt, 14pt, 13pt
            bold: true
          })
        ],
        heading: paragraph.level === 1 ? HeadingLevel.HEADING_1 :
                paragraph.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
        spacing: {
          before: 400,
          after: 200
        }
      });

    case 'list':
      return new Paragraph({
        children: [
          new TextRun({
            text: paragraph.text,
            font: 'MS Gothic',
            size: 24 // 12pt
          })
        ],
        bullet: {
          level: 0
        },
        spacing: {
          before: 100,
          after: 100
        }
      });

    case 'short':
      return new Paragraph({
        children: [
          new TextRun({
            text: paragraph.text,
            font: 'MS Gothic',
            size: 24, // 12pt
            italics: true
          })
        ],
        spacing: {
          before: 200,
          after: 200
        }
      });

    default: // normal
      return new Paragraph({
        children: [
          new TextRun({
            text: paragraph.text,
            font: 'MS Gothic',
            size: 24 // 12pt
          })
        ],
        spacing: {
          after: 200
        },
        alignment: 'left'
      });
  }
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
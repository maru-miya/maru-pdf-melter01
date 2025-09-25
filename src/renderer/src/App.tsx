import React, { useState, useCallback, useEffect } from 'react'
import FileDropZone from './components/FileDropZone'
import ConversionSettings from './components/ConversionSettings'
import ProgressDisplay from './components/ProgressDisplay'
import './App.css'

interface ConversionState {
  isConverting: boolean
  progress: number
  status: string
}

function App() {
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [outputPath, setOutputPath] = useState<string>('')
  const [conversionFormat, setConversionFormat] = useState<'word' | 'powerpoint'>('word')
  const [conversion, setConversion] = useState<ConversionState>({
    isConverting: false,
    progress: 0,
    status: ''
  })

  // 進捗更新のリスナーを設定
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.onConversionProgress((progress) => {
        setConversion(prev => ({
          ...prev,
          progress: progress.progress,
          status: progress.message
        }))
      })

      return () => {
        window.electronAPI.removeConversionProgressListener()
      }
    }
  }, [])

  const handleFileSelect = useCallback((filePath: string) => {
    setSelectedFile(filePath)
  }, [])

  const handleOutputPathSelect = useCallback(async () => {
    if (window.electronAPI) {
      const path = await window.electronAPI.selectOutputFolder()
      if (path) {
        setOutputPath(path)
      }
    }
  }, [])

  const handleConvert = useCallback(async () => {
    console.log(`[UI] 変換ボタンがクリックされました`)

    if (!selectedFile) {
      console.error(`[UI] ファイルが選択されていません`)
      alert('PDFファイルを選択してください')
      return
    }

    if (!outputPath) {
      console.error(`[UI] 出力先が選択されていません`)
      alert('保存先フォルダを選択してください')
      return
    }

    console.log(`[UI] 変換開始:`)
    console.log(`  - 選択ファイル: ${selectedFile}`)
    console.log(`  - 出力先: ${outputPath}`)
    console.log(`  - フォーマット: ${conversionFormat}`)

    setConversion({ isConverting: true, progress: 0, status: '変換を開始しています...' })

    try {
      if (!window.electronAPI) {
        console.error(`[UI] electronAPIが利用できません`)
        throw new Error('electronAPIが利用できません')
      }

      console.log(`[UI] electronAPI利用可能、変換処理呼び出し開始`)
      const result = await window.electronAPI.convertPdf(
        selectedFile,
        outputPath,
        conversionFormat
      )

      console.log(`[UI] electronAPI結果:`, result)

      if (result.success) {
        console.log(`[UI] 変換成功: ${result.outputPath}`)
        setConversion({
          isConverting: false,
          progress: 100,
          status: `変換完了！ファイルが保存されました: ${result.outputPath}`
        })
      } else {
        console.error(`[UI] 変換失敗: ${result.error}`)
        setConversion({
          isConverting: false,
          progress: 0,
          status: `エラー: ${result.error}`
        })
      }
    } catch (error) {
      console.error(`[UI] 例外発生:`, error)
      setConversion({
        isConverting: false,
        progress: 0,
        status: `エラーが発生しました: ${error}`
      })
    }
  }, [selectedFile, outputPath, conversionFormat])

  return (
    <div className="app">
      <header className="app-header">
        <h1>まるPDF溶解機 v1.0</h1>
        <div className="security-status">
          🔒 オフライン動作中
        </div>
      </header>

      <main className="app-main">
        <FileDropZone
          selectedFile={selectedFile}
          onFileSelect={handleFileSelect}
          disabled={conversion.isConverting}
        />

        <ConversionSettings
          format={conversionFormat}
          outputPath={outputPath}
          onFormatChange={setConversionFormat}
          onOutputPathSelect={handleOutputPathSelect}
          disabled={conversion.isConverting}
        />

        <button
          className="convert-button"
          onClick={handleConvert}
          disabled={!selectedFile || !outputPath || conversion.isConverting}
        >
          🔄 変換開始
        </button>

        {(conversion.isConverting || conversion.progress > 0) && (
          <ProgressDisplay
            progress={conversion.progress}
            status={conversion.status}
            isConverting={conversion.isConverting}
          />
        )}

        <div className="security-notice">
          ⚠️ 注意: 処理は完全にローカルで実行されます
        </div>
      </main>
    </div>
  )
}

export default App
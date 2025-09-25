import React, { useState, useCallback } from 'react'

interface FileDropZoneProps {
  selectedFile: string | null
  onFileSelect: (filePath: string) => void
  disabled: boolean
}

const FileDropZone: React.FC<FileDropZoneProps> = ({
  selectedFile,
  onFileSelect,
  disabled
}) => {
  const [isDragOver, setIsDragOver] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) {
      setIsDragOver(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    if (disabled) return

    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        onFileSelect(file.path)
      } else {
        alert('PDFファイルを選択してください')
      }
    }
  }, [disabled, onFileSelect])

  const handleFileSelect = useCallback(async () => {
    if (disabled || !window.electronAPI) return

    const filePath = await window.electronAPI.selectFile()
    if (filePath) {
      onFileSelect(filePath)
    }
  }, [disabled, onFileSelect])

  const getFileName = (filePath: string) => {
    return filePath.split(/[\\/]/).pop() || filePath
  }

  return (
    <div
      className={`file-drop-zone ${isDragOver ? 'drag-over' : ''} ${disabled ? 'disabled' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {selectedFile ? (
        <div className="selected-file">
          <div className="file-icon">📄</div>
          <div className="file-name">{getFileName(selectedFile)}</div>
          {!disabled && (
            <button className="change-file-button" onClick={handleFileSelect}>
              ファイルを変更
            </button>
          )}
        </div>
      ) : (
        <div className="drop-zone-content">
          <div className="drop-zone-text">
            PDFファイルをドラッグ&ドロップ<br />
            または
          </div>
          <button
            className="file-select-button"
            onClick={handleFileSelect}
            disabled={disabled}
          >
            ファイル選択
          </button>
        </div>
      )}
    </div>
  )
}

export default FileDropZone
import React from 'react'

interface ConversionSettingsProps {
  format: 'word' | 'powerpoint'
  outputPath: string
  onFormatChange: (format: 'word' | 'powerpoint') => void
  onOutputPathSelect: () => void
  disabled: boolean
}

const ConversionSettings: React.FC<ConversionSettingsProps> = ({
  format,
  outputPath,
  onFormatChange,
  onOutputPathSelect,
  disabled
}) => {
  const getShortPath = (path: string) => {
    if (path.length > 40) {
      return '...' + path.slice(-37)
    }
    return path
  }

  return (
    <div className="conversion-settings">
      <div className="format-selection">
        <span className="settings-label">変換形式:</span>
        <label className="format-option">
          <input
            type="radio"
            value="word"
            checked={format === 'word'}
            onChange={(e) => onFormatChange(e.target.value as 'word')}
            disabled={disabled}
          />
          Word (.docx)
        </label>
        <label className="format-option">
          <input
            type="radio"
            value="powerpoint"
            checked={format === 'powerpoint'}
            onChange={(e) => onFormatChange(e.target.value as 'powerpoint')}
            disabled={disabled}
          />
          PowerPoint (.pptx)
        </label>
      </div>

      <div className="output-path-selection">
        <span className="settings-label">保存先:</span>
        <div className="path-display">
          <button
            className="folder-select-button"
            onClick={onOutputPathSelect}
            disabled={disabled}
          >
            📁 選択
          </button>
          <span className="path-text">
            {outputPath ? getShortPath(outputPath) : '保存先を選択してください'}
          </span>
        </div>
      </div>
    </div>
  )
}

export default ConversionSettings
import React from 'react'

interface ProgressDisplayProps {
  progress: number
  status: string
  isConverting: boolean
}

const ProgressDisplay: React.FC<ProgressDisplayProps> = ({
  progress,
  status,
  isConverting
}) => {
  const getProgressBars = (progress: number) => {
    const totalBars = 10
    const filledBars = Math.floor((progress / 100) * totalBars)
    return '■'.repeat(filledBars) + '□'.repeat(totalBars - filledBars)
  }

  return (
    <div className="progress-display">
      <div className="progress-bar">
        <div className="progress-text">
          {isConverting ? '変換中...' : '完了'} {getProgressBars(progress)} {progress}%
        </div>
      </div>
      <div className="progress-status">
        📝 {status}
      </div>
    </div>
  )
}

export default ProgressDisplay
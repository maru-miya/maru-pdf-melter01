import * as fs from 'fs'
import * as path from 'path'
import pdf from 'pdf-parse'
import { Document, Packer, Paragraph, TextRun } from 'docx'

export interface ConversionProgress {
  step: string
  progress: number
  message: string
}

export interface ConversionResult {
  success: boolean
  outputPath?: string
  error?: string
}

export class PDFConverter {
  private progressCallback?: (progress: ConversionProgress) => void

  constructor(progressCallback?: (progress: ConversionProgress) => void) {
    this.progressCallback = progressCallback
  }

  private updateProgress(step: string, progress: number, message: string) {
    if (this.progressCallback) {
      this.progressCallback({ step, progress, message })
    }
  }

  async convertToWord(
    pdfPath: string,
    outputDir: string,
    filename?: string
  ): Promise<ConversionResult> {
    try {
      console.log(`[PDFConverter] 変換開始: ${pdfPath} -> ${outputDir}`)
      this.updateProgress('reading', 10, 'PDFファイルを読み込み中...')

      // PDFファイルの存在確認
      console.log(`[PDFConverter] PDFファイル存在確認: ${pdfPath}`)
      if (!fs.existsSync(pdfPath)) {
        console.error(`[PDFConverter] PDFファイルが見つかりません: ${pdfPath}`)
        throw new Error('PDFファイルが見つかりません')
      }
      console.log(`[PDFConverter] PDFファイル確認済み`)

      // 出力ディレクトリの存在確認・作成
      console.log(`[PDFConverter] 出力ディレクトリ確認: ${outputDir}`)
      if (!fs.existsSync(outputDir)) {
        console.log(`[PDFConverter] 出力ディレクトリを作成: ${outputDir}`)
        fs.mkdirSync(outputDir, { recursive: true })
      }

      // PDFファイルを読み込み
      console.log(`[PDFConverter] PDFファイル読み込み開始`)
      const dataBuffer = fs.readFileSync(pdfPath)
      console.log(`[PDFConverter] PDFファイル読み込み完了: ${dataBuffer.length}bytes`)
      this.updateProgress('parsing', 30, 'PDFを解析中...')

      // PDFからテキストを抽出
      console.log(`[PDFConverter] テキスト抽出開始`)
      const data = await pdf(dataBuffer)
      console.log(`[PDFConverter] テキスト抽出完了: ${data.text?.length || 0}文字`)
      this.updateProgress('extracting', 50, 'テキストを抽出中...')

      if (!data.text || data.text.trim().length === 0) {
        console.error(`[PDFConverter] テキストが空です`)
        throw new Error('PDFからテキストを抽出できませんでした。画像のみのPDFの可能性があります。')
      }

      // テキストを段落に分割
      console.log(`[PDFConverter] 段落分割開始`)
      const paragraphs = this.splitIntoParagraphs(data.text)
      console.log(`[PDFConverter] 段落分割完了: ${paragraphs.length}段落`)
      this.updateProgress('formatting', 70, 'Word文書を作成中...')

      // Word文書を作成
      console.log(`[PDFConverter] Word文書作成開始`)
      const doc = this.createWordDocument(paragraphs)
      console.log(`[PDFConverter] Word文書作成完了`)
      this.updateProgress('generating', 85, 'ファイルを生成中...')

      // 出力ファイル名を生成
      const outputFileName = filename || this.generateOutputFilename(pdfPath)
      const outputPath = path.join(outputDir, outputFileName)
      console.log(`[PDFConverter] 出力パス: ${outputPath}`)

      // Word文書をファイルに保存
      console.log(`[PDFConverter] Wordファイル生成開始`)
      const buffer = await Packer.toBuffer(doc)
      console.log(`[PDFConverter] バッファ生成完了: ${buffer.length}bytes`)

      console.log(`[PDFConverter] ファイル書き込み開始: ${outputPath}`)
      fs.writeFileSync(outputPath, buffer)

      // ファイル作成確認
      if (fs.existsSync(outputPath)) {
        const stats = fs.statSync(outputPath)
        console.log(`[PDFConverter] ファイル作成成功: ${outputPath} (${stats.size}bytes)`)
      } else {
        console.error(`[PDFConverter] ファイル作成失敗: ${outputPath}`)
        throw new Error('ファイルの保存に失敗しました')
      }

      this.updateProgress('complete', 100, '変換が完了しました！')

      return {
        success: true,
        outputPath: outputPath
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '不明なエラーが発生しました'
      console.error(`[PDFConverter] エラー発生:`, error)
      this.updateProgress('error', 0, `エラー: ${errorMessage}`)

      return {
        success: false,
        error: errorMessage
      }
    }
  }

  private splitIntoParagraphs(text: string): string[] {
    // テキストを段落に分割（改行で分割し、空行を除去）
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
  }

  private createWordDocument(paragraphs: string[]): Document {
    const docParagraphs = paragraphs.map(text =>
      new Paragraph({
        children: [
          new TextRun({
            text: text,
            font: 'MS Gothic', // 日本語フォント
            size: 24 // 12pt
          })
        ],
        spacing: {
          after: 200 // 段落間隔
        }
      })
    )

    return new Document({
      sections: [{
        properties: {},
        children: docParagraphs
      }]
    })
  }

  private generateOutputFilename(pdfPath: string): string {
    const baseName = path.basename(pdfPath, '.pdf')
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    return `${baseName}_converted_${timestamp}.docx`
  }

  async extractText(pdfPath: string): Promise<string> {
    try {
      this.updateProgress('reading', 20, 'PDFファイルを読み込み中...')

      const dataBuffer = fs.readFileSync(pdfPath)
      this.updateProgress('parsing', 60, 'テキストを抽出中...')

      const data = await pdf(dataBuffer)
      this.updateProgress('complete', 100, 'テキスト抽出完了')

      return data.text || ''
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'テキスト抽出に失敗しました'
      this.updateProgress('error', 0, `エラー: ${errorMessage}`)
      throw new Error(errorMessage)
    }
  }
}
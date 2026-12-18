import { jsPDF } from 'jspdf'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx'

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

export function downloadBriefAsPdf(brief) {
  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
  })

  const margin = 20
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const usableWidth = pageWidth - margin * 2

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(11)

  const lines = pdf.splitTextToSize(brief, usableWidth)

  let y = margin

  for (const line of lines) {
    if (y > pageHeight - margin) {
      pdf.addPage()
      y = margin
    }

    pdf.text(line, margin, y)
    y += 6
  }

  pdf.save('briefready-project-brief.pdf')
}

export async function downloadBriefAsWord(brief) {
  const paragraphs = brief.split('\n').map(
    (line) =>
      new Paragraph({
        children: [
          new TextRun(line),
        ],
      }),
  )

  const document = new Document({
    sections: [
      {
        children: paragraphs,
      },
    ],
  })

  const blob = await Packer.toBlob(document)

  downloadBlob(blob, 'briefready-project-brief.docx')
}
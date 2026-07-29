import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Export data to Excel (.xlsx) file.
 * @param {Array<Object>|Array<Array>} data - The raw data array (objects or rows)
 * @param {Array<string>} [headers] - The column header names (required if data is Array of Arrays)
 * @param {string} [fileName] - The output file name (default: 'report')
 */
export const exportToExcel = (data, headers, fileName = 'report') => {
  let worksheet;
  
  if (Array.isArray(data[0]) && headers) {
    // If the data is rows of values, convert to objects using headers
    const formattedData = data.map(row => {
      const obj = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    });
    worksheet = XLSX.utils.json_to_sheet(formattedData);
  } else {
    // Standard array of objects
    worksheet = XLSX.utils.json_to_sheet(data);
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
  
  const cleanFileName = fileName.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${cleanFileName}_${dateStr}.xlsx`);
};

/**
 * Export data to PDF file.
 * @param {string} title - The title of the PDF document
 * @param {Array<string>} headers - Header columns for the table
 * @param {Array<Array>} rows - Rows data matching headers
 * @param {string} [fileName] - The output file name (default: 'report')
 */
export const exportToPDF = (title, headers, rows, fileName = 'report') => {
  const doc = new jsPDF();

  // Clean rows to strip HTML tags if any
  const cleanRows = rows.map(row => 
    row.map(cell => {
      if (cell === null || cell === undefined) return '';
      return String(cell).replace(/<\/?[^>]+(>|$)/g, ''); // Basic HTML tag strip
    })
  );

  // Document Title
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(title, 14, 15);

  // Metadata/Date
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 21);
  doc.text('FreshGuru Enterprise Business Intelligence', 14, 25);

  // Table Configuration
  autoTable(doc, {
    head: [headers],
    body: cleanRows,
    startY: 30,
    theme: 'grid',
    styles: { 
      fontSize: 9,
      font: 'helvetica',
      cellPadding: 4,
      valign: 'middle'
    },
    headStyles: { 
      fillColor: [10, 74, 52], // dark green [#0a4a34]
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] // slate-50
    },
    margin: { top: 30, left: 14, right: 14 }
  });

  const cleanFileName = fileName.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`${cleanFileName}_${dateStr}.pdf`);
};

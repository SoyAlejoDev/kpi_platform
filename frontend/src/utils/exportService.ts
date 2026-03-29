/**
 * Export Service - Funciones para exportar datos y gráficos
 */
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

/**
 * Exporta datos a formato CSV
 */
export const exportToCSV = (data: any[], filename: string, headers?: string[]) => {
  if (!data || data.length === 0) {
    console.error('No hay datos para exportar');
    return;
  }

  // Obtener headers automáticamente si no se proporcionan
  const keys = headers || Object.keys(data[0]);
  
  // Crear contenido CSV
  const csvContent = [
    keys.join(','), // Header row
    ...data.map(row => 
      keys.map(key => {
        const value = row[key];
        // Escapar comas y comillas
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(',')
    )
  ].join('\n');

  // Crear blob y descargar
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

/**
 * Exporta datos a formato Excel (.xlsx)
 */
export const exportToExcel = (data: any[], filename: string, sheetName: string = 'Datos') => {
  if (!data || data.length === 0) {
    console.error('No hay datos para exportar');
    return;
  }

  // Crear workbook y worksheet
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // Descargar archivo
  XLSX.writeFile(workbook, `${filename}.xlsx`);
};

/**
 * Exporta datos a formato PDF
 */
export const exportToPDF = (
  data: any[], 
  filename: string, 
  title: string,
  headers?: string[],
  columnWidths?: number[]
) => {
  if (!data || data.length === 0) {
    console.error('No hay datos para exportar');
    return;
  }

  const doc = new jsPDF();
  const keys = headers || Object.keys(data[0]);

  // Título
  doc.setFontSize(18);
  doc.text(title, 14, 22);

  // Fecha de generación
  doc.setFontSize(10);
  doc.text(`Generado: ${new Date().toLocaleDateString('es-AR', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })}`, 14, 30);

  // Tabla
  autoTable(doc, {
    head: [keys.map(k => k.charAt(0).toUpperCase() + k.slice(1))],
    body: data.map(row => keys.map(key => String(row[key] ?? ''))),
    startY: 35,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
    columnStyles: columnWidths ? 
      columnWidths.reduce((acc, w, i) => ({ ...acc, [i]: { cellWidth: w } }), {}) 
      : undefined
  });

  doc.save(`${filename}.pdf`);
};

/**
 * Exporta un elemento HTML como imagen PNG
 */
export const exportElementToPNG = async (
  elementId: string, 
  filename: string
): Promise<boolean> => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Elemento con ID ${elementId} no encontrado`);
    return false;
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: '#ffffff',
      logging: false
    });

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${filename}.png`;
    link.click();
    return true;
  } catch (error) {
    console.error('Error al exportar a PNG:', error);
    return false;
  }
};

/**
 * Exporta gráfico como imagen PNG
 */
export const exportChartToPNG = async (
  chartElement: HTMLElement, 
  filename: string
): Promise<boolean> => {
  try {
    const canvas = await html2canvas(chartElement, {
      scale: 2,
      backgroundColor: '#ffffff',
      logging: false
    });

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${filename}.png`;
    link.click();
    return true;
  } catch (error) {
    console.error('Error al exportar gráfico a PNG:', error);
    return false;
  }
};

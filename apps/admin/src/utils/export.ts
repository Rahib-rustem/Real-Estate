/**
 * Utility functions for exporting data to CSV
 */

export interface ExportColumn<T> {
  key: string;
  label: string;
  render?: (value: any, row: T) => string;
}

/**
 * Converts data to CSV format
 */
export function convertToCSV<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumn<T>[],
): string {
  // Create header row
  const headers = columns.map((col) => escapeCSVValue(col.label)).join(',');
  
  // Create data rows
  const rows = data.map((row) => {
    return columns
      .map((col) => {
        const value = col.render ? col.render(row[col.key], row) : row[col.key];
        return escapeCSVValue(value);
      })
      .join(',');
  });
  
  return [headers, ...rows].join('\n');
}

/**
 * Escapes CSV values (handles commas, quotes, newlines)
 */
function escapeCSVValue(value: any): string {
  if (value === null || value === undefined) {
    return '';
  }
  
  const stringValue = String(value);
  
  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  
  return stringValue;
}

/**
 * Downloads data as CSV file
 */
export function downloadCSV<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string,
): void {
  const csv = convertToCSV(data, columns);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}


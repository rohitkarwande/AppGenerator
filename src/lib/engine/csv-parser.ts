/**
 * A lightweight CSV parser that handles basic CSV structure and mapping.
 */
export function parseCSV(content: string): any[] {
  const lines = content.split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map(h => h.trim());
  const data = lines.slice(1).map(line => {
    const values = line.split(",").map(v => v.trim());
    const obj: any = {};
    headers.forEach((header, i) => {
      obj[header] = values[i];
    });
    return obj;
  });

  return data;
}

/**
 * Maps CSV data to Model fields based on a mapping object.
 */
export function mapCsvData(csvData: any[], mapping: Record<string, string>): any[] {
  return csvData.map(row => {
    const mapped: any = {};
    Object.entries(mapping).forEach(([modelField, csvCol]) => {
      mapped[modelField] = row[csvCol];
    });
    return mapped;
  });
}

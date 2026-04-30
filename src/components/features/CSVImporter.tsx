"use client";

import React, { useState } from "react";
import { ModelSpec } from "@/lib/engine/schema";
import { Upload, X, Check, ArrowRight } from "lucide-react";
import { parseCSV, mapCsvData } from "@/lib/engine/csv-parser";

interface CSVImporterProps {
  model: ModelSpec;
  onImport: (data: any[]) => void;
  onClose: () => void;
}

export default function CSVImporter({ model, onImport, onClose }: CSVImporterProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [file, setFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Mock processing CSV
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      
      // Read file content
      const text = await selectedFile.text();
      const rows = parseCSV(text);
      if (rows.length > 0) {
        setCsvHeaders(Object.keys(rows[0]));
      }
      setStep(2);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-gray-200">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">Import {model.pluralName || model.name}</h3>
            <p className="text-sm text-gray-500">Upload a CSV file to bulk import records</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-8">
          {step === 1 ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Drag and drop your CSV file here, or click to browse</p>
              <input type="file" accept=".csv" onChange={handleFileChange} className="hidden" id="csv-upload" />
              <label htmlFor="csv-upload" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold cursor-pointer hover:bg-blue-700 transition-all inline-block">
                Select File
              </label>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-100 rounded-lg">
                <Check className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-green-800">File "{file?.name}" ready for mapping</span>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-gray-400">Field Mapping</h4>
                {model.fields.map((field) => (
                  <div key={field.id} className="flex items-center gap-4">
                    <div className="flex-1 text-sm font-medium">{field.label}</div>
                    <ArrowRight className="w-4 h-4 text-gray-300" />
                    <select 
                      className="flex-1 px-3 py-2 border rounded-md bg-transparent border-gray-200 text-sm"
                      value={mapping[field.name] || ""}
                      onChange={(e) => setMapping({ ...mapping, [field.name]: e.target.value })}
                    >
                      <option value="">Choose CSV column...</option>
                      {csvHeaders.map(header => (
                        <option key={header} value={header}>{header}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <button 
                onClick={async () => {
                  const text = await file!.text();
                  const rows = parseCSV(text);
                  const mapped = mapCsvData(rows, mapping);
                  onImport(mapped);
                  onClose();
                }}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:bg-blue-700 transition-all"
              >
                Start Import ({csvHeaders.length > 0 ? "Mapped" : "Unmapped"})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React from "react";
import { FieldSpec } from "@/lib/engine/schema";

// Basic UI Components (these would ideally be in a separate UI library)
const Input = ({ label, ...props }: any) => (
  <div className="flex flex-col gap-1 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <input
      className="px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none bg-white border-gray-300 text-gray-900"
      {...props}
    />
  </div>
);

const Checkbox = ({ label, ...props }: any) => (
  <div className="flex items-center gap-2">
    <input type="checkbox" className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" {...props} />
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
  </div>
);

const Select = ({ label, options, ...props }: any) => (
  <div className="flex flex-col gap-1 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <select
      className="px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none bg-white border-gray-300 text-gray-900"
      {...props}
    >
      <option value="">Select option...</option>
      {options?.map((opt: string) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  </div>
);

const ImageUpload = ({ label }: any) => (
  <div className="flex flex-col gap-2 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-blue-500 transition-colors cursor-pointer group">
      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2 group-hover:bg-blue-50">
        <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <p className="text-xs text-gray-500">Click to upload image</p>
    </div>
  </div>
);

const RelationshipLookup = ({ label, reference }: any) => (
  <div className="flex flex-col gap-1 w-full">
    {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
    <div className="relative">
      <input
        type="text"
        placeholder={`Search for ${reference}...`}
        className="px-3 py-2 pl-10 border rounded-md w-full bg-white border-gray-300"
      />
      <div className="absolute left-3 top-2.5">
        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
    </div>
  </div>
);

/**
 * Registry of dynamic components based on field types.
 */
export const ComponentRegistry: Record<string, React.FC<any>> = {
  text: (props) => <Input type="text" {...props} />,
  number: (props) => <Input type="number" {...props} />,
  email: (props) => <Input type="email" {...props} />,
  password: (props) => <Input type="password" {...props} />,
  boolean: (props) => <Checkbox {...props} />,
  select: (props) => <Select {...props} />,
  date: (props) => <Input type="date" {...props} />,
  image: (props) => <ImageUpload {...props} />,
  relationship: (props) => <RelationshipLookup {...props} />,
  // Fallback for unknown types
  unknown: ({ type }: { type: string }) => (
    <div className="p-3 border border-yellow-500 bg-yellow-50 text-yellow-700 rounded-md text-sm">
      Warning: Unknown component type "{type}". Using fallback.
      <Input type="text" placeholder={`Fallback for ${type}`} />
    </div>
  ),
};

export function renderField(field: FieldSpec, value: any, onChange: (val: any) => void) {
  if (!field) {
    return (
      <div className="p-3 border border-red-200 bg-red-50 text-red-600 rounded-md text-xs italic">
        Error: Invalid field specification detected.
      </div>
    );
  }

  const Component = ComponentRegistry[field.type] || ComponentRegistry.unknown;
  
  return (
    <Component
      key={field.id || field.name}
      label={field.label || "Untitled Field"}
      placeholder={field.placeholder}
      required={field.required}
      options={field.options}
      type={field.type}
      value={value ?? field.defaultValue ?? ""}
      onChange={(e: any) => {
        const val = field.type === "boolean" ? e.target.checked : e.target.value;
        onChange(val);
      }}
    />
  );
}

import { v4 as uuidv4 } from "uuid";
import { AppSpec, AppSpecSchema } from "./schema";

export interface ValidationResult {
  success: boolean;
  data?: AppSpec;
  errors?: string[];
}

/**
 * Validates the raw JSON input against the AppSpecSchema.
 * Handles partial or messy configurations gracefully.
 */
export function validateConfig(rawJson: any): ValidationResult {
  try {
    const parsed = AppSpecSchema.safeParse(rawJson);
    if (!parsed.success) {
      return {
        success: false,
        errors: parsed.error.issues.map(
          (err) => `${err.path.join(".")}: ${err.message}`
        ),
      };
    }
    return {
      success: true,
      data: parsed.data,
    };
  } catch (error) {
    return {
      success: false,
      errors: [(error as Error).message],
    };
  }
}

/**
 * Normalizes the configuration by ensuring IDs exist and filling in logical defaults.
 * Now enhanced with "Heuristic Mapping" to support non-standard JSON formats.
 */
export function normalizeConfig(config: any): AppSpec {
  // 1. Initial deep copy and safety check
  let raw = (config && typeof config === "object" && !Array.isArray(config)) ? JSON.parse(JSON.stringify(config)) : {};
  
  // 2. HEURISTIC MAPPING: Handle non-standard structures (e.g., database.tables -> models)
  if (!raw.models && raw.database?.tables) {
    raw.models = raw.database.tables;
  }
  
  if (!raw.pages && raw.ui?.pages) {
    raw.pages = raw.ui.pages;
  }

  const normalized: any = {
    version: raw.version || "1.0.0",
    appName: raw.appName || "Untitled App",
    description: raw.description || "",
    language: raw.language || "en",
    theme: {
      primaryColor: raw.theme?.primaryColor || "#3b82f6",
      darkMode: raw.theme?.darkMode || false,
      borderRadius: raw.theme?.borderRadius || "md",
    },
    auth: {
      enabled: raw.auth?.enabled ?? true,
      methods: Array.isArray(raw.auth?.methods) ? raw.auth.methods : ["email"],
    },
    models: [],
    pages: []
  };

  // 3. NORMALIZE MODELS
  const rawModels = Array.isArray(raw.models) ? raw.models : [];
  normalized.models = rawModels.map((m: any) => {
    const fields = Array.isArray(m.fields) ? m.fields : [];
    return {
      id: m.id || uuidv4(),
      name: m.name || "Untitled",
      pluralName: m.pluralName || `${m.name || "Record"}s`,
      fields: fields.map((f: any) => {
        // Map common type aliases
        let type = f.type || "text";
        if (type === "string") type = "text";
        if (type === "uuid") type = "text";
        if (type === "float" || type === "int") type = "number";

        return {
          id: f.id || uuidv4(),
          name: f.name || "field",
          label: f.label || (f.name ? f.name.charAt(0).toUpperCase() + f.name.slice(1) : "Field"),
          type: type,
          required: !!f.required,
          unique: !!f.unique,
          placeholder: f.placeholder || "",
        };
      }),
      actions: Array.isArray(m.actions) ? m.actions : ["create", "read", "update", "delete"],
      features: {
        enableCSVImport: m.features?.enableCSVImport ?? (raw.features?.csvImport ?? false),
        enableSearch: m.features?.enableSearch ?? true
      }
    };
  });

  // 4. NORMALIZE PAGES
  const rawPages = Array.isArray(raw.pages) ? raw.pages : [];
  normalized.pages = rawPages.map((p: any) => {
    // Map 'route' to 'path'
    const path = p.path || p.route || `/${uuidv4().slice(0, 4)}`;
    
    // Heuristically determine type if not provided
    let type = p.type || "dashboard";
    if (!p.type && p.components?.some((c: any) => c.type === "table")) type = "list";
    if (!p.type && p.components?.some((c: any) => c.type === "form")) type = "form";

    return {
      id: p.id || uuidv4(),
      name: p.name || "Untitled Page",
      path: path,
      type: type,
      model: p.model || (p.components?.[0]?.dataSource) || (normalized.models[0]?.name),
      config: p.config || {},
      components: p.components || []
    };
  });

  // 5. FINAL SAFETY: Ensure at least one page exists
  if (normalized.pages.length === 0) {
    normalized.pages.push({
      id: uuidv4(),
      name: "Dashboard",
      path: "/",
      type: "dashboard"
    });
  }

  return normalized;
}

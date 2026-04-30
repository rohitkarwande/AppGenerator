import { z } from "zod";

export const FieldTypeSchema = z.enum([
  "text",
  "number",
  "boolean",
  "date",
  "email",
  "password",
  "select",
  "relationship",
  "image",
  "file",
]);

export const FieldSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  label: z.string().optional(),
  type: FieldTypeSchema.default("text"),
  required: z.boolean().default(false),
  unique: z.boolean().default(false),
  placeholder: z.string().optional(),
  defaultValue: z.any().optional(),
  options: z.array(z.string()).optional(), // For 'select' type
  reference: z.string().optional(), // For 'relationship' type (e.g., "users")
});

export const ModelSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  pluralName: z.string().optional(),
  fields: z.array(FieldSchema),
  actions: z.array(z.enum(["create", "read", "update", "delete", "import", "export"])).default(["create", "read", "update", "delete"]),
  permissions: z.record(z.string(), z.array(z.enum(["create", "read", "update", "delete"]))).default({
    admin: ["create", "read", "update", "delete"],
    user: ["read", "update"],
    guest: ["read"]
  }),
  features: z.object({
    enableCSVImport: z.boolean().default(false),
    enableSearch: z.boolean().default(true),
  }).default({ enableCSVImport: false, enableSearch: true }),
});

export const PageTypeSchema = z.enum([
  "dashboard",
  "list",
  "details",
  "form",
  "custom",
]);

export const PageSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  path: z.string().min(1),
  type: PageTypeSchema,
  model: z.string().optional(), // Linked model for list/details/form
  config: z.record(z.string(), z.any()).optional(), // Page specific config
  components: z.array(z.object({
    type: z.string(),
    dataSource: z.string().optional(),
    submitApi: z.string().optional(),
    columns: z.array(z.string()).optional(),
    fields: z.array(z.any()).optional(),
  })).optional(),
});

export const AppSpecSchema = z.object({
  version: z.string().default("1.0.0"),
  appName: z.string().min(1),
  description: z.string().optional(),
  language: z.enum(["en", "es", "fr", "de"]).default("en"),
  theme: z.object({
    primaryColor: z.string().default("#3b82f6"),
    darkMode: z.boolean().default(false),
    borderRadius: z.enum(["none", "sm", "md", "lg", "full"]).default("md"),
  }).default({ primaryColor: "#3b82f6", darkMode: false, borderRadius: "md" }),
  models: z.array(ModelSchema).default([]),
  pages: z.array(PageSchema).default([]),
  auth: z.object({
    enabled: z.boolean().default(true),
    methods: z.array(z.enum(["email", "otp", "github"])).default(["email"]),
  }).default({ enabled: true, methods: ["email"] }),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type ModelSpec = z.infer<typeof ModelSchema>;
export type FieldSpec = z.infer<typeof FieldSchema>;
export type PageSpec = z.infer<typeof PageSchema>;

import { AppSpec } from "./schema";

/**
 * Mocks an AI service that generates App Specs from natural language prompts.
 * Now enhanced with 'Real World' Enterprise patterns.
 */
export function generateSpecFromPrompt(prompt: string): any {
  // Try to parse as direct JSON first
  try {
    const directJson = JSON.parse(prompt);
    if (directJson && typeof directJson === "object") {
      return directJson; // normalizeConfig will handle the structure in page.tsx
    }
  } catch (e) {
    // Not JSON, continue to NLP
  }

  const p = prompt.toLowerCase();

  const baseConfig = {
    auth: {
      enabled: true,
      provider: "supabase",
      roles: ["Admin", "Manager", "User"],
      allowPublicRegistration: true
    },
    theme: {
      primaryColor: "#2563eb",
      darkMode: false,
      roundness: "xl"
    }
  };

  // Pattern: Healthcare / Medical
  if (p.includes("health") || p.includes("medical") || p.includes("patient") || p.includes("doctor")) {
    return {
      ...baseConfig,
      appName: "HealthLink Pro",
      description: "Enterprise HIPAA-compliant patient management system.",
      models: [
        {
          name: "Patient",
          fields: [
            { name: "fullName", type: "text", required: true },
            { name: "dateOfBirth", type: "date", required: true },
            { name: "medicalHistory", type: "text" },
            { name: "insuranceProvider", type: "text" }
          ]
        },
        {
          name: "Appointment",
          fields: [
            { name: "appointmentDate", type: "date", required: true },
            { name: "reason", type: "text" },
            { name: "status", type: "select", options: ["Scheduled", "Completed", "Cancelled"] },
            { name: "patient", type: "relationship", reference: "Patient" }
          ]
        }
      ],
      pages: [
        { name: "Clinical Overview", path: "/", type: "dashboard" },
        { name: "Patient Records", path: "/patients", type: "list", model: "Patient" },
        { name: "Schedules", path: "/appointments", type: "list", model: "Appointment" }
      ]
    };
  }

  // Pattern: Real Estate / Property
  if (p.includes("real estate") || p.includes("property") || p.includes("house") || p.includes("listing")) {
    return {
      ...baseConfig,
      appName: "EstateStream",
      description: "High-performance property listing and agent management platform.",
      models: [
        {
          name: "Property",
          fields: [
            { name: "address", type: "text", required: true },
            { name: "price", type: "number", required: true },
            { name: "type", type: "select", options: ["Residential", "Commercial", "Industrial"] },
            { name: "image", type: "image" }
          ]
        },
        {
          name: "Lead",
          fields: [
            { name: "clientName", type: "text", required: true },
            { name: "budget", type: "number" },
            { name: "interestedIn", type: "relationship", reference: "Property" }
          ]
        }
      ],
      pages: [
        { name: "Market Dashboard", path: "/", type: "dashboard" },
        { name: "Active Listings", path: "/properties", type: "list", model: "Property" },
        { name: "Client Leads", path: "/leads", type: "list", model: "Lead" }
      ]
    };
  }

  // Pattern: CRM / Sales
  if (p.includes("crm") || p.includes("sales") || p.includes("customer")) {
    return {
      ...baseConfig,
      appName: "Vortex CRM",
      description: "AI-driven sales intelligence and relationship management.",
      models: [
        {
          name: "Contact",
          fields: [
            { name: "name", type: "text", required: true },
            { name: "email", type: "email", required: true },
            { name: "company", type: "text" },
            { name: "status", type: "select", options: ["Lead", "Qualified", "Closed"] }
          ]
        },
        {
          name: "Deal",
          fields: [
            { name: "title", type: "text", required: true },
            { name: "value", type: "number" },
            { name: "stage", type: "select", options: ["Discovery", "Negotiation", "Closed Won", "Closed Lost"] }
          ]
        }
      ],
      pages: [
        { name: "Revenue Pipeline", path: "/", type: "dashboard" },
        { name: "Contacts", path: "/contacts", type: "list", model: "Contact" },
        { name: "Deal Tracker", path: "/deals", type: "list", model: "Deal" }
      ]
    };
  }

  // Fallback
  return {
    ...baseConfig,
    appName: "Enterprise AI Suite",
    description: "Multi-tenant business solution for: " + prompt,
    models: [
      {
        name: "Resource",
        fields: [
          { name: "name", type: "text", required: true },
          { name: "category", type: "text" },
          { name: "status", type: "select", options: ["Draft", "Published", "Archived"] }
        ]
      }
    ],
    pages: [
      { name: "Operations", path: "/", type: "dashboard" },
      { name: "Resource Explorer", path: "/resources", type: "list", model: "Resource" }
    ]
  };
}

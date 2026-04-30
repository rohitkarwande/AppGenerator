import fs from "fs";
import path from "path";
import { AppSpec } from "@/lib/engine/schema";
import { generateProjectStructure } from "@/lib/engine/exporter";

/**
 * Server-side action to export the app to the filesystem.
 */
export async function exportAppToFileSystem(config: AppSpec, targetDir: string) {
  const structure = generateProjectStructure(config);
  
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const [filePath, content] of Object.entries(structure)) {
    const fullPath = path.join(targetDir, filePath);
    const dir = path.dirname(fullPath);
    
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(fullPath, content);
  }

  return { success: true, path: targetDir };
}

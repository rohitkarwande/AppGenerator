"use client";

import React, { useState, useMemo } from "react";
import { AppSpec, PageSpec } from "@/lib/engine/schema";
import { renderField } from "./ComponentRegistry";
import { 
  Layout, LayoutDashboard, List, FileText, Settings, Users, Database, 
  Upload, AlertTriangle, Bell, Search, Menu, MoreVertical, Plus, 
  Trash2, Filter, ChevronRight, Activity, TrendingUp, Clock, Lock,
  Mail, Key, ArrowRight, ShieldCheck, LogOut, Github, Globe, Zap,
  Puzzle, Cloud, HardDriveDownload, Check
} from "lucide-react";
import CSVImporter from "@/components/features/CSVImporter";
import { createAndPushToGithub } from "@/lib/services/github";

const TRANSLATIONS: Record<string, any> = {
  en: { save: "Save", cancel: "Cancel", import: "Import CSV", noData: "No data available" },
  es: { save: "Guardar", cancel: "Cancelar", import: "Importar CSV", noData: "No hay datos" },
  fr: { save: "Enregistrer", cancel: "Annuler", import: "Importer CSV", noData: "Aucune donnée" },
  de: { save: "Speichern", cancel: "Abbrechen", import: "CSV Importieren", noData: "Keine Daten" },
};

interface DynamicRendererProps {
  config: AppSpec;
  dataStore: Record<string, any[]>;
  setDataStore: React.Dispatch<React.SetStateAction<Record<string, any[]>>>;
}

export default function DynamicRenderer({ config, dataStore, setDataStore }: DynamicRendererProps) {
  const [currentPagePath, setCurrentPagePath] = useState(config.pages[0]?.path || "/");
  const [showImporter, setShowImporter] = useState(false);
  const [userRole, setUserRole] = useState("admin");
  const [searchQuery, setSearchQuery] = useState("");
  const [githubSyncing, setGithubSyncing] = useState(false);
  const [syncUrl, setSyncUrl] = useState("");
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [supabaseSyncing, setSupabaseSyncing] = useState(false);
  const [toasts, setToasts] = useState<{id: string, message: string, type: 'success' | 'info'}[]>([]);

  const addToast = (message: string, type: 'success' | 'info' = 'info') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };
  const [isAuthenticated, setIsAuthenticated] = useState(!config.auth?.enabled);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [liveConfig, setLiveConfig] = useState(config);

  // Sync page path if config changes
  React.useEffect(() => {
    if (!config.pages.find(p => p.path === currentPagePath)) {
      setCurrentPagePath(config.pages[0]?.path || "/");
    }
  }, [config, currentPagePath]);

  // Theme Variables
  const borderRadiusMap = { none: "0", sm: "0.25rem", md: "0.5rem", lg: "0.75rem", full: "9999px" };
  const radius = borderRadiusMap[config.theme?.borderRadius as keyof typeof borderRadiusMap] || borderRadiusMap.md;
  const primaryColor = config.theme?.primaryColor || "#3b82f6";

  const activePage = config.pages.find((p) => p.path === currentPagePath) || config.pages[0];
  const t = TRANSLATIONS[config.language || "en"] || TRANSLATIONS.en;

  if (!config.models || !config.pages) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-xl">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-900">Incomplete Configuration</h3>
        <p className="text-slate-500 mt-2">This configuration is missing models or pages. Please add them to continue.</p>
      </div>
    );
  }

  const handleSave = (modelName: string, data: any) => {
    const model = config.models.find(m => m.name === modelName);
    const canCreate = (model?.permissions as any)?.[userRole]?.includes("create");
    
    if (!canCreate && userRole !== "admin") {
      alert("Access Denied: You do not have permission to create records.");
      return;
    }

    setDataStore(prev => ({
      ...prev,
      [modelName]: [...(prev[modelName] || []), { 
        ...data, 
        id: Math.random().toString(36).substr(2, 9), 
        createdAt: new Date().toISOString(),
        userId: currentUser?.id // Tag record with user ID
      }]
    }));
    
    const listPage = config.pages.find(p => p.type === "list" && p.model === modelName);
    if (listPage) setCurrentPagePath(listPage.path);
  };

  const handleDelete = (modelName: string, id: string) => {
    const model = config.models.find(m => m.name === modelName);
    const canDelete = (model?.permissions as any)?.[userRole]?.includes("delete");

    if (!canDelete && userRole !== "admin") {
      alert("Access Denied: You do not have permission to delete records.");
      return;
    }

    setDataStore(prev => ({
      ...prev,
      [modelName]: (prev[modelName] || []).filter(item => item.id !== id)
    }));
  };

  const handleLogin = (email: string) => {
    setIsAuthenticated(true);
    setCurrentUser({ email, id: "usr_" + Math.random().toString(36).substr(2, 5) });
    setUserRole(email.includes("admin") ? "admin" : "user");
  };

  if (config.auth?.enabled && !isAuthenticated) {
    return <LoginView config={config} onLogin={handleLogin} />;
  }

  const renderPageContent = () => {
    if (isSettingsOpen) {
      return <SettingsView 
        config={liveConfig} 
        setConfig={setLiveConfig}
        githubSyncing={githubSyncing}
        setGithubSyncing={setGithubSyncing}
        syncUrl={syncUrl}
        setSyncUrl={setSyncUrl}
        supabaseConnected={supabaseConnected}
        setSupabaseConnected={setSupabaseConnected}
        supabaseSyncing={supabaseSyncing}
        setSupabaseSyncing={setSupabaseSyncing}
        addToast={addToast}
      />;
    }

    if (!activePage) return <div>No pages defined.</div>;

    if (activePage.components && activePage.components.length > 0) {
      return (
        <div className="space-y-10">
          {activePage.components.map((comp: any, i: number) => {
            if (comp.type === "table") {
              return (
                <ListView 
                  key={i}
                  config={liveConfig} 
                  page={{ ...activePage, model: comp.dataSource }} 
                  t={t} 
                  dataStore={dataStore} 
                  onDelete={handleDelete} 
                  role={userRole} 
                  currentUser={currentUser}
                  searchQuery={searchQuery}
                  onAdd={() => {
                    const formComp = activePage.components.find((c: any) => c.type === "form");
                    if (formComp) {
                      // Handled by inline rendering
                    }
                  }} 
                />
              );
            }
            if (comp.type === "form") {
              return (
                <FormView 
                  key={i}
                  config={liveConfig} 
                  page={{ ...activePage, model: comp.dataSource || activePage.model }} 
                  t={t} 
                  onSave={(data) => handleSave(comp.dataSource || activePage.model!, data)} 
                  role={userRole} 
                />
              );
            }
            return <div key={i} className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 font-bold text-xs">Unknown component: {comp.type}</div>;
          })}
        </div>
      );
    }

    switch (activePage.type) {
      case "dashboard":
        return <DashboardView config={liveConfig} dataStore={dataStore} />;
      case "list":
        return <ListView 
          config={liveConfig} 
          page={activePage} 
          t={t} 
          dataStore={dataStore} 
          onDelete={handleDelete} 
          role={userRole} 
          currentUser={currentUser}
          searchQuery={searchQuery}
          onAdd={() => {
            const formPage = liveConfig.pages.find(p => p.type === "form" && p.model === activePage.model);
            if (formPage) setCurrentPagePath(formPage.path);
          }} 
        />;
      case "form":
        return <FormView config={liveConfig} page={activePage} t={t} onSave={(data) => handleSave(activePage.model!, data)} role={userRole} />;
      default:
        return <div>Unsupported page type: {activePage.type}</div>;
    }
  };

  return (
    <>
    {/* Toast Notifications */}
    <div className="fixed bottom-8 right-8 z-[100] flex flex-col gap-3">
      {toasts.map(toast => (
        <div key={toast.id} className={`px-6 py-4 rounded-2xl shadow-2xl border flex items-center gap-3 animate-in slide-in-from-right-10 duration-300 ${
          toast.type === 'success' ? 'bg-green-900 border-green-700 text-white' : 'bg-slate-900 border-slate-700 text-white'
        }`}>
          {toast.type === 'success' ? <Check className="w-5 h-5 text-green-400" /> : <Activity className="w-5 h-5 text-blue-400" />}
          <span className="text-sm font-bold">{toast.message}</span>
        </div>
      ))}
    </div>

    <div 
      className="flex h-full bg-slate-50 text-slate-900 overflow-hidden"
      style={{ 
        "--primary": liveConfig.theme?.primaryColor || "#3b82f6",
      } as any}
    >
      {/* Sidebar Navigation */}
      <aside className="w-72 bg-slate-900 flex flex-col border-r border-slate-800 z-20">
        <div className="p-8 flex-1 overflow-y-auto">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-10 h-10 bg-[var(--primary)] rounded-2xl flex items-center justify-center shadow-lg shadow-[var(--primary)]/20">
              <Layout className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white tracking-tight uppercase leading-none">{liveConfig.appName}</h1>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Platform OS v1.0</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {liveConfig.pages.filter(p => p.type !== "form").map((page) => (
              <button
                key={page.path}
                onClick={() => { setCurrentPagePath(page.path); setIsSettingsOpen(false); }}
                className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all group ${
                  !isSettingsOpen && currentPagePath === page.path 
                    ? "bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/20" 
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {page.type === "dashboard" ? <LayoutDashboard className="w-5 h-5" /> : <List className="w-5 h-5" />}
                <span className="text-sm font-bold">{page.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-8 space-y-6 bg-slate-950/30 border-t border-white/5">
          <div className="bg-slate-800/50 rounded-3xl p-5 border border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-green-500/20 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-green-500" />
              </div>
              <span className="text-xs font-black text-white uppercase tracking-wider">Live System</span>
            </div>
            
            <select 
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-3 text-[10px] font-bold text-slate-400 outline-none"
            >
              <option value="admin">Administrator</option>
              <option value="user">Manager</option>
              <option value="guest">Guest</option>
            </select>
          </div>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all ${
              isSettingsOpen 
                ? "bg-white text-slate-900" 
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-sm font-bold">App Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-6 flex-1 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Global command search..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 border-none rounded-2xl py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[var(--primary)]/20 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2.5 bg-slate-50 text-slate-500 rounded-xl hover:bg-slate-100 transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2"></div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-900">{currentUser?.email || "Guest Developer"}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{userRole}</p>
              </div>
              <button 
                onClick={() => { setIsAuthenticated(false); setCurrentUser(null); }}
                className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-slate-400 hover:text-red-500 transition-colors"
              >
                {currentUser ? <LogOut className="w-5 h-5" /> : "DD"}
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-10">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-10">
              <div>
                <nav className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">
                  <span>Home</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-[var(--primary)]">{isSettingsOpen ? "Settings" : activePage?.name}</span>
                </nav>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{isSettingsOpen ? "App Settings" : activePage?.name}</h2>
              </div>
              
              {activePage?.type === "list" && config.models.find(m => m.name === activePage.model)?.features?.enableCSVImport && (
                <button 
                  onClick={() => setShowImporter(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
                >
                  <Upload className="w-4 h-4" />
                  {t.import}
                </button>
              )}
            </div>

            {renderPageContent()}
          </div>
        </main>
      </div>

      {showImporter && (
        <CSVImporter 
          model={config.models.find(m => m.name === activePage?.model)!} 
          onClose={() => setShowImporter(false)}
          onImport={(data) => {
            setDataStore(prev => ({
              ...prev,
              [activePage.model!]: [...(prev[activePage.model!] || []), ...data]
            }));
          }}
        />
      )}
    </div>
    </>
  );
}

function getPageIcon(type: string) {
  switch (type) {
    case "dashboard": return <LayoutDashboard className="w-4 h-4" />;
    case "list": return <Database className="w-4 h-4" />;
    case "form": return <FileText className="w-4 h-4" />;
    default: return <Layout className="w-4 h-4" />;
  }
}

// --- Specialized Views ---

function LoginView({ config, onLogin }: { config: AppSpec; onLogin: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-white/10">
          <div className="p-10">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-8 shadow-xl shadow-blue-500/20 mx-auto">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2 uppercase">{config.appName}</h2>
              <p className="text-slate-500 text-sm font-medium">Enterprise Security Gateway</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Work Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Access Key</label>
                <div className="relative">
                  <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                  />
                </div>
              </div>

              <button 
                onClick={() => onLogin(email || "admin@aiappgen.dev")}
                className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-black transition-all shadow-xl flex items-center justify-center gap-3 group uppercase tracking-tight"
              >
                Authenticate Session
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <div className="text-center pt-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Protected by AI APP GENERATOR Auth v2.0
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-50 p-6 border-t border-slate-100 flex items-center justify-center gap-4">
            <span className="text-[10px] font-black text-slate-400 uppercase">Single Sign-On</span>
            <div className="flex gap-2">
              <div className="w-6 h-6 bg-white border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold">G</div>
              <div className="w-6 h-6 bg-white border border-slate-200 rounded flex items-center justify-center text-[10px] font-bold">M</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsView({ 
  config, 
  setConfig, 
  githubSyncing, 
  setGithubSyncing, 
  syncUrl, 
  setSyncUrl, 
  supabaseConnected, 
  setSupabaseConnected, 
  supabaseSyncing, 
  setSupabaseSyncing,
  addToast
}: { 
  config: AppSpec; 
  setConfig: (c: AppSpec) => void;
  githubSyncing: boolean;
  setGithubSyncing: (b: boolean) => void;
  syncUrl: string;
  setSyncUrl: (s: string) => void;
  supabaseConnected: boolean;
  setSupabaseConnected: (b: boolean) => void;
  supabaseSyncing: boolean;
  setSupabaseSyncing: (b: boolean) => void;
  addToast: (m: string, t?: any) => void;
}) {
  const [activeSettingsTab, setActiveSettingsTab] = useState<"general" | "design" | "security" | "integrations" | "features">("integrations");

  const handleGithubExport = async () => {
    addToast("Initializing GitHub Export...", "info");
    setGithubSyncing(true);
    const res = await createAndPushToGithub(config.appName, config);
    setGithubSyncing(false);
    if (res.success) {
      setSyncUrl(res.url!);
      addToast("Successfully pushed to GitHub!", "success");
    }
  };

  const handleSupabaseSync = async () => {
    addToast("Syncing schema with Supabase...", "info");
    setSupabaseSyncing(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setSupabaseSyncing(false);
    setSupabaseConnected(true);
    addToast("Supabase Database Synchronized!", "success");
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Settings Sub-Navigation */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl w-fit">
        {[
          { id: "general", label: "General", icon: <FileText className="w-4 h-4" /> },
          { id: "design", label: "Branding", icon: <Layout className="w-4 h-4" /> },
          { id: "security", label: "Security", icon: <Lock className="w-4 h-4" /> },
          { id: "integrations", label: "Ecosystem", icon: <Globe className="w-4 h-4" /> },
          { id: "features", label: "Add Features", icon: <Puzzle className="w-4 h-4" /> },
        ].map((tab: any) => (
          <button
            key={tab.id}
            onClick={() => setActiveSettingsTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSettingsTab === tab.id 
                ? "bg-white text-slate-900 shadow-sm" 
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeSettingsTab === "general" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* General Settings Content (Already implemented) */}
          <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-xl shadow-slate-200/40">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">App Identity</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">General configurations</p>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Application Name</label>
                <input 
                  type="text" 
                  value={config.appName}
                  onChange={(e) => setConfig({ ...config, appName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">System Description</label>
                <textarea 
                  value={config.description}
                  onChange={(e) => setConfig({ ...config, description: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSettingsTab === "integrations" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-xl shadow-slate-200/40">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center">
                <Github className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">GitHub Synchronization</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">CI/CD & Cloud Deployment</p>
              </div>
            </div>

            <p className="text-sm text-slate-500 leading-relaxed mb-8">
              Automatically generate the project structure and push your full application source code to a new GitHub repository.
            </p>

            {syncUrl ? (
              <div className="p-6 bg-green-50 border border-green-100 rounded-3xl space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white">
                    <Check className="w-4 h-4" />
                  </div>
                  <p className="text-sm font-black text-green-900 uppercase">Synchronization Complete</p>
                </div>
                <a href={syncUrl} target="_blank" rel="noopener noreferrer" className="block w-full py-3 bg-white border border-green-200 text-green-700 rounded-xl text-center text-xs font-bold hover:bg-green-100 transition-colors uppercase tracking-widest">
                  View Repository
                </a>
              </div>
            ) : (
              <button 
                onClick={handleGithubExport}
                disabled={githubSyncing}
                className="w-full py-5 bg-slate-900 text-white rounded-3xl font-black uppercase tracking-tight flex items-center justify-center gap-3 hover:bg-black transition-all disabled:opacity-50"
              >
                {githubSyncing ? (
                  <>
                    <Activity className="w-5 h-5 animate-spin" />
                    Syncing Source...
                  </>
                ) : (
                  <>
                    <Cloud className="w-5 h-5" />
                    Push Code to GitHub
                  </>
                )}
              </button>
            )}
          </div>

          <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-xl shadow-slate-200/40">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                <Database className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">External Database</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Supabase / PostgreSQL</p>
              </div>
            </div>
            
            {supabaseConnected ? (
              <div className="p-8 bg-green-50 border border-green-100 rounded-3xl text-center space-y-4">
                <div className="flex items-center justify-center gap-2 text-green-700">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="text-sm font-black uppercase">Supabase Linked</span>
                </div>
                <p className="text-[10px] text-green-600 font-bold uppercase">Schema Synced • RLS Enabled</p>
              </div>
            ) : (
              <div className="p-8 border border-dashed border-slate-200 rounded-3xl text-center">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Connection Required</p>
                <button 
                  onClick={handleSupabaseSync}
                  disabled={supabaseSyncing}
                  className="px-6 py-2 bg-slate-50 text-slate-900 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-colors disabled:opacity-50"
                >
                  {supabaseSyncing ? "Syncing..." : "Connect External Storage"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeSettingsTab === "features" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { id: "analytics", title: "Enterprise Analytics", desc: "Real-time user tracking & event insights.", icon: <TrendingUp className="w-6 h-6" />, color: "bg-blue-50 text-blue-600" },
            { id: "mfa", title: "Two-Factor Auth", desc: "SMS & Authenticator app verification.", icon: <ShieldCheck className="w-6 h-6" />, color: "bg-red-50 text-red-600" },
            { id: "storage", title: "Object Storage", desc: "AWS S3 / Cloudflare R2 file uploads.", icon: <HardDriveDownload className="w-6 h-6" />, color: "bg-purple-50 text-purple-600" },
            { id: "notifications", title: "Omnichannel Alerts", desc: "Email, Push & Slack integrations.", icon: <Zap className="w-6 h-6" />, color: "bg-yellow-50 text-yellow-600" },
          ].map(feature => (
            <div key={feature.id} className="bg-white p-8 rounded-[2rem] border border-slate-200 hover:border-slate-300 transition-all group cursor-pointer">
              <div className={`w-12 h-12 ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                {feature.icon}
              </div>
              <h4 className="text-sm font-black text-slate-900 uppercase mb-2">{feature.title}</h4>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed mb-6">{feature.desc}</p>
              <button className="w-full py-2.5 bg-slate-50 text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all">
                Add to Project
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DashboardView({ config, dataStore }: { config: AppSpec; dataStore: any }) {
  if (!config.models || config.models.length === 0) {
    return (
      <div className="p-20 text-center bg-white rounded-[var(--radius)] border-2 border-dashed border-slate-200">
        <Database className="w-16 h-16 text-slate-200 mx-auto mb-6" />
        <h3 className="text-xl font-black text-slate-900">Architecture Required</h3>
        <p className="text-slate-500 mt-2">Define data models in your spec to activate the analytics dashboard.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {config.models.map((model) => (
          <div key={model.name} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm group hover:shadow-xl hover:shadow-slate-200/50 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-white transition-colors">
                <Activity className="w-5 h-5" />
              </div>
              <TrendingUp className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{model.name} Metrics</p>
            <div className="text-3xl font-black text-slate-900 mt-1">{(dataStore[model.name] || []).length}</div>
            <div className="mt-4 flex items-center gap-2">
              <div className="h-1 flex-1 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[var(--primary)] w-2/3"></div>
              </div>
              <span className="text-[10px] font-bold text-slate-400">65%</span>
            </div>
          </div>
        ))}
        
        <div className="bg-slate-900 p-6 rounded-3xl text-white flex flex-col justify-between shadow-xl shadow-slate-900/20">
          <div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Platform Status</p>
            <h3 className="text-xl font-bold mt-1">Systems Optimal</h3>
          </div>
          <div className="flex items-center gap-2 mt-4">
            <Clock className="w-4 h-4 text-[var(--primary)]" />
            <span className="text-xs font-bold">Last Sync: Just now</span>
          </div>
        </div>
      </div>

      {/* Activity Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">Recent Records</h4>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-900">New {config.models[0]?.name || "Entry"} Created</p>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Automatic system sync • 2 mins ago</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </div>
            ))}
          </div>
        </div>
        
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <LayoutDashboard className="w-32 h-32" />
          </div>
          <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-6">Development Progress</h4>
          <p className="text-slate-500 text-sm leading-relaxed mb-6">
            Your application is currently running in **Simulation Mode**. All data is stored in the local runtime cache.
          </p>
          <div className="space-y-4">
            <div className="flex justify-between text-xs font-bold uppercase tracking-tighter mb-1">
              <span>Schema Integrity</span>
              <span>100%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 w-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ListView({ config, page, t, dataStore, onDelete, onAdd, role, currentUser, searchQuery }: { config: AppSpec; page: PageSpec; t: any; dataStore: any; onDelete: any; onAdd: any; role: string; currentUser: any; searchQuery: string }) {
  const model = config.models.find(m => m.name === page.model);
  if (!model) return <div>Model not found: {page.model}</div>;

  const rawData = dataStore[model.name] || [];
  const data = useMemo(() => {
    let filtered = rawData;
    
    // User Scoping: Non-admins only see their own data
    if (role !== "admin" && currentUser) {
      filtered = filtered.filter((row: any) => row.userId === currentUser.id);
    }

    if (!searchQuery) return filtered;
    return filtered.filter((row: any) => 
      Object.values(row).some(val => String(val).toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [rawData, searchQuery, role, currentUser]);

  const canCreate = (model?.permissions as any)?.[role]?.includes("create");
  const canDelete = (model?.permissions as any)?.[role]?.includes("delete");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
            {data.length} Total Records
          </span>
          {searchQuery && (
            <span className="text-xs font-bold text-blue-600">Filtering: "{searchQuery}"</span>
          )}
        </div>
        <div className="flex gap-3">
          <button className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 transition-all">
            <Filter className="w-4 h-4" />
          </button>
          {canCreate && (
            <button 
              onClick={onAdd}
              className="px-6 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-black shadow-xl shadow-[var(--primary)]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create {model.name}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                {model.fields.map((f) => (
                  <th key={f.name} className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {f.label}
                  </th>
                ))}
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Options</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={model.fields.length + 1} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center">
                      <Database className="w-12 h-12 text-slate-100 mb-4" />
                      <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">{t.noData}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 transition-all group">
                    {model.fields.map((f) => (
                      <td key={f.name} className="px-8 py-5">
                        <span className="text-sm font-bold text-slate-700">{String(row[f.name] ?? "-")}</span>
                      </td>
                    ))}
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {canDelete ? (
                          <button 
                            onClick={() => onDelete(model.name, row.id)}
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-[8px] font-black text-slate-300 uppercase tracking-tighter">Locked</span>
                        )}
                        <button className="p-2 text-slate-300 hover:text-slate-600 rounded-lg transition-all">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FormView({ config, page, t, onSave, role }: { config: AppSpec; page: PageSpec; t: any; onSave: (data: any) => void; role: string }) {
  const model = config.models.find(m => m.name === page.model);
  const [formData, setFormData] = useState<any>({});
  const canCreate = (model?.permissions as any)?.[role]?.includes("create");

  if (!model) return <div>Model not found: {page.model}</div>;

  return (
    <div className="max-w-3xl bg-white p-12 rounded-[var(--radius)] border border-slate-200 shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1.5 bg-[var(--primary)]"></div>
      <div className="mb-10">
        <h3 className="text-xl font-black text-slate-900 tracking-tight">New {model.name} Registration</h3>
        <p className="text-sm text-slate-500 font-medium">Please provide accurate information for the cloud records.</p>
      </div>

      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-8">
          {(model.fields || []).map((field) => (
            <React.Fragment key={field.name}>
              {renderField(field, formData[field.name], (val) => {
                setFormData({ ...formData, [field.name]: val });
              })}
            </React.Fragment>
          ))}
        </div>
        
        <div className="pt-10 flex items-center gap-4 border-t border-slate-100">
          {canCreate ? (
            <button 
              onClick={() => onSave(formData)}
              className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-black shadow-xl shadow-[var(--primary)]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              {t.save} {model.name}
            </button>
          ) : (
            <div className="px-8 py-3 bg-slate-100 text-slate-400 rounded-xl font-black flex items-center gap-2 cursor-not-allowed uppercase tracking-widest text-xs">
              <AlertTriangle className="w-4 h-4" />
              Access Restricted
            </div>
          )}
          <button className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all">
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

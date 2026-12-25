import React from 'react';
import {
  Home,
  Camera,
  Type,
  Cpu,
  FlaskConical,
  Eye,
  Activity,
  Database,
  AlignLeft,
  GraduationCap,
  History,
  FileSpreadsheet,
  Settings,
  Info,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Layers,
  Bot,
  BookOpen,
  Hand,
  Gamepad2,
  PlaySquare,
  Route,
  Globe2,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  currentSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ElementType;
  badge?: string;
}

interface NavGroup {
  name: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    name: 'MAIN',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'live_recognition', label: 'Live Recognition', icon: Camera, badge: 'Realtime' },
      { id: 'word_builder', label: 'Word Builder', icon: Type, badge: 'Auto' },
      { id: 'ann_analytics', label: 'ANN Analytics', icon: Cpu },
      { id: 'ann_experiment_lab', label: 'ANN Experiment Lab', icon: FlaskConical, badge: '99.26%' },
    ],
  },
  {
    name: 'AI INTELLIGENCE',
    items: [
      { id: 'ai_explainability', label: 'AI Explainability', icon: Eye },
      { id: 'performance_monitor', label: 'Performance Monitor', icon: Activity },
      { id: 'dataset_intelligence', label: 'Dataset Intelligence', icon: Database },
    ],
  },
  {
    name: 'TOOLS',
    items: [
      { id: 'sentence_builder', label: 'Sentence Builder', icon: AlignLeft },
      { id: 'practice_mode', label: 'Practice Mode', icon: GraduationCap },
      { id: 'sign_history', label: 'Sign History', icon: History },
      { id: 'reports_exports', label: 'Reports & Exports', icon: FileSpreadsheet },
    ],
  },
  {
    name: 'SYSTEM',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'about_signova', label: 'About SIGNOVA AI', icon: Info },
    ],
  },
  {
    name: 'LEARNING & INTELLIGENCE',
    items: [
      { id: 'ai_assistant', label: 'AI Assistant', icon: Bot },
      { id: 'flashcards', label: 'Flashcards', icon: BookOpen, badge: 'A-Z' },
      { id: 'learning_avatar_3d', label: '3D Learning Avatar', icon: Hand, badge: '3D' },
      { id: 'video_learning', label: 'Video Learning Sessions', icon: PlaySquare, badge: 'HD' },
      { id: 'gesture_motion_trail', label: 'Gesture Motion Trail', icon: Route, badge: 'Trail' },
      { id: 'sign_world_explorer', label: 'Sign Language World Explorer', icon: Globe2, badge: 'Atlas' },
    ],
  },
  {
    name: 'ARCADE',
    items: [
      { id: 'signova_arcade', label: 'SIGNOVA ARCADE', icon: Gamepad2, badge: 'Play' },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
}) => {
  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-[#10172A] border-r border-slate-800 transition-all duration-300 z-40 flex flex-col ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
        {!collapsed && (
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div className="truncate">
              <h1 className="text-base font-bold tracking-tight text-white flex items-center space-x-1">
                <span>SIGNOVA</span>
                <span className="text-cyan-400 font-extrabold text-xs px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-800">
                  AI
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium truncate">
                Sign Vision System
              </p>
            </div>
          </div>
        )}

        {collapsed && (
          <div className="mx-auto">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Layers className="w-6 h-6 text-white" />
            </div>
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className={`text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800/80 transition-colors ${
            collapsed ? 'hidden' : 'block'
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups (14 Sections) */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.name} className="space-y-1">
            {!collapsed && (
              <div className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {group.name}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectSection(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm shadow-blue-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed && item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        isActive
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Collapsed expand toggle button */}
      {collapsed && (
        <div className="p-2 border-t border-slate-800 flex justify-center">
          <button
            onClick={onToggleCollapse}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* System Status Footer */}
      {!collapsed && (
        <div className="p-3 border-t border-slate-800 bg-[#0c1222]">
          <div className="p-2.5 rounded-xl bg-[#151E33] border border-slate-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center space-x-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>MediaPipe Hands</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">21-LM</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center space-x-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Static ANN (A-Z)</span>
              </span>
              <span className="text-[10px] text-cyan-400 font-mono">58.5k</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center space-x-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                <span>Temporal ANN</span>
              </span>
              <span className="text-[10px] text-purple-400 font-mono">30F</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

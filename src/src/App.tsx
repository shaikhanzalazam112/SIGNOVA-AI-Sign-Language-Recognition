import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { NavSection } from './types';
import { handDetector } from './services/handDetector';

// 14 Navigation Section Pages
import { HomePage } from './pages/HomePage';
import { LiveRecognitionPage } from './pages/LiveRecognitionPage';
import { WordBuilderPage } from './pages/WordBuilderPage';
import { AnnAnalyticsPage } from './pages/AnnAnalyticsPage';
import { AnnExperimentLabPage } from './pages/AnnExperimentLabPage';
import { AiExplainabilityPage } from './pages/AiExplainabilityPage';
import { PerformanceMonitorPage } from './pages/PerformanceMonitorPage';
import { DatasetIntelligencePage } from './pages/DatasetIntelligencePage';
import { SentenceBuilderPage } from './pages/SentenceBuilderPage';
import { PracticeModePage } from './pages/PracticeModePage';
import { SignHistoryPage } from './pages/SignHistoryPage';
import { ReportsExportsPage } from './pages/ReportsExportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { LearningAvatar3DPage } from './pages/LearningAvatar3DPage';
import { VideoLearningPage } from './pages/VideoLearningPage';
import { GestureMotionTrailPage } from './pages/GestureMotionTrailPage';
import { SignWorldExplorerPage } from './pages/SignWorldExplorerPage';
import { AlphabetRunner } from './arcade/AlphabetRunner';

export default function App() {
  const [currentSection, setCurrentSection] = useState<NavSection>('home');
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(0);
  const [latencyMs, setLatencyMs] = useState<number>(0);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setFps(handDetector.getFps());
      setLatencyMs(handDetector.getLatency());
      setCameraActive(handDetector.isCameraActive());
    }, 500);

    return () => clearInterval(interval);
  }, []);

  const renderSection = () => {
    switch (currentSection) {
      case 'home':
        return <HomePage onNavigate={(s) => setCurrentSection(s)} />;
      case 'live_recognition':
        return <LiveRecognitionPage />;
      case 'word_builder':
        return <WordBuilderPage onNavigateToSentenceBuilder={() => setCurrentSection('sentence_builder')} />;
      case 'ann_analytics':
        return <AnnAnalyticsPage />;
      case 'ann_experiment_lab':
        return <AnnExperimentLabPage />;
      case 'ai_explainability':
        return <AiExplainabilityPage />;
      case 'performance_monitor':
        return <PerformanceMonitorPage />;
      case 'dataset_intelligence':
        return <DatasetIntelligencePage />;
      case 'sentence_builder':
        return <SentenceBuilderPage onNavigateToWordBuilder={() => setCurrentSection('word_builder')} />;
      case 'practice_mode':
        return <PracticeModePage />;
      case 'sign_history':
        return <SignHistoryPage />;
      case 'reports_exports':
        return <ReportsExportsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'about_signova':
        return <AboutPage />;
      case 'ai_assistant':
        return <AiAssistantPage />;
      case 'flashcards':
        return <FlashcardsPage />;
      case 'learning_avatar_3d':
        return <LearningAvatar3DPage />;
      case 'video_learning':
        return <VideoLearningPage />;
      case 'gesture_motion_trail':
        return <GestureMotionTrailPage />;
      case 'sign_world_explorer':
        return <SignWorldExplorerPage />;
      case 'signova_arcade':
        return <AlphabetRunner />;
      default:
        return <HomePage onNavigate={(s) => setCurrentSection(s)} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-slate-100 flex">
      {/* 14-Section Collapsible Sidebar */}
      <Sidebar
        currentSection={currentSection}
        onSelectSection={(sec) => setCurrentSection(sec)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Top Header Bar */}
        <Header
          currentSection={currentSection}
          fps={fps}
          latencyMs={latencyMs}
          cameraActive={cameraActive}
        />

        {/* Page Content Viewport */}
        <main className="flex-1 p-6 sm:p-8 max-w-[1600px] w-full mx-auto">
          {renderSection()}
        </main>
      </div>
    </div>
  );
}

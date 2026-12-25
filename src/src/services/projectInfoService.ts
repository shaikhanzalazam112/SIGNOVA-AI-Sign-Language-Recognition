const PROJECT_INFO_KEY = 'signova_project_info_v6';

export interface ProjectInfo {
  title: string;
  leadAuthor: string;
  projectPartner: string;
  department: string;
  university: string;
  instructor: string;
  datasetSource: string;
  techStack: string;
  version: string;
  organization: string;
  leadEngineer: string;
  contactEmail: string;
  notes: string;
  frameworkVersion: string;
  pythonTarget: string;
  tensorFlowTarget: string;
  mediaPipeTarget: string;
}

const DEFAULT_INFO: ProjectInfo = {
  title: 'SIGNOVA AI: Sign Language Recognition with Live Camera Using Artificial Neural Networks',
  leadAuthor: 'Anzal Azam Shaikh (24108106)',
  projectPartner: 'Khubal Innayat Abbasi (24108116)',
  department: 'Department of Artificial Intelligence, BSAI 5A',
  university: 'SZABIST University, Hyderabad Campus, Pakistan',
  instructor: 'Ms. Faiza Iqbal',
  datasetSource: 'Kaggle ASL Alphabet Dataset (grassknoted/asl-alphabet - 78,000 A-Z images, 3,000/class, 62,417 extracted)',
  techStack: 'Python 3.11, FastAPI (WebSocket), TensorFlow 2.20+, Keras 3.13+, MediaPipe Tasks API, OpenCV, NumPy, Pandas, Scikit-learn 1.6.1, React 19, TypeScript, Tailwind CSS',
  version: '1.0.0 (Report & Model Aligned - 99.26% Static / 94.12% Temporal)',
  organization: 'SZABIST University, Hyderabad Campus',
  leadEngineer: 'Anzal Azam Shaikh & Khubal Innayat Abbasi',
  contactEmail: 'anzalshaikh010@gmail.com',
  notes: 'Official Research Prototype developed by Anzal Azam Shaikh (24108106) and Khubal Innayat Abbasi (24108116), Department of Artificial Intelligence, BSAI 5A, SZABIST University Hyderabad, supervised by Ms. Faiza Iqbal.',
  frameworkVersion: 'React 19 + TypeScript + Vite + Tailwind CSS',
  pythonTarget: 'Python 3.11 (FastAPI WebSocket + TensorFlow + MediaPipe Tasks)',
  tensorFlowTarget: 'TensorFlow 2.20+ / Keras 3.13.2',
  mediaPipeTarget: 'MediaPipe Hand Landmarker Tasks API (21 3D Landmarks / 63 Features)'
};

class ProjectInfoService {
  private info: ProjectInfo;
  private listeners: Array<() => void> = [];

  constructor() {
    this.info = { ...DEFAULT_INFO };
    try {
      const raw = localStorage.getItem(PROJECT_INFO_KEY);
      if (raw) {
        this.info = { ...DEFAULT_INFO, ...JSON.parse(raw) };
      } else {
        localStorage.setItem(PROJECT_INFO_KEY, JSON.stringify(DEFAULT_INFO));
      }
    } catch {
      // ignore
    }
  }

  public getInfo(): ProjectInfo {
    return { ...this.info };
  }

  public updateInfo(partial: Partial<ProjectInfo>) {
    this.info = { ...this.info, ...partial };
    try {
      localStorage.setItem(PROJECT_INFO_KEY, JSON.stringify(this.info));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  public resetDefaults() {
    this.info = { ...DEFAULT_INFO };
    try {
      localStorage.setItem(PROJECT_INFO_KEY, JSON.stringify(DEFAULT_INFO));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
}

export const projectInfoService = new ProjectInfoService();

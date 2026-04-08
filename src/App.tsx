/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where,
  orderBy, 
  serverTimestamp,
  getDocFromServer,
  arrayUnion
} from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  User as UserIcon, 
  LogOut, 
  Briefcase, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  ChevronRight,
  Copy,
  Check,
  Loader2,
  Sparkles,
  BarChart3,
  Globe,
  ListFilter,
  Trash2,
  ExternalLink,
  Search,
  Languages,
  History,
  Edit3,
  FileText,
  ArrowRight,
  MessageSquare,
  RefreshCw,
  Diff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

import { auth, db, loginWithGoogle, logout } from './firebase';
import { Profile, Project, Skill, ProjectAnalysis, Platform, Currency, StatusLog, LLMProvider, LLMSettings } from './types';
import { analyzeProject, generateProposal, reviseProposal, analyzeProposalChanges } from './services/aiService';
import { cn } from './lib/utils';
import { ErrorBoundary } from './components/ErrorBoundary';

// --- Internationalization ---

type Language = 'pt' | 'en' | 'es';

const translations = {
  pt: {
    dashboard: 'Dashboard',
    newAnalysis: 'Nova Análise',
    projects: 'Projetos',
    platforms: 'Plataformas',
    profile: 'Perfil',
    logout: 'Sair',
    hourlyRate: 'Valor/Hora',
    skills: 'Habilidades',
    saveProfile: 'Salvar Perfil',
    analyze: 'Analisar',
    generateProposal: 'Gerar Proposta',
    saveProject: 'Salvar Projeto',
    status: 'Status',
    platform: 'Plataforma',
    description: 'Descrição',
    match: 'Match',
    complexity: 'Complexidade',
    verdict: 'Veredito',
    history: 'Histórico',
    observations: 'Observações',
    review: 'Revisar',
    markProposed: 'Marcar como Apresentada',
    markAccepted: 'Marcar como Aceita',
    markRejected: 'Marcar como Rejeitada',
    markCompleted: 'Marcar como Concluída',
    aiRevision: 'Revisão com IA',
    manualEdit: 'Edição Manual',
    analyzeChanges: 'Analisar Mudanças',
    characteristics: 'Características da Plataforma',
    addPlatform: 'Adicionar Plataforma',
    editPlatform: 'Editar Plataforma',
    delete: 'Excluir',
    search: 'Pesquisar...',
    all: 'Todos',
    analyzed: 'Analisado',
    proposed: 'Apresentada',
    revised: 'Revisada',
    accepted: 'Aceita',
    rejected: 'Rejeitada',
    completed: 'Concluída',
    noProjects: 'Nenhum projeto encontrado.',
    noPlatforms: 'Nenhuma plataforma cadastrada.',
    recentProjects: 'Projetos Recentes',
    currency: 'Moeda',
    initialProposal: 'Proposta Inicial',
    currentProposal: 'Proposta Atual',
    scopeChanges: 'Mudanças de Escopo',
    saveChanges: 'Salvar Alterações',
    cancel: 'Cancelar',
    preferredLLM: 'LLM Preferida',
    gemini: 'Google Gemini',
    openai: 'OpenAI GPT-4o',
    claude: 'Anthropic Claude 3.5',
    llmConfig: 'Configuração LLM',
    systemInstruction: 'Instrução do Sistema',
    userPromptTemplate: 'Template do Prompt',
    maxTokens: 'Máximo de Tokens',
    temperature: 'Temperatura',
    analysisPrompt: 'Prompt de Análise',
    proposalPrompt: 'Prompt de Proposta',
    revisionPrompt: 'Prompt de Revisão',
    saveSettings: 'Salvar Configurações',
    avgRevisions: 'Média de Revisões',
    clientRequest: 'Solicitação do Cliente',
    proposal: 'Proposta',
    version: 'Versão',
    noHistory: 'Sem histórico de versões',
    proposalVersion: 'Versão da Proposta'
  },
  en: {
    dashboard: 'Dashboard',
    newAnalysis: 'New Analysis',
    projects: 'Projects',
    platforms: 'Platforms',
    profile: 'Profile',
    logout: 'Logout',
    hourlyRate: 'Hourly Rate',
    skills: 'Skills',
    saveProfile: 'Save Profile',
    analyze: 'Analyze',
    generateProposal: 'Generate Proposal',
    saveProject: 'Save Project',
    status: 'Status',
    platform: 'Platform',
    description: 'Description',
    match: 'Match',
    complexity: 'Complexity',
    verdict: 'Verdict',
    history: 'History',
    observations: 'Observations',
    review: 'Review',
    markProposed: 'Mark as Proposed',
    markAccepted: 'Mark as Accepted',
    markRejected: 'Mark as Rejected',
    markCompleted: 'Mark as Completed',
    aiRevision: 'AI Revision',
    manualEdit: 'Manual Edit',
    analyzeChanges: 'Analyze Changes',
    characteristics: 'Platform Characteristics',
    addPlatform: 'Add Platform',
    editPlatform: 'Edit Platform',
    delete: 'Delete',
    search: 'Search...',
    all: 'All',
    analyzed: 'Analyzed',
    proposed: 'Proposed',
    revised: 'Revised',
    accepted: 'Accepted',
    rejected: 'Rejected',
    completed: 'Completed',
    noProjects: 'No projects found.',
    noPlatforms: 'No platforms found.',
    recentProjects: 'Recent Projects',
    currency: 'Currency',
    initialProposal: 'Initial Proposal',
    currentProposal: 'Current Proposal',
    scopeChanges: 'Scope Changes',
    saveChanges: 'Save Changes',
    cancel: 'Cancel',
    preferredLLM: 'Preferred LLM',
    gemini: 'Google Gemini',
    openai: 'OpenAI GPT-4o',
    claude: 'Anthropic Claude 3.5',
    llmConfig: 'LLM Config',
    systemInstruction: 'System Instruction',
    userPromptTemplate: 'Prompt Template',
    maxTokens: 'Max Tokens',
    temperature: 'Temperature',
    analysisPrompt: 'Analysis Prompt',
    proposalPrompt: 'Proposal Prompt',
    revisionPrompt: 'Revision Prompt',
    saveSettings: 'Save Settings',
    avgRevisions: 'Avg Revisions',
    clientRequest: 'Client Request',
    proposal: 'Proposal',
    version: 'Version',
    noHistory: 'No version history',
    proposalVersion: 'Proposal Version'
  },
  es: {
    dashboard: 'Panel',
    newAnalysis: 'Nuevo Análisis',
    projects: 'Proyectos',
    platforms: 'Plataformas',
    profile: 'Perfil',
    logout: 'Cerrar Sesión',
    hourlyRate: 'Tarifa por Hora',
    skills: 'Habilidades',
    saveProfile: 'Guardar Perfil',
    analyze: 'Analizar',
    generateProposal: 'Generar Propuesta',
    saveProject: 'Guardar Proyecto',
    status: 'Estado',
    platform: 'Plataforma',
    description: 'Descripción',
    match: 'Match',
    complexity: 'Complejidad',
    verdict: 'Veredicto',
    history: 'Historial',
    observations: 'Observaciones',
    review: 'Revisar',
    markProposed: 'Marcar como Presentada',
    markAccepted: 'Marcar como Aceptada',
    markRejected: 'Marcar como Rechazada',
    markCompleted: 'Marcar como Completada',
    aiRevision: 'Revisión con IA',
    manualEdit: 'Edición Manual',
    analyzeChanges: 'Analizar Cambios',
    characteristics: 'Características de la Plataforma',
    addPlatform: 'Añadir Plataforma',
    editPlatform: 'Editar Plataforma',
    delete: 'Eliminar',
    search: 'Buscar...',
    all: 'Todos',
    analyzed: 'Analizado',
    proposed: 'Presentada',
    revised: 'Revisada',
    accepted: 'Aceptada',
    rejected: 'Rechazada',
    completed: 'Completada',
    noProjects: 'No se encontraron proyectos.',
    noPlatforms: 'No se encontraron plataformas.',
    recentProjects: 'Proyectos Recientes',
    currency: 'Moneda',
    initialProposal: 'Propuesta Inicial',
    currentProposal: 'Propuesta Actual',
    scopeChanges: 'Cambios de Alcance',
    saveChanges: 'Guardar Cambios',
    cancel: 'Cancelar',
    preferredLLM: 'LLM Preferida',
    gemini: 'Google Gemini',
    openai: 'OpenAI GPT-4o',
    claude: 'Anthropic Claude 3.5',
    llmConfig: 'Configuración LLM',
    systemInstruction: 'Instrucción del Sistema',
    userPromptTemplate: 'Plantilla del Prompt',
    maxTokens: 'Máximo de Tokens',
    temperature: 'Temperatura',
    analysisPrompt: 'Prompt de Análisis',
    proposalPrompt: 'Prompt de Propuesta',
    revisionPrompt: 'Prompt de Revisión',
    saveSettings: 'Guardar Configuraciones',
    avgRevisions: 'Promedio de Revisiones',
    clientRequest: 'Solicitud del Cliente',
    proposal: 'Propuesta',
    version: 'Versión',
    noHistory: 'Sin historial de versiones',
    proposalVersion: 'Versión de la Propuesta'
  }
};

// --- Error Handling ---
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className, 
  disabled, 
  loading,
  type = 'button'
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger',
  className?: string,
  disabled?: boolean,
  loading?: boolean,
  type?: 'button' | 'submit'
}) => {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
    secondary: 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm',
    outline: 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50',
    ghost: 'text-zinc-600 hover:bg-zinc-100',
    danger: 'bg-red-500 text-white hover:bg-red-600 shadow-sm'
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'px-4 py-2 rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        className
      )}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={cn('bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden', className)}>
    {children}
  </div>
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [llmSettings, setLlmSettings] = useState<LLMSettings | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'new' | 'projects' | 'platforms' | 'profile' | 'llm'>('dashboard');
  const [lang, setLang] = useState<Language>('pt');
  
  // Form States
  const [jobDescription, setJobDescription] = useState('');
  const [platform, setPlatform] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<ProjectAnalysis | null>(null);
  const [generatedProposalText, setGeneratedProposalText] = useState('');
  const [isGeneratingProposal, setIsGeneratingProposal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Platform Form
  const [newPlatformName, setNewPlatformName] = useState('');
  const [newPlatformChars, setNewPlatformChars] = useState('');
  const [newPlatformSkills, setNewPlatformSkills] = useState('');
  const [editingPlatform, setEditingPlatform] = useState<Platform | null>(null);
  const [isAddingPlatform, setIsAddingPlatform] = useState(false);

  // Filters
  const [projectFilter, setProjectFilter] = useState<Project['status'] | 'All'>('All');
  const [projectSearch, setProjectSearch] = useState('');

  // Project Detail View
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isEditingProposal, setIsEditingProposal] = useState(false);
  const [editedProposal, setEditedProposal] = useState('');
  const [reviewObservations, setReviewObservations] = useState('');
  const [isRevising, setIsRevising] = useState(false);
  const [changeAnalysis, setChangeAnalysis] = useState<string | null>(null);
  const [isAnalyzingChanges, setIsAnalyzingChanges] = useState(false);
  const [selectedProposalVersion, setSelectedProposalVersion] = useState<number | null>(null);

  const t = (key: keyof typeof translations['pt']) => translations[lang][key] || key;

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Connection Test
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    if (isAuthReady) testConnection();
  }, [isAuthReady]);

  // Data Listeners
  useEffect(() => {
    if (!user) return;

    const profilePath = `users/${user.uid}/profile/main`;
    const unsubProfile = onSnapshot(doc(db, profilePath), (doc) => {
      if (doc.exists()) {
        setProfile(doc.data() as Profile);
      } else {
        setProfile(null);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, profilePath));

    const projectsPath = `users/${user.uid}/projects`;
    const q = query(collection(db, projectsPath), orderBy('createdAt', 'desc'));
    const unsubProjects = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
      setProjects(projs);
    }, (err) => handleFirestoreError(err, OperationType.GET, projectsPath));

    const platformsPath = `platforms`;
    const qPlats = query(collection(db, platformsPath), where('createdBy', '==', user.uid));
    const unsubPlatforms = onSnapshot(qPlats, (snapshot) => {
      const plats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Platform));
      setPlatforms(plats);
      if (plats.length > 0 && !platform) setPlatform(plats[0].name);
    }, (err) => handleFirestoreError(err, OperationType.GET, platformsPath));

    const llmSettingsPath = `users/${user.uid}/settings/llm`;
    const unsubLLM = onSnapshot(doc(db, llmSettingsPath), (doc) => {
      if (doc.exists()) {
        setLlmSettings(doc.data() as LLMSettings);
      } else {
        setLlmSettings(null);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, llmSettingsPath));

    return () => {
      unsubProfile();
      unsubProjects();
      unsubPlatforms();
      unsubLLM();
    };
  }, [user]);

  // --- Handlers ---

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.currentTarget);
    const hourlyRate = Number(formData.get('hourlyRate'));
    const currency = formData.get('currency') as Currency;
    
    // Simple skills parsing for MVP
    const skillsInput = formData.get('skills') as string;
    const skills: Skill[] = skillsInput.split(',').map(s => {
      const [tech, level] = s.trim().split(':');
      return { tech: tech.trim(), level: (level?.trim() as Skill['level']) || 'Mid' };
    }).filter(s => s.tech);

    const path = `users/${user.uid}/profile/main`;
    try {
      await setDoc(doc(db, path), {
        skills,
        hourlyRate,
        currency,
        preferredLLM: profile?.preferredLLM || 'gemini',
        updatedAt: serverTimestamp()
      });
      setActiveTab('dashboard');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleUpdateStatus = async (projectId: string, newStatus: Project['status'], note?: string, finalValue?: number) => {
    if (!user) return;
    const path = `users/${user.uid}/projects/${projectId}`;
    const project = projects.find(p => p.id === projectId);
    if (!project) return;

    const history: StatusLog[] = [...(project.statusHistory || []), {
      status: newStatus,
      timestamp: new Date(),
      note: note || `Status changed to ${newStatus}`
    }];

    try {
      await updateDoc(doc(db, path), { 
        status: newStatus,
        statusHistory: history,
        ...(finalValue !== undefined ? { finalValue } : {}),
        ...(note && newStatus === 'Revised' ? { observations: note } : {})
      });
      if (selectedProject?.id === projectId) {
        setSelectedProject({ ...project, status: newStatus, statusHistory: history });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleAIRevision = async () => {
    if (!selectedProject || !reviewObservations) return;
    setIsRevising(true);
    try {
      const revised = await reviseProposal(
        selectedProject.proposal || '',
        reviewObservations,
        selectedProject.description,
        profile || undefined,
        llmSettings || undefined
      );
      setEditedProposal(revised);
      setIsEditingProposal(true);
    } catch (error) {
      console.error("AI Revision failed", error);
    } finally {
      setIsRevising(false);
    }
  };

  const handleSaveManualEdit = async () => {
    if (!user || !selectedProject) return;
    const path = `users/${user.uid}/projects/${selectedProject.id}`;
    
    const newVersion = {
      version: (selectedProject.proposalHistory?.length || 0) + 1,
      text: selectedProject.proposal || '',
      timestamp: new Date(),
      note: 'Revision applied'
    };

    try {
      await updateDoc(doc(db, path), { 
        proposal: editedProposal,
        status: 'Revised',
        proposalHistory: arrayUnion(newVersion)
      });
      handleUpdateStatus(selectedProject.id!, 'Revised', 'Manual revision/AI revision applied');
      setIsEditingProposal(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleAnalyzeChanges = async () => {
    if (!selectedProject) return;
    setIsAnalyzingChanges(true);
    try {
      const analysis = await analyzeProposalChanges(
        selectedProject.initialProposal || selectedProject.proposal || '',
        selectedProject.proposal || '',
        profile || undefined,
        llmSettings || undefined
      );
      setChangeAnalysis(analysis);
    } catch (error) {
      console.error("Change analysis failed", error);
    } finally {
      setIsAnalyzingChanges(false);
    }
  };

  const handleAnalyze = async () => {
    if (!jobDescription || !profile) return;
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeProject(jobDescription, profile, llmSettings || undefined);
      setCurrentAnalysis(analysis);
    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateProposal = async () => {
    if (!jobDescription || !currentAnalysis) return;
    setIsGeneratingProposal(true);
    try {
      const selectedPlat = platforms.find(p => p.name === platform);
      const proposal = await generateProposal(
        jobDescription, 
        currentAnalysis, 
        selectedPlat?.characteristics,
        "Consultivo",
        profile || undefined,
        llmSettings || undefined
      );
      setGeneratedProposalText(proposal);
    } catch (error) {
      console.error("Proposal generation failed", error);
    } finally {
      setIsGeneratingProposal(false);
    }
  };

  const handleSaveProject = async (status: Project['status']) => {
    if (!user || !jobDescription) return;
    const path = `users/${user.uid}/projects`;
    const history: StatusLog[] = [{
      status: status,
      timestamp: new Date(),
      note: 'Initial analysis'
    }];
    try {
      await addDoc(collection(db, path), {
        description: jobDescription,
        platform,
        status,
        analysis: currentAnalysis,
        proposal: generatedProposalText,
        initialProposal: generatedProposalText,
        statusHistory: history,
        createdAt: serverTimestamp(),
        uid: user.uid
      });
      // Reset
      setJobDescription('');
      setCurrentAnalysis(null);
      setGeneratedProposalText('');
      setActiveTab('projects');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSaveLLMSettings = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.currentTarget);
    const provider = formData.get('provider') as LLMProvider;
    const maxTokens = Number(formData.get('maxTokens'));
    const temperature = Number(formData.get('temperature'));

    const settings: LLMSettings = {
      provider,
      maxTokens,
      temperature,
      prompts: {
        analysis: {
          systemInstruction: formData.get('analysisSystem') as string,
          userPromptTemplate: formData.get('analysisUser') as string,
        },
        proposal: {
          systemInstruction: formData.get('proposalSystem') as string,
          userPromptTemplate: formData.get('proposalUser') as string,
        },
        revision: {
          systemInstruction: formData.get('revisionSystem') as string,
          userPromptTemplate: formData.get('revisionUser') as string,
        }
      },
      updatedAt: serverTimestamp()
    };

    const path = `users/${user.uid}/settings/llm`;
    try {
      await setDoc(doc(db, path), settings);
      setActiveTab('dashboard');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleAddPlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newPlatformName) return;
    setIsAddingPlatform(true);
    const path = `platforms`;
    try {
      const data = {
        name: newPlatformName,
        characteristics: newPlatformChars,
        skills: newPlatformSkills.split(',').map(s => s.trim()).filter(Boolean),
        createdAt: serverTimestamp(),
        createdBy: user.uid
      };

      if (editingPlatform) {
        await updateDoc(doc(db, `platforms/${editingPlatform.id}`), data);
      } else {
        await addDoc(collection(db, path), data);
      }
      
      setNewPlatformName('');
      setNewPlatformChars('');
      setNewPlatformSkills('');
      setEditingPlatform(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setIsAddingPlatform(false);
    }
  };

  const handleDeletePlatform = async (id: string) => {
    if (!user) return;
    const path = `platforms/${id}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    const path = `users/${user.uid}/projects/${id}`;
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await deleteDoc(doc(db, path));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Dashboard Stats ---

  const stats = useMemo(() => {
    const totalAnalisados = projects.length;
    const totalPropostos = projects.filter(p => p.status === 'Proposed' || p.status === 'Accepted').length;
    const totalAceitos = projects.filter(p => p.status === 'Accepted').length;
    const totalROI = projects.reduce((acc, p) => acc + (p.finalValue || 0), 0);

    const totalRevisions = projects.reduce((acc, p) => {
      const historyRevisions = p.statusHistory?.filter(h => h.status === 'Revised').length || 0;
      const proposalRevisions = p.proposalHistory?.length || 0;
      return acc + Math.max(historyRevisions, proposalRevisions);
    }, 0);
    const avgRevisions = projects.length > 0 ? (totalRevisions / projects.length).toFixed(1) : 0;

    const funnelData = [
      { name: 'Analisados', value: totalAnalisados },
      { name: 'Propostos', value: totalPropostos },
      { name: 'Aceitos', value: totalAceitos },
    ];

    const platformData = platforms.map(p => ({
      name: p.name,
      value: projects.filter(proj => proj.platform === p.name).length
    })).filter(d => d.value > 0);

    if (platformData.length === 0 && projects.length > 0) {
      // Fallback for projects with platforms not in the global list
      platformData.push({ name: 'Other', value: projects.length });
    }

    return { funnelData, platformData, totalROI, totalAceitos, avgRevisions };
  }, [projects, platforms]);

  // --- Render Helpers ---

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-200">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">AI Freelance Flow</h1>
          <p className="text-zinc-600 mb-10 text-lg">
            Stop guessing. Start winning. The ultimate decision support tool for freelance developers.
          </p>
          <Button onClick={loginWithGoogle} className="w-full py-4 text-lg">
            Sign in with Google
          </Button>
        </motion.div>
      </div>
    );
  }

  if (!profile && activeTab !== 'profile') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <UserIcon className="w-12 h-12 text-indigo-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Complete Your Profile</h2>
          <p className="text-zinc-600 mb-6">We need your skills and hourly rate to analyze project viability.</p>
          <Button onClick={() => setActiveTab('profile')} className="w-full">
            Set Up Profile
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-zinc-50 flex flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-zinc-200 p-4 flex flex-col">
          <div className="flex items-center gap-3 px-2 mb-10">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">Flow</span>
          </div>

          <nav className="flex-1 space-y-1">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'dashboard' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <LayoutDashboard className="w-5 h-5" />
              {t('dashboard')}
            </button>
            <button 
              onClick={() => setActiveTab('new')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'new' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <PlusCircle className="w-5 h-5" />
              {t('newAnalysis')}
            </button>
            <button 
              onClick={() => setActiveTab('projects')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'projects' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <Briefcase className="w-5 h-5" />
              {t('projects')}
            </button>
            <button 
              onClick={() => setActiveTab('platforms')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'platforms' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <Globe className="w-5 h-5" />
              {t('platforms')}
            </button>
            <button 
              onClick={() => setActiveTab('profile')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'profile' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <UserIcon className="w-5 h-5" />
              {t('profile')}
            </button>
            <button 
              onClick={() => setActiveTab('llm')}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                activeTab === 'llm' ? "bg-indigo-50 text-indigo-600" : "text-zinc-600 hover:bg-zinc-50"
              )}
            >
              <Sparkles className="w-5 h-5" />
              {t('llmConfig')}
            </button>
          </nav>

          <div className="mt-auto pt-4 border-t border-zinc-100">
            <div className="flex items-center gap-3 px-3 py-2 mb-4">
              <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{user.displayName}</p>
                <p className="text-xs text-zinc-500 truncate">{user.email}</p>
              </div>
            </div>
            <button 
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 transition-colors font-medium"
            >
              <LogOut className="w-5 h-5" />
              {t('logout')}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && (
                <motion.div 
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight">{t('dashboard')}</h1>
                      <p className="text-zinc-500">Track your freelance pipeline and ROI.</p>
                    </div>
                    <Button onClick={() => setActiveTab('new')}>
                      <PlusCircle className="w-4 h-4" />
                      {t('newAnalysis')}
                    </Button>
                  </header>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                          <Briefcase className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm text-zinc-500 font-medium">{t('projects')}</p>
                          <p className="text-2xl font-bold">{projects.length}</p>
                        </div>
                      </div>
                    </Card>
                    <Card className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm text-zinc-500 font-medium">{t('accepted')}</p>
                          <p className="text-2xl font-bold">{stats.totalAceitos}</p>
                        </div>
                      </div>
                    </Card>
                    <Card className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
                          <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm text-zinc-500 font-medium">Total ROI</p>
                          <p className="text-2xl font-bold">
                            {profile?.currency === 'BRL' ? 'R$' : '$'} {stats.totalROI.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </Card>
                    <Card className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600">
                          <BarChart3 className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm text-zinc-500 font-medium">{t('avgRevisions')}</p>
                          <p className="text-2xl font-bold">
                            {stats.avgRevisions}
                          </p>
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card className="p-6">
                      <h3 className="font-bold mb-6 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-indigo-600" />
                        Sales Funnel
                      </h3>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={stats.funnelData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#71717a', fontSize: 12}} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#71717a', fontSize: 12}} />
                            <Tooltip 
                              cursor={{fill: '#f4f4f5'}}
                              contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}}
                            />
                            <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h3 className="font-bold mb-6 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        Platform Distribution
                      </h3>
                      <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={stats.platformData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {stats.platformData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={['#4f46e5', '#10b981', '#f59e0b', '#ef4444'][index % 4]} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex justify-center gap-4 mt-4">
                          {stats.platformData.map((d, i) => (
                            <div key={d.name} className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'][i % 4]}} />
                              <span className="text-xs text-zinc-600 font-medium">{d.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Recent Projects */}
                  <div>
                    <h3 className="text-xl font-bold mb-4">{t('recentProjects')}</h3>
                    <div className="space-y-3">
                      {projects.slice(0, 5).map(project => (
                        <div 
                          key={project.id} 
                          className="cursor-pointer"
                          onClick={() => {
                            setSelectedProject(project);
                            setActiveTab('projects');
                          }}
                        >
                          <Card className="p-4 hover:border-indigo-200 transition-colors group">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={cn(
                                  "w-10 h-10 rounded-xl flex items-center justify-center",
                                  project.status === 'Accepted' ? "bg-emerald-50 text-emerald-600" :
                                  project.status === 'Proposed' ? "bg-indigo-50 text-indigo-600" :
                                  project.status === 'Revised' ? "bg-amber-50 text-amber-600" :
                                  "bg-zinc-50 text-zinc-600"
                                )}>
                                  <Briefcase className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="font-bold line-clamp-1">{project.analysis?.scoping.escopo_resumido || 'New Project'}</h4>
                                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                                    <span>{project.platform}</span>
                                    <span>•</span>
                                    <span>{new Date(project.createdAt?.seconds * 1000).toLocaleDateString()}</span>
                                    <span>•</span>
                                    <span className={cn(
                                      "px-2 py-0.5 rounded-full font-medium",
                                      project.status === 'Accepted' ? "bg-emerald-100 text-emerald-700" :
                                      project.status === 'Proposed' ? "bg-indigo-100 text-indigo-700" :
                                      project.status === 'Revised' ? "bg-amber-100 text-amber-700" :
                                      "bg-zinc-100 text-zinc-700"
                                    )}>{t(project.status.toLowerCase() as any)}</span>
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-indigo-400 transition-colors" />
                            </div>
                          </Card>
                        </div>
                      ))}
                      {projects.length === 0 && (
                        <div className="text-center py-12 bg-zinc-100 rounded-2xl border-2 border-dashed border-zinc-200">
                          <p className="text-zinc-500">{t('noProjects')}</p>
                          <Button variant="ghost" onClick={() => setActiveTab('new')} className="mt-2">
                            {t('newAnalysis')}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'new' && (
                <motion.div 
                  key="new"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="max-w-3xl mx-auto space-y-8"
                >
                  <header>
                    <h1 className="text-3xl font-bold tracking-tight">{t('newAnalysis')}</h1>
                    <p className="text-zinc-500">Paste the job description and let AI do the heavy lifting.</p>
                  </header>

                  <Card className="p-6 space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-700">{t('platform')}</label>
                      <div className="flex flex-wrap gap-2">
                        {platforms.map(p => (
                          <button
                            key={p.id}
                            onClick={() => setPlatform(p.name)}
                            className={cn(
                              "px-4 py-2 rounded-xl text-sm font-medium border transition-all",
                              platform === p.name ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                            )}
                          >
                            {p.name}
                          </button>
                        ))}
                        <button
                          onClick={() => setActiveTab('platforms')}
                          className="px-4 py-2 rounded-xl text-sm font-medium border border-dashed border-zinc-300 text-zinc-400 hover:border-indigo-400 hover:text-indigo-400 transition-all flex items-center gap-2"
                        >
                          <PlusCircle className="w-4 h-4" />
                          {t('addPlatform')}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-zinc-700">{t('description')}</label>
                      <textarea 
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste the full job description here..."
                        className="w-full h-64 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                      />
                    </div>

                    <Button 
                      onClick={handleAnalyze} 
                      className="w-full py-4 text-lg"
                      loading={isAnalyzing}
                      disabled={!jobDescription}
                    >
                      <Sparkles className="w-5 h-5" />
                      {t('analyze')}
                    </Button>
                  </Card>

                  {currentAnalysis && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      {/* Analysis Results */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card className="p-6 border-l-4 border-l-indigo-500">
                          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-indigo-500" />
                            Layer 1: Scoping
                          </h3>
                          <div className="space-y-4">
                            <div>
                              <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider">Summary</p>
                              <p className="text-zinc-800">{currentAnalysis.scoping.escopo_resumido}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {currentAnalysis.scoping.tecnologias_sugeridas.map(t => (
                                <span key={t} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">{t}</span>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider">Timeline</p>
                                <p className="text-sm font-bold">{currentAnalysis.scoping.prazo_estimado}</p>
                              </div>
                              <div>
                                <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider">{t('complexity')}</p>
                                <p className={cn(
                                  "text-sm font-bold",
                                  currentAnalysis.scoping.complexidade === 'High' ? "text-red-600" :
                                  currentAnalysis.scoping.complexidade === 'Medium' ? "text-amber-600" : "text-emerald-600"
                                )}>{currentAnalysis.scoping.complexidade}</p>
                              </div>
                            </div>
                          </div>
                        </Card>

                        <Card className={cn(
                          "p-6 border-l-4",
                          currentAnalysis.viability.veredito === 'Go' ? "border-l-emerald-500" :
                          currentAnalysis.viability.veredito === 'Risky' ? "border-l-amber-500" : "border-l-red-500"
                        )}>
                          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            Layer 2: Viability
                          </h3>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider">{t('match')}</p>
                              <span className="text-2xl font-black text-indigo-600">{currentAnalysis.viability.match_score}%</span>
                            </div>
                            <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden">
                              <div 
                                className="bg-indigo-600 h-full transition-all duration-1000" 
                                style={{ width: `${currentAnalysis.viability.match_score}%` }} 
                              />
                            </div>
                            <div>
                              <p className="text-xs text-zinc-500 uppercase font-bold tracking-wider">Learning Gap</p>
                              <p className="text-sm">{currentAnalysis.viability.gap_aprendizado}</p>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl">
                              <span className="text-sm font-bold">{t('verdict')}</span>
                              <span className={cn(
                                "px-3 py-1 rounded-full text-xs font-black uppercase",
                                currentAnalysis.viability.veredito === 'Go' ? "bg-emerald-100 text-emerald-700" :
                                currentAnalysis.viability.veredito === 'Risky' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                              )}>{currentAnalysis.viability.veredito}</span>
                            </div>
                          </div>
                        </Card>
                      </div>

                      {/* Risks */}
                      <Card className="p-6 bg-amber-50 border-amber-100">
                        <h3 className="font-bold text-amber-800 mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5" />
                          Identified Risks
                        </h3>
                        <ul className="space-y-2">
                          {currentAnalysis.scoping.riscos.map((r, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-amber-900">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                              {r}
                            </li>
                          ))}
                        </ul>
                      </Card>

                      {/* Proposal Generator */}
                      <Card className="p-6">
                        <div className="flex items-center justify-between mb-6">
                          <h3 className="font-bold text-lg flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-indigo-600" />
                            Layer 3: Proposal Generator
                          </h3>
                          {!generatedProposalText && (
                            <Button 
                              onClick={handleGenerateProposal} 
                              loading={isGeneratingProposal}
                              variant="secondary"
                            >
                              {t('generateProposal')}
                            </Button>
                          )}
                        </div>

                        {generatedProposalText ? (
                          <div className="space-y-4">
                            <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 relative group">
                              <button 
                                onClick={() => copyToClipboard(generatedProposalText)}
                                className="absolute top-4 right-4 p-2 bg-white border border-zinc-200 rounded-lg shadow-sm hover:bg-zinc-50 transition-all"
                              >
                                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-zinc-600" />}
                              </button>
                              <div className="markdown-body">
                                <ReactMarkdown>{generatedProposalText}</ReactMarkdown>
                              </div>
                            </div>
                            <div className="flex gap-3">
                              <Button onClick={() => handleSaveProject('Proposed')} className="flex-1">
                                <CheckCircle2 className="w-4 h-4" />
                                {t('markProposed')}
                              </Button>
                              <Button onClick={() => handleSaveProject('Analyzed')} variant="outline" className="flex-1">
                                <XCircle className="w-4 h-4" />
                                {t('saveProject')}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12 border-2 border-dashed border-zinc-200 rounded-2xl">
                            <p className="text-zinc-500">Ready to generate a high-conversion proposal.</p>
                          </div>
                        )}
                      </Card>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {activeTab === 'projects' && (
                <motion.div 
                  key="projects"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <header className="flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight">{t('projects')}</h1>
                      <p className="text-zinc-500">Manage your analyzed proposals and track status.</p>
                    </div>
                  </header>

                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                      <input 
                        type="text" 
                        placeholder={t('search')}
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      />
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
                      {['All', 'Analyzed', 'Proposed', 'Revised', 'Accepted', 'Rejected', 'Completed'].map(f => (
                        <button
                          key={f}
                          onClick={() => setProjectFilter(f as any)}
                          className={cn(
                            "px-3 py-2 rounded-lg text-sm font-medium border transition-all whitespace-nowrap",
                            projectFilter === f ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50"
                          )}
                        >
                          {t(f.toLowerCase() as any)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {projects
                      .filter(p => projectFilter === 'All' || p.status === projectFilter)
                      .filter(p => p.analysis?.scoping.escopo_resumido.toLowerCase().includes(projectSearch.toLowerCase()) || p.description.toLowerCase().includes(projectSearch.toLowerCase()))
                      .map(project => (
                        <div 
                          key={project.id} 
                          className="cursor-pointer"
                          onClick={() => setSelectedProject(project)}
                        >
                          <Card className="p-6 hover:border-indigo-300 transition-all group">
                            <div className="flex flex-col md:flex-row gap-6">
                              <div className="flex-1 space-y-4">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h3 className="text-xl font-bold">{project.analysis?.scoping.escopo_resumido || 'Project Analysis'}</h3>
                                    <div className="flex items-center gap-3 mt-1">
                                      <span className="text-sm font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{project.platform}</span>
                                      <span className="text-sm text-zinc-400">{new Date(project.createdAt?.seconds * 1000).toLocaleDateString()}</span>
                                    </div>
                                  </div>
                                  <div className={cn(
                                    "px-3 py-1 rounded-full text-xs font-black uppercase",
                                    project.status === 'Accepted' ? "bg-emerald-100 text-emerald-700" :
                                    project.status === 'Proposed' ? "bg-indigo-100 text-indigo-700" :
                                    project.status === 'Revised' ? "bg-amber-100 text-amber-700" :
                                    project.status === 'Rejected' ? "bg-red-100 text-red-700" :
                                    project.status === 'Completed' ? "bg-zinc-800 text-white" :
                                    "bg-zinc-100 text-zinc-700"
                                  )}>
                                    {t(project.status.toLowerCase() as any)}
                                  </div>
                                </div>

                                <p className="text-zinc-600 text-sm line-clamp-2">{project.description}</p>

                                {project.analysis && (
                                  <div className="grid grid-cols-3 gap-4 p-4 bg-zinc-50 rounded-xl">
                                    <div>
                                      <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('match')}</p>
                                      <p className="font-bold text-indigo-600">{project.analysis.viability.match_score}%</p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('complexity')}</p>
                                      <p className="font-bold">{project.analysis.scoping.complexidade}</p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('verdict')}</p>
                                      <p className="font-bold">{project.analysis.viability.veredito}</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center justify-center md:w-12">
                                <ChevronRight className="w-6 h-6 text-zinc-300 group-hover:text-indigo-500 transition-all" />
                              </div>
                            </div>
                          </Card>
                        </div>
                      ))}
                    {projects.length === 0 && (
                      <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-zinc-200">
                        <Briefcase className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                        <p className="text-zinc-500">{t('noProjects')}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Project Detail Modal */}
              <AnimatePresence>
                {selectedProject && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 20 }}
                      className="bg-white w-full max-w-6xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
                    >
                      <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                        <div>
                          <h2 className="text-2xl font-bold">{selectedProject.analysis?.scoping.escopo_resumido || 'Project Details'}</h2>
                          <p className="text-sm text-zinc-500">{selectedProject.platform} • {new Date(selectedProject.createdAt?.seconds * 1000).toLocaleString()}</p>
                        </div>
                        <button 
                          onClick={() => {
                            setSelectedProject(null);
                            setIsEditingProposal(false);
                            setChangeAnalysis(null);
                            setSelectedProposalVersion(null);
                          }}
                          className="p-2 hover:bg-zinc-200 rounded-full transition-all"
                        >
                          <XCircle className="w-6 h-6 text-zinc-400" />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-6 space-y-8">
                        {/* Status Flow Actions */}
                        <div className="flex flex-wrap gap-2 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                          <Button 
                            variant="outline" 
                            className="text-xs"
                            onClick={() => handleUpdateStatus(selectedProject.id!, 'Proposed')}
                            disabled={selectedProject.status === 'Proposed'}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {t('markProposed')}
                          </Button>
                          <Button 
                            variant="outline" 
                            className="text-xs"
                            onClick={() => {
                              const val = prompt("Final value closed?", selectedProject.finalValue?.toString());
                              if (val) handleUpdateStatus(selectedProject.id!, 'Accepted', undefined, Number(val));
                            }}
                          >
                            <Sparkles className="w-4 h-4" />
                            {t('markAccepted')}
                          </Button>
                          <Button 
                            variant="outline" 
                            className="text-xs"
                            onClick={() => handleUpdateStatus(selectedProject.id!, 'Rejected')}
                          >
                            <XCircle className="w-4 h-4" />
                            {t('markRejected')}
                          </Button>
                          <Button 
                            variant="outline" 
                            className="text-xs"
                            onClick={() => handleUpdateStatus(selectedProject.id!, 'Completed')}
                          >
                            <Check className="w-4 h-4" />
                            {t('markCompleted')}
                          </Button>
                          <div className="ml-auto">
                            <Button 
                              variant="ghost" 
                              className="text-xs text-red-600 hover:bg-red-50"
                              onClick={() => {
                                if (confirm('Delete this project?')) {
                                  handleDeleteProject(selectedProject.id!);
                                  setSelectedProject(null);
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                              {t('delete')}
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Client Request */}
                          <section className="space-y-4">
                            <h3 className="text-lg font-bold flex items-center gap-2">
                              <MessageSquare className="w-5 h-5 text-indigo-600" />
                              {t('clientRequest')}
                            </h3>
                            <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 prose prose-zinc max-w-none h-[500px] overflow-y-auto">
                              <ReactMarkdown>{selectedProject.description}</ReactMarkdown>
                            </div>

                            {/* Analysis Summary */}
                            {selectedProject.analysis && (
                              <div className="p-6 bg-indigo-50/30 rounded-2xl border border-indigo-100 space-y-4">
                                <h4 className="font-bold text-sm text-indigo-900 uppercase tracking-wider">{t('analyzed')}</h4>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('match')}</p>
                                    <p className="font-bold text-indigo-600">{selectedProject.analysis.viability.match_score}%</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('complexity')}</p>
                                    <p className="font-bold">{selectedProject.analysis.scoping.complexidade}</p>
                                  </div>
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{t('verdict')}</p>
                                  <p className="font-bold">{selectedProject.analysis.viability.veredito}</p>
                                </div>
                              </div>
                            )}

                            {/* History Section */}
                            <Card className="p-6 space-y-4">
                              <h3 className="font-bold flex items-center gap-2 border-b pb-4">
                                <History className="w-5 h-5 text-indigo-600" />
                                {t('history')}
                              </h3>
                              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                                {selectedProject.statusHistory?.map((log, idx) => (
                                  <div key={idx} className="relative pl-4 border-l border-zinc-200 pb-4 last:pb-0">
                                    <div className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-indigo-500" />
                                    <p className="text-[10px] text-zinc-400">{new Date(log.timestamp?.seconds * 1000 || log.timestamp).toLocaleString()}</p>
                                    <p className="text-xs font-bold">{log.status}</p>
                                    {log.note && <p className="text-[10px] text-zinc-500 italic mt-1">{log.note}</p>}
                                  </div>
                                ))}
                              </div>
                            </Card>
                          </section>

                          {/* Proposal Section */}
                          <section className="space-y-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                  <FileText className="w-5 h-5 text-indigo-600" />
                                  {t('proposal')}
                                </h3>
                                {selectedProject.proposalHistory && selectedProject.proposalHistory.length > 0 && (
                                  <select 
                                    className="text-xs border border-zinc-200 rounded-lg px-2 py-1 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                    onChange={(e) => setSelectedProposalVersion(e.target.value === 'current' ? null : Number(e.target.value))}
                                    value={selectedProposalVersion === null ? 'current' : selectedProposalVersion}
                                  >
                                    <option value="current">{t('currentProposal')}</option>
                                    {[...selectedProject.proposalHistory].reverse().map(v => (
                                      <option key={v.version} value={v.version}>{t('version')} v{v.version}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <Button 
                                  variant="ghost" 
                                  className="h-8 text-xs"
                                  onClick={() => {
                                    setEditedProposal(selectedProject.proposal || '');
                                    setIsEditingProposal(!isEditingProposal);
                                  }}
                                  disabled={selectedProposalVersion !== null}
                                >
                                  <Edit3 className="w-4 h-4" />
                                  {t('manualEdit')}
                                </Button>
                              </div>
                            </div>

                            {isEditingProposal ? (
                              <div className="space-y-4">
                                <textarea 
                                  value={editedProposal}
                                  onChange={(e) => setEditedProposal(e.target.value)}
                                  className="w-full h-[500px] p-4 rounded-2xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 font-mono text-sm"
                                />
                                <div className="flex gap-2">
                                  <Button onClick={handleSaveManualEdit} className="flex-1">
                                    {t('saveChanges')}
                                  </Button>
                                  <Button variant="ghost" onClick={() => setIsEditingProposal(false)}>
                                    {t('cancel')}
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="p-6 bg-white rounded-2xl border border-zinc-200 prose prose-zinc max-w-none shadow-sm h-[500px] overflow-y-auto">
                                <ReactMarkdown>
                                  {selectedProposalVersion === null 
                                    ? selectedProject.proposal || '' 
                                    : selectedProject.proposalHistory?.find(v => v.version === selectedProposalVersion)?.text || ''}
                                </ReactMarkdown>
                              </div>
                            )}

                            {/* AI Revision Tool (Only for current version) */}
                            {selectedProposalVersion === null && !isEditingProposal && (
                              <div className="p-6 bg-indigo-50/50 rounded-3xl border border-indigo-100 space-y-4 mt-6">
                                <h3 className="font-bold flex items-center gap-2 text-indigo-900">
                                  <RefreshCw className="w-5 h-5" />
                                  {t('aiRevision')}
                                </h3>
                                <textarea 
                                  placeholder="Add observations for AI revision..."
                                  value={reviewObservations}
                                  onChange={(e) => setReviewObservations(e.target.value)}
                                  className="w-full h-24 p-4 rounded-2xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 bg-white resize-none"
                                />
                                <Button 
                                  onClick={handleAIRevision} 
                                  loading={isRevising}
                                  className="w-full"
                                  disabled={!reviewObservations}
                                >
                                  <Sparkles className="w-4 h-4" />
                                  {t('review')}
                                </Button>
                              </div>
                            )}

                            {/* Change Analysis Result */}
                            {changeAnalysis && (
                              <section className="p-6 bg-amber-50 rounded-3xl border border-amber-100 space-y-4">
                                <h3 className="font-bold flex items-center gap-2 text-amber-900">
                                  <Diff className="w-5 h-5" />
                                  {t('scopeChanges')}
                                </h3>
                                <div className="prose prose-amber max-w-none text-sm">
                                  <ReactMarkdown>{changeAnalysis}</ReactMarkdown>
                                </div>
                                <Button variant="ghost" className="text-xs" onClick={() => setChangeAnalysis(null)}>
                                  Clear Analysis
                                </Button>
                              </section>
                            )}
                          </section>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {activeTab === 'platforms' && (
                <motion.div 
                  key="platforms"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="max-w-2xl mx-auto space-y-8"
                >
                  <header>
                    <h1 className="text-3xl font-bold tracking-tight">{t('platforms')}</h1>
                    <p className="text-zinc-500">Manage your job platforms and their specific characteristics.</p>
                  </header>

                  <Card className="p-6">
                    <form onSubmit={handleAddPlatform} className="space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">Platform Name</label>
                          <input 
                            type="text" 
                            placeholder="e.g. Upwork, LinkedIn"
                            value={newPlatformName}
                            onChange={(e) => setNewPlatformName(e.target.value)}
                            className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('characteristics')}</label>
                          <textarea 
                            placeholder="Specific instructions for proposal generation on this platform..."
                            value={newPlatformChars}
                            onChange={(e) => setNewPlatformChars(e.target.value)}
                            className="w-full h-24 px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('skills')} (comma separated)</label>
                          <input 
                            type="text" 
                            placeholder="React, Node.js, TypeScript..."
                            value={newPlatformSkills}
                            onChange={(e) => setNewPlatformSkills(e.target.value)}
                            className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button type="submit" loading={isAddingPlatform} className="flex-1">
                          {editingPlatform ? (
                            <><Edit3 className="w-4 h-4" /> {t('editPlatform')}</>
                          ) : (
                            <><PlusCircle className="w-4 h-4" /> {t('addPlatform')}</>
                          )}
                        </Button>
                        {editingPlatform && (
                          <Button variant="ghost" onClick={() => {
                            setEditingPlatform(null);
                            setNewPlatformName('');
                            setNewPlatformChars('');
                            setNewPlatformSkills('');
                          }}>
                            {t('cancel')}
                          </Button>
                        )}
                      </div>
                    </form>
                  </Card>

                  <div className="grid grid-cols-1 gap-4">
                    {platforms.map(p => (
                      <Card key={p.id} className="p-4 flex items-center justify-between group">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                            <Globe className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold">{p.name}</p>
                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider">
                              {p.skills?.join(', ') || 'No specific skills'}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                          <button 
                            onClick={() => {
                              setEditingPlatform(p);
                              setNewPlatformName(p.name);
                              setNewPlatformChars(p.characteristics || '');
                              setNewPlatformSkills(p.skills?.join(', ') || '');
                            }}
                            className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeletePlatform(p.id!)}
                            className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </motion.div>
              )}
              {activeTab === 'profile' && (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-2xl mx-auto space-y-8"
                >
                  <header className="flex justify-between items-center">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight">{t('profile')}</h1>
                      <p className="text-zinc-500">Configure your skills and rates for accurate analysis.</p>
                    </div>
                    <div className="flex gap-2">
                      {(['pt', 'en', 'es'] as Language[]).map(l => (
                        <button
                          key={l}
                          onClick={() => setLang(l)}
                          className={cn(
                            "px-3 py-1 rounded-lg text-xs font-bold uppercase transition-all",
                            lang === l ? "bg-indigo-600 text-white" : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"
                          )}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </header>

                  <Card className="p-8">
                    <form onSubmit={handleSaveProfile} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('hourlyRate')}</label>
                          <div className="relative">
                            <input 
                              name="hourlyRate"
                              type="number" 
                              defaultValue={profile?.hourlyRate || 50}
                              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('currency')}</label>
                          <select 
                            name="currency"
                            defaultValue={profile?.currency || 'USD'}
                            className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white"
                            required
                          >
                            <option value="USD">USD ($)</option>
                            <option value="BRL">BRL (R$)</option>
                            <option value="EUR">EUR (€)</option>
                            <option value="GBP">GBP (£)</option>
                            <option value="CAD">CAD ($)</option>
                            <option value="AUD">AUD ($)</option>
                            <option value="INR">INR (₹)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-zinc-700">{t('skills')}</label>
                        <p className="text-xs text-zinc-500 mb-2">Format: Tech:Level (e.g., React:Senior, Node:Mid)</p>
                        <textarea 
                          name="skills"
                          defaultValue={profile?.skills.map(s => `${s.tech}:${s.level}`).join(', ')}
                          placeholder="React:Senior, TypeScript:Expert, Node:Mid..."
                          className="w-full h-32 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                          required
                        />
                      </div>

                      <Button type="submit" className="w-full py-4">
                        {t('saveProfile')}
                      </Button>
                    </form>
                  </Card>
                </motion.div>
              )}
              {activeTab === 'llm' && (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-4xl mx-auto space-y-8"
                >
                  <header>
                    <h1 className="text-3xl font-bold tracking-tight">{t('llmConfig')}</h1>
                    <p className="text-zinc-500">Customize AI behavior, prompts, and parameters.</p>
                  </header>

                  <Card className="p-8">
                    <form onSubmit={handleSaveLLMSettings} className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('preferredLLM')}</label>
                          <select 
                            name="provider"
                            defaultValue={llmSettings?.provider || profile?.preferredLLM || 'gemini'}
                            className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white"
                            required
                          >
                            <option value="gemini">{t('gemini')}</option>
                            <option value="openai">{t('openai')}</option>
                            <option value="claude">{t('claude')}</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('maxTokens')}</label>
                          <input 
                            name="maxTokens"
                            type="number"
                            defaultValue={llmSettings?.maxTokens || 2048}
                            className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-bold text-zinc-700">{t('temperature')}</label>
                          <input 
                            name="temperature"
                            type="number"
                            step="0.1"
                            min="0"
                            max="2"
                            defaultValue={llmSettings?.temperature || 0.7}
                            className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h3 className="text-lg font-bold border-b pb-2">{t('analysisPrompt')}</h3>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('systemInstruction')}</label>
                            <textarea 
                              name="analysisSystem"
                              defaultValue={llmSettings?.prompts.analysis.systemInstruction || "You are an expert freelance project analyst."}
                              className="w-full h-20 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('userPromptTemplate')}</label>
                            <textarea 
                              name="analysisUser"
                              defaultValue={llmSettings?.prompts.analysis.userPromptTemplate || "Analyze this freelance job description...\n\nJOB DESCRIPTION:\n{{description}}\n\nFREELANCER PROFILE:\nHourly Rate: ${{hourlyRate}}\nSkills: {{skills}}..."}
                              className="w-full h-40 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h3 className="text-lg font-bold border-b pb-2">{t('proposalPrompt')}</h3>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('systemInstruction')}</label>
                            <textarea 
                              name="proposalSystem"
                              defaultValue={llmSettings?.prompts.proposal.systemInstruction || "You are an expert freelance copywriter."}
                              className="w-full h-20 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('userPromptTemplate')}</label>
                            <textarea 
                              name="proposalUser"
                              defaultValue={llmSettings?.prompts.proposal.userPromptTemplate || "Generate a winning proposal for this job.\n\nJOB DESCRIPTION:\n{{description}}\n\nANALYSIS:\n{{analysis}}\n\nPLATFORM SPECIFIC CHARACTERISTICS:\n{{platformCharacteristics}}\n\nTEMPLATE STYLE: {{template}}..."}
                              className="w-full h-40 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <h3 className="text-lg font-bold border-b pb-2">{t('revisionPrompt')}</h3>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('systemInstruction')}</label>
                            <textarea 
                              name="revisionSystem"
                              defaultValue={llmSettings?.prompts.revision.systemInstruction || "You are an expert freelance copywriter."}
                              className="w-full h-20 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase">{t('userPromptTemplate')}</label>
                            <textarea 
                              name="revisionUser"
                              defaultValue={llmSettings?.prompts.revision.userPromptTemplate || "Revise the following freelance proposal...\n\nORIGINAL JOB DESCRIPTION:\n{{description}}\n\nORIGINAL PROPOSAL:\n{{proposal}}\n\nUSER OBSERVATIONS:\n{{observations}}..."}
                              className="w-full h-40 p-4 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      <Button type="submit" className="w-full py-4">
                        {t('saveSettings')}
                      </Button>
                    </form>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}

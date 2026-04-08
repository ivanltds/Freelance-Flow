/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Skill {
  tech: string;
  level: 'Junior' | 'Mid' | 'Senior' | 'Expert';
}

export type Currency = 'USD' | 'BRL' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR';

export type LLMProvider = 'gemini' | 'openai' | 'claude';

export interface PromptConfig {
  systemInstruction: string;
  userPromptTemplate: string;
}

export interface LLMSettings {
  provider: LLMProvider;
  maxTokens: number;
  temperature: number;
  prompts: {
    analysis: PromptConfig;
    proposal: PromptConfig;
    revision: PromptConfig;
  };
  updatedAt?: any;
}

export interface Profile {
  skills: Skill[];
  hourlyRate: number;
  currency: Currency;
  preferredLLM: LLMProvider;
  updatedAt?: any;
}

export interface ProjectAnalysis {
  scoping: {
    escopo_resumido: string;
    tecnologias_sugeridas: string[];
    prazo_estimado: string;
    complexidade: 'Low' | 'Medium' | 'High';
    riscos: string[];
  };
  viability: {
    match_score: number;
    gap_aprendizado: string;
    lucratividade: number;
    veredito: 'Go' | 'No-Go' | 'Risky';
  };
}

export interface Platform {
  id?: string;
  name: string;
  characteristics?: string;
  skills?: string[];
  createdAt: any;
  createdBy: string;
}

export interface StatusLog {
  status: 'Analyzed' | 'Proposed' | 'Revised' | 'Accepted' | 'Rejected' | 'Completed';
  timestamp: any;
  note?: string;
}

export interface ProposalVersion {
  version: number;
  text: string;
  timestamp: any;
  note?: string;
}

export interface Project {
  id?: string;
  title?: string;
  description: string;
  platform: string;
  status: 'Analyzed' | 'Proposed' | 'Revised' | 'Accepted' | 'Rejected' | 'Completed';
  analysis?: ProjectAnalysis;
  proposal?: string;
  initialProposal?: string;
  proposalHistory?: ProposalVersion[];
  observations?: string;
  statusHistory?: StatusLog[];
  finalValue?: number;
  createdAt: any;
  uid: string;
}

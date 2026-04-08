/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { Profile, ProjectAnalysis, LLMProvider, LLMSettings, PromptConfig } from "../types";

let geminiClient: GoogleGenAI | null = null;
let openaiClient: OpenAI | null = null;
let anthropicClient: Anthropic | null = null;

const DEFAULT_PROMPTS = {
  analysis: {
    systemInstruction: "You are an expert freelance project analyst.",
    userPromptTemplate: `Analyze this freelance job description and the freelancer's profile.
    
    JOB DESCRIPTION:
    {{description}}
    
    FREELANCER PROFILE:
    Hourly Rate: {{hourlyRate}}
    Skills: {{skills}}
    
    Perform a 2-layer analysis:
    Layer 1: Scoping & Risk (Extract intelligence from the description)
    Layer 2: Skill Match & Viability (Compare project with freelancer profile)
    
    Return the result as a JSON object matching this structure:
    {
      "scoping": {
        "escopo_resumido": "string",
        "tecnologias_sugeridas": ["string"],
        "prazo_estimado": "string",
        "complexidade": "Low" | "Medium" | "High",
        "riscos": ["string"]
      },
      "viability": {
        "match_score": number (0-100),
        "gap_aprendizado": "string",
        "lucratividade": number,
        "veredito": "Go" | "No-Go" | "Risky"
      }
    }`
  },
  proposal: {
    systemInstruction: "You are an expert freelance copywriter.",
    userPromptTemplate: `Generate a winning proposal for this job.
    
    JOB DESCRIPTION:
    {{description}}
    
    ANALYSIS:
    {{analysis}}
    
    PLATFORM SPECIFIC CHARACTERISTICS:
    {{platformCharacteristics}}
    
    TEMPLATE STYLE: {{template}}
    
    Instructions:
    - Use a professional, persuasive tone.
    - Highlight the match score and technical understanding.
    - Address the risks identified in the analysis subtly.
    - Incorporate the platform-specific characteristics to tailor the proposal.
    - Format in Markdown.`
  },
  revision: {
    systemInstruction: "You are an expert freelance copywriter.",
    userPromptTemplate: `Revise the following freelance proposal based on the provided observations and the original job description.
    
    ORIGINAL JOB DESCRIPTION:
    {{description}}
    
    ORIGINAL PROPOSAL:
    {{proposal}}
    
    USER OBSERVATIONS:
    {{observations}}
    
    Return the full revised proposal in Markdown.`
  }
};

function getGemini(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required. Please configure it in the Secrets panel.");
    }
    geminiClient = new GoogleGenAI({ apiKey });
  }
  return geminiClient;
}

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required to use OpenAI. Please configure it in the Secrets panel.");
    }
    openaiClient = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });
  }
  return openaiClient;
}

function getAnthropic(): Anthropic {
  if (!anthropicClient) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is required to use Claude. Please configure it in the Secrets panel.");
    }
    anthropicClient = new Anthropic({ apiKey });
  }
  return anthropicClient;
}

interface CallParams {
  prompt: string;
  systemInstruction?: string;
  maxTokens?: number;
  temperature?: number;
  jsonResponse?: boolean;
}

async function callGemini(params: CallParams, modelName: string): Promise<string> {
  const client = getGemini();
  const result = await client.models.generateContent({
    model: modelName,
    contents: params.prompt,
    config: {
      systemInstruction: params.systemInstruction,
      maxOutputTokens: params.maxTokens,
      temperature: params.temperature,
      responseMimeType: params.jsonResponse ? "application/json" : undefined
    }
  });
  return result.text;
}

async function callOpenAI(params: CallParams, modelName: string): Promise<string> {
  const client = getOpenAI();
  const response = await client.chat.completions.create({
    model: modelName,
    messages: [
      ...(params.systemInstruction ? [{ role: "system" as const, content: params.systemInstruction }] : []),
      { role: "user" as const, content: params.prompt }
    ],
    max_tokens: params.maxTokens,
    temperature: params.temperature,
    response_format: params.jsonResponse ? { type: "json_object" } : undefined,
  });
  return response.choices[0].message.content || "";
}

async function callClaude(params: CallParams, modelName: string): Promise<string> {
  const client = getAnthropic();
  const response = await client.messages.create({
    model: modelName,
    max_tokens: params.maxTokens || 4096,
    temperature: params.temperature,
    system: params.systemInstruction,
    messages: [{ role: "user", content: params.prompt + (params.jsonResponse ? "\n\nReturn ONLY a valid JSON object." : "") }],
  });
  const content = response.content[0];
  if (content.type === 'text') {
    return content.text;
  }
  return "";
}

async function callAI(params: CallParams, provider: LLMProvider): Promise<string> {
  switch (provider) {
    case 'openai':
      return callOpenAI(params, "gpt-4o");
    case 'claude':
      return callClaude(params, "claude-3-5-sonnet-20240620");
    case 'gemini':
    default:
      return callGemini(params, "gemini-1.5-flash");
  }
}

function replacePlaceholders(template: string, data: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(data)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
  }
  return result;
}

export async function analyzeProject(description: string, profile: Profile, settings?: LLMSettings): Promise<ProjectAnalysis> {
  const provider = settings?.provider || profile.preferredLLM || 'gemini';
  const config = settings?.prompts.analysis || DEFAULT_PROMPTS.analysis;
  
  const prompt = replacePlaceholders(config.userPromptTemplate, {
    description,
    hourlyRate: profile.hourlyRate.toString(),
    skills: profile.skills.map(s => `${s.tech} (${s.level})`).join(', ')
  });

  const text = await callAI({
    prompt,
    systemInstruction: config.systemInstruction,
    maxTokens: settings?.maxTokens,
    temperature: settings?.temperature,
    jsonResponse: true
  }, provider);
  
  return JSON.parse(text);
}

export async function generateProposal(
  description: string, 
  analysis: ProjectAnalysis, 
  platformCharacteristics: string = "",
  template: string = "Consultivo",
  profile?: Profile,
  settings?: LLMSettings
): Promise<string> {
  const provider = settings?.provider || profile?.preferredLLM || 'gemini';
  const config = settings?.prompts.proposal || DEFAULT_PROMPTS.proposal;

  const prompt = replacePlaceholders(config.userPromptTemplate, {
    description,
    analysis: JSON.stringify(analysis),
    platformCharacteristics,
    template
  });

  return callAI({
    prompt,
    systemInstruction: config.systemInstruction,
    maxTokens: settings?.maxTokens,
    temperature: settings?.temperature
  }, provider);
}

export async function reviseProposal(
  originalProposal: string,
  observations: string,
  jobDescription: string,
  profile?: Profile,
  settings?: LLMSettings
): Promise<string> {
  const provider = settings?.provider || profile?.preferredLLM || 'gemini';
  const config = settings?.prompts.revision || DEFAULT_PROMPTS.revision;

  const prompt = replacePlaceholders(config.userPromptTemplate, {
    description: jobDescription,
    proposal: originalProposal,
    observations
  });

  return callAI({
    prompt,
    systemInstruction: config.systemInstruction,
    maxTokens: settings?.maxTokens,
    temperature: settings?.temperature
  }, provider);
}

export async function analyzeProposalChanges(
  initialProposal: string,
  currentProposal: string,
  profile?: Profile,
  settings?: LLMSettings
): Promise<string> {
  const provider = settings?.provider || profile?.preferredLLM || 'gemini';
  
  const prompt = `
    Compare the initial freelance proposal with the current revised version. 
    Identify and list the key changes, specifically focusing on:
    - Additions to the scope or value proposition.
    - Removals or reductions in scope.
    - Major alterations in approach or tone.
    
    INITIAL PROPOSAL:
    ${initialProposal}
    
    CURRENT PROPOSAL:
    ${currentProposal}
    
    Return the analysis in a clear Markdown format with bullet points.
  `;

  return callAI({
    prompt,
    maxTokens: settings?.maxTokens,
    temperature: settings?.temperature
  }, provider);
}

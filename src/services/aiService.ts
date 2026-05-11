import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface BusinessAnalysis {
  businessName: string;
  industry: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  brandingScore: number;
  uxScore: number;
  conversionScore: number;
  overallScore: number;
  redesignSuggestions: string[];
  competitors?: {
    name: string;
    advantage: string;
  }[];
  competitiveEdge?: string;
}

export interface OutreachMessage {
  channel: string;
  subject?: string;
  content: string;
  tone: string;
}

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    businessName: { type: Type.STRING },
    industry: { type: Type.STRING },
    summary: { type: Type.STRING },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
    opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
    brandingScore: { type: Type.NUMBER },
    uxScore: { type: Type.NUMBER },
    conversionScore: { type: Type.NUMBER },
    overallScore: { type: Type.NUMBER },
    redesignSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    competitors: { 
      type: Type.ARRAY, 
      items: { 
        type: Type.OBJECT, 
        properties: { 
          name: { type: Type.STRING }, 
          advantage: { type: Type.STRING } 
        } 
      } 
    },
    competitiveEdge: { type: Type.STRING },
  },
  required: ["businessName", "industry", "summary", "weaknesses", "overallScore"],
};

export async function analyzeBusiness(websiteContent: string, businessNameHint: string = ""): Promise<BusinessAnalysis> {
  const prompt = `
    Analyze the following business website content. 
    Act as a premium UI/UX consultant and digital growth strategist.
    
    Website Content Snippet:
    ${websiteContent}
    
    Business Name Hint: ${businessNameHint}
    
    Provide a deep analysis of their digital presence. 
    Focus on:
    1. UI/UX Quality (typography, spacing, visual hierarchy, mobile feel)
    2. Branding Strength (premium feel, consistency)
    3. Conversion Flow (CTA structure, trust signals)
    4. Missed Opportunities.
    5. Market Positioning: Identify 3 likely types of competitors in their niche and how they might be outperforming this lead digitally.
    
    Be objective but critical where necessary. We want to identify weaknesses we can fix as an agency.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: ANALYSIS_SCHEMA as any,
    },
  });

  return JSON.parse(response.text);
}

export async function generateOutreach(
  analysis: BusinessAnalysis, 
  channel: 'email' | 'whatsapp' | 'linkedin' | 'instagram',
  tone: string = "premium"
): Promise<OutreachMessage> {
  const prompt = `
    Generate a highly personalized ${channel} outreach message for ${analysis.businessName}.
    
    Context from analysis:
    - Industry: ${analysis.industry}
    - Strengths: ${analysis.strengths.join(", ")}
    - Weaknesses: ${analysis.weaknesses.join(", ")}
    - Opportunities: ${analysis.opportunities.join(", ")}
    
    Tone: ${tone} (e.g., luxury, professional, consultative, startup)
    
    Rules:
    - Sound human, strategic, and consultative.
    - Mention real observations from their website (the weaknesses).
    - Avoid generic "I can help you" lines.
    - Use emotional branding psychology.
    - Soft CTA (e.g., "Would love to share a few ideas I had for your mobile experience").
    
    Channel specific rules:
    - WhatsApp: Short, conversational, non-spammy.
    - Email: Professional subject line, strong hook, specific.
    - LinkedIn: Networking tone, strategic growth angle.
    - Instagram: Visual-focused, casual but premium.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          channel: { type: Type.STRING },
          subject: { type: Type.STRING },
          content: { type: Type.STRING },
          tone: { type: Type.STRING },
        },
        required: ["content"],
      } as any,
    },
  });

  return JSON.parse(response.text);
}

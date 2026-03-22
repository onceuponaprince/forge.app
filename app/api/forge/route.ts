import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { stage, promptContext, provider = 'gemini' } = body;

    if (!stage || !promptContext) {
      return NextResponse.json({ error: 'Missing stage or context' }, { status: 400 });
    }

    const systemPrompts: Record<string, string> = {
      '01_spec': 'You are Yurika Forge Stage 01. Generate a comprehensive Product Spec based on the provided YAML context. Output ONLY valid Markdown with YAML frontmatter.',
      '02_creative': 'You are Yurika Forge Stage 02. Read the Context and Product Spec, then generate the Creative Direction document. Output ONLY valid Markdown with YAML frontmatter.',
      '03_copy': 'You are Yurika Forge Stage 03. Read the Context, Spec, and Creative Direction. Write high-converting Landing Copy. Output ONLY valid Markdown with YAML frontmatter.',
      '04_claude': 'You are Yurika Forge Stage 04. Read all previous documents and generate a highly technical CLAUDE.md engineering reference. Output ONLY valid Markdown with YAML frontmatter.'
    };

    const systemPrompt = systemPrompts[stage] || 'You are a helpful AI assistant.';
    let generatedText = '';

    if (provider === 'anthropic') {
      const msg = await anthropic.messages.create({
        model: 'claude-3-7-sonnet-20260126', 
        max_tokens: 4000,
        system: systemPrompt,
        messages: [{ role: 'user', content: `Context and previous outputs:\n\n${promptContext}` }],
      });
      generatedText = (msg.content[0] as any).text;
    } else if (provider === 'gemini') {
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-1.5-pro',
        systemInstruction: systemPrompt 
      });
      const result = await model.generateContent(`Context and previous outputs:\n\n${promptContext}`);
      generatedText = result.response.text();
    } else {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 });
    }

    return NextResponse.json({ text: generatedText });
  } catch (error: any) {
    console.error('Forge API Error:', error);
    return NextResponse.json({ error: error.message || 'Generation failed' }, { status: 500 });
  }
}
'use client';

import React, { useState } from 'react';
import { Play, FileText, Palette, PenTool, Code, CheckCircle, Loader2, Cpu } from 'lucide-react';

type ForgeState = { spec: string; creative: string; copy: string; claude: string; };
type Stage = 'idle' | '01_spec' | '02_creative' | '03_copy' | '04_claude' | 'complete';
type Provider = 'gemini' | 'anthropic';

export default function YurikaForgeUI() {
  const [activeTab, setActiveTab] = useState<'form' | 'outputs'>('form');
  const [pipelineStage, setPipelineStage] = useState<Stage>('idle');
  const [outputs, setOutputs] = useState<ForgeState>({ spec: '', creative: '', copy: '', claude: '' });
  const [activeOutputTab, setActiveOutputTab] = useState<keyof ForgeState>('spec');
  const [provider, setProvider] = useState<Provider>('gemini');

  const [formData, setFormData] = useState({
    product_name: 'AI(r)Drop', tagline: 'Airdrops reward the wrong people.', domain: 'airdrop.works', product_type: 'hybrid',
    problem: 'Existing platforms reward bots.', audience_primary: 'Web3 contributors', audience_secondary: 'DAOs', user_sophistication: 'intermediate',
    core_features: 'AI Judge\nRPG Skill Tree\nQuest Board', monetization: 'freemium', platform: 'web',
    parent_brand: 'Yurika', aesthetic_direction: 'Arcade cabinet', mood_keywords: 'neon, RPG', reference_products: 'Hades, Balatro',
    auth_strategy: 'web3', blockchain_networks: 'avalanche, base', has_existing_codebase: false, existing_code_notes: '',
    competitive_intel: 'Kaito is dead. Galxe is hated.', launch_priority: 'balanced', must_haves: 'AI Demo', must_not_haves: 'No tokens v1', timeline: '4 weeks'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const generateYamlContext = () => {
    return `
product_name: "${formData.product_name}"
tagline: "${formData.tagline}"
product_type: "${formData.product_type}"
problem: "${formData.problem}"
core_features:
${formData.core_features.split('\n').map(f => `  - "${f.trim()}"`).join('\n')}
aesthetic_direction: "${formData.aesthetic_direction}"
competitive_intel: |
  ${formData.competitive_intel.replace(/\n/g, '\n  ')}
    `.trim();
  };

  const callForgeApi = async (stage: string, promptContext: string) => {
    try {
      const response = await fetch('/api/forge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, promptContext, provider }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      return data.text;
    } catch (error) {
      console.error(error);
      return `Error: ${error}`;
    }
  };

  const runPipeline = async () => {
    const contextYaml = generateYamlContext();
    setActiveTab('outputs');
    
    setPipelineStage('01_spec'); setActiveOutputTab('spec');
    const specRes = await callForgeApi('01_spec', contextYaml);
    setOutputs(prev => ({ ...prev, spec: specRes }));

    setPipelineStage('02_creative'); setActiveOutputTab('creative');
    const creativeRes = await callForgeApi('02_creative', contextYaml + '\n\n' + specRes); 
    setOutputs(prev => ({ ...prev, creative: creativeRes }));

    setPipelineStage('03_copy'); setActiveOutputTab('copy');
    const copyRes = await callForgeApi('03_copy', contextYaml + '\n\n' + specRes + '\n\n' + creativeRes);
    setOutputs(prev => ({ ...prev, copy: copyRes }));

    setPipelineStage('04_claude'); setActiveOutputTab('claude');
    const claudeRes = await callForgeApi('04_claude', contextYaml + '\n\n' + specRes + '\n\n' + creativeRes + '\n\n' + copyRes);
    setOutputs(prev => ({ ...prev, claude: claudeRes }));

    setPipelineStage('complete');
  };

  return (
    <div className="p-8 font-sans flex flex-col h-screen">
      <div className="flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <span className="bg-blue-600 p-2 rounded-lg"><Code size={24} /></span> Yurika Forge
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-gray-900 p-1 rounded-lg border border-gray-800">
            <button onClick={() => setProvider('gemini')} className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 ${provider === 'gemini' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>
              <Cpu size={16} /> Gemini
            </button>
            <button onClick={() => setProvider('anthropic')} className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 ${provider === 'anthropic' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}>
              <Cpu size={16} /> Claude
            </button>
          </div>
          <button 
            onClick={runPipeline}
            disabled={pipelineStage !== 'idle' && pipelineStage !== 'complete'}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-6 py-3 rounded-md font-semibold flex items-center gap-2"
          >
            {pipelineStage !== 'idle' && pipelineStage !== 'complete' ? <Loader2 className="animate-spin" size={20} /> : <Play size={20} />}
            Run Pipeline
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8 flex-1 overflow-hidden">
        <div className="col-span-3 bg-gray-900 border border-gray-800 rounded-xl p-6 h-fit">
          <h2 className="text-sm font-bold tracking-widest text-gray-500 uppercase mb-6">Pipeline Status</h2>
          <div className="space-y-6">
            <StatusItem icon={<FileText />} label="01 Product Spec" active={pipelineStage === '01_spec'} done={['02_creative', '03_copy', '04_claude', 'complete'].includes(pipelineStage)} />
            <StatusItem icon={<Palette />} label="02 Creative Direction" active={pipelineStage === '02_creative'} done={['03_copy', '04_claude', 'complete'].includes(pipelineStage)} />
            <StatusItem icon={<PenTool />} label="03 Landing Copy" active={pipelineStage === '03_copy'} done={['04_claude', 'complete'].includes(pipelineStage)} />
            <StatusItem icon={<Code />} label="04 CLAUDE.md" active={pipelineStage === '04_claude'} done={pipelineStage === 'complete'} />
          </div>
        </div>

        <div className="col-span-9 bg-gray-900 border border-gray-800 rounded-xl flex flex-col overflow-hidden">
          <div className="flex border-b border-gray-800">
            <button onClick={() => setActiveTab('form')} className={`flex-1 py-4 text-sm font-semibold ${activeTab === 'form' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-500'}`}>Context Builder</button>
            <button onClick={() => setActiveTab('outputs')} className={`flex-1 py-4 text-sm font-semibold ${activeTab === 'outputs' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-500'}`}>Document Outputs</button>
          </div>

          <div className="p-8 overflow-y-auto h-full">
            {activeTab === 'form' ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Product Name" name="product_name" value={formData.product_name} onChange={handleInputChange} />
                  <Input label="Tagline" name="tagline" value={formData.tagline} onChange={handleInputChange} />
                </div>
                <Textarea label="Core Features" name="core_features" value={formData.core_features} onChange={handleInputChange} />
                <Textarea label="Competitive Intel" name="competitive_intel" value={formData.competitive_intel} onChange={handleInputChange} />
              </div>
            ) : (
              <div className="h-full flex flex-col">
                <div className="flex gap-2 mb-4">
                  {(Object.keys(outputs) as Array<keyof ForgeState>).map(tab => (
                    <button key={tab} onClick={() => setActiveOutputTab(tab)} className={`px-4 py-2 rounded-md text-sm font-medium ${activeOutputTab === tab ? 'bg-blue-600/20 text-blue-400' : 'bg-gray-800 text-gray-400'}`}>
                      {tab.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div className="flex-1 bg-gray-950 rounded-lg border border-gray-800 p-6 font-mono text-sm text-gray-300 overflow-y-auto whitespace-pre-wrap">
                  {outputs[activeOutputTab] || "// Run the pipeline to generate output..."}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusItem({ icon, label, active, done }: any) {
  return (
    <div className={`flex items-center gap-4 ${active ? 'text-blue-400' : done ? 'text-emerald-500' : 'text-gray-600'}`}>
      <div className={`p-2 rounded-full ${active ? 'bg-blue-400/10' : done ? 'bg-emerald-500/10' : 'bg-gray-800'}`}>
        {done ? <CheckCircle size={20} /> : icon}
      </div>
      <span className={`font-medium ${active ? 'animate-pulse' : ''}`}>{label}</span>
    </div>
  );
}

function Input({ label, name, value, onChange }: any) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm text-gray-400">{label}</label>
      <input name={name} value={value} onChange={onChange} className="bg-gray-950 border border-gray-800 rounded-md p-2 text-white" />
    </div>
  );
}

function Textarea({ label, name, value, onChange }: any) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm text-gray-400">{label}</label>
      <textarea name={name} value={value} onChange={onChange} rows={4} className="bg-gray-950 border border-gray-800 rounded-md p-2 text-white resize-y" />
    </div>
  );
}
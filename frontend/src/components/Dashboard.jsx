import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import NullHypothesisTab from './tabs/NullHypothesisTab';
import FalsePositiveTab from './tabs/FalsePositiveTab';
import PowerAnalysisTab from './tabs/PowerAnalysisTab';
import BayesianTab from './tabs/BayesianTab';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('null');

  return (
    <div className="min-h-screen bg-[#09090b]">
      <div className="noise-overlay"></div>
      
      {/* Header */}
      <header className="border-b border-zinc-800 bg-[#09090b] sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-8 py-6">
          <h1 className="text-4xl sm:text-5xl font-mono tracking-tighter text-zinc-100">
            The p-value Trap
          </h1>
          <p className="mt-2 text-base text-zinc-400 font-sans">
            Interactive simulations revealing what p-values actually mean — and the traps of misinterpretation
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-transparent border-b border-zinc-800 rounded-none w-full justify-start h-auto p-0 mb-8">
            <TabsTrigger 
              value="null" 
              data-testid="tab-null-hypothesis"
              className="font-mono text-sm tracking-tight px-6 py-3 rounded-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 data-[state=active]:text-white text-zinc-500 hover:text-zinc-300 transition-colors duration-150"
            >
              P-values Under True Null
            </TabsTrigger>
            <TabsTrigger 
              value="fpr" 
              data-testid="tab-false-positive"
              className="font-mono text-sm tracking-tight px-6 py-3 rounded-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 data-[state=active]:text-white text-zinc-500 hover:text-zinc-300 transition-colors duration-150"
            >
              False Positive Rate vs N
            </TabsTrigger>
            <TabsTrigger 
              value="power" 
              data-testid="tab-power-analysis"
              className="font-mono text-sm tracking-tight px-6 py-3 rounded-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 data-[state=active]:text-white text-zinc-500 hover:text-zinc-300 transition-colors duration-150"
            >
              Significance vs Sample Size
            </TabsTrigger>
            <TabsTrigger 
              value="bayesian" 
              data-testid="tab-bayesian"
              className="font-mono text-sm tracking-tight px-6 py-3 rounded-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 data-[state=active]:text-white text-zinc-500 hover:text-zinc-300 transition-colors duration-150"
            >
              P-value vs Bayesian
            </TabsTrigger>
          </TabsList>

          <TabsContent value="null" className="mt-0">
            <NullHypothesisTab />
          </TabsContent>

          <TabsContent value="fpr" className="mt-0">
            <FalsePositiveTab />
          </TabsContent>

          <TabsContent value="power" className="mt-0">
            <PowerAnalysisTab />
          </TabsContent>

          <TabsContent value="bayesian" className="mt-0">
            <BayesianTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
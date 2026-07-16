import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Slider } from '@/components/ui/slider';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const FalsePositiveTab = () => {
  const [numSimulations, setNumSimulations] = useState(1000);
  const [alpha, setAlpha] = useState(0.05);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  useEffect(() => {
    runSimulation();
  }, [numSimulations, alpha]);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/simulate/false-positive-rate`, {
        num_simulations: numSimulations,
        alpha: alpha
      });
      
      const chartData = response.data.sample_sizes.map((size, idx) => ({
        sample_size: size,
        fpr: response.data.false_positive_rates[idx]
      }));
      
      setData(chartData);
    } catch (error) {
      console.error('Error running simulation:', error);
    }
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-px bg-zinc-800">
      {/* Controls */}
      <div className="col-span-full md:col-span-3 bg-[#09090b] p-6 space-y-8">
        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-4">
            Simulations per Sample Size
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-num-simulations-fpr"
              value={[numSimulations]}
              onValueChange={(v) => setNumSimulations(v[0])}
              min={100}
              max={10000}
              step={100}
              className="flex-1"
            />
            <span className="text-2xl font-mono text-white tabular-nums min-w-[80px]">{numSimulations}</span>
          </div>
        </div>

        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-4">
            Alpha Threshold
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-alpha-fpr"
              value={[alpha * 100]}
              onValueChange={(v) => setAlpha(v[0] / 100)}
              min={1}
              max={20}
              step={0.5}
              className="flex-1"
            />
            <span className="text-2xl font-mono text-white tabular-nums min-w-[80px]">{alpha.toFixed(2)}</span>
          </div>
        </div>

        <div className="pt-8 border-t border-zinc-800">
          <div className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 mb-2">
            Expected FPR
          </div>
          <div className="text-4xl font-mono tracking-tight text-white tabular-nums">
            {(alpha * 100).toFixed(1)}%
          </div>
          <div className="text-sm text-zinc-400 mt-2">
            Alpha threshold
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="col-span-full md:col-span-9 bg-[#09090b] p-6">
        <Collapsible open={isExplanationOpen} onOpenChange={setIsExplanationOpen}>
          <CollapsibleTrigger className="flex items-center gap-2 mb-6 text-zinc-400 hover:text-zinc-200 transition-colors duration-150">
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExplanationOpen ? 'rotate-180' : ''}`} />
            <span className="text-sm font-mono">What am I looking at?</span>
          </CollapsibleTrigger>
          <CollapsibleContent className="mb-6">
            <div className="bg-[#18181b] border border-zinc-800 p-6 space-y-3">
              <p className="text-base text-zinc-400 leading-relaxed">
                This chart sweeps across different sample sizes (10 to 2,000) while running the same true-null simulation from Tab 1.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                <strong className="text-indigo-400">Critical insight:</strong> The false positive rate stays roughly constant at the alpha level, regardless of sample size. More data does NOT reduce your false positive rate.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                This is a common misconception: people assume larger samples protect against false positives. In reality, with no true effect, 5% of experiments will still be "significant" at alpha=0.05, whether you have 10 or 2,000 observations per group.
              </p>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {loading ? (
          <div className="flex items-center justify-center min-h-[500px]">
            <div className="text-zinc-500 font-mono">Running simulation...</div>
          </div>
        ) : data ? (
          <div className="min-h-[500px]">
            <ResponsiveContainer width="100%" height={500}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="0" stroke="#27272a" />
                <XAxis 
                  dataKey="sample_size" 
                  stroke="#71717a" 
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Sample Size per Group', position: 'insideBottom', offset: -5, fill: '#a1a1aa' }}
                />
                <YAxis 
                  stroke="#71717a" 
                  domain={[0, Math.max(20, alpha * 100 * 2)]}
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'False Positive Rate (%)', angle: -90, position: 'insideLeft', fill: '#a1a1aa' }}
                />
                <Tooltip 
                  contentStyle={{
                    background: 'rgba(9, 9, 11, 0.95)',
                    border: '1px solid #3f3f46',
                    borderRadius: '2px',
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontSize: '12px'
                  }}
                  labelStyle={{ color: '#a1a1aa' }}
                  itemStyle={{ color: '#6366f1' }}
                />
                <ReferenceLine 
                  y={alpha * 100} 
                  stroke="#a855f7" 
                  strokeDasharray="3 3" 
                  label={{ value: `Alpha = ${(alpha * 100).toFixed(1)}%`, fill: '#a855f7', fontSize: 12 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="fpr" 
                  stroke="#6366f1" 
                  strokeWidth={2} 
                  dot={{ fill: '#6366f1', r: 4 }} 
                  animationDuration={500}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default FalsePositiveTab;
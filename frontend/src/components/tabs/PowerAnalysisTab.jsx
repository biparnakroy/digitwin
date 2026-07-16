import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Slider } from '@/components/ui/slider';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PowerAnalysisTab = () => {
  const [effectSize, setEffectSize] = useState(2.0);
  const [alpha, setAlpha] = useState(0.05);
  const [numSimulations, setNumSimulations] = useState(1000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  useEffect(() => {
    runSimulation();
  }, [effectSize, alpha, numSimulations]);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/simulate/power-analysis`, {
        effect_size: effectSize,
        alpha: alpha,
        num_simulations: numSimulations
      });
      
      const chartData = response.data.sample_sizes.map((size, idx) => ({
        sample_size: size,
        power: response.data.power_rates[idx]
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
            True Effect Size
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-effect-size"
              value={[effectSize]}
              onValueChange={(v) => setEffectSize(v[0])}
              min={0}
              max={10}
              step={0.5}
              className="flex-1"
            />
            <span className="text-2xl font-mono text-white tabular-nums min-w-[80px]">{effectSize.toFixed(1)}</span>
          </div>
          <div className="text-xs text-zinc-500 mt-2">
            Mean shift: 50 → {(50 + effectSize).toFixed(1)}
          </div>
        </div>

        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-4">
            Alpha Threshold
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-alpha-power"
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

        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-4">
            Simulations
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-num-simulations-power"
              value={[numSimulations]}
              onValueChange={(v) => setNumSimulations(v[0])}
              min={100}
              max={5000}
              step={100}
              className="flex-1"
            />
            <span className="text-2xl font-mono text-white tabular-nums min-w-[80px]">{numSimulations}</span>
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
                This simulation introduces a small <strong className="text-zinc-200">true effect</strong> (treatment group mean shifted by the effect size) and sweeps sample size from 10 to 20,000 on a log scale.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                <strong className="text-indigo-400">The trap revealed:</strong> Even a tiny, potentially meaningless effect (e.g., 2 units on a scale from 40-60) will eventually become "statistically significant" almost 100% of the time once you collect enough data.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                Statistical significance ≠ practical importance. With large enough sample sizes, you can detect effects so small they have no real-world relevance. This is why effect size and context matter more than p-values alone.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                Try setting effect size to 0.5 or 1.0 and watch how the curve still climbs to near-certainty with enough observations.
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
                  scale="log"
                  domain={['dataMin', 'dataMax']}
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Sample Size per Group (log scale)', position: 'insideBottom', offset: -5, fill: '#a1a1aa' }}
                />
                <YAxis 
                  stroke="#71717a" 
                  domain={[0, 100]}
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Significant Results (%)', angle: -90, position: 'insideLeft', fill: '#a1a1aa' }}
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
                  itemStyle={{ color: '#a855f7' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="power" 
                  stroke="#a855f7" 
                  strokeWidth={2} 
                  dot={{ fill: '#a855f7', r: 4 }} 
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

export default PowerAnalysisTab;
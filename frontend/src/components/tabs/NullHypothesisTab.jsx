import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Slider } from '@/components/ui/slider';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const NullHypothesisTab = () => {
  const [numSimulations, setNumSimulations] = useState(1000);
  const [sampleSize, setSampleSize] = useState(30);
  const [alpha, setAlpha] = useState(0.05);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  useEffect(() => {
    runSimulation();
  }, [numSimulations, sampleSize, alpha]);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/simulate/null-hypothesis`, {
        num_simulations: numSimulations,
        sample_size: sampleSize,
        alpha: alpha
      });
      
      // Create histogram bins
      const bins = 20;
      const binSize = 1 / bins;
      const histogram = Array(bins).fill(0).map((_, i) => ({
        bin: (i * binSize).toFixed(2),
        count: 0
      }));
      
      response.data.p_values.forEach(p => {
        const binIndex = Math.min(Math.floor(p / binSize), bins - 1);
        histogram[binIndex].count++;
      });
      
      setData({
        histogram,
        ...response.data
      });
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
            Simulations
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-num-simulations"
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
            Sample Size per Group
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-sample-size"
              value={[sampleSize]}
              onValueChange={(v) => setSampleSize(v[0])}
              min={10}
              max={1000}
              step={10}
              className="flex-1"
            />
            <span className="text-2xl font-mono text-white tabular-nums min-w-[80px]">{sampleSize}</span>
          </div>
        </div>

        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-4">
            Alpha Threshold
          </label>
          <div className="flex items-center gap-4">
            <Slider
              data-testid="slider-alpha"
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

        {data && (
          <div className="pt-8 border-t border-zinc-800">
            <div className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 mb-2">
              Significant Results
            </div>
            <div className="text-4xl font-mono tracking-tight text-white tabular-nums" data-testid="significant-percentage">
              {data.significant_percentage}%
            </div>
            <div className="text-sm text-zinc-400 mt-2">
              {data.significant_count} out of {numSimulations} tests
            </div>
          </div>
        )}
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
                This simulation runs thousands of fake A/B experiments where both groups are drawn from the <strong className="text-zinc-200">IDENTICAL</strong> normal distribution (mean=50, sd=10). There is truly zero real effect.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                The histogram shows the distribution of p-values from these tests. Under the null hypothesis, p-values should be uniformly distributed between 0 and 1.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                <strong className="text-indigo-400">Key insight:</strong> Even when there's no real difference, approximately {(alpha * 100).toFixed(0)}% of experiments will produce "statistically significant" results (p &lt; {alpha}). This is the false positive rate, and it equals your alpha threshold by design.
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
              <BarChart data={data.histogram}>
                <CartesianGrid strokeDasharray="0" stroke="#27272a" />
                <XAxis 
                  dataKey="bin" 
                  stroke="#71717a" 
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'P-value', position: 'insideBottom', offset: -5, fill: '#a1a1aa' }}
                />
                <YAxis 
                  stroke="#71717a" 
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Frequency', angle: -90, position: 'insideLeft', fill: '#a1a1aa' }}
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
                <Bar dataKey="count" fill="#6366f1" animationDuration={500} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default NullHypothesisTab;
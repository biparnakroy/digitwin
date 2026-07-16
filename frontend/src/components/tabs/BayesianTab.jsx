import React, { useState } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BayesianTab = () => {
  const [controlVisitors, setControlVisitors] = useState(1000);
  const [controlConversions, setControlConversions] = useState(100);
  const [treatmentVisitors, setTreatmentVisitors] = useState(1000);
  const [treatmentConversions, setTreatmentConversions] = useState(120);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  const runCalculation = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/simulate/bayesian-comparison`, {
        control_visitors: controlVisitors,
        control_conversions: controlConversions,
        treatment_visitors: treatmentVisitors,
        treatment_conversions: treatmentConversions
      });
      
      // Generate Beta distribution curves for visualization
      const points = 100;
      const chartData = [];
      
      for (let i = 0; i <= points; i++) {
        const x = i / points;
        chartData.push({
          x: x.toFixed(3),
          control: betaPDF(x, response.data.control_posterior_alpha, response.data.control_posterior_beta),
          treatment: betaPDF(x, response.data.treatment_posterior_alpha, response.data.treatment_posterior_beta)
        });
      }
      
      setResult({
        ...response.data,
        chartData
      });
    } catch (error) {
      console.error('Error running calculation:', error);
    }
    setLoading(false);
  };

  // Beta distribution PDF approximation for visualization
  const betaPDF = (x, alpha, beta) => {
    if (x <= 0 || x >= 1) return 0;
    const logBeta = gammaLn(alpha) + gammaLn(beta) - gammaLn(alpha + beta);
    return Math.exp((alpha - 1) * Math.log(x) + (beta - 1) * Math.log(1 - x) - logBeta);
  };

  // Log gamma function approximation
  const gammaLn = (x) => {
    const cof = [
      76.18009172947146, -86.50532032941677, 24.01409824083091,
      -1.231739572450155, 0.001208650973866179, -0.000005395239384953
    ];
    let y = x;
    let tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) {
      ser += cof[j] / ++y;
    }
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-px bg-zinc-800">
      {/* Controls */}
      <div className="col-span-full md:col-span-3 bg-[#09090b] p-6 space-y-8">
        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-3">
            Control Group
          </label>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Visitors</label>
              <Input
                data-testid="input-control-visitors"
                type="number"
                value={controlVisitors}
                onChange={(e) => setControlVisitors(parseInt(e.target.value) || 0)}
                className="bg-[#18181b] border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Conversions</label>
              <Input
                data-testid="input-control-conversions"
                type="number"
                value={controlConversions}
                onChange={(e) => setControlConversions(parseInt(e.target.value) || 0)}
                className="bg-[#18181b] border-zinc-800 text-white font-mono"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 block mb-3">
            Treatment Group
          </label>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Visitors</label>
              <Input
                data-testid="input-treatment-visitors"
                type="number"
                value={treatmentVisitors}
                onChange={(e) => setTreatmentVisitors(parseInt(e.target.value) || 0)}
                className="bg-[#18181b] border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-500 block mb-1">Conversions</label>
              <Input
                data-testid="input-treatment-conversions"
                type="number"
                value={treatmentConversions}
                onChange={(e) => setTreatmentConversions(parseInt(e.target.value) || 0)}
                className="bg-[#18181b] border-zinc-800 text-white font-mono"
              />
            </div>
          </div>
        </div>

        <Button
          data-testid="btn-calculate"
          onClick={runCalculation}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-mono rounded-none transition-colors duration-150"
        >
          Calculate
        </Button>

        {result && (
          <div className="pt-8 border-t border-zinc-800 space-y-6">
            <div>
              <div className="text-xs font-mono tracking-[0.2em] uppercase text-indigo-400 mb-2">
                P-value
              </div>
              <div className="text-3xl font-mono tracking-tight text-white tabular-nums" data-testid="p-value-result">
                {result.p_value.toFixed(4)}
              </div>
            </div>

            <div>
              <div className="text-xs font-mono tracking-[0.2em] uppercase text-purple-400 mb-2">
                Bayesian P(Treatment &gt; Control)
              </div>
              <div className="text-3xl font-mono tracking-tight text-white tabular-nums" data-testid="bayesian-probability-result">
                {(result.bayesian_probability * 100).toFixed(1)}%
              </div>
            </div>

            <div className="text-xs text-zinc-500 space-y-1">
              <div>Control: {(result.control_rate * 100).toFixed(2)}%</div>
              <div>Treatment: {(result.treatment_rate * 100).toFixed(2)}%</div>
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
                This calculator compares two fundamentally different approaches to the same A/B test:
              </p>
              <ul className="list-disc list-inside space-y-2 text-base text-zinc-400 leading-relaxed ml-4">
                <li>
                  <strong className="text-indigo-400">P-value (Frequentist):</strong> "How surprising is this data if there's truly no difference?" A small p-value means the observed difference would be rare under the null hypothesis.
                </li>
                <li>
                  <strong className="text-purple-400">Bayesian Posterior:</strong> "Given this data, what's the probability that treatment is actually better than control?" This directly answers the question most people think the p-value answers.
                </li>
              </ul>
              <p className="text-base text-zinc-400 leading-relaxed">
                The chart shows the posterior Beta distributions for both groups. The more separated they are, the more confident we can be that the rates differ.
              </p>
              <p className="text-base text-zinc-400 leading-relaxed">
                <strong className="text-zinc-200">Key insight:</strong> These metrics can disagree! A p-value &lt; 0.05 doesn't guarantee high Bayesian probability, and vice versa. They answer different questions.
              </p>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {loading ? (
          <div className="flex items-center justify-center min-h-[500px]">
            <div className="text-zinc-500 font-mono">Calculating...</div>
          </div>
        ) : result ? (
          <div className="min-h-[500px]">
            <ResponsiveContainer width="100%" height={500}>
              <AreaChart data={result.chartData}>
                <defs>
                  <linearGradient id="colorControl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTreatment" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="0" stroke="#27272a" />
                <XAxis 
                  dataKey="x" 
                  stroke="#71717a" 
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Conversion Rate', position: 'insideBottom', offset: -5, fill: '#a1a1aa' }}
                />
                <YAxis 
                  stroke="#71717a" 
                  style={{ fontSize: '12px', fontFamily: 'IBM Plex Mono, monospace' }}
                  label={{ value: 'Probability Density', angle: -90, position: 'insideLeft', fill: '#a1a1aa' }}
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
                />
                <Legend 
                  wrapperStyle={{
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontSize: '12px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="control" 
                  stroke="#6366f1" 
                  fill="url(#colorControl)" 
                  strokeWidth={2}
                  name="Control Posterior"
                  animationDuration={500}
                />
                <Area 
                  type="monotone" 
                  dataKey="treatment" 
                  stroke="#a855f7" 
                  fill="url(#colorTreatment)" 
                  strokeWidth={2}
                  name="Treatment Posterior"
                  animationDuration={500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[500px]">
            <div className="text-zinc-500 font-mono">Enter your A/B test data and click Calculate</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BayesianTab;
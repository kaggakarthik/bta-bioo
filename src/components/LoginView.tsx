import { ArrowRight, CheckCircle2, Layers, Leaf, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function LoginView() {
  const { signInWithGoogle, authError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#112219] flex flex-col">
      <header className="border-b border-[#DFE7E1] bg-white px-6 lg:px-12 py-4 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0">
          BioPot Lab
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5D52]">
          <a href="#workflow" className="hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0">
            Fabrication Workflow
          </a>
          <a href="#materials" className="hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0">
            Natural Fibres
          </a>
          <a href="#testing" className="hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0">
            Quality Metrics
          </a>
        </nav>
        <button
          onClick={handleLogin}
          disabled={signingIn}
          className="px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-12 py-12 lg:py-16 space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#DFE7E1] rounded-xl p-8 lg:p-10">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wide text-[#53685B]">
                Environmental & Agricultural Engineering · Final-Year Project Portal
              </p>
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#0F1E17] leading-tight">
                Design and Fabrication of Biodegradable Seedling Pots
              </h1>
              <p className="text-base text-[#425449] leading-relaxed">
                Manage natural fibre formulations, recycled waste paper pulp ratios, 7-stage moulding workflows, seedling growth logs, laboratory strength testing, and unit cost economics in one connected workspace.
              </p>

              {authError && (
                <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                  {authError}
                </div>
              )}
            </div>

            <div className="pt-8 space-y-4">
              <button
                onClick={handleLogin}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#14532D] hover:bg-[#166534] text-white font-medium text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{signingIn ? 'Connecting account...' : 'Sign in with Google to Open Lab'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6D62]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#14532D]" />
                  Verified Google workspace session
                </span>
                <span aria-hidden="true">·</span>
                <span>Live Cloud SQL persistence</span>
                <span aria-hidden="true">·</span>
                <span>Printable engineering reports</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DFE7E1] bg-white min-h-[340px]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/hero_seedling_pot_1796546880497.jpg"
                alt="Handcrafted biodegradable seedling pots made from coconut coir fibre and waste paper pulp holding a healthy tomato seedling"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[340px] bg-gradient-to-br from-[#ECF3EE] to-[#DDE8DF] flex flex-col items-center justify-center p-8 text-center">
                <Leaf className="w-12 h-12 text-[#14532D] mb-3" />
                <p className="font-display font-semibold text-[#112219]">
                  Coconut Coir & Recycled Paper Seedling Pot Prototype
                </p>
              </div>
            )}
          </div>
        </section>

        <section id="materials" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#14532D] font-display font-semibold text-base">
              <Layers className="w-4 h-4" />
              <span>Natural Fibre Composites</span>
            </div>
            <p className="text-sm text-[#4A5D52] leading-relaxed">
              Combine coconut coir, banana pseudostem, and jute fibres with hydro-pulped waste paper and gelatinized starch binder for high wet handling strength.
            </p>
          </div>
          <div id="workflow" className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#14532D] font-display font-semibold text-base">
              <CheckCircle2 className="w-4 h-4" />
              <span>7-Stage Fabrication Log</span>
            </div>
            <p className="text-sm text-[#4A5D52] leading-relaxed">
              Track every batch from raw fibre collection, pulping, mixing, moulding, hydraulic pressing, and solar-oven drying through final QA sign-off.
            </p>
          </div>
          <div id="testing" className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#14532D] font-display font-semibold text-base">
              <Leaf className="w-4 h-4" />
              <span>Growth & Soil Degradation</span>
            </div>
            <p className="text-sm text-[#4A5D52] leading-relaxed">
              Benchmark water absorption, compressive strength, germination percentage, seedling height curves, and direct-transplant biodegradation timelines.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

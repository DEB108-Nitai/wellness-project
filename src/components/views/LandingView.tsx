import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Clock, BarChart3, Lock, PlayCircle, RotateCcw } from 'lucide-react';
import { ChallengeSection } from './ChallengeSection';
import { CompanyHero } from './CompanyHero';
import { ResearchFieldsSection } from './ResearchFieldsSection';
import { useActiveSession } from '../../context/ActiveSessionContext';

interface LandingViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ onNavigate }) => {
  // Deep links such as /#60-days-challenge scroll to that section once the page has rendered. Arriving from
  // another page jumps straight there; links within the home page scroll smoothly.
  const location = useLocation();
  const landed = useRef(false);
  useEffect(() => {
    if (!location.hash) return;
    const behavior: ScrollBehavior = landed.current ? 'smooth' : 'auto';
    const t = window.setTimeout(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior });
      landed.current = true;
    }, 100);
    return () => window.clearTimeout(t);
  }, [location.hash, location.key]);

  // In-progress assessment for this visitor (account or guest browser), from the API.
  const { active: activeDraft, progress: draftProgress, abandon } = useActiveSession();

  const handleStartFresh = async () => {
    if (activeDraft) {
      try {
        await abandon();
      } catch {
        // already gone — start a new one anyway
      }
    }
    onNavigate('test');
  };

  return (
    <div className="pb-20">
      {/* Order (owner, 2026-12-20): company intro, research, the three 60-day programs, then the 16PF test. */}
      <CompanyHero onNavigate={onNavigate} />

      {/* RESEARCH FIELDS (S7b), one card per field, linking to /research#slug */}
      <ResearchFieldsSection />

      {/* 60-DAY TRANSFORMATION CHALLENGES (TTI, STI, PTI) */}
      <ChallengeSection />

      <div className="space-y-20">
        {/* 16PF ASSESSMENT */}
        <section id="assessment" className="scroll-mt-18 relative overflow-hidden pt-16 pb-16 lg:py-24 bg-gradient-to-b from-teal-50/80 via-white to-white">
          {/* Abstract background decorative grid */}
          <div className="absolute inset-0 bg-[radial-gradient(#0d9488_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.07]" />
          <div aria-hidden="true" className="absolute -top-24 left-1/2 -translate-x-1/2 w-[40rem] h-72 rounded-full bg-teal-200/30 blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-teal-200 text-teal-800 text-xs font-semibold tracking-wide shadow-2xs">
                <span>Scientific Well-Being & Holistic Transformation</span>
              </div>

              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-slate-900 font-heading">
                Scientific 16 Personality Factors Assessment
              </h2>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto font-normal">
                Empowering deep self-understanding and sustainable life transformation. Complete your standardized personality profile or join our flagship 60-day transformation challenges.
              </p>

              {/* Hero Primary CTA: Dynamic Continue Assessment or Start Free Assessment */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                {activeDraft && activeDraft.answeredCount > 0 ? (
                  <>
                    <button
                      onClick={() => onNavigate('test')}
                      className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-base shadow-lg shadow-teal-600/25 transition-all flex items-center justify-center gap-2.5 cursor-pointer ring-2 ring-teal-200"
                    >
                      <PlayCircle className="w-5 h-5 text-white" />
                      <span>Continue Assessment ({draftProgress}% Done)</span>
                    </button>
                    <button
                      onClick={handleStartFresh}
                      className="text-xs text-slate-600 hover:text-slate-900 px-4 py-2 flex items-center gap-1.5 transition-colors underline cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>or Start Over</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onNavigate('test')}
                    className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 active:bg-teal-800 text-white font-bold text-base shadow-lg shadow-teal-600/25 transition-all flex items-center justify-center gap-2.5 cursor-pointer group"
                  >
                    <span>Start Free Assessment</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>

              {/* Trust Chips */}
              <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>~20–25 Minutes</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>100% Free & Confidential</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-teal-600" />
                  <span>GDPR & DPDP Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-600" />
                  <span>Instant Sten (1-10) Visual Profile</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT THE 16 FACTORS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl p-8 sm:p-12 lg:p-14 border border-slate-200 shadow-sm space-y-8">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                Psychological Framework
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 font-heading">
                About the 16 Personality Factors
              </h2>
            </div>

            <div className="max-w-4xl mx-auto space-y-6 text-slate-700 text-sm sm:text-base leading-relaxed">
              <p className="text-center font-medium text-slate-800 italic">
                "Personality is what we are, and behaviour is what we do."
              </p>
              
              <p>
                The 16 Personality Factors assessment is a robust, reliable measure of 16 core personality traits that describe and predict a person's behaviour in a variety of professional and personal contexts. The instrument is widely used across organizations to select, develop, and motivate the people who make teams thrive.
              </p>

              <p>
                Grounded in the public-domain International Personality Item Pool (IPIP), the assessment provides a rich breadth of insights across diverse professional applications—such as <strong>Recruitment, Leadership Development, Executive Coaching, Career Advisory, Succession Planning, and Organizational Teaming</strong>. It allows individuals and leaders to objectively understand who people are by examining the whole personality matrix rather than fleeting situational reactions.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
                {[
                  'Recruitment',
                  'Leadership Coaching',
                  'Career Planning',
                  'Talent Retention',
                  'Succession Review',
                  'Team Cohesion',
                ].map((useCase) => (
                  <div key={useCase} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-semibold text-slate-800">
                    {useCase}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CLOSING CALL TO ACTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-indigo-900 rounded-3xl p-8 sm:p-12 text-white text-center space-y-6 shadow-xl">
            <h2 className="text-2xl sm:text-4xl font-bold font-heading">
              Ready to Discover Your 16 Personality Factors?
            </h2>
            <p className="text-sm sm:text-base text-teal-100 max-w-2xl mx-auto leading-relaxed">
              Take the free, confidential 20-minute assessment today and receive your complete dimensional profile with standardized Sten scores.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                onClick={() => onNavigate('test')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white text-teal-900 font-bold text-sm shadow-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Start Free Assessment Now
              </button>
              <button
                onClick={() => onNavigate('contact')}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-teal-900/50 hover:bg-teal-900/80 text-white font-semibold text-sm border border-teal-400/30 transition-colors cursor-pointer"
              >
                Contact Advisory Team
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

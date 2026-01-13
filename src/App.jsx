import React, { useState } from 'react';
import UniversityPortal from './UniversityPortal.jsx';
import VerifierPortal from './VerifierPortal.jsx';
import GovernmentAnalysisDashboard from './GovernmentAnalysisDashboard.jsx';

export default function App() {
  const [route, setRoute] = useState('home'); // 'home' | 'university' | 'verifier' | 'government'

  function Nav() {
    return (
      <nav className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/70 backdrop-blur px-6 py-4">
        <button className="font-semibold tracking-tight text-left" onClick={() => setRoute('home')}>VERI-CHAIN</button>
        {route !== 'home' && (
          <button
            className="px-3 py-2 rounded-lg border text-sm transition-colors border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
            onClick={() => setRoute('home')}
          >
            ← Back to portals
          </button>
        )}
      </nav>
    );
  }

  function Landing() {
    return (
      <section className="w-full max-w-5xl mx-auto px-4 mt-10">
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-semibold">Trusted Academic Credential Verification</h1>
          <p className="text-slate-400 mt-2">Securely register graduate records and verify degree authenticity.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          <button
            className="group rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-left transition hover:border-slate-700 hover:bg-slate-900"
            onClick={() => setRoute('university')}
          >
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-semibold">University Portal</h2>
              <span className="opacity-0 transition group-hover:opacity-100 text-slate-400">→</span>
            </div>
            <p className="text-slate-400 mt-2">Add single records or upload CSV files to register many graduates at once.</p>
            <ul className="mt-3 text-sm text-slate-400 list-disc pl-5 space-y-1">
              <li>Single record form</li>
              <li>Bulk CSV upload with preview</li>
              <li>Progress feedback</li>
            </ul>
          </button>

          <button
            className="group rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-left transition hover:border-slate-700 hover:bg-slate-900"
            onClick={() => setRoute('verifier')}
          >
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-semibold">Verifier Portal</h2>
              <span className="opacity-0 transition group-hover:opacity-100 text-slate-400">→</span>
            </div>
            <p className="text-slate-400 mt-2">Upload a degree image and receive an authenticity result.</p>
            <ul className="mt-3 text-sm text-slate-400 list-disc pl-5 space-y-1">
              <li>Image upload</li>
              <li>OCR-based parsing</li>
              <li>Instant verification</li>
            </ul>
          </button>

          <button
            className="group rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-left transition hover:border-slate-700 hover:bg-slate-900"
            onClick={() => setRoute('government')}
          >
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-semibold">Government Dashboard</h2>
              <span className="opacity-0 transition group-hover:opacity-100 text-slate-400">→</span>
            </div>
            <p className="text-slate-400 mt-2">Comprehensive analysis of forgery patterns and verification statistics.</p>
            <ul className="mt-3 text-sm text-slate-400 list-disc pl-5 space-y-1">
              <li>Forgery rate analysis</li>
              <li>University performance metrics</li>
              <li>Geographic threat assessment</li>
            </ul>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="min-h-full flex flex-col">
      <Nav />
      <main className="w-full max-w-5xl mx-auto mt-10 px-4">
        {route === 'home' && <Landing />}
        {route === 'university' && <UniversityPortal />}
        {route === 'verifier' && <VerifierPortal />}
        {route === 'government' && <GovernmentAnalysisDashboard />}
      </main>
    </div>
  );
}




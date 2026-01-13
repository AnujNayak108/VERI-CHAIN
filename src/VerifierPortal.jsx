import React, { useState } from 'react';

export default function VerifierPortal() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult] = useState(null); // 'verified' | 'forged' | null

  function handleFileChange(event) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
  }

  function handleUploadAndVerify() {
    if (!selectedFile) return;
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const form = new FormData();
    form.append('file', selectedFile);

    fetch(`${backendUrl}/api/verify_certificate`, {
      method: 'POST',
      body: form,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Request failed');
        setResult(data.verified ? 'verified' : 'forged');
      })
      .catch((err) => {
        alert(`Verification failed: ${err.message}`);
        setResult('forged');
      });
  }

  return (
    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <h2 className="text-xl font-semibold">Verifier Portal</h2>
      <p className="text-slate-400 mt-1">Upload a degree image to verify its authenticity.</p>

      <div className="grid gap-4 mt-4">
        <label className="grid gap-2">
          <span className="text-sm text-slate-400">Degree Image</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-slate-800 file:text-slate-100 file:px-3 file:py-2"
          />
        </label>

        <button
          className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium w-fit disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleUploadAndVerify}
          disabled={!selectedFile}
        >
          Upload & Verify
        </button>
      </div>

      <div className="mt-4 min-h-[28px]">
        {result === 'verified' && <div className="text-green-400 font-semibold">✅ Verified</div>}
        {result === 'forged' && <div className="text-rose-400 font-semibold">❌ Forged / Not Found</div>}
      </div>
    </section>
  );
}





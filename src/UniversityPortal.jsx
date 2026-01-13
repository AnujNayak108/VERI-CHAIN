import React, { useMemo, useState } from 'react';

export default function UniversityPortal() {
  const [formData, setFormData] = useState({
    studentName: '',
    course: '',
    graduationYear: '',
    universityName: '',
  });

  const [csvFile, setCsvFile] = useState(null);
  const [csvRows, setCsvRows] = useState([]);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({ total: 0, success: 0, failed: 0, running: false });
  const [bulkErrors, setBulkErrors] = useState([]);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    fetch(`${backendUrl}/api/add_certificate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Request failed');
        alert(`Record stored.\nHash: ${data.hash}\nLedger index: ${data.ledger?.index}`);
        setFormData({ studentName: '', course: '', graduationYear: '', universityName: '' });
      })
      .catch((err) => {
        alert(`Failed to store record: ${err.message}`);
      });
  }

  function parseCsv(text) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(Boolean);
    if (lines.length === 0) return { headers: [], rows: [] };
    const headers = splitCsvLine(lines[0]).map((h) => h.trim());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      if (cols.every((c) => c.trim() === '')) continue;
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = (cols[idx] ?? '').trim();
      });
      rows.push(row);
    }
    return { headers, rows };
  }

  function splitCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  function handleCsvFileChange(event) {
    const file = event.target.files?.[0] ?? null;
    setCsvFile(file);
    setCsvRows([]);
    setCsvHeaders([]);
    setBulkErrors([]);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const { headers, rows } = parseCsv(String(reader.result || ''));
        setCsvHeaders(headers);
        setCsvRows(rows);
      } catch (e) {
        setBulkErrors([`Failed to parse CSV: ${e.message}`]);
      }
    };
    reader.readAsText(file);
  }

  const csvHeaderHint = useMemo(() => {
    return ['studentName', 'course', 'graduationYear', 'universityName'];
  }, []);

  async function uploadRow(row) {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const payload = {
      studentName: row.studentName || row.StudentName || row.Name || row.name || '',
      course: row.course || row.Course || row.Program || row.program || '',
      graduationYear: row.graduationYear || row.GraduationYear || row.Year || row.year || '',
      universityName: row.universityName || row.UniversityName || row.University || row.university || '',
    };
    const res = await fetch(`${backendUrl}/api/add_certificate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async function handleBulkUpload() {
    if (!csvRows.length) return;
    setUploadProgress({ total: csvRows.length, success: 0, failed: 0, running: true });
    setBulkErrors([]);

    const concurrency = 4;
    let index = 0;
    let success = 0;
    let failed = 0;
    const errors = [];

    async function worker() {
      while (true) {
        const currentIndex = index;
        if (currentIndex >= csvRows.length) break;
        index++;
        const row = csvRows[currentIndex];
        try {
          await uploadRow(row);
          success++;
        } catch (e) {
          failed++;
          errors.push(`Row ${currentIndex + 2}: ${e.message}`);
        }
        setUploadProgress((p) => ({ ...p, success, failed }));
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    setUploadProgress((p) => ({ ...p, running: false }));
    setBulkErrors(errors);
    if (failed === 0) {
      alert('Bulk upload complete. All rows uploaded successfully.');
    }
  }

  return (
    <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <h2 className="text-xl font-semibold">University Portal</h2>
      <p className="text-slate-400 mt-1">Add a graduate record to the verification registry.</p>
      <form className="grid gap-4 mt-4" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="grid gap-2">
            <span className="text-sm text-slate-400">Student Name</span>
            <input
              type="text"
              name="studentName"
              value={formData.studentName}
              onChange={handleChange}
              placeholder="e.g., Jane Doe"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm text-slate-400">Course</span>
            <input
              type="text"
              name="course"
              value={formData.course}
              onChange={handleChange}
              placeholder="e.g., B.Sc Computer Science"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm text-slate-400">Graduation Year</span>
            <input
              type="number"
              name="graduationYear"
              value={formData.graduationYear}
              onChange={handleChange}
              placeholder="e.g., 2023"
              min="1900"
              max="2100"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
            />
          </label>

          <label className="grid gap-2">
            <span className="text-sm text-slate-400">University Name</span>
            <input
              type="text"
              name="universityName"
              value={formData.universityName}
              onChange={handleChange}
              placeholder="e.g., Example University"
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
            />
          </label>
        </div>

        <button type="submit" className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium w-fit">Submit Record</button>
      </form>

      <div className="mt-10 border-t border-slate-800 pt-6">
        <h3 className="text-lg font-semibold">Bulk Upload via CSV</h3>
        <p className="text-slate-400 mt-1">Upload a CSV with headers: <span className="font-mono">{csvHeaderHint.join(', ')}</span>.</p>

        <div className="grid gap-4 mt-4">
          <label className="grid gap-2">
            <span className="text-sm text-slate-400">CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-slate-800 file:text-slate-100 file:px-3 file:py-2"
            />
          </label>

          {csvRows.length > 0 && (
            <div className="overflow-x-auto">
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-slate-400">Parsed {csvRows.length} rows</div>
                <button
                  className="inline-flex items-center px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleBulkUpload}
                  disabled={uploadProgress.running}
                >
                  {uploadProgress.running ? 'Uploading…' : 'Start Upload'}
                </button>
              </div>
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400">
                    {csvHeaders.map((h) => (
                      <th key={h} className="px-3 py-2 border-b border-slate-800 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(0, 25).map((row, idx) => (
                    <tr key={idx} className="odd:bg-slate-900/30">
                      {csvHeaders.map((h) => (
                        <td key={h} className="px-3 py-2 border-b border-slate-800 text-slate-200">{row[h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {csvRows.length > 25 && (
                <div className="text-xs text-slate-500 mt-2">Showing first 25 rows…</div>
              )}

              <div className="mt-4">
                <div className="h-2 w-full bg-slate-800 rounded">
                  <div
                    className="h-2 bg-blue-600 rounded"
                    style={{ width: `${uploadProgress.total ? Math.round(((uploadProgress.success + uploadProgress.failed) / uploadProgress.total) * 100) : 0}%` }}
                  />
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {uploadProgress.success + uploadProgress.failed}/{uploadProgress.total} processed · {uploadProgress.success} success · {uploadProgress.failed} failed
                </div>
              </div>

              {bulkErrors.length > 0 && (
                <div className="mt-3 text-xs text-rose-400 whitespace-pre-wrap">
                  {bulkErrors.join('\n')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

    </section>
  );
}




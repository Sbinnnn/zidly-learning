
import React, { useRef, useState } from 'react';
import { Summary } from '../types';
import { X, ExternalLink, Calendar, Layers, CheckCircle, Download, FileJson, Loader2 } from 'lucide-react';
import ReactMarkdown from 'https://esm.sh/react-markdown';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

interface SummaryDrawerProps {
  summary: Summary;
  onClose: () => void;
  onOpenSession: (id: string) => void;
}

const SummaryDrawer: React.FC<SummaryDrawerProps> = ({ summary, onClose, onOpenSession }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!contentRef.current) return;
    setIsExporting(true);

    try {
      const element = contentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2, // Improve resolution
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add subsequent pages if content overflows
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const filename = `${summary.sessionTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_summary.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error("PDF Export failed:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-xl bg-white shadow-2xl flex flex-col transform transition-transform animate-in slide-in-from-right duration-300">
        <header className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={16} className="text-emerald-600" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Study Guide Ready</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">{summary.sessionTitle}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExport}
              disabled={isExporting}
              className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors disabled:opacity-50"
              title="Export as PDF"
            >
              {isExporting ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <X size={24} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-10 space-y-10" ref={contentRef}>
          <div className="flex gap-8">
            <div className="space-y-1">
              <span className="block text-[10px] text-slate-400 font-black uppercase tracking-widest">Mastery Date</span>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Calendar size={14} className="text-indigo-500" />
                {new Date(summary.date).toLocaleDateString()}
              </div>
            </div>
            <div className="space-y-1">
              <span className="block text-[10px] text-slate-400 font-black uppercase tracking-widest">Baseline Level</span>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Layers size={14} className="text-indigo-500" />
                Level {summary.level}
              </div>
            </div>
          </div>

          <div className="prose prose-slate max-w-none">
            <ReactMarkdown>{summary.content}</ReactMarkdown>
          </div>
        </div>

        <div className="p-10 border-t border-slate-100 flex flex-col gap-3 bg-white">
          <button 
            onClick={handleExport}
            disabled={isExporting}
            className="w-full py-4 bg-indigo-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3 shadow-xl disabled:bg-indigo-400"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Download Study Summary (PDF)
          </button>
          <button 
            onClick={() => onOpenSession(summary.sessionId)}
            className="w-full py-4 bg-slate-900 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-indigo-600 transition-all flex items-center justify-center gap-3 shadow-xl"
          >
            <ExternalLink size={16} />
            Review Session Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default SummaryDrawer;

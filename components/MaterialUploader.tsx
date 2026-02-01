
import React, { useState, useRef } from 'react';
import { Upload, FileText, Image as ImageIcon, Send, X, FileType, Loader2, File } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface MaterialUploaderProps {
  onUpload: (text: string, image?: string) => void;
  disabled?: boolean;
}

const MaterialUploader: React.FC<MaterialUploaderProps> = ({ onUpload, disabled }) => {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  
  // Drag states
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    
    return fullText;
  };

  const processFile = async (file: File) => {
    if (file.type === 'application/pdf') {
      setIsExtracting(true);
      setPdfName(file.name);
      try {
        const extracted = await extractTextFromPDF(file);
        setText(extracted);
      } catch (err) {
        console.error("PDF Extraction failed", err);
        setPdfName(null);
      } finally {
        setIsExtracting(false);
      }
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent, type: 'pdf' | 'image') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'pdf') setIsDraggingPdf(true);
    if (type === 'image') setIsDraggingImage(true);
  };

  const handleDragLeave = (e: React.DragEvent, type: 'pdf' | 'image') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'pdf') setIsDraggingPdf(false);
    if (type === 'image') setIsDraggingImage(false);
  };

  const handleDrop = (e: React.DragEvent, type: 'pdf' | 'image') => {
    e.preventDefault();
    e.stopPropagation();
    
    if (type === 'pdf') setIsDraggingPdf(false);
    if (type === 'image') setIsDraggingImage(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (type === 'pdf' && file.type === 'application/pdf') {
      processFile(file);
    } else if (type === 'image' && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() || image) {
      onUpload(text, image || undefined);
      setText('');
      setImage(null);
      setPdfName(null);
    }
  };

  const clearPDF = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPdfName(null);
    setText('');
    if (pdfInputRef.current) pdfInputRef.current.value = '';
  };

  const clearImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImage(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="group relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={pdfName ? "Extracted PDF content..." : "Paste full lecture notes, assignment criteria, or transcripts here..."}
          className="w-full min-h-[160px] p-5 bg-slate-50 border-2 border-slate-100 rounded-3xl focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all text-sm leading-relaxed resize-none font-medium placeholder:text-slate-400"
          disabled={disabled || isExtracting}
        />
        <div className="absolute top-4 right-4 text-slate-200 group-focus-within:text-indigo-500 transition-colors">
          <FileText className="w-5 h-5" />
        </div>
        {isExtracting && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] rounded-3xl flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Extracting PDF Wisdom...</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* PDF / Image Upload Trigger */}
        <label 
          onDragOver={(e) => handleDragOver(e, 'pdf')}
          onDragLeave={(e) => handleDragLeave(e, 'pdf')}
          onDrop={(e) => handleDrop(e, 'pdf')}
          className={`relative group flex flex-col items-center justify-center gap-3 p-6 border-2 border-dashed rounded-3xl cursor-pointer transition-all ${
            isDraggingPdf 
              ? 'bg-indigo-100 border-indigo-500 scale-[1.02]' 
              : pdfName 
                ? 'bg-indigo-50 border-indigo-200' 
                : 'bg-slate-50 border-slate-200 hover:border-indigo-300 hover:bg-slate-100/50'
          }`}
        >
          <div className={`p-3 rounded-2xl transition-all ${pdfName || isDraggingPdf ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-slate-400 border border-slate-100 shadow-sm'}`}>
            <FileType className="w-5 h-5" />
          </div>
          <div className="text-center">
            <span className={`block text-[10px] font-black uppercase tracking-widest ${pdfName || isDraggingPdf ? 'text-indigo-600' : 'text-slate-500'}`}>
              {pdfName ? 'PDF Attached' : isDraggingPdf ? 'Drop PDF Here' : 'Upload PDF'}
            </span>
          </div>
          <input 
            type="file" 
            ref={pdfInputRef}
            className="hidden" 
            accept="application/pdf" 
            onChange={handleFileChange}
            disabled={disabled || isExtracting}
          />
          {pdfName && (
            <button 
              type="button"
              onClick={clearPDF}
              className="absolute top-2 right-2 p-1.5 bg-white text-slate-400 rounded-full hover:text-red-500 hover:shadow-md transition-all border border-slate-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </label>

        <label 
          onDragOver={(e) => handleDragOver(e, 'image')}
          onDragLeave={(e) => handleDragLeave(e, 'image')}
          onDrop={(e) => handleDrop(e, 'image')}
          className={`relative group flex flex-col items-center justify-center gap-3 p-6 border-2 border-dashed rounded-3xl cursor-pointer transition-all ${
            isDraggingImage
              ? 'bg-indigo-100 border-indigo-500 scale-[1.02]'
              : image 
                ? 'bg-indigo-50 border-indigo-200' 
                : 'bg-slate-50 border-slate-200 hover:border-indigo-300 hover:bg-slate-100/50'
          }`}
        >
          <div className={`p-3 rounded-2xl transition-all ${image || isDraggingImage ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-slate-400 border border-slate-100 shadow-sm'}`}>
            <ImageIcon className="w-5 h-5" />
          </div>
          <div className="text-center">
            <span className={`block text-[10px] font-black uppercase tracking-widest ${image || isDraggingImage ? 'text-indigo-600' : 'text-slate-500'}`}>
              {image ? 'Visual Ready' : isDraggingImage ? 'Drop Image Here' : 'Upload Diagram / Screenshot'}
            </span>
          </div>
          <input 
            type="file" 
            ref={imageInputRef}
            className="hidden" 
            accept="image/*" 
            onChange={handleFileChange}
            disabled={disabled || isExtracting}
          />
          {image && (
            <button 
              type="button"
              onClick={clearImage}
              className="absolute top-2 right-2 p-1.5 bg-white text-slate-400 rounded-full hover:text-red-500 hover:shadow-md transition-all border border-slate-100"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </label>
      </div>
      
      {pdfName && (
        <div className="px-4 py-2 bg-indigo-50 rounded-xl border border-indigo-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <File size={14} className="text-indigo-400" />
            <span className="text-xs font-bold text-indigo-700 truncate max-w-[200px]">{pdfName}</span>
          </div>
          <span className="text-[9px] font-black uppercase text-indigo-400">Primary Material</span>
        </div>
      )}

      {image && (
        <div className="p-2 bg-slate-50 rounded-2xl border border-slate-100">
          <img src={image} alt="Preview" className="w-full h-24 object-cover rounded-xl shadow-inner" />
        </div>
      )}

      <button
        type="submit"
        disabled={disabled || isExtracting || (!text.trim() && !image)}
        className="w-full py-4 bg-slate-900 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-slate-200 hover:bg-indigo-600 hover:-translate-y-1 active:translate-y-0 disabled:bg-slate-200 disabled:shadow-none disabled:translate-y-0 transition-all flex items-center justify-center gap-3"
      >
        {disabled ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        Initiate Adaptation
      </button>
    </form>
  );
};

export default MaterialUploader;

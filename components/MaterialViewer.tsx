
import React, { useState, useRef, useEffect } from 'react';
import { FileText, Maximize2, List, CheckCircle2, Sparkles, Volume2, X, Crop, ArrowRight, ArrowLeft } from 'lucide-react';
import { DocumentSection, SectionSummary } from '../types';

interface MaterialViewerProps {
  material: string;
  image?: string;
  sections?: DocumentSection[];
  activeSectionIndex?: number;
  onSectionSelect?: (index: number) => void;
  sectionSummaries?: SectionSummary[];
  onSelectionAction?: (text: string, action: 'explain' | 'read') => void;
  onImageRegionSelect?: (croppedImage: string) => void;
}

const MaterialViewer: React.FC<MaterialViewerProps> = ({ 
  material, 
  image, 
  sections, 
  activeSectionIndex, 
  onSectionSelect, 
  sectionSummaries = [],
  onSelectionAction,
  onImageRegionSelect
}) => {
  const [showOutline, setShowOutline] = useState(false);
  const [selectionMenu, setSelectionMenu] = useState<{x: number, y: number, text?: string} | null>(null);
  
  // Image Selection State
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{x: number, y: number} | null>(null);
  const [currentSelection, setCurrentSelection] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  
  const contentRef = useRef<HTMLDivElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      // If clicking outside the menu and not selecting text, close menu
      if (selectionMenu && !(e.target as HTMLElement).closest('#selection-menu')) {
         const sel = window.getSelection();
         if (!sel || sel.toString().length === 0) {
            // Only clear if we aren't holding an image selection
            if (!currentSelection) {
                setSelectionMenu(null);
            }
         }
      }
      
      // Clear image selection if clicked outside image container
      if (currentSelection && imageContainerRef.current && !imageContainerRef.current.contains(e.target as Node) && !(e.target as HTMLElement).closest('#selection-menu')) {
          setCurrentSelection(null);
          setSelectionMenu(null);
      }
    };
    document.addEventListener('mousedown', handleDocumentClick);
    return () => document.removeEventListener('mousedown', handleDocumentClick);
  }, [selectionMenu, currentSelection]);

  const handleMouseUpText = () => {
    // Prevent text menu if we are doing image selection
    if (isSelecting || currentSelection) return;

    const selection = window.getSelection();
    if (!selection || selection.toString().trim().length === 0) {
      return;
    }

    if (!contentRef.current?.contains(selection.anchorNode)) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // Position menu just above the selection
    setSelectionMenu({
      x: rect.left + (rect.width / 2),
      y: rect.top - 10,
      text: selection.toString().trim()
    });
  };

  const handleMenuAction = (action: 'explain' | 'read' | 'crop') => {
    if (action === 'crop' && currentSelection && imageRef.current && onImageRegionSelect) {
        // Create canvas to crop
        const canvas = document.createElement('canvas');
        const img = imageRef.current;
        
        // Calculate the ratio between natural image size and displayed size
        const scaleX = img.naturalWidth / img.clientWidth;
        const scaleY = img.naturalHeight / img.clientHeight;

        const cropX = currentSelection.x * scaleX;
        const cropY = currentSelection.y * scaleY;
        const cropW = currentSelection.w * scaleX;
        const cropH = currentSelection.h * scaleY;

        canvas.width = cropW;
        canvas.height = cropH;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            const dataUrl = canvas.toDataURL('image/png');
            onImageRegionSelect(dataUrl);
        }
        setCurrentSelection(null);
        setSelectionMenu(null);

    } else if (selectionMenu?.text && onSelectionAction) {
      onSelectionAction(selectionMenu.text, action as any);
    }
  };

  // Image Selection Handlers
  const handleImageMouseDown = (e: React.MouseEvent) => {
      e.preventDefault(); // Prevent default drag
      if (!imageContainerRef.current) return;
      
      const rect = imageContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      setIsSelecting(true);
      setSelectionStart({ x, y });
      setCurrentSelection({ x, y, w: 0, h: 0 });
      setSelectionMenu(null);
      
      // Clear text selection
      window.getSelection()?.removeAllRanges();
  };

  const handleImageMouseMove = (e: React.MouseEvent) => {
      if (!isSelecting || !selectionStart || !imageContainerRef.current) return;
      
      const rect = imageContainerRef.current.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;
      
      // Calculate new width/height allowing drag in any direction
      const width = Math.abs(currentX - selectionStart.x);
      const height = Math.abs(currentY - selectionStart.y);
      const left = Math.min(currentX, selectionStart.x);
      const top = Math.min(currentY, selectionStart.y);
      
      // Constrain to image bounds
      const constrainedLeft = Math.max(0, left);
      const constrainedTop = Math.max(0, top);
      const constrainedWidth = Math.min(width, imageContainerRef.current.clientWidth - constrainedLeft);
      const constrainedHeight = Math.min(height, imageContainerRef.current.clientHeight - constrainedTop);

      setCurrentSelection({
          x: constrainedLeft,
          y: constrainedTop,
          w: constrainedWidth,
          h: constrainedHeight
      });
  };

  const handleImageMouseUp = (e: React.MouseEvent) => {
      if (!isSelecting) return;
      setIsSelecting(false);
      
      // If selection is tiny, treat as click and clear
      if (currentSelection && (currentSelection.w < 10 || currentSelection.h < 10)) {
          setCurrentSelection(null);
          return;
      }

      // Show menu near selection bottom right
      if (currentSelection && imageContainerRef.current) {
          const rect = imageContainerRef.current.getBoundingClientRect();
          setSelectionMenu({
              x: rect.left + currentSelection.x + (currentSelection.w / 2),
              y: rect.top + currentSelection.y + currentSelection.h + 10,
              text: undefined // Indicates image selection
          });
      }
  };

  const isMastered = (title: string) => sectionSummaries.some(s => s.title === title);

  return (
    <div className="flex-1 bg-white rounded-3xl border border-slate-200 flex flex-col overflow-hidden shadow-sm relative">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 select-none">
        <div className="flex items-center gap-2 text-slate-500">
          <FileText size={16} />
          <span className="text-[10px] font-black uppercase tracking-widest truncate max-w-[200px]">
            {sections ? `Section ${activeSectionIndex! + 1}: ${sections[activeSectionIndex!].title}` : 'Source Material'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {sections && (
            <button 
              onClick={() => setShowOutline(!showOutline)}
              className={`p-1.5 rounded-lg transition-colors ${showOutline ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              title="Show Outline"
            >
              <List size={16} />
            </button>
          )}
          <button className="text-slate-400 hover:text-slate-600 transition-colors">
            <Maximize2 size={14} />
          </button>
        </div>
      </div>
      
      <div className="flex-1 flex overflow-hidden relative">
        {showOutline && sections && (
          <div className="w-64 border-r border-slate-100 bg-slate-50/30 overflow-y-auto animate-in slide-in-from-left duration-200 shrink-0">
            <div className="p-4 space-y-2">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Document Outline</h4>
              {sections.map((section, idx) => {
                const mastered = isMastered(section.title);
                return (
                  <button
                    key={idx}
                    onClick={() => onSectionSelect?.(idx)}
                    className={`w-full text-left p-3 rounded-xl text-xs flex items-center gap-2 transition-all ${
                      activeSectionIndex === idx 
                        ? 'bg-white border border-indigo-100 text-indigo-600 shadow-sm font-bold' 
                        : 'text-slate-500 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <div className="relative">
                      <div className={`w-1 h-4 rounded-full ${activeSectionIndex === idx ? 'bg-indigo-500' : 'bg-transparent'}`} />
                      {mastered && (
                        <CheckCircle2 size={10} className="absolute -right-3 top-0 text-emerald-500" />
                      )}
                    </div>
                    <span className="truncate">{section.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div 
          ref={contentRef}
          onMouseUp={handleMouseUpText}
          className="flex-1 overflow-y-auto p-8 space-y-6 select-text scroll-smooth"
        >
          {image && (
            <div className="relative inline-block max-w-full">
                <div 
                    ref={imageContainerRef}
                    className="rounded-2xl overflow-hidden border border-slate-100 shadow-inner bg-slate-50 relative cursor-crosshair select-none"
                    onMouseDown={handleImageMouseDown}
                    onMouseMove={handleImageMouseMove}
                    onMouseUp={handleImageMouseUp}
                    onMouseLeave={handleImageMouseUp}
                >
                  <img 
                    ref={imageRef}
                    src={image} 
                    alt="Reference Diagram" 
                    className="w-full h-auto object-contain max-h-[400px] pointer-events-none" 
                  />
                  {currentSelection && (
                      <div 
                        className="absolute border-2 border-yellow-400 bg-yellow-400/20 z-10"
                        style={{
                            left: currentSelection.x,
                            top: currentSelection.y,
                            width: currentSelection.w,
                            height: currentSelection.h
                        }}
                      />
                  )}
                </div>
                {!currentSelection && <p className="text-[10px] text-center mt-2 text-slate-400 italic">Drag on image to select an area to explain</p>}
            </div>
          )}
          <div className="prose prose-slate max-w-none pb-20">
            {sections ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-black text-slate-900 border-b pb-2 flex-1">{sections[activeSectionIndex!].title}</h3>
                  {isMastered(sections[activeSectionIndex!].title) && (
                    <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full uppercase tracking-widest border border-emerald-100">Section Mastered</span>
                  )}
                </div>
                <p className="text-slate-800 leading-relaxed text-sm font-medium whitespace-pre-wrap">
                  {sections[activeSectionIndex!].content}
                </p>
                
                {/* Navigation Buttons for Manual Chunking */}
                <div className="flex items-center justify-between pt-10 border-t border-slate-100 mt-10">
                   <button 
                     onClick={() => onSectionSelect?.(Math.max(0, activeSectionIndex! - 1))}
                     disabled={activeSectionIndex === 0}
                     className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent"
                   >
                     <ArrowLeft size={16} /> Previous Section
                   </button>
                   <button 
                     onClick={() => onSectionSelect?.(Math.min(sections.length - 1, activeSectionIndex! + 1))}
                     disabled={activeSectionIndex === sections.length - 1}
                     className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent"
                   >
                     Next Section <ArrowRight size={16} />
                   </button>
                </div>
              </div>
            ) : (
              <p className="text-slate-800 leading-relaxed text-sm font-medium whitespace-pre-wrap">
                {material}
              </p>
            )}
          </div>
        </div>
      </div>

      {selectionMenu && (
        <div 
          id="selection-menu"
          className="fixed z-50 bg-slate-900 text-white rounded-xl shadow-xl flex items-center p-1.5 gap-2 border border-slate-800 animate-in zoom-in-95 duration-200"
          style={{ 
            top: `${selectionMenu.y}px`, 
            left: `${selectionMenu.x}px`,
            transform: 'translateX(-50%)' 
          }}
        >
          {selectionMenu.text ? (
            // Text Menu
            <>
                <button 
                    onClick={() => handleMenuAction('explain')}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-colors whitespace-nowrap"
                >
                    <Sparkles size={12} />
                    Explain
                </button>
                <div className="w-px h-4 bg-slate-700" />
                <button 
                    onClick={() => handleMenuAction('read')}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-colors whitespace-nowrap"
                >
                    <Volume2 size={12} />
                    Read Aloud
                </button>
            </>
          ) : (
            // Image Menu
            <button 
                onClick={() => handleMenuAction('crop')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-yellow-600 text-yellow-400 hover:text-white transition-colors whitespace-nowrap"
            >
                <Crop size={12} />
                Explain Area
            </button>
          )}
          
          <div className="w-px h-4 bg-slate-700" />
          <button 
            onClick={() => { setSelectionMenu(null); setCurrentSelection(null); window.getSelection()?.removeAllRanges(); }}
            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X size={12} />
          </button>
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-slate-900" />
        </div>
      )}
    </div>
  );
};

export default MaterialViewer;

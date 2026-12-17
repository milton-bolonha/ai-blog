import React from "react";


const ModelagemView = ({ piece, setPiece }) => {
    const totalW = piece.width + (piece.bleedLeft * 2); 
    const totalH = piece.height + (piece.bleedLeft * 2);
    const safeW = isNaN(totalW) || totalW <= 0 ? 100 : totalW;
    const safeH = isNaN(totalH) || totalH <= 0 ? 100 : totalH;

    const handleExportJSON = () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(piece, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "modelo_peca.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    };
    
    return (
        <div className="w-full h-full overflow-hidden bg-[#f8fafc] pattern-dots flex flex-col relative">
            
            <div className="flex-1 w-full h-full flex flex-col items-center justify-center relative pt-20 pb-32">
                {/* Top Horizontal Legend */}
                <div className="absolute top-6 flex flex-wrap justify-center gap-3 text-[11px] font-bold text-slate-500 uppercase tracking-widest bg-white/80 backdrop-blur-md px-6 py-3 rounded-full border border-slate-200 shadow-sm z-10">
                    <span className="flex items-center gap-2"><span className="w-4 h-4 bg-red-100 border-2 border-red-500 rounded-sm"></span> Sangria (BleedBox)</span>
                    <span className="flex items-center gap-2"><span className="w-4 h-4 bg-sky-100 border-2 border-sky-500 rounded-sm"></span> Corte (TrimBox)</span>
                    <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-dashed border-sky-800 rounded-sm"></span> Segurança (SafeArea)</span>
                </div>

                {/* Abstract SVG Preview Center */}
                <div className="w-full h-full max-w-4xl max-h-[70vh] flex items-center justify-center drop-shadow-2xl">
                    {safeW > 0 && safeH > 0 && (
                        <svg viewBox={`0 0 ${safeW + 40} ${safeH + 40}`} className="w-full h-full overflow-visible transition-all duration-300">
                            <defs>
                                <pattern id="diagonalHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                                    <line x1="0" y1="0" x2="0" y2="6" stroke="#fca5a5" strokeWidth="1.5" opacity="0.6"/>
                                </pattern>
                            </defs>
                            
                            <g transform="translate(20, 20)">
                                <rect x="0" y="0" width={safeW} height={safeH} fill="url(#diagonalHatch)" stroke="#ef4444" strokeWidth="1" strokeDasharray="4,2" rx="1" />
                                <rect x={piece.bleedLeft} y={piece.bleedLeft} width={piece.width} height={piece.height} fill="#e0f2fe" stroke="#0ea5e9" strokeWidth="2" rx="0.5" />
                                
                                {/* Safe Area protection */}
                                {piece.width - (piece.safeArea*2) > 0 && piece.height - (piece.safeArea*2) > 0 && (
                                    <rect x={piece.bleedLeft + piece.safeArea} y={piece.bleedLeft + piece.safeArea} width={piece.width - (piece.safeArea*2)} height={piece.height - (piece.safeArea*2)} fill="transparent" stroke="#0369a1" strokeWidth="0.8" strokeDasharray="2,2" rx="0.5" />
                                )}
                                
                                <line x1={piece.bleedLeft} y1={safeH + 8} x2={piece.bleedLeft + piece.width} y2={safeH + 8} stroke="#64748b" strokeWidth="0.8" />
                                <text x={piece.bleedLeft + (piece.width/2)} y={safeH + 16} fontSize="5" fill="#334155" textAnchor="middle" fontWeight="bold">Trim {piece.width}mm</text>
                                <line x1={-8} y1={piece.bleedLeft} x2={-8} y2={piece.bleedLeft + piece.height} stroke="#64748b" strokeWidth="0.8" />
                                <text x={-10} y={piece.bleedLeft + (piece.height/2)} fontSize="5" fill="#334155" textAnchor="middle" transform={`rotate(-90, -10, ${piece.bleedLeft + (piece.height/2)})`} fontWeight="bold">Trim {piece.height}mm</text>
                                
                                {piece.grain !== 'indiferente' && (
                                    <g transform={`translate(${safeW/2}, ${safeH/2})`}>
                                        <line x1={piece.grain === 'horizontal' ? -15 : 0} y1={piece.grain === 'vertical' ? -15 : 0} 
                                              x2={piece.grain === 'horizontal' ? 15 : 0} y2={piece.grain === 'vertical' ? 15 : 0} 
                                              stroke="#0ea5e9" strokeWidth="1.5" strokeDasharray="3,1" opacity="0.5" />
                                        <text x="0" y={piece.grain === 'horizontal' ? -3 : 20} fontSize="4" fill="#0284c7" textAnchor="middle" opacity="0.6" fontWeight="bold">
                                            FIBRA {piece.grain.toUpperCase()}
                                        </text>
                                    </g>
                                )}
                            </g>
                        </svg>
                    )}
                </div>
            </div>

            {/* Export Button */}
            <button onClick={handleExportJSON} className="absolute bottom-36 right-4 px-5 py-3 bg-slate-800 text-white rounded-xl shadow-float flex items-center gap-2 font-bold hover:scale-105 transition-transform">
                <i className="ph-bold ph-export"></i> Exportar JSON
            </button>

            {/* Bottom Toolbar Menu (The "App Feel") */}
            <div className="app-toolbar absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-xl shadow-float border border-slate-200 p-2 rounded-2xl flex items-center gap-2 z-40">
                
                <div className="flex items-center gap-2 md:gap-3 px-4">
                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Larg (mm)</label>
                        <input type="number" className="w-14 md:w-16 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-mono text-center outline-none focus:border-brand-500" value={piece.width} onChange={e=>setPiece({...piece, width: Number(e.target.value)})} />
                    </div>
                    <span className="text-slate-300 font-black mt-4">×</span>
                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Alt (mm)</label>
                        <input type="number" className="w-14 md:w-16 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-mono text-center outline-none focus:border-brand-500" value={piece.height} onChange={e=>setPiece({...piece, height: Number(e.target.value)})} />
                    </div>
                    
                    <div className="h-6 w-px bg-slate-200 mx-1 md:mx-2"></div>

                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Sangria</label>
                        <input type="number" className="w-14 md:w-16 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-mono text-center outline-none focus:border-brand-500" value={piece.bleedLeft} onChange={e=>{
                            const v = Number(e.target.value);
                            setPiece({...piece, bleedTop: v, bleedRight: v, bleedBottom: v, bleedLeft: v});
                        }} />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Segura</label>
                        <input type="number" className="w-14 md:w-16 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-mono text-center outline-none focus:border-brand-500" value={piece.safeArea} onChange={e=>setPiece({...piece, safeArea: Number(e.target.value)})} />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Qtd</label>
                        <input type="number" className="w-16 md:w-20 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-mono text-center outline-none focus:border-brand-500" value={piece.quantity} onChange={e=>setPiece({...piece, quantity: Number(e.target.value)})} />
                    </div>

                    <div className="flex flex-col">
                        <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase">Corte</label>
                        <select className="w-24 bg-slate-50 border border-slate-200 rounded-lg px-1 md:px-2 py-1.5 text-xs md:text-sm font-bold text-slate-600 outline-none focus:border-brand-500" value={piece.cutType || 'guillotine'} onChange={e=>setPiece({...piece, cutType: e.target.value})}>
                            <option value="guillotine">Guilhotina</option>
                            <option value="die">Faca/Vinco</option>
                        </select>
                    </div>
                    
                    <div className="h-6 w-px bg-slate-200 mx-1 md:mx-2"></div>
                    
                    {/* Rotação e Fibra */}
                    <button onClick={() => setPiece({...piece, rotationAllowed: !piece.rotationAllowed})} className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-colors ${piece.rotationAllowed ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`} title={piece.rotationAllowed ? "Rotação Permitida" : "Rotação Proibida"}>
                        <i className="ph-bold ph-arrows-clockwise"></i>
                    </button>
                    <button onClick={() => {
                        const next = piece.grain === 'indiferente' ? 'horizontal' : piece.grain === 'horizontal' ? 'vertical' : 'indiferente';
                        setPiece({...piece, grain: next});
                    }} className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-colors ${piece.grain === 'horizontal' ? 'bg-sky-50 text-sky-600' : piece.grain === 'vertical' ? 'bg-purple-50 text-purple-600' : 'bg-slate-100 text-slate-400'}`} title={`Fibra: ${piece.grain}`}>
                        <i className={`ph-bold ${piece.grain === 'horizontal' ? 'ph-arrows-left-right' : piece.grain === 'vertical' ? 'ph-arrows-down-up' : 'ph-arrows-left-right'}`}></i>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default function Modelagem() {
const [piece, setPiece] = React.useState({ width: 90, height: 50, bleedTop: 3, bleedRight: 3, bleedBottom: 3, bleedLeft: 3, safeArea: 3, grain: 'indiferente', rotationAllowed: true, duplex: true, quantity: 1000, cutType: 'guillotine' });
return <ModelagemView piece={piece} setPiece={setPiece} />;
}

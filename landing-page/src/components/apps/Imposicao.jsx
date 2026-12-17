import React from "react";
import { PRESET_BRUTOS, PREDEFINED_PRODUCTS, F_SERIES, getFGrid, calculateNesting } from "./shared";

const ImposicaoView = ({ fValue, setFValue, margins, setMargins, selectedBruto, setSelectedBruto, selectedFinal, setSelectedFinal, customBruto, setCustomBruto, customFinal, setCustomFinal, activeBruto, activeFinal, fGrid, nestingResult, showSettings, setShowSettings, activeMenu, setActiveMenu }) => {
    
    const [orderingMode, setOrderingMode] = React.useState('crescent');
    const [orderMap, setOrderMap] = React.useState({});

    // Gera o mapa de numeração das peças
    React.useEffect(() => {
        if (orderingMode === 'custom') return;
        const newMap = {};
        const cols = nestingResult.cols;
        const rows = nestingResult.rows;
        const total = cols * rows;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (orderingMode === 'crescent') {
                    newMap[`${r}-${c}`] = (r * cols) + c + 1;
                } else if (orderingMode === 'decrescent') {
                    newMap[`${r}-${c}`] = total - ((r * cols) + c);
                }
            }
        }
        setOrderMap(newMap);
    }, [nestingResult.rows, nestingResult.cols, orderingMode]);

    // Lógica de Ordem Manual (Input direto nos bloquinhos)
    const handleOrderChange = (nr, nc, newValue) => {
        const val = newValue === '' ? '' : parseInt(newValue, 10);
        const newMap = {...orderMap};
        
        if (val !== '') {
            // Prevenir duplicatas fazendo swap
            const existingKey = Object.keys(newMap).find(k => newMap[k] === val);
            if (existingKey && existingKey !== `${nr}-${nc}`) {
                newMap[existingKey] = newMap[`${nr}-${nc}`] || '';
            }
        }
        newMap[`${nr}-${nc}`] = val;
        setOrderMap(newMap);
    };

    const renderSVG = () => {
        const totalW = activeBruto.w;
        const totalH = activeBruto.h;
        const cellW = fGrid.cellW;
        const cellH = fGrid.cellH;
        
        return (
            <svg viewBox={`0 0 ${totalW} ${totalH}`} className="max-w-full max-h-full drop-shadow-2xl transition-all duration-300">
                <rect x="0" y="0" width={totalW} height={totalH} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.5" />
                
                {Array.from({ length: fGrid.rows }).map((_, r) => 
                    Array.from({ length: fGrid.cols }).map((_, c) => (
                        <g key={`${r}-${c}`} transform={`translate(${c * cellW}, ${r * cellH})`}>
                            <rect x="0" y="0" width={cellW} height={cellH} fill="none" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
                            
                            {r === 0 && c === 0 && (
                                <g transform={`translate(${margins.gripper/10}, 0)`}>
                                    {Array.from({ length: nestingResult.rows }).map((_, nr) => 
                                        Array.from({ length: nestingResult.cols }).map((_, nc) => {
                                            const itemW = nestingResult.itemW;
                                            const itemH = nestingResult.itemH;
                                            const x = nc * (itemW + nestingResult.spacing);
                                            const y = nr * (itemH + nestingResult.spacing);
                                            
                                            const originalW = nestingResult.orientation === 'normal' ? (activeFinal.wFinal/10 || activeFinal.w || 0) : (activeFinal.hFinal/10 || activeFinal.h || 0);
                                            const originalH = nestingResult.orientation === 'normal' ? (activeFinal.hFinal/10 || activeFinal.h || 0) : (activeFinal.wFinal/10 || activeFinal.w || 0);
                                            
                                            const num = orderMap[`${nr}-${nc}`] || '';
                                            const r = Math.min(originalW, originalH) * 0.2;

                                            return (
                                                <g key={`item-${nr}-${nc}`} transform={`translate(${x}, ${y})`} className="transition-opacity">
                                                    <rect x="0" y="0" width={itemW} height={itemH} fill="#fca5a5" fillOpacity="0.3" stroke="#ef4444" strokeWidth="0.2" strokeDasharray="1,1" />
                                                    <rect x={nestingResult.bleed} y={nestingResult.bleed} width={originalW} height={originalH} fill="#bae6fd" stroke={orderingMode === 'custom' ? "#f59e0b" : "#0ea5e9"} strokeWidth={orderingMode === 'custom' ? 1 : 0.5} />
                                                    
                                                    {r > 0 && (
                                                        <g>
                                                            <circle cx={nestingResult.bleed + originalW / 2} cy={nestingResult.bleed + originalH / 2} r={r} fill={orderingMode === 'custom' ? "#fef3c7" : "#e0f2fe"} stroke={orderingMode === 'custom' ? "#b45309" : "#0ea5e9"} strokeWidth="0.5" />
                                                            
                                                            {orderingMode === 'custom' ? (
                                                                <foreignObject x={nestingResult.bleed + originalW / 2 - r} y={nestingResult.bleed + originalH / 2 - r*0.6} width={r*2} height={r*1.2}>
                                                                    <input type="number" value={num} className="no-spinners"
                                                                        onChange={(e) => handleOrderChange(nr, nc, e.target.value)}
                                                                        onFocus={(e) => e.target.select()}
                                                                        style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', textAlign: 'center', fontSize: `${r*0.6}px`, fontWeight: 'bold', color: '#b45309', outline: 'none', padding: 0, margin: 0 }} />
                                                                </foreignObject>
                                                            ) : (
                                                                <text x={nestingResult.bleed + originalW / 2} y={nestingResult.bleed + originalH / 2 + (r*0.1)} fill="#0369a1" fontSize={r} textAnchor="middle" dominantBaseline="middle" fontWeight="bold" style={{pointerEvents: 'none'}}>
                                                                    {num}
                                                                </text>
                                                            )}
                                                        </g>
                                                    )}
                                                </g>
                                            );
                                        })
                                    )}
                                </g>
                            )}
                        </g>
                    ))
                )}
            </svg>
        );
    };

    return (
        <div className="w-full h-full overflow-hidden bg-[#f8fafc] pattern-dots flex flex-col relative" onClick={() => setActiveMenu(null)}>
            
            {/* Botão Flutuante de Configurações */}
            <button aria-label="Ajustes técnicos" onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); }} className="absolute top-4 right-4 z-[70] w-14 h-14 bg-white border border-slate-200 rounded-2xl shadow-float flex items-center justify-center text-slate-600 hover:text-brand-500 hover:bg-slate-50 transition-colors">
                <i className={`ph-bold text-2xl ${showSettings ? 'ph-x' : 'ph-sliders'}`}></i>
            </button>

            <div className="flex-1 w-full h-full p-4 pt-8 pb-44 flex items-center justify-center relative z-10">
                {renderSVG()}
            </div>

            {/* Drop-ups Menus Centrais */}
            <div className="app-toolbar absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-xl shadow-float border border-slate-200 p-2 rounded-2xl flex items-center gap-1 z-40">
                <div className="relative">
                    <button onClick={(e) => {e.stopPropagation(); setActiveMenu(activeMenu === 'b' ? null : 'b')}} className="px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 text-slate-600 hover:bg-slate-100 transition-colors"><i className="ph-bold ph-arrows-out-simple text-lg"></i> Bruto</button>
                    {activeMenu === 'b' && (
                        <div className="absolute bottom-full left-0 mb-3 w-56 bg-white p-2 rounded-2xl shadow-float border border-slate-200">
                            {PRESET_BRUTOS.map(b=><button key={b.id} onClick={()=>{setSelectedBruto(b.id); setActiveMenu(null);}} className={`block w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 rounded-xl transition-colors ${selectedBruto===b.id ? 'bg-sky-50 text-sky-600' : ''}`}>{b.name}</button>)}
                            <button onClick={()=>{setSelectedBruto('custom'); setShowSettings(true); setActiveMenu(null);}} className={`block w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 rounded-xl border-t border-slate-100 mt-1 transition-colors ${selectedBruto==='custom' ? 'bg-sky-50 text-sky-600' : ''}`}>Personalizado...</button>
                        </div>
                    )}
                </div>
                <div className="h-6 w-px bg-slate-200 mx-1"></div>
                <div className="relative">
                    <button onClick={(e) => {e.stopPropagation(); setActiveMenu(activeMenu === 'f' ? null : 'f')}} className="px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 text-slate-600 hover:bg-slate-100 transition-colors"><i className="ph-bold ph-scissors text-lg"></i> Fração F{fValue}</button>
                    {activeMenu === 'f' && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-72 bg-white p-2 rounded-2xl shadow-float border border-slate-200 flex gap-1">
                            {F_SERIES.map(f=><button key={f} onClick={()=>{setFValue(f); setActiveMenu(null);}} className={`flex-1 py-3 text-sm font-bold rounded-xl transition-colors ${fValue===f ? 'bg-sky-500 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}>F{f}</button>)}
                        </div>
                    )}
                </div>
                <div className="h-6 w-px bg-slate-200 mx-1"></div>
                <div className="relative">
                    <button onClick={(e) => {e.stopPropagation(); setActiveMenu(activeMenu === 'fn' ? null : 'fn')}} className="px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 text-slate-600 hover:bg-slate-100 transition-colors"><i className="ph-bold ph-bounding-box text-lg"></i> Final</button>
                    {activeMenu === 'fn' && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 bg-white p-2 rounded-2xl shadow-float border border-slate-200">
                            {PREDEFINED_PRODUCTS.map(f=><button key={f.id} onClick={()=>{setSelectedFinal(f.id); setActiveMenu(null);}} className={`block w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 rounded-xl transition-colors ${selectedFinal===f.id ? 'bg-sky-50 text-sky-600' : ''}`}>{f.name}</button>)}
                            <button onClick={()=>{setSelectedFinal('custom'); setShowSettings(true); setActiveMenu(null);}} className={`block w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 rounded-xl border-t border-slate-100 mt-1 transition-colors ${selectedFinal==='custom' ? 'bg-sky-50 text-sky-600' : ''}`}>Personalizado...</button>
                        </div>
                    )}
                </div>
                <div className="h-6 w-px bg-slate-200 mx-1"></div>
                
                {/* Seletor de Ordem */}
                <div className="relative">
                    <button onClick={(e) => {e.stopPropagation(); setActiveMenu(activeMenu === 'order' ? null : 'order')}} className={`px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${orderingMode === 'custom' ? 'bg-amber-50 text-amber-600' : orderingMode === 'decrescent' ? 'bg-purple-50 text-purple-600' : 'text-slate-600 hover:bg-slate-100'}`}>
                        <i className={`ph-bold ${orderingMode === 'crescent' ? 'ph-sort-ascending' : orderingMode === 'decrescent' ? 'ph-sort-descending' : 'ph-keyboard'} text-lg`}></i> 
                        <span className="hidden md:inline">Ordem: </span>{orderingMode === 'crescent' ? 'Crescente' : orderingMode === 'decrescent' ? 'Decrescente' : 'Manual'}
                    </button>
                    {activeMenu === 'order' && (
                        <div className="absolute bottom-full right-0 mb-3 w-52 bg-white p-2 rounded-2xl shadow-float border border-slate-200 flex flex-col gap-1">
                            <button onClick={()=>{setOrderingMode('crescent'); setActiveMenu(null);}} className={`text-left px-4 py-3 text-sm font-bold rounded-xl transition-colors ${orderingMode==='crescent' ? 'bg-slate-100 text-slate-800' : 'text-slate-600 hover:bg-slate-50'}`}><i className="ph-bold ph-sort-ascending mr-2"></i> Crescente</button>
                            <button onClick={()=>{setOrderingMode('decrescent'); setActiveMenu(null);}} className={`text-left px-4 py-3 text-sm font-bold rounded-xl transition-colors ${orderingMode==='decrescent' ? 'bg-purple-50 text-purple-600' : 'text-slate-600 hover:bg-slate-50'}`}><i className="ph-bold ph-sort-descending mr-2"></i> Decrescente</button>
                            <button onClick={()=>{setOrderingMode('custom'); setActiveMenu(null);}} className={`text-left px-4 py-3 text-sm font-bold rounded-xl transition-colors ${orderingMode==='custom' ? 'bg-amber-50 text-amber-600' : 'text-slate-600 hover:bg-slate-50'}`}><i className="ph-bold ph-keyboard mr-2"></i> Manual (Digitar)</button>
                        </div>
                    )}
                </div>
            </div>

            {/* Painel Lateral Direito (Ajustes Finos) */}
            <div className={`absolute top-0 right-0 h-full w-80 bg-white/95 backdrop-blur-xl shadow-2xl border-l border-slate-200 transform transition-transform duration-300 z-[65] overflow-y-auto ${showSettings ? 'translate-x-0' : 'translate-x-full'}`} onClick={(e) => e.stopPropagation()}>
                <div className="p-8 pt-24 space-y-8">
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-3 mb-6 pb-4 border-b border-slate-200"><i className="ph-fill ph-faders text-sky-500"></i> Ajustes Técnicos</h3>

                    {selectedBruto === 'custom' && (
                        <div className="space-y-3 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
                            <label className="op-label text-slate-600">Bruto Personalizado (cm)</label>
                            <div className="flex gap-3">
                                <input type="number" placeholder="Larg" className="op-input !py-2.5 !px-3" value={customBruto.w} onChange={e=>setCustomBruto({...customBruto, w: Number(e.target.value)})} />
                                <input type="number" placeholder="Alt" className="op-input !py-2.5 !px-3" value={customBruto.h} onChange={e=>setCustomBruto({...customBruto, h: Number(e.target.value)})} />
                            </div>
                        </div>
                    )}

                    {selectedFinal === 'custom' && (
                        <div className="space-y-3 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-sm">
                            <label className="op-label text-slate-600">Final Personalizado (cm)</label>
                            <div className="flex gap-3">
                                <input type="number" placeholder="Larg" className="op-input !py-2.5 !px-3" value={customFinal.w} onChange={e=>setCustomFinal({...customFinal, w: Number(e.target.value)})} />
                                <input type="number" placeholder="Alt" className="op-input !py-2.5 !px-3" value={customFinal.h} onChange={e=>setCustomFinal({...customFinal, h: Number(e.target.value)})} />
                            </div>
                        </div>
                    )}

                    <div className="space-y-8 pt-4">
                        <div className="space-y-3">
                            <div className="flex justify-between items-center"><label className="op-label !mb-0 text-slate-600">Sangria Comum (Bleed)</label><span className="text-xs font-mono font-bold bg-sky-100 text-sky-700 px-2 py-1 rounded-md">{margins.bleed} mm</span></div>
                            <input type="range" min="0" max="10" value={margins.bleed} onChange={e=>setMargins({...margins, bleed: Number(e.target.value)})} />
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center"><label className="op-label !mb-0 text-slate-600">Gap/Espaçamento</label><span className="text-xs font-mono font-bold bg-sky-100 text-sky-700 px-2 py-1 rounded-md">{margins.spacing} mm</span></div>
                            <input type="range" min="0" max="20" value={margins.spacing} onChange={e=>setMargins({...margins, spacing: Number(e.target.value)})} />
                        </div>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center"><label className="op-label !mb-0 text-rose-500">Pinça / Máquina</label><span className="text-xs font-mono font-bold bg-rose-100 text-rose-700 px-2 py-1 rounded-md">{margins.gripper} mm</span></div>
                            <input type="range" min="0" max="25" value={margins.gripper} onChange={e=>setMargins({...margins, gripper: Number(e.target.value)})} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Rodapé Estatístico */}
            <div className="app-metrics absolute bottom-0 left-0 w-full bg-white border-t border-slate-200 p-4 z-50 flex justify-between items-center px-10 shadow-soft">
                <div className="flex items-center gap-10">
                    <div className="flex items-baseline gap-3">
                        <span className="font-black text-sky-500 text-4xl">{Math.round(nestingResult.efficiency)}%</span>
                        <span className="text-[11px] text-slate-400 font-bold tracking-widest uppercase">Aproveitamento</span>
                    </div>
                    <div className="h-10 w-px bg-slate-200"></div>
                    <div className="flex items-baseline gap-3">
                        <span className="text-4xl font-black text-slate-800">{nestingResult.total}</span>
                        <span className="text-[11px] text-slate-400 font-bold uppercase tracking-widest">Peças na Fração F{fValue}</span>
                    </div>
                </div>
                <div className="text-right flex flex-col justify-center">
                    <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase mb-1">Corte Faca c/ Sangria (mm)</span>
                    <span className="font-mono text-xl font-bold text-slate-700">{(nestingResult.itemW * 10).toFixed(1)} × {(nestingResult.itemH * 10).toFixed(1)}</span>
                </div>
            </div>
        </div>
    );
};

export default function Imposicao() {
const [selectedBruto, setSelectedBruto] = React.useState(PRESET_BRUTOS[0].id);
    const [customBruto, setCustomBruto] = React.useState({ w: 0, h: 0 });
    const [fValue, setFValue] = React.useState(4);
    const [selectedFinal, setSelectedFinal] = React.useState(PREDEFINED_PRODUCTS[1].id);
    const [customFinal, setCustomFinal] = React.useState({ w: 0, h: 0 });
    const [margins, setMargins] = React.useState({ bleed: 3, spacing: 2, gripper: 10 });
    const [showSettings, setShowSettings] = React.useState(false);
    const [activeMenu, setActiveMenu] = React.useState(null); 

    const activeBruto = selectedBruto === 'custom' ? { ...customBruto, id: 'custom', name: 'Personalizado' } : PRESET_BRUTOS.find(b => b.id === selectedBruto);
    const activeFinal = selectedFinal === 'custom' ? { ...customFinal, id: 'custom', name: 'Personalizado' } : PREDEFINED_PRODUCTS.find(f => f.id === selectedFinal);
    const fGrid = getFGrid(activeBruto.w, activeBruto.h, fValue);
    const nestingResult = calculateNesting(fGrid.cellW, fGrid.cellH, activeFinal ? (activeFinal.wFinal/10 || activeFinal.w || 0) : 0, activeFinal ? (activeFinal.hFinal/10 || activeFinal.h || 0) : 0, margins);
return <ImposicaoView {...{ fValue, setFValue, margins, setMargins, selectedBruto, setSelectedBruto, selectedFinal, setSelectedFinal, customBruto, setCustomBruto, customFinal, setCustomFinal, activeBruto, activeFinal, fGrid, nestingResult, showSettings, setShowSettings, activeMenu, setActiveMenu }} />;
}

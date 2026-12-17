import React from "react";
import { WORKFLOW_STATES, CheckboxTag } from "./shared";

const OrdemProducaoView = ({ presetData = null }) => {
    const [currentStep, setCurrentStep] = React.useState('waiting');
    const stepIndex = WORKFLOW_STATES.findIndex(s => s.id === currentStep);

    const initialNome = presetData ? presetData.name : '';
    const initialDimW = presetData ? presetData.wFinal : '';
    const initialDimH = presetData ? presetData.hFinal : '';
    const initialMae = presetData ? presetData.mae.replace('x', ' × ') + ' cm' : '66 × 96 cm';

    return (
        <div className="w-full h-full overflow-y-auto custom-scrollbar bg-[#f8fafc] px-4 md:px-12 pt-8 pb-16">
            <div className="max-w-[1000px] mx-auto space-y-12"> 
                
                {/* Header OP */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-4">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tight flex items-center gap-4">
                            <div className="w-16 h-16 bg-slate-800 text-white rounded-2xl shadow-md flex items-center justify-center">
                                <i className="ph-bold ph-clipboard-text text-3xl"></i>
                            </div>
                            Ordem de Produção
                        </h1>
                    </div>
                    <div className="flex gap-4 w-full md:w-auto">
                        <button className="px-6 py-3.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-[15px] transition-all shadow-sm active:scale-95 flex items-center gap-2">
                            <i className="ph-bold ph-floppy-disk text-lg"></i> Rascunho
                        </button>
                        <button className="px-8 py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-[15px] transition-all shadow-md active:scale-95 flex items-center gap-2">
                            <i className="ph-bold ph-paper-plane-right text-lg"></i> Emitir OP
                        </button>
                    </div>
                </div>

                {/* Stepper Workflow */}
                <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-soft">
                    <label className="block text-center text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-10">Status do Fluxo de Trabalho</label>
                    
                    <div className="app-workflow relative flex justify-between w-full max-w-4xl mx-auto items-center">
                        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1.5 bg-slate-100 rounded-full z-0"></div>
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-brand-500 rounded-full z-0 transition-all duration-500 ease-out" 
                             style={{ width: `${(stepIndex / (WORKFLOW_STATES.length - 1)) * 100}%` }}></div>

                        {WORKFLOW_STATES.map((state, idx) => {
                            const isActive = state.id === currentStep;
                            const isPast = idx <= stepIndex;
                            return (
                                <button type="button" aria-pressed={isActive} key={state.id} onClick={() => setCurrentStep(state.id)} className="relative z-10 flex flex-col items-center cursor-pointer group">
                                    <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center transition-all duration-300 border-4
                                        ${isActive ? `${state.activeBg} ring-4 ${state.ring} border-white shadow-lg scale-110` : 
                                          isPast ? 'bg-brand-500 border-brand-500 text-white shadow-md' : 
                                          'bg-white border-slate-200 text-slate-300 group-hover:border-slate-300 group-hover:text-slate-500'}`}>
                                        <i className={`${isActive || isPast ? 'ph-fill' : 'ph-bold'} ${idx < stepIndex ? 'ph-check' : state.icon} text-xl md:text-2xl`}></i>
                                    </div>
                                    <span className={`absolute top-20 text-[9px] md:text-[10px] font-black uppercase tracking-wider text-center transition-colors w-24
                                        ${isActive ? state.activeColor : isPast ? 'text-slate-800' : 'text-slate-400 group-hover:text-slate-500'}`}>
                                        {state.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <div className="h-10"></div>
                </div>

                {/* Blocos de Formulário */}
                <div className="space-y-8">
                    
                    {/* Identificação */}
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border-t-8 border-t-blue-500 shadow-soft border border-slate-200 relative overflow-hidden bg-gradient-to-b from-blue-50/20 to-transparent">
                        <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 relative z-10"><i className="ph-fill ph-identification-card text-blue-500 text-2xl"></i> Identificação & Rastreabilidade</h3>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label text-blue-600">Nº da OP</label>
                                <input type="text" className="op-input bg-white border-blue-200 text-blue-900 font-mono text-lg font-bold placeholder-blue-300" value="#OP-202607-001" readOnly />
                            </div>
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label">Data de Entrada</label>
                                <input type="date" className="op-input" defaultValue={new Date().toISOString().split('T')[0]} />
                            </div>
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label text-red-500">Prioridade</label>
                                <select className="op-select font-bold text-slate-700">
                                    <option>Normal</option>
                                    <option className="text-amber-600">Urgente</option>
                                    <option className="text-red-600">HOT JOB</option>
                                </select>
                            </div>
                            <div className="md:col-span-8 flex flex-col">
                                <label className="op-label">Cliente / Razão Social</label>
                                <input type="text" className="op-input" placeholder="Nome do cliente ou empresa..." />
                            </div>
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label">Nº Pedido/Orçamento</label>
                                <input type="text" className="op-input font-mono" placeholder="Ex: ORC-9982" />
                            </div>
                        </div>
                    </div>

                    {/* Produto */}
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border-t-8 border-t-emerald-500 shadow-soft border border-slate-200 relative overflow-hidden bg-gradient-to-b from-emerald-50/20 to-transparent">
                        <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 relative z-10"><i className="ph-fill ph-package text-emerald-500 text-2xl"></i> Especificação do Produto</h3>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
                            <div className="md:col-span-8 flex flex-col">
                                <label className="op-label">Nome do Produto</label>
                                <input type="text" className="op-input text-lg font-bold" placeholder="Ex: Flyer Promocional A5" defaultValue={initialNome} />
                            </div>
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label text-emerald-600">Tiragem Final</label>
                                <input type="number" className="op-input bg-emerald-50 border-emerald-200 text-emerald-800 text-2xl font-black !py-2 placeholder-emerald-300" placeholder="0" />
                            </div>
                            
                            <div className="md:col-span-12 bg-white/50 p-6 rounded-[1.5rem] border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="flex flex-col">
                                    <label className="op-label flex items-center gap-2"><i className="ph-bold ph-arrows-in-line text-sm text-slate-400"></i> Dimensão Final / Fechada (mm)</label>
                                    <div className="flex items-center gap-3 mt-1">
                                        <input type="number" placeholder="Larg" defaultValue={initialDimW} className="op-input text-center font-mono text-lg" />
                                        <span className="text-slate-300 font-black text-xl">×</span>
                                        <input type="number" placeholder="Alt" defaultValue={initialDimH} className="op-input text-center font-mono text-lg" />
                                    </div>
                                </div>
                                <div className="flex flex-col">
                                    <label className="op-label flex items-center gap-2"><i className="ph-bold ph-arrows-out-line text-sm text-slate-400"></i> Dimensão Aberta (mm)</label>
                                    <div className="flex items-center gap-3 mt-1">
                                        <input type="number" placeholder="Larg" className="op-input text-center font-mono text-lg" />
                                        <span className="text-slate-300 font-black text-xl">×</span>
                                        <input type="number" placeholder="Alt" className="op-input text-center font-mono text-lg" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Material */}
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border-t-8 border-t-amber-500 shadow-soft border border-slate-200 relative overflow-hidden bg-gradient-to-b from-amber-50/20 to-transparent">
                        <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 relative z-10"><i className="ph-fill ph-stack text-amber-500 text-2xl"></i> Material</h3>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
                            <div className="md:col-span-6 flex flex-col">
                                <label className="op-label">Substrato (Papel/Mídia)</label>
                                <input list="materiais-list" className="op-input" placeholder="Selecione ou digite..." />
                                <datalist id="materiais-list">
                                    <option value="Couché Fosco"></option><option value="Couché Brilho"></option><option value="Offset"></option><option value="Supremo"></option><option value="Kraft"></option>
                                </datalist>
                            </div>
                            <div className="md:col-span-3 flex flex-col">
                                <label className="op-label">Gramatura</label>
                                <div className="relative">
                                    <input type="number" className="op-input font-bold pr-12" placeholder="250" />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">g/m²</span>
                                </div>
                            </div>
                            <div className="md:col-span-3 flex flex-col">
                                <label className="op-label">Formato (Mãe)</label>
                                <select className="op-select font-bold text-slate-700" defaultValue={initialMae}>
                                    <option>66 × 96 cm</option><option>64 × 88 cm</option><option>76 × 112 cm</option><option>61 × 86 cm</option><option>72 × 102 cm</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Cores & Verniz */}
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border-t-8 border-t-fuchsia-500 shadow-soft border border-slate-200 relative overflow-hidden bg-gradient-to-b from-fuchsia-50/20 to-transparent">
                        <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 relative z-10"><i className="ph-fill ph-palette text-fuchsia-500 text-2xl"></i> Especificação Gráfica</h3>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
                            <div className="md:col-span-4 flex flex-col">
                                <label className="op-label">Cores F/V</label>
                                <select className="op-select font-black text-lg text-slate-700">
                                    <option>4x4 (Colorido F/V)</option>
                                    <option>4x0 (Colorido Frente)</option>
                                    <option>4x1 (Cor F, P&B V)</option>
                                    <option>1x1 (P&B F/V)</option>
                                    <option>1x0 (P&B Frente)</option>
                                </select>
                            </div>
                            <div className="md:col-span-8 flex flex-col">
                                <label className="op-label">Verniz / Enobrecimento</label>
                                <input type="text" className="op-input" placeholder="Ex: Verniz Localizado UV, Verniz Total Fosco..." />
                            </div>
                        </div>
                    </div>

                    {/* Acabamento */}
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border-t-8 border-t-indigo-500 shadow-soft border border-slate-200 relative overflow-hidden bg-gradient-to-b from-indigo-50/20 to-transparent">
                        <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3 relative z-10"><i className="ph-fill ph-scissors text-indigo-500 text-2xl"></i> Acabamento</h3>
                        <div className="flex flex-wrap gap-3 relative z-10">
                            <CheckboxTag label="Corte Reto Padrão" defaultChecked={true} />
                            <CheckboxTag label="Faca Especial (Corte/Vinco)" />
                            <CheckboxTag label="Laminação BOPP Fosca" />
                            <CheckboxTag label="Laminação BOPP Brilho" />
                            <CheckboxTag label="Laminação Soft Touch" />
                            <CheckboxTag label="Hot Stamping" />
                            <CheckboxTag label="Relevo Seco" />
                            <CheckboxTag label="Grampo Canoa" />
                            <CheckboxTag label="Lombada Quadrada PUR" />
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default OrdemProducaoView;

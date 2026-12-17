import React from "react";


const PreflightView = () => {
    const [file, setFile] = React.useState(null);
    const [isDragging, setIsDragging] = React.useState(false);
    const [analysisState, setAnalysisState] = React.useState('idle'); 
    const [progress, setProgress] = React.useState(0);
    const [zoom, setZoom] = React.useState(1);
    const [activePillar, setActivePillar] = React.useState(null);
    const [showRisks, setShowRisks] = React.useState(false);
    const timerRef = React.useRef(null);
    const [previewUrl, setPreviewUrl] = React.useState('');
    React.useEffect(() => () => clearInterval(timerRef.current), []);
    React.useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            startAnalysis(e.dataTransfer.files[0]);
        }
    };

    const startAnalysis = (uploadedFile) => {
        clearInterval(timerRef.current);
        setPreviewUrl(uploadedFile.type.startsWith('image/') ? URL.createObjectURL(uploadedFile) : '');
        setFile(uploadedFile);
        setAnalysisState('analyzing');
        setProgress(0);
        setZoom(1);
        setShowRisks(false);
        
        let percent = 0;
        timerRef.current = setInterval(() => {
            percent = Math.min(100, percent + 15);
            setProgress(percent);
            if (percent === 100) {
                clearInterval(timerRef.current);
                setAnalysisState('result');
            }
        }, 400);
    };

    const reset = () => {
        setPreviewUrl('');
        setFile(null);
        setAnalysisState('idle');
    };

    // Mocks baseados no tipo de arquivo
    const isImage = file && file.type && file.type.startsWith('image/');
    const score = isImage ? 85 : 72;
    const healthStatus = score >= 80 ? 'success' : score >= 60 ? 'warning' : 'error';
    
    const pillarsData = {
        arquivo: { title: 'Arquivo', icon: isImage ? 'ph-file-image' : 'ph-file-pdf', status: 'success', details: isImage ? ['Formato Válido', 'Sem corrupção', 'Metadados EXIF OK'] : ['Versão: PDF 1.4 (PDF/X-1a)', 'TrimBox: OK', 'BleedBox: OK'] },
        conteudo: { title: 'Conteúdo', icon: 'ph-shapes', status: isImage ? 'success' : 'warning', details: isImage ? ['Camada única rasterizada'] : ['Fontes Incorporadas', 'Transparência Ativa'] },
        cor: { title: 'Cor', icon: 'ph-palette', status: isImage ? 'warning' : 'error', details: isImage ? ['Espaço de Cor: RGB (Requer Conversão)', 'Perfil: sRGB'] : ['Espaço: CMYK com objetos RGB', 'Overprint Incorreto', 'Carga de Tinta (TAC): 340%'] },
        imagens: { title: 'Imagens / Resolução', icon: 'ph-image', status: 'warning', details: isImage ? ['Resolução Efetiva: 150 DPI (Abaixo do Ideal)', 'Compressão: JPEG Max'] : ['Logo.png: 150 DPI', 'Fundo.tif: 300 DPI'] },
        producao: { title: 'Produção', icon: 'ph-printer', status: 'success', details: ['Formato compatível', 'Margens de pinça seguras'] },
    };

    const risks = isImage ? [
        { level: 'high', pilar: 'Cor', issue: 'Imagem RGB', risk: 'Perda de saturação.', action: 'Converter para CMYK.' },
        { level: 'medium', pilar: 'Resolução', issue: '150 DPI', risk: 'Bordas pixelizadas.', action: 'Aprovar com restrições.' }
    ] : [
        { level: 'high', pilar: 'Cor', issue: 'Overprint em Texto Branco', risk: 'Texto invisível na chapa.', action: 'Remover Overprint.' },
        { level: 'high', pilar: 'Cor', issue: 'Imagens RGB Inseridas', risk: 'Cores distorcidas.', action: 'Converter objetos.' }
    ];

    if (analysisState === 'idle') {
        return (
            <div className="w-full h-full overflow-y-auto custom-scrollbar bg-[#f8fafc] px-4 md:px-12 pt-8 pb-16">
                <div className="max-w-[1000px] mx-auto space-y-10">
                    <div>
                        <h1 className="text-4xl font-black text-slate-800 tracking-tight flex items-center gap-4">
                            <div className="w-14 h-14 bg-purple-500 text-white rounded-2xl shadow-md flex items-center justify-center">
                                <i className="ph-bold ph-stethoscope text-3xl"></i>
                            </div>
                            Preflight 4.0
                        </h1>
                        <p className="text-slate-500 text-lg ml-[72px] mt-1">Demonstração de preflight com resultados simulados.</p>
                    </div>

                    <div 
                        className={`w-full bg-white border-2 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center p-20 transition-all duration-300 ${isDragging ? 'border-purple-500 bg-purple-50 shadow-inner' : 'border-slate-300 hover:border-purple-400 hover:bg-slate-50 shadow-soft'}`}
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                    >
                        <div className="w-24 h-24 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-5xl mb-6 shadow-sm">
                            <i className="ph-duotone ph-cloud-arrow-up"></i>
                        </div>
                        <h3 className="text-2xl font-black text-slate-800 mb-2">Arraste o arquivo (PDF ou Imagem) aqui</h3>
                        <p className="text-slate-500 mb-8 max-w-md text-center">Selecione um arquivo para explorar um exemplo de diagnóstico e matriz de riscos.</p>
                        
                        <label className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2">
                            <i className="ph-bold ph-magnifying-glass-plus text-xl"></i> Procurar Arquivo
                            <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff" onChange={(e) => e.target.files[0] && startAnalysis(e.target.files[0])} />
                        </label>
                    </div>
                </div>
            </div>
        );
    }

    if (analysisState === 'analyzing') {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#f8fafc] pattern-dots">
                <div className="bg-white p-12 rounded-[2.5rem] shadow-float border border-slate-100 flex flex-col items-center max-w-lg w-full text-center">
                    <div className="w-24 h-24 bg-purple-50 rounded-full border-4 border-purple-100 flex items-center justify-center mb-6 animate-pulse">
                        <i className={`ph-duotone ${isImage ? 'ph-image' : 'ph-file-pdf'} text-5xl text-purple-500`}></i>
                    </div>
                    <h2 className="text-xl font-black text-slate-800 mb-6">{file?.name}</h2>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-600 transition-all duration-300 rounded-full" style={{ width: `${progress}%` }}></div>
                    </div>
                    <p className="text-slate-400 font-bold mt-4 text-sm uppercase tracking-widest">Inspecionando {isImage ? 'Pixels e Resolução' : 'Estrutura Vetorial'}...</p>
                </div>
            </div>
        );
    }

    if (analysisState === 'result') {
        return (
            <div className="w-full h-full overflow-hidden bg-[#f8fafc] pattern-dots flex flex-col relative">
                
                {/* Zoom Controls (Figma Style) */}
                <div className="absolute top-24 right-8 flex flex-col gap-2 bg-white/80 backdrop-blur rounded-xl p-1 shadow-sm border border-slate-200 z-50">
                    <button onClick={()=>setZoom(z=>Math.min(3, z+0.2))} className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"><i className="ph-bold ph-magnifying-glass-plus text-lg"></i></button>
                    <button onClick={()=>setZoom(1)} className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"><i className="ph-bold ph-corners-out text-lg"></i></button>
                    <button onClick={()=>setZoom(z=>Math.max(0.2, z-0.2))} className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"><i className="ph-bold ph-magnifying-glass-minus text-lg"></i></button>
                </div>
                
                {/* Center Object Viewer */}
                <div className="flex-1 w-full h-full flex items-center justify-center overflow-auto custom-scrollbar relative p-12">
                    <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }} className="transition-transform duration-200 ease-out flex items-center justify-center">
                        {isImage && file ? (
                            // eslint-disable-next-line @next/next/no-img-element -- Local blob URL.
                            <img src={previewUrl || undefined} alt="Prévia do arquivo enviado" className="max-w-[80vw] max-h-[80vh] object-contain drop-shadow-2xl rounded-sm" />
                        ) : (
                            <div className="w-[400px] h-[550px] bg-white shadow-2xl flex flex-col items-center justify-center border border-slate-200 relative overflow-hidden">
                                <i className="ph-duotone ph-file-pdf text-9xl text-slate-200"></i>
                                <span className="mt-4 font-bold text-slate-400 font-mono text-center px-6 break-words">{file ? file.name : 'Document'}</span>
                                <div className="absolute top-0 right-0 w-16 h-16 bg-rose-50 border-l border-b border-rose-100 flex items-center justify-center rounded-bl-3xl">
                                    <span className="font-black text-rose-500 text-xs">PDF</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom Dock (App-Style Analysis) */}
                <div className="app-toolbar absolute bottom-10 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-xl shadow-float border border-slate-200 p-2 rounded-2xl flex items-center gap-1 z-40">
                    
                    {/* Score */}
                    <div className="px-4 flex items-center gap-3 border-r border-slate-200 mr-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-black ${healthStatus === 'success' ? 'bg-emerald-500' : healthStatus === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`}>
                            {score}
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Health</span>
                            <span className="text-sm font-bold text-slate-700">{score}/100</span>
                        </div>
                    </div>
                    
                    {/* Pillars Icons */}
                    <div className="flex gap-1" onMouseLeave={() => setActivePillar(null)}>
                        {Object.entries(pillarsData).map(([key, pillar]) => (
                            <div key={key} className="relative group" onMouseEnter={() => setActivePillar(key)}>
                                <button className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all ${pillar.status === 'success' ? 'hover:bg-emerald-50 text-emerald-500' : pillar.status === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'}`}>
                                    <i className={`ph-fill ${pillar.icon}`}></i>
                                </button>
                                
                                {/* Popover Hover */}
                                <div className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-64 bg-white shadow-float border border-slate-200 rounded-2xl p-4 transition-all duration-200 origin-bottom ${activePillar === key ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
                                    <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-100 pb-2 flex items-center gap-2">
                                        <i className={`ph-fill ${pillar.icon} ${pillar.status === 'success' ? 'text-emerald-500' : pillar.status === 'warning' ? 'text-amber-500' : 'text-rose-500'}`}></i> {pillar.title}
                                    </h4>
                                    <ul className="space-y-2">
                                        {pillar.details.map((item, i) => <li key={i} className="text-xs text-slate-600 flex items-start gap-1"><i className="ph-bold ph-caret-right text-slate-400 mt-0.5"></i> <span className="leading-tight">{item}</span></li>)}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="h-8 w-px bg-slate-200 mx-2"></div>
                    
                    {/* Risks Action Button */}
                    <div className="relative group ml-1">
                        <button onClick={() => setShowRisks(!showRisks)} className={`px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${healthStatus === 'error' ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : healthStatus === 'warning' ? 'bg-amber-50 text-amber-600 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}>
                            <i className="ph-fill ph-warning-diamond text-lg"></i> {risks.length} Riscos
                        </button>
                        
                        {showRisks && (
                            <div className="absolute bottom-full right-0 mb-4 w-[340px] bg-white shadow-float border border-slate-200 rounded-2xl p-5 max-h-96 overflow-y-auto custom-scrollbar z-50">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="font-black text-slate-800 flex items-center gap-2"><i className="ph-fill ph-warning-diamond text-rose-500"></i> Matriz de Riscos</h4>
                                    <button onClick={() => setShowRisks(false)} className="text-slate-400 hover:text-slate-700"><i className="ph-bold ph-x"></i></button>
                                </div>
                                <div className="space-y-3">
                                    {risks.map((risk, idx) => (
                                        <div key={idx} className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 bg-slate-200 rounded">{risk.pilar}</span>
                                                <span className={`text-[10px] font-black uppercase tracking-wider ${risk.level === 'high' ? 'text-rose-500' : 'text-amber-500'}`}>{risk.level}</span>
                                            </div>
                                            <span className="text-sm font-bold text-slate-800 leading-tight">{risk.issue}</span>
                                            <span className="text-xs text-rose-500 leading-tight">Risco: {risk.risk}</span>
                                            <span className="text-xs text-emerald-600 font-bold leading-tight mt-1 border-t border-slate-200 pt-1">Ação: {risk.action}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <button onClick={reset} className="ml-2 w-12 h-12 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors">
                        <i className="ph-bold ph-x text-lg"></i>
                    </button>

                </div>
            </div>
        );
    }

    return null;
};

export default PreflightView;

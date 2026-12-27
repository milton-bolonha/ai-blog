import React from "react";

const BookCalculatorView = () => {
    const [calcData, setCalcData] = React.useState({ binding: 'capa-dura', interior: 'preto-branco', paper: 'branco', direction: 'esq-dir', trim: '152.4x228.6', pages: 300 });
    const [results, setResults] = React.useState(null);
    const [exportError, setExportError] = React.useState('');
    const [isGenerating, setIsGenerating] = React.useState(false);

    const updateField = (field, value) => {
        setCalcData(current => ({ ...current, [field]: value }));
        setResults(null);
        setExportError('');
    };

    const calculateDimensions = () => {
        const [w, h] = calcData.trim.split('x').map(Number);
        const pages = Number(calcData.pages);
        if (!Number.isSafeInteger(pages) || pages < 24) {
            setExportError('Informe um número inteiro de pelo menos 24 páginas.');
            return;
        }
        setExportError('');
        const paperThickness = calcData.paper === 'branco' ? 0.0572 : 0.0635; 
        const spine = pages * paperThickness;
        const bleed = 3.17;
        const hinge = calcData.binding === 'capa-dura' ? 10 : 0;
        const wrap = calcData.binding === 'capa-dura' ? 15 : 0;
        const totalHeight = h + (wrap * 2) + (bleed * 2);
        const totalWidth = (w * 2) + spine + (hinge * 2) + (wrap * 2) + (bleed * 2);

        setResults([
            { id: 1, desc: 'Capa completa', w: totalWidth.toFixed(2), h: totalHeight.toFixed(2) },
            { id: 2, desc: 'Capa (Tamanho de Acabamento)', w: (w + 5).toFixed(2), h: (h + 6).toFixed(2) },
            { id: 3, desc: 'Margem (Sangria)', w: bleed.toFixed(2), h: bleed.toFixed(2) },
            { id: 4, desc: 'Embalagem (Capa Dura)', w: wrap, h: wrap },
            { id: 5, desc: 'Articulação (Hinge)', w: hinge, h: totalHeight.toFixed(2) },
            { id: 6, desc: 'Lombada (Spine)', w: spine.toFixed(2), h: (h + 6).toFixed(2) },
            { id: 7, desc: 'Área segura da lombada', w: Math.max(0, spine - 3.17).toFixed(2), h: (h - 0.35).toFixed(2) },
            { id: 8, desc: 'Margem da lombada', w: 1.59, h: 1.59 },
            { id: 9, desc: 'Margem do código de barras', w: 6.35, h: 9.52 },
        ]);
    };

    const generatePDF = async () => {
        setIsGenerating(true);
        try {
            setExportError('');
            const { jsPDF } = await import('jspdf');
            const pdf = new jsPDF('p', 'mm', 'a4');
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(20);
            pdf.text('Dimensões da capa do livro', 15, 20);
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            pdf.text('Medidas em milímetros', 15, 30);
            results.forEach((r, index) => {
                const y = 44 + index * 12;
                pdf.text(r.desc, 15, y);
                pdf.text(String(r.w) + ' x ' + String(r.h), 150, y);
                pdf.line(15, y + 4, 195, y + 4);
            });
            const coverW = Number(results[0].w), coverH = Number(results[0].h);
            const scale = Math.min(180 / coverW, 100 / coverH);
            pdf.rect(15, 160, coverW * scale, coverH * scale);
            const spineW = Number(results[5].w) * scale;
            pdf.rect(15 + (coverW * scale - spineW) / 2, 160, spineW, coverH * scale);
            pdf.save(`blueprint-livro-${calcData.pages}p.pdf`);
        } catch (err) {
            console.error("Erro ao gerar PDF:", err);
            setExportError("Não foi possível gerar o PDF. Tente novamente.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="w-full h-full overflow-y-auto custom-scrollbar bg-[#f8fafc] px-4 md:px-12 pt-12 pb-32">
            <div className="max-w-[1200px] mx-auto">
                
                {exportError && <p role="alert" className="mb-4 text-red-700">{exportError}</p>}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-4 bg-white rounded-[2rem] p-8 shadow-soft border border-slate-200 h-fit space-y-6">
                        <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center gap-3"><i className="ph-fill ph-book-open text-indigo-500"></i> Calculadora de Livro</h2>
                        
                        <div className="flex flex-col">
                            <label htmlFor="livro-binding" className="op-label text-slate-600">Tipo de encadernação</label>
                            <select id="livro-binding" className="op-select" value={calcData.binding} onChange={e => updateField('binding', e.target.value)}>
                                <option value="capa-dura">Capa dura (Case Laminate)</option>
                                <option value="capa-comum">Capa comum (Paperback)</option>
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label htmlFor="livro-interior" className="op-label text-slate-600">Tipo de conteúdo interno</label>
                            <select id="livro-interior" className="op-select" value={calcData.interior} onChange={e => updateField('interior', e.target.value)}>
                                <option value="preto-branco">Preto e branco</option>
                                <option value="cor-premium">Cor premium</option>
                                <option value="cor-padrao">Cor padrão</option>
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label htmlFor="livro-paper" className="op-label text-slate-600">Tipo de papel</label>
                            <select id="livro-paper" className="op-select" value={calcData.paper} onChange={e => updateField('paper', e.target.value)}>
                                <option value="branco">Papel branco</option>
                                <option value="creme">Papel creme</option>
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label htmlFor="livro-trim" className="op-label text-slate-600">Dimensões finais (mm)</label>
                            <select id="livro-trim" className="op-select" value={calcData.trim} onChange={e => updateField('trim', e.target.value)}>
                                <option value="139.7x215.9">139,7 × 215,9 mm</option>
                                <option value="152.4x228.6">152,4 × 228,6 mm</option>
                                <option value="155.96x233.93">155,96 × 233,93 mm</option>
                                <option value="177.8x254">177,8 × 254 mm</option>
                                <option value="209.55x279.4">209,55 × 279,4 mm</option>
                            </select>
                        </div>
                        <div className="flex flex-col">
                            <label htmlFor="livro-pages" className="op-label text-slate-600">Número de páginas</label>
                            <input id="livro-pages" type="number" min="24" className="op-input font-bold" value={calcData.pages} onChange={e => updateField('pages', e.target.value)} />
                        </div>

                        <button onClick={calculateDimensions} className="w-full mt-4 bg-slate-800 hover:bg-slate-900 text-white font-bold py-4 rounded-xl transition-all shadow-md active:scale-95 flex justify-center items-center gap-2">
                            <i className="ph-bold ph-calculator text-xl"></i> Calcular Medidas
                        </button>
                        {results && (
                            <button onClick={generatePDF} disabled={isGenerating} className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-4 rounded-xl transition-all shadow-md active:scale-95 flex justify-center items-center gap-2 disabled:opacity-70">
                                <i className={`ph-bold ${isGenerating ? 'ph-spinner animate-spin' : 'ph-file-pdf'} text-xl`}></i> {isGenerating ? 'Gerando PDF...' : 'Baixar Blueprint (PDF)'}
                            </button>
                        )}
                    </div>

                    <div className="lg:col-span-8">
                        {results && (
                            <div id="pdf-blueprint-content" className="bg-white p-10 rounded-[2rem] shadow-soft border border-slate-200">
                                <h3 className="text-2xl font-black text-slate-800 mb-6">Especificações e Medidas (mm)</h3>
                                <table aria-label="Dimensões da capa e da lombada em milímetros" className="w-full text-sm text-left mb-10 border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-slate-500">
                                            <th className="py-3 px-2">ID</th>
                                            <th className="py-3 px-2">Descrição</th>
                                            <th className="py-3 px-2">Largura</th>
                                            <th className="py-3 px-2">Altura</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {results.map(r => (
                                            <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-2 font-bold text-slate-800"><span className="bg-slate-200 w-7 h-7 rounded-full inline-flex items-center justify-center">{r.id}</span></td>
                                                <td className="py-3 px-2 font-medium">{r.desc}</td>
                                                <td className="py-3 px-2 font-mono text-slate-600">{r.w}</td>
                                                <td className="py-3 px-2 font-mono text-slate-600">{r.h}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <svg role="img" aria-label="Diagrama da capa com a lombada central" viewBox={`0 0 ${Number(results[0].w)} ${Number(results[0].h)}`} className="w-full rounded-xl border border-slate-200">
                                    <rect width={results[0].w} height={results[0].h} fill="#eef2ff" stroke="#6366f1" />
                                    <rect x={(Number(results[0].w) - Number(results[5].w)) / 2} width={results[5].w} height={results[0].h} fill="#c7d2fe" stroke="#6366f1" />
                                    <text x="25%" y="50%" textAnchor="middle" fontSize="8" fill="#334155">Contracapa</text>
                                    <text x="75%" y="50%" textAnchor="middle" fontSize="8" fill="#334155">Capa</text>
                                </svg>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};


export default BookCalculatorView;

import React from "react";

export const PRESET_BRUTOS = [
    { id: '66x96', name: '66 × 96 cm', w: 96, h: 66 },
    { id: '64x88', name: '64 × 88 cm', w: 88, h: 64 },
    { id: '76x112', name: '76 × 112 cm', w: 112, h: 76 },
    { id: '61x86', name: '61 × 86 cm', w: 86, h: 61 },
    { id: '72x102', name: '72 × 102 cm', w: 102, h: 72 },
];

export const PREDEFINED_PRODUCTS = [
    { id: 'cartao', name: 'Cartão de Visitas', wFinal: 94, hFinal: 54, mae: '64x88', fracao: 'F4', brutoW: 440, brutoH: 320, pecasBruto: 24, yieldMae: 96, aprov: 86.5, icon: 'ph-identification-card', color: 'bg-blue-500' },
    { id: 'flyera5', name: 'Flyer A5', wFinal: 152, hFinal: 214, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 4, yieldMae: 16, aprov: 82.1, icon: 'ph-article', color: 'bg-emerald-500' },
    { id: 'folhetoa4', name: 'Folheto A4', wFinal: 214, hFinal: 301, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 2, yieldMae: 8, aprov: 81.3, icon: 'ph-newspaper', color: 'bg-indigo-500' },
    { id: 'folder', name: 'Folder Tríptico', wFinal: 301, hFinal: 214, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 2, yieldMae: 8, aprov: 81.3, icon: 'ph-map-trifold', color: 'bg-amber-500' },
    { id: 'pasta', name: 'Pasta com Bolsa', wFinal: 446, hFinal: 316, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 1, yieldMae: 4, aprov: 89.0, icon: 'ph-folder-open', color: 'bg-rose-500' },
    { id: 'envelope', name: 'Envelope Ofício', wFinal: 233, hFinal: 118, mae: '76x112', fracao: 'F4', brutoW: 380, brutoH: 560, pecasBruto: 6, yieldMae: 24, aprov: 77.5, icon: 'ph-envelope-simple', color: 'bg-cyan-500' },
    { id: 'miolo', name: 'Livro — Miolo (A5)', wFinal: 154, hFinal: 216, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 4, yieldMae: 16, aprov: 84.0, icon: 'ph-book-open', color: 'bg-purple-500' },
    { id: 'capa', name: 'Livro — Capa (A5)', wFinal: 317, hFinal: 216, mae: '66x96', fracao: 'F4', brutoW: 330, brutoH: 480, pecasBruto: 2, yieldMae: 8, aprov: 86.5, icon: 'ph-book-bookmark', color: 'bg-fuchsia-500' },
];

export const F_SERIES = [1, 2, 4, 8, 16];

export const WORKFLOW_STATES = [
    { id: 'waiting', label: 'Aguardando', icon: 'ph-clock', activeColor: 'text-slate-800', activeBg: 'bg-slate-800 text-white', ring: 'ring-slate-200' },
    { id: 'approved', label: 'Aprovado', icon: 'ph-thumbs-up', activeColor: 'text-blue-600', activeBg: 'bg-blue-600 text-white', ring: 'ring-blue-500/30' },
    { id: 'prepress', label: 'Pré-impressão', icon: 'ph-desktop', activeColor: 'text-purple-600', activeBg: 'bg-purple-600 text-white', ring: 'ring-purple-500/30' },
    { id: 'printing', label: 'Impressão', icon: 'ph-printer', activeColor: 'text-brand-600', activeBg: 'bg-brand-600 text-white', ring: 'ring-brand-500/30' },
    { id: 'finishing', label: 'Acabamento', icon: 'ph-scissors', activeColor: 'text-indigo-600', activeBg: 'bg-indigo-600 text-white', ring: 'ring-indigo-500/30' },
    { id: 'quality', label: 'Qualidade', icon: 'ph-magnifying-glass', activeColor: 'text-amber-600', activeBg: 'bg-amber-600 text-white', ring: 'ring-amber-500/30' },
    { id: 'delivered', label: 'Entregue', icon: 'ph-package', activeColor: 'text-emerald-600', activeBg: 'bg-emerald-600 text-white', ring: 'ring-emerald-500/30' },
];

// ---------------------------------------------------------
// FUNÇÕES AUXILIARES
// ---------------------------------------------------------
export const getFGrid = (w, h, fValue) => {
    let cols = 1, rows = 1;
    let currentW = Math.max(w, h), currentH = Math.min(w, h);
    let isLandscape = w >= h;
    for (let i = 0; i < Math.log2(fValue); i++) {
        if (currentW >= currentH) { currentW /= 2; if (isLandscape) cols *= 2; else rows *= 2; } 
        else { currentH /= 2; if (isLandscape) rows *= 2; else cols *= 2; }
    }
    return { cols, rows, cellW: w / cols, cellH: h / rows };
};

export const calculateNesting = (fractW, fractH, itemW, itemH, margins) => {
    const bleed = (margins.bleed || 0) / 10;
    const spacing = (margins.spacing || 0) / 10;
    const gripper = (margins.gripper || 0) / 10;
    const usableW = fractW, usableH = fractH - gripper;

    const calcFit = (w, h, iw, ih) => {
        const tw = iw + (bleed * 2), th = ih + (bleed * 2);
        const valid = iw > 0 && ih > 0 && w > 0 && h > 0 && tw + spacing > 0 && th + spacing > 0;
        let c = valid ? Math.floor((w + spacing) / (tw + spacing)) : 0;
        let r = valid ? Math.floor((h + spacing) / (th + spacing)) : 0;
        return { cols: Math.max(0, c), rows: Math.max(0, r), total: Math.max(0, c) * Math.max(0, r), itemW: tw, itemH: th };
    };

    const fit1 = calcFit(usableW, usableH, itemW, itemH);
    const fit2 = calcFit(usableW, usableH, itemH, itemW);
    let bestFit = fit1.total >= fit2.total ? 
                  { ...fit1, orientation: 'normal', originalItemW: itemW, originalItemH: itemH } : 
                  { ...fit2, orientation: 'rotated', originalItemW: itemH, originalItemH: itemW };

    return { ...bestFit, efficiency: fractW * fractH > 0 ? (bestFit.total * (itemW * itemH) / (fractW * fractH)) * 100 : 0, bleed, spacing, gripper, usableW, usableH };
};

export const CheckboxTag = ({ label, defaultChecked = false }) => {
    const [checked, setChecked] = React.useState(defaultChecked);
    return (
        <button type="button" onClick={() => setChecked(!checked)}
            className={`px-4 py-2.5 rounded-xl border-2 text-[13px] font-bold transition-all duration-200 flex items-center gap-2 min-w-0 ${
                checked 
                    ? 'bg-slate-800 border-slate-800 text-white shadow-md active:scale-95' 
                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50 active:scale-95 shadow-sm'
            }`}>
            <i className={checked ? "ph-fill ph-check-circle text-lg" : "ph-bold ph-circle text-lg"}></i>
            {label}
        </button>
    )
};

// ---------------------------------------------------------
// VIEWS (TELAS)
// ---------------------------------------------------------

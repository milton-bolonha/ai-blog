import { useState } from 'react';
import { DETAIL_LIMIT, pieceOrigin } from './imposition-geometry.mjs';

function Piece({ layout, index, number, onEdit }) {
    const { x, y } = pieceOrigin(layout, index);
    const { bleed, trimW, trimH, itemW, itemH } = layout;
    const cx = bleed + trimW / 2;
    const cy = bleed + trimH / 2;
    const radius = Math.min(trimW, trimH) / 5;
    return (
        <g transform={`translate(${x} ${y})`}>
            <rect width={itemW} height={itemH} fill="#fca5a5" fillOpacity=".3" stroke="#ef4444" strokeWidth=".2" strokeDasharray="1 1" />
            <rect x={bleed} y={bleed} width={trimW} height={trimH} fill="#bae6fd" stroke={onEdit ? '#f59e0b' : '#0ea5e9'} strokeWidth=".2" />
            <circle cx={cx} cy={cy} r={radius} fill={onEdit ? '#fef3c7' : '#e0f2fe'} stroke="#0369a1" strokeWidth=".3" />
            {onEdit ? (
                <foreignObject x={cx - radius} y={cy - radius * .6} width={2 * radius} height={1.2 * radius}>
                    <input type="number" min="1" value={number} aria-label={`Número da peça ${index + 1}`}
                        className="no-spinners h-full w-full bg-transparent p-0 text-center font-bold text-amber-800"
                        style={{ fontSize: radius * .6 }} onFocus={event => event.target.select()}
                        onChange={event => onEdit(index, event.target.value)} />
                </foreignObject>
            ) : (
                <text x={cx} y={cy} fontSize={radius} fill="#0369a1" textAnchor="middle" dominantBaseline="middle" fontWeight="bold">{number}</text>
            )}
        </g>
    );
}

function Pieces({ layout, manual, descending }) {
    const [edits, setEdits] = useState({});
    const numberAt = index => edits[index] ?? (descending ? layout.total - index : index + 1);
    function editNumber(index, raw) {
        const next = raw === '' ? '' : Number(raw);
        if (next !== '' && (!Number.isSafeInteger(next) || next < 1)) return;
        const updated = { ...edits, [index]: next };
        // At most DETAIL_LIMIT pieces reach this editor. Swap an occupied number.
        if (next !== '') {
            for (let i = 0; i < layout.total; i++) {
                if (i !== index && numberAt(i) === next) {
                    updated[i] = numberAt(index);
                    break;
                }
            }
        }
        setEdits(updated);
    }
    return Array.from({ length: layout.total }, (_, index) => (
        <Piece key={index} layout={layout} index={index} number={numberAt(index)} onEdit={manual ? editNumber : null} />
    ));
}

export default function ImpositionPreview({ sheet, grid, layout, manual, descending }) {
    const simplified = layout.total > DETAIL_LIMIT;
    return (
        <>
            <svg viewBox={`0 0 ${sheet.w} ${sheet.h}`} aria-label="Imposição na folha" className="max-h-full max-w-full drop-shadow-2xl">
                <rect width={sheet.w} height={sheet.h} fill="#f8fafc" stroke="#cbd5e1" strokeWidth=".5" />
                {Array.from({ length: grid.rows * grid.cols }, (_, index) => (
                    <rect key={index} x={(index % grid.cols) * grid.cellW} y={Math.floor(index / grid.cols) * grid.cellH}
                        width={grid.cellW} height={grid.cellH} fill="none" stroke="#94a3b8" strokeWidth=".5" strokeDasharray="2 2" />
                ))}
                <rect width={grid.cellW} height={layout.usable.y} fill="#fecdd3" />
                {simplified ? (
                    <rect x={layout.usable.x} y={layout.usable.y}
                        width={layout.cols * (layout.itemW + layout.spacing) - layout.spacing}
                        height={layout.rows * (layout.itemH + layout.spacing) - layout.spacing}
                        fill="#bae6fd" stroke="#0284c7" strokeWidth=".2" />
                ) : (
                    <Pieces key={`${layout.rows}-${layout.cols}-${manual}-${descending}`}
                        layout={layout} manual={manual} descending={descending} />
                )}
            </svg>
            {simplified && <p role="status" className="absolute top-4 left-4 max-w-[65%] rounded-lg bg-white p-2 text-sm">Prévia simplificada. A numeração individual está disponível até {DETAIL_LIMIT} peças por fração.</p>}
        </>
    );
}

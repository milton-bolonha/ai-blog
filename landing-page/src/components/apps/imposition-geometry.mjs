// The workspace and the SVG use centimeters. The margin controls use millimeters.
export const MIN_DIMENSION_CM = 0.01;
export const MAX_DIMENSION_CM = 1000;
export const DETAIL_LIMIT = 400;

export function validDimension(value) {
    return Number.isFinite(value) && value >= MIN_DIMENSION_CM && value <= MAX_DIMENSION_CM;
}

export function getFGrid(w, h, fraction) {
    let cols = 1;
    let rows = 1;
    while (cols * rows < fraction) {
        if (w / cols >= h / rows) cols *= 2;
        else rows *= 2;
    }
    return { cols, rows, cellW: w / cols, cellH: h / rows };
}

function fitPieces(usable, trimW, trimH, bleed, spacing) {
    const itemW = trimW + 2 * bleed;
    const itemH = trimH + 2 * bleed;
    // Avoid dropping a piece when a decimal division lands just below an integer.
    const cols = Math.floor((usable.w + spacing) / (itemW + spacing) + 1e-10);
    const rows = Math.floor((usable.h + spacing) / (itemH + spacing) + 1e-10);
    return { trimW, trimH, itemW, itemH, cols, rows, total: rows * cols };
}

export function calculateNesting(cell, piece, margins) {
    const bleed = margins.bleed / 10;
    const spacing = margins.spacing / 10;
    const gripper = Math.min(cell.cellH, margins.gripper / 10);
    const usable = { x: 0, y: gripper, w: cell.cellW, h: cell.cellH - gripper };
    const normal = fitPieces(usable, piece.w, piece.h, bleed, spacing);
    const rotated = fitPieces(usable, piece.h, piece.w, bleed, spacing);
    const best = normal.total >= rotated.total ? normal : rotated;
    return {
        ...best, usable, bleed, spacing,
        efficiency: 100 * best.total * piece.w * piece.h / (cell.cellW * cell.cellH),
    };
}

export function pieceOrigin(layout, index) {
    return {
        x: layout.usable.x + (index % layout.cols) * (layout.itemW + layout.spacing),
        y: layout.usable.y + Math.floor(index / layout.cols) * (layout.itemH + layout.spacing),
    };
}

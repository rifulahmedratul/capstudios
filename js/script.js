/* ========================================================================= */
/* Video Caption & Color Studio — Application Engine                         */
/* Developed by Riful Ahmed Ratul                                            */
/* ========================================================================= */

// -----------------------------------------------------------------------------
// AVATAR FALLBACK HANDLER
// -----------------------------------------------------------------------------
function handleAvatarError(imgEl) {
    if (!imgEl) return;
    imgEl.classList.add('hidden');
    const badge = document.getElementById('creator-avatar-fallback');
    if (badge) {
        badge.classList.remove('hidden');
        badge.classList.add('flex');
    }
}

// -----------------------------------------------------------------------------
// APPLICATION STATE
// -----------------------------------------------------------------------------
const defaultState = {
    topText: "আপনার OVERALL ব্যবসার",
    heroText: "REVENUE কত?",
    aspectRatio: "16:9",
    safeZoneEnabled: false,
    scene: "crimson",
    customScreenshotUrl: null,
    activePresetIndex: 0,
    presetFilter: "all",

    heroBaseColor: "#FF1E42",
    topLineColor: "#FFFFFF",
    topLineGradient: null,
    heroSolidColor: "#FF1E42",

    fillMode: "linear2", // 'linear2' | 'glossy3d' | 'solid'
    gradTop: "#FFFFFF",
    gradBottom: "#FF1E42",
    gradBalance: 50,
    glossyMid: "#FF9EB0",

    fontFamily: "Montserrat",
    heroSize: 48,
    posY: 56,

    glowEnabled: true,
    glowColor: "#FF1E42",
    glowOpacity: 48,
    glowBlur: 22,

    shadowEnabled: true,
    shadowOpacity: 88,
    shadowY: 4,
    shadowBlur: 12,

    shapeStyle: "none", // 'none' | 'left-flush' | 'pill' | 'sharp' | 'lower-44' | 'glass' | 'skewed' | 'outline'
    shapeColor: "#E51919"
};

let state = { ...defaultState };
let currentPresets = [];

// -----------------------------------------------------------------------------
// COLOR SCIENCE & HARMONY UTILITIES
// -----------------------------------------------------------------------------
function hexToRgb(hex) {
    hex = hex.replace(/^#/, '');
    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }
    const num = parseInt(hex, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

function rgbToHex(r, g, b) {
    const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function hexToHsl(hex) {
    let { r, g, b } = hexToRgb(hex);
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r:
                h = (g - b) / d + (g < b ? 6 : 0);
                break;
            case g:
                h = (b - r) / d + 2;
                break;
            case b:
                h = (r - g) / d + 4;
                break;
        }
        h /= 6;
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100)
    };
}

function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;

    if (0 <= h && h < 60) {
        r = c; g = x; b = 0;
    } else if (60 <= h && h < 120) {
        r = x; g = c; b = 0;
    } else if (120 <= h && h < 180) {
        r = 0; g = c; b = x;
    } else if (180 <= h && h < 240) {
        r = 0; g = x; b = c;
    } else if (240 <= h && h < 300) {
        r = x; g = 0; b = c;
    } else if (300 <= h && h < 360) {
        r = c; g = 0; b = x;
    }

    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function hexWithAlpha(hex, opacityPercent) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${(opacityPercent / 100).toFixed(2)})`;
}

function getRelativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const [rs, gs, bs] = [r, g, b].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getHueFriendlyName(h, s, l) {
    if (l > 94 && s < 12) return "Pure White";
    if (l < 14) return "Deep Black";
    if (s < 14) return "Neutral Silver";
    if (h >= 340 || h < 15) return "Crimson Red";
    if (h >= 15 && h < 42) return "Electric Orange";
    if (h >= 42 && h < 66) return "Gold Yellow";
    if (h >= 66 && h < 155) return "Neon Lime";
    if (h >= 155 && h < 198) return "Cyber Cyan";
    if (h >= 198 && h < 252) return "Glossy Blue";
    if (h >= 252 && h < 298) return "Royal Purple";
    return "Hot Pink";
}

// -----------------------------------------------------------------------------
// GENERATE 14 RESEARCHED PRO PRESETS
// -----------------------------------------------------------------------------
function generateAutoPresets(baseHex) {
    const hsl = hexToHsl(baseHex);
    const isNeutralWhite = hsl.s < 14 && hsl.l > 85;

    const compHue = (hsl.h + 180) % 360;
    const softPastelTop = isNeutralWhite ? "#FFFFFF" : hslToHex(hsl.h, Math.max(30, hsl.s - 25), 86);
    const specularHighlight = isNeutralWhite ? "#FFFFFF" : hslToHex(hsl.h, 100, 88);
    const deepRichCore = isNeutralWhite ? "#94A3B8" : hslToHex(hsl.h, Math.min(100, hsl.s + 6), Math.max(34, hsl.l - 12));
    const vibrantHero = isNeutralWhite ? "#38BDF8" : baseHex;

    const solidShapeFill = isNeutralWhite ? "#E51919" : hslToHex(hsl.h, Math.min(100, hsl.s), Math.min(48, Math.max(36, hsl.l)));
    const highContrastTextOnShape = getRelativeLuminance(solidShapeFill) > 0.48 ? "#090B10" : "#FFFFFF";

    let lowerStripColor;
    if (isNeutralWhite) {
        lowerStripColor = "#EF233C";
    } else if (hsl.h >= 68 && hsl.h <= 145) {
        lowerStripColor = "#E51919";
    } else if (hsl.h >= 15 && hsl.h <= 42) {
        lowerStripColor = "#00B4D8";
    } else {
        lowerStripColor = hslToHex(compHue, 86, 46);
    }

    const hueLabel = document.getElementById('hero-hue-label');
    if (hueLabel) {
        hueLabel.textContent = getHueFriendlyName(hsl.h, hsl.s, hsl.l);
    }

    currentPresets = [
        {
            id: 0,
            title: "White-to-Hero Linear",
            category: "2tone",
            badge: "2-TONE LINEAR",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "linear2",
            gradTop: "#FFFFFF",
            gradBottom: vibrantHero,
            gradBalance: 46,
            glossyMid: specularHighlight,
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 36,
            glowBlur: 18,
            shadowEnabled: true,
            shadowOpacity: 92,
            shadowY: 4,
            shadowBlur: 12,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 1,
            title: "3D Glossy Sheen",
            category: "2tone",
            badge: "3D METALLIC",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "glossy3d",
            gradTop: softPastelTop,
            gradBottom: deepRichCore,
            gradBalance: 50,
            glossyMid: specularHighlight,
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 44,
            glowBlur: 20,
            shadowEnabled: true,
            shadowOpacity: 94,
            shadowY: 5,
            shadowBlur: 14,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 2,
            title: "3D Neon Bloom",
            category: "2tone",
            badge: "3D BLOOM",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "glossy3d",
            gradTop: "#FFFFFF",
            gradBottom: vibrantHero,
            gradBalance: 52,
            glossyMid: softPastelTop,
            glowEnabled: true,
            glowColor: softPastelTop,
            glowOpacity: 68,
            glowBlur: 28,
            shadowEnabled: true,
            shadowOpacity: 88,
            shadowY: 4,
            shadowBlur: 12,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 3,
            title: "Hero Glow Bottom",
            category: "nobox",
            badge: "NO-BOX GLOW",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "solid",
            gradTop: softPastelTop,
            gradBottom: vibrantHero,
            gradBalance: 50,
            glossyMid: specularHighlight,
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 56,
            glowBlur: 24,
            shadowEnabled: true,
            shadowOpacity: 92,
            shadowY: 4,
            shadowBlur: 12,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 4,
            title: "Top-Highlight Dual",
            category: "2tone",
            badge: "DUAL LINE",
            topLineColor: vibrantHero,
            topLineGradient: { top: softPastelTop, bottom: vibrantHero },
            heroSolidColor: "#E5E7EB",
            fillMode: "linear2",
            gradTop: "#FFFFFF",
            gradBottom: "#CBD5E1",
            gradBalance: 55,
            glossyMid: "#FFFFFF",
            glowEnabled: true,
            glowColor: "#FFFFFF",
            glowOpacity: 24,
            glowBlur: 14,
            shadowEnabled: true,
            shadowOpacity: 92,
            shadowY: 4,
            shadowBlur: 12,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 5,
            title: "Satin Pastel-to-Deep",
            category: "2tone",
            badge: "SATIN 2-TONE",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "linear2",
            gradTop: softPastelTop,
            gradBottom: deepRichCore,
            gradBalance: 48,
            glossyMid: specularHighlight,
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 38,
            glowBlur: 18,
            shadowEnabled: true,
            shadowOpacity: 95,
            shadowY: 4,
            shadowBlur: 14,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 6,
            title: "Pure Editorial White",
            category: "nobox",
            badge: "EDITORIAL",
            topLineColor: "#D1D5DB",
            topLineGradient: null,
            heroSolidColor: "#FFFFFF",
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: "#E2E8F0",
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: "#FFFFFF",
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: true,
            shadowOpacity: 95,
            shadowY: 4,
            shadowBlur: 14,
            shapeStyle: "none",
            shapeColor: solidShapeFill
        },
        {
            id: 7,
            title: "Left-Flush Bar",
            category: "shapes",
            badge: "STEP ONE BAR",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: highContrastTextOnShape,
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: "#F1F5F9",
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: vibrantHero,
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: false,
            shadowOpacity: 0,
            shadowY: 0,
            shadowBlur: 0,
            shapeStyle: "left-flush",
            shapeColor: solidShapeFill
        },
        {
            id: 8,
            title: "Full Rounded Pill",
            category: "shapes",
            badge: "ROUNDED PILL",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: highContrastTextOnShape,
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: "#F1F5F9",
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: vibrantHero,
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: false,
            shadowOpacity: 0,
            shadowY: 0,
            shadowBlur: 0,
            shapeStyle: "pill",
            shapeColor: solidShapeFill
        },
        {
            id: 9,
            title: "Full Sharp Broadcast",
            category: "shapes",
            badge: "SHARP BLOCK",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: highContrastTextOnShape,
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: "#F1F5F9",
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: vibrantHero,
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: false,
            shadowOpacity: 0,
            shadowY: 0,
            shadowBlur: 0,
            shapeStyle: "sharp",
            shapeColor: solidShapeFill
        },
        {
            id: 10,
            title: "Lower 44% Strip",
            category: "shapes",
            badge: "44% STRIP",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: isNeutralWhite ? "#FFFFFF" : baseHex,
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: baseHex,
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: baseHex,
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: true,
            shadowOpacity: 82,
            shadowY: 2,
            shadowBlur: 8,
            shapeStyle: "lower-44",
            shapeColor: lowerStripColor
        },
        {
            id: 11,
            title: "Frosted Glass Badge",
            category: "shapes",
            badge: "GLASS PILL",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "solid",
            gradTop: softPastelTop,
            gradBottom: vibrantHero,
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 42,
            glowBlur: 18,
            shadowEnabled: true,
            shadowOpacity: 75,
            shadowY: 2,
            shadowBlur: 8,
            shapeStyle: "glass",
            shapeColor: vibrantHero
        },
        {
            id: 12,
            title: "Skewed Dynamic Tag",
            category: "shapes",
            badge: "-6° SKEW TAG",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: highContrastTextOnShape,
            fillMode: "solid",
            gradTop: "#FFFFFF",
            gradBottom: "#F1F5F9",
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: false,
            glowColor: vibrantHero,
            glowOpacity: 0,
            glowBlur: 0,
            shadowEnabled: false,
            shadowOpacity: 0,
            shadowY: 0,
            shadowBlur: 0,
            shapeStyle: "skewed",
            shapeColor: solidShapeFill
        },
        {
            id: 13,
            title: "Neon Outline Frame",
            category: "shapes",
            badge: "2PX FRAME",
            topLineColor: "#FFFFFF",
            topLineGradient: null,
            heroSolidColor: vibrantHero,
            fillMode: "solid",
            gradTop: softPastelTop,
            gradBottom: vibrantHero,
            gradBalance: 50,
            glossyMid: "#FFFFFF",
            glowEnabled: true,
            glowColor: vibrantHero,
            glowOpacity: 40,
            glowBlur: 16,
            shadowEnabled: true,
            shadowOpacity: 85,
            shadowY: 3,
            shadowBlur: 10,
            shapeStyle: "outline",
            shapeColor: vibrantHero
        }
    ];

    renderPresetMiniCards();
}

// -----------------------------------------------------------------------------
// RENDER 14 VISUAL MINI-CARDS IN TOP-RIGHT PANEL
// -----------------------------------------------------------------------------
function renderPresetMiniCards() {
    const container = document.getElementById('auto-presets-grid');
    if (!container) return;
    container.innerHTML = '';

    const filtered = currentPresets.filter(p => {
        if (state.presetFilter === 'all') return true;
        return p.category === state.presetFilter;
    });

    filtered.forEach((preset) => {
        const idx = preset.id;
        const isActive = state.activePresetIndex === idx;

        const card = document.createElement('div');
        card.onclick = () => applyPreset(idx);
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.onkeydown = (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                applyPreset(idx);
            }
        };

        card.className = `group cursor-pointer rounded-xl border p-2 transition-all flex flex-col justify-between gap-1.5 ${
            isActive
                ? 'bg-studio-elevated border-rose-500 ring-1 ring-rose-500/40 shadow-lg shadow-rose-500/10'
                : 'bg-studio-bg hover:bg-studio-elevated border-studio-border hover:border-white/20'
        }`;

        let miniTopStyle = `font-size: 9px; font-weight: 800; line-height: 1.1; margin-bottom: 2px; position: relative; z-index: 10; font-family: '${state.fontFamily}', 'Hind Siliguri', sans-serif;`;
        if (preset.topLineGradient) {
            miniTopStyle += `background-image: linear-gradient(180deg, ${preset.topLineGradient.top} 0%, ${preset.topLineGradient.bottom} 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;`;
        } else {
            miniTopStyle += `color: ${preset.topLineColor}; text-shadow: 0 1px 3px rgba(0,0,0,0.9);`;
        }

        let miniHeroStyle = `position: relative; z-index: 10; font-weight: 900; letter-spacing: -0.02em; line-height: 1.05; font-family: '${state.fontFamily}', 'Hind Siliguri', sans-serif;`;
        if (preset.fillMode === 'linear2') {
            miniHeroStyle += `background-image: linear-gradient(180deg, ${preset.gradTop} 0%, ${preset.gradBottom} 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;`;
        } else if (preset.fillMode === 'glossy3d') {
            miniHeroStyle += `background-image: linear-gradient(180deg, ${preset.gradTop} 0%, ${preset.glossyMid} 44%, ${preset.gradBottom} 52%, ${preset.gradTop} 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;`;
        } else {
            miniHeroStyle += `color: ${preset.heroSolidColor};`;
        }

        let miniFilters = [];
        if (preset.shadowEnabled) {
            miniFilters.push(`drop-shadow(0px 2px 4px rgba(0,0,0,0.9))`);
        }
        if (preset.glowEnabled && preset.glowOpacity > 0) {
            miniFilters.push(`drop-shadow(0px 0px 7px ${hexWithAlpha(preset.glowColor, preset.glowOpacity)})`);
        }
        if (miniFilters.length > 0) {
            miniHeroStyle += `filter: ${miniFilters.join(' ')};`;
        }

        let miniShapeHtml = '';
        let miniWrapPad = '';
        if (preset.shapeStyle === 'left-flush') {
            miniWrapPad = 'px-2 py-0.5';
            miniShapeHtml = `<span style="position: absolute; left: -60px; right: -4px; top: 0; bottom: 0; background-color: ${preset.shapeColor}; border-radius: 0 3px 3px 0; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'pill') {
            miniWrapPad = 'px-2.5 py-0.5';
            miniShapeHtml = `<span style="position: absolute; inset: 0; background-color: ${preset.shapeColor}; border-radius: 999px; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'sharp') {
            miniWrapPad = 'px-2 py-0.5';
            miniShapeHtml = `<span style="position: absolute; inset: 0; background-color: ${preset.shapeColor}; border-radius: 2px; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'lower-44') {
            miniShapeHtml = `<span style="position: absolute; left: -3px; right: -3px; bottom: 0; height: 44%; background-color: ${preset.shapeColor}; border-radius: 1px; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'glass') {
            miniWrapPad = 'px-2.5 py-0.5';
            miniShapeHtml = `<span style="position: absolute; inset: 0; background: rgba(255,255,255,0.12); backdrop-filter: blur(6px); border: 1px solid ${hexWithAlpha(preset.shapeColor, 65)}; border-radius: 999px; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'skewed') {
            miniWrapPad = 'px-2.5 py-0.5';
            miniShapeHtml = `<span style="position: absolute; inset: 0; background-color: ${preset.shapeColor}; transform: skewX(-6deg); border-radius: 3px; z-index: 0;"></span>`;
        } else if (preset.shapeStyle === 'outline') {
            miniWrapPad = 'px-2 py-0.5';
            miniShapeHtml = `<span style="position: absolute; inset: 0; border: 1.5px solid ${preset.shapeColor}; box-shadow: 0 0 8px ${hexWithAlpha(preset.shapeColor, 50)}; border-radius: 5px; z-index: 0;"></span>`;
        }

        const badgeColors = preset.category === 'shapes'
            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            : (preset.category === '2tone'
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                : 'bg-sky-500/15 text-sky-300 border-sky-500/30');

        card.innerHTML = `
            <div class="flex items-center justify-between gap-1">
                <span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${badgeColors} truncate">
                    #${idx + 1} &bull; ${preset.badge}
                </span>
                ${isActive ? '<span class="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>' : ''}
            </div>

            <div class="w-full py-2.5 px-2 rounded-lg preset-mini-stage border border-white/5 flex flex-col items-center justify-center">
                <span class="truncate max-w-full" style="${miniTopStyle}">
                    ${escapeHtml(state.topText || 'Is this video')}
                </span>
                <div class="relative inline-flex items-center justify-center max-w-full ${miniWrapPad}">
                    ${miniShapeHtml}
                    <span class="text-xs sm:text-sm truncate" style="${miniHeroStyle}">
                        ${escapeHtml(state.heroText || 'Original?')}
                    </span>
                </div>
            </div>

            <div class="text-[11px] font-bold text-white truncate group-hover:text-rose-300 transition">
                ${idx + 1}. ${preset.title}
            </div>
        `;

        container.appendChild(card);
    });
}

function setPresetFilter(filter) {
    state.presetFilter = filter;
    document.querySelectorAll('.filter-tab').forEach(btn => {
        if (btn.dataset.filter === filter) {
            btn.className = "filter-tab px-2 py-1 rounded-lg font-bold bg-rose-500 text-white transition";
        } else {
            btn.className = "filter-tab px-2 py-1 rounded-lg font-semibold text-gray-400 hover:text-white transition";
        }
    });
    renderPresetMiniCards();
}

// -----------------------------------------------------------------------------
// APPLY PRESET & CYCLE WITH < > ARROWS
// -----------------------------------------------------------------------------
function applyPreset(index) {
    const p = currentPresets[index];
    if (!p) return;

    state.activePresetIndex = index;
    state.topLineColor = p.topLineColor;
    state.topLineGradient = p.topLineGradient;
    state.heroSolidColor = p.heroSolidColor;
    state.fillMode = p.fillMode;
    state.gradTop = p.gradTop;
    state.gradBottom = p.gradBottom;
    state.gradBalance = p.gradBalance;
    state.glossyMid = p.glossyMid;

    state.glowEnabled = p.glowEnabled;
    state.glowColor = p.glowColor;
    state.glowOpacity = p.glowOpacity;
    state.glowBlur = p.glowBlur;

    state.shadowEnabled = p.shadowEnabled;
    state.shadowOpacity = p.shadowOpacity;
    state.shadowY = p.shadowY;
    state.shadowBlur = p.shadowBlur;

    state.shapeStyle = p.shapeStyle;
    state.shapeColor = p.shapeColor;

    document.getElementById('hud-preset-label').textContent = `${index + 1} / ${currentPresets.length} • ${p.title}`;
    const modeDot = document.getElementById('hud-mode-dot');
    const hudBadge = document.getElementById('hud-badge-text');

    if (p.shapeStyle !== 'none') {
        modeDot.className = 'w-2 h-2 rounded-full bg-amber-400';
        hudBadge.textContent = `${p.badge} • ${p.shapeColor}`;
        hudBadge.className = 'text-amber-300';
    } else {
        modeDot.className = 'w-2 h-2 rounded-full bg-rose-500';
        hudBadge.textContent = `${p.badge} • No Box`;
        hudBadge.className = 'text-rose-300';
    }

    syncControlsFromState();
    renderPreview();
    renderPresetMiniCards();
}

function cyclePreset(delta) {
    const total = currentPresets.length || 14;
    const nextIndex = (state.activePresetIndex + delta + total) % total;
    applyPreset(nextIndex);
}

// -----------------------------------------------------------------------------
// RENDER LIVE VIDEO PREVIEW & 1-CLICK COPY BAR
// -----------------------------------------------------------------------------
function renderPreview() {
    const topEl = document.getElementById('preview-top-line');
    const heroWrapper = document.getElementById('preview-hero-wrapper');
    const shapeEl = document.getElementById('preview-shape-layer');
    const heroEl = document.getElementById('preview-hero-text');
    const posWrapper = document.getElementById('caption-position-wrapper');

    posWrapper.style.top = `${state.posY}%`;
    const fontStack = `'${state.fontFamily}', 'Hind Siliguri', 'Noto Sans Bengali', sans-serif`;
    topEl.style.fontFamily = fontStack;
    heroEl.style.fontFamily = fontStack;

    // Scale slightly for 9:16 narrow stage while preserving visual proportions
    const ratioScale = state.aspectRatio === '9:16' ? 0.72 : 1;
    const effectiveHeroSize = Math.round(state.heroSize * ratioScale);
    topEl.style.fontSize = `${Math.max(12, Math.round(effectiveHeroSize * 0.54))}px`;
    heroEl.style.fontSize = `${effectiveHeroSize}px`;

    topEl.textContent = state.topText;
    heroEl.textContent = state.heroText || "Original?";

    if (!state.topText.trim()) {
        topEl.style.display = 'none';
    } else {
        topEl.style.display = 'block';
        if (state.topLineGradient) {
            topEl.classList.add('text-gradient-clip');
            topEl.style.backgroundImage = `linear-gradient(180deg, ${state.topLineGradient.top} 0%, ${state.topLineGradient.bottom} 100%)`;
            topEl.style.color = 'transparent';
            topEl.style.textShadow = 'none';
            topEl.style.filter = `drop-shadow(0px 3px 10px rgba(0, 0, 0, 0.92))`;
        } else {
            topEl.classList.remove('text-gradient-clip');
            topEl.style.backgroundImage = 'none';
            topEl.style.color = state.topLineColor;
            topEl.style.textShadow = '0 3px 14px rgba(0, 0, 0, 0.92)';
            topEl.style.filter = 'none';
        }
    }

    if (state.fillMode === 'linear2') {
        heroEl.classList.add('text-gradient-clip');
        heroEl.style.backgroundImage = `linear-gradient(180deg, ${state.gradTop} 0%, ${state.gradBottom} ${state.gradBalance * 1.7}%)`;
        heroEl.style.color = 'transparent';
    } else if (state.fillMode === 'glossy3d') {
        const midStop = Math.max(25, Math.min(75, state.gradBalance));
        heroEl.classList.add('text-gradient-clip');
        heroEl.style.backgroundImage = `linear-gradient(180deg, ${state.gradTop} 0%, ${state.glossyMid} ${midStop - 6}%, ${state.gradBottom} ${midStop + 3}%, ${state.gradTop} 100%)`;
        heroEl.style.color = 'transparent';
    } else {
        heroEl.classList.remove('text-gradient-clip');
        heroEl.style.backgroundImage = 'none';
        heroEl.style.color = state.heroSolidColor;
    }

    let filterChain = [];
    if (state.shadowEnabled && state.shadowOpacity > 0) {
        const alpha = (state.shadowOpacity / 100).toFixed(2);
        filterChain.push(`drop-shadow(0px ${state.shadowY}px ${state.shadowBlur}px rgba(0, 0, 0, ${alpha}))`);
    }
    if (state.glowEnabled && state.glowOpacity > 0 && state.glowBlur > 0) {
        filterChain.push(`drop-shadow(0px 0px ${state.glowBlur}px ${hexWithAlpha(state.glowColor, state.glowOpacity)})`);
    }
    heroEl.style.filter = filterChain.length > 0 ? filterChain.join(' ') : 'none';
    heroEl.style.textShadow = 'none';

    heroWrapper.style.padding = '0';
    shapeEl.className = 'hidden pointer-events-none';
    shapeEl.removeAttribute('style');

    if (state.shapeStyle !== 'none') {
        shapeEl.className = 'block pointer-events-none transition-all duration-150';
        shapeEl.style.position = 'absolute';
        shapeEl.style.zIndex = '0';

        if (state.shapeStyle === 'left-flush') {
            heroWrapper.style.padding = '6px 18px 6px 14px';
            shapeEl.style.left = '-900px';
            shapeEl.style.right = '0px';
            shapeEl.style.top = '0px';
            shapeEl.style.bottom = '0px';
            shapeEl.style.backgroundColor = state.shapeColor;
            shapeEl.style.borderRadius = '0 6px 6px 0';
            shapeEl.style.boxShadow = '0 8px 24px rgba(0,0,0,0.45)';
        } else if (state.shapeStyle === 'pill') {
            heroWrapper.style.padding = '8px 24px';
            shapeEl.style.inset = '0';
            shapeEl.style.backgroundColor = state.shapeColor;
            shapeEl.style.borderRadius = '999px';
            shapeEl.style.boxShadow = '0 8px 24px rgba(0,0,0,0.45)';
        } else if (state.shapeStyle === 'sharp') {
            heroWrapper.style.padding = '7px 18px';
            shapeEl.style.inset = '0';
            shapeEl.style.backgroundColor = state.shapeColor;
            shapeEl.style.borderRadius = '4px';
            shapeEl.style.boxShadow = '0 8px 24px rgba(0,0,0,0.45)';
        } else if (state.shapeStyle === 'lower-44') {
            shapeEl.style.left = '-8px';
            shapeEl.style.right = '-8px';
            shapeEl.style.bottom = '2px';
            shapeEl.style.height = '44%';
            shapeEl.style.backgroundColor = state.shapeColor;
            shapeEl.style.borderRadius = '2px';
            shapeEl.style.boxShadow = '0 4px 14px rgba(0,0,0,0.4)';
        } else if (state.shapeStyle === 'glass') {
            heroWrapper.style.padding = '8px 22px';
            shapeEl.style.inset = '0';
            shapeEl.style.background = 'rgba(255, 255, 255, 0.12)';
            shapeEl.style.backdropFilter = 'blur(12px)';
            shapeEl.style.webkitBackdropFilter = 'blur(12px)';
            shapeEl.style.border = `1.5px solid ${hexWithAlpha(state.shapeColor, 65)}`;
            shapeEl.style.borderRadius = '999px';
            shapeEl.style.boxShadow = `0 8px 28px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.25)`;
        } else if (state.shapeStyle === 'skewed') {
            heroWrapper.style.padding = '7px 22px';
            shapeEl.style.inset = '0';
            shapeEl.style.backgroundColor = state.shapeColor;
            shapeEl.style.transform = 'skewX(-6deg)';
            shapeEl.style.borderRadius = '6px';
            shapeEl.style.boxShadow = '0 8px 24px rgba(0,0,0,0.45)';
        } else if (state.shapeStyle === 'outline') {
            heroWrapper.style.padding = '7px 20px';
            shapeEl.style.inset = '0';
            shapeEl.style.background = 'rgba(0, 0, 0, 0.25)';
            shapeEl.style.border = `2px solid ${state.shapeColor}`;
            shapeEl.style.borderRadius = '10px';
            shapeEl.style.boxShadow = `0 0 16px ${hexWithAlpha(state.shapeColor, 55)}, inset 0 0 10px ${hexWithAlpha(state.shapeColor, 25)}`;
        }
    }

    renderMainCopyBar();
}

function renderMainCopyBar() {
    const bar = document.getElementById('main-copy-bar');
    if (!bar) return;

    const topHex = (state.fillMode === 'solid' ? state.topLineColor : state.gradTop).toUpperCase();
    const heroHex = (state.fillMode === 'solid' ? state.heroSolidColor : state.gradBottom).toUpperCase();
    const shapeHex = state.shapeColor.toUpperCase();
    const hasShape = state.shapeStyle !== 'none';

    bar.innerHTML = `
        <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="copyWithFeedback(this, '${topHex}', 'Top Color')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-card hover:bg-studio-elevated border border-studio-border hover:border-white/25 text-xs font-mono font-bold text-white transition">
                <span class="w-3 h-3 rounded-sm border border-white/30" style="background-color: ${topHex};"></span>
                <span>Top: ${topHex}</span>
            </button>

            <button type="button" onclick="copyWithFeedback(this, '${heroHex}', 'Hero Color')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-card hover:bg-studio-elevated border border-studio-border hover:border-white/25 text-xs font-mono font-bold text-white transition">
                <span class="w-3 h-3 rounded-sm border border-white/30" style="background-color: ${heroHex};"></span>
                <span>Hero: ${heroHex}</span>
            </button>

            <button type="button" onclick="copyWithFeedback(this, '${state.fontFamily}', 'Font Name')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-card hover:bg-studio-elevated border border-studio-border hover:border-white/25 text-xs font-semibold text-gray-200 transition">
                <span class="text-rose-400 font-extrabold">Aa</span>
                <span>${state.fontFamily}</span>
            </button>

            ${hasShape ? `
            <button type="button" onclick="copyWithFeedback(this, '${shapeHex}', 'Shape Color')"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-studio-card hover:bg-studio-elevated border border-amber-500/35 hover:border-amber-400 text-xs font-mono font-bold text-amber-200 transition">
                <span class="w-3 h-3 rounded-sm border border-white/30" style="background-color: ${shapeHex};"></span>
                <span>Shape: ${shapeHex}</span>
            </button>
            ` : ''}
        </div>

        <button type="button" onclick="copyFullStyleSpec(this)"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold transition shadow ml-auto">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
            </svg>
            <span>Copy Full Style Spec</span>
        </button>
    `;
}

function copyFullStyleSpec(btnEl) {
    const p = currentPresets[state.activePresetIndex] || { title: 'Custom Style' };
    const specParts = [
        `Style: ${p.title}`,
        `Font: ${state.fontFamily} (${state.heroSize}px)`,
        state.fillMode === 'solid'
            ? `Hero Solid: ${state.heroSolidColor}`
            : `Hero Gradient (${state.fillMode}): Top ${state.gradTop} -> Bottom ${state.gradBottom} (Mid ${state.gradBalance}%)`,
        `Top Context Line: ${state.topLineColor}`,
        state.glowEnabled ? `Outer Glow: ${state.glowColor} (${state.glowBlur}px)` : `Outer Glow: OFF`,
        state.shadowEnabled ? `Drop Shadow: #000000 (${state.shadowOpacity}%)` : `Drop Shadow: OFF`,
        state.shapeStyle !== 'none' ? `Shape (${state.shapeStyle}): ${state.shapeColor}` : `Shape: None`
    ];
    copyWithFeedback(btnEl, specParts.join(' | '), 'Full Style Spec');
}

// -----------------------------------------------------------------------------
// REELS / SHORTS SAFE-ZONE OVERLAY TOGGLE & RENDERING
// -----------------------------------------------------------------------------
function toggleSafeZone() {
    if (!state.safeZoneEnabled) {
        state.safeZoneEnabled = true;
        if (state.aspectRatio !== '9:16') {
            setAspectRatio('9:16');
            showToast('9:16 Reels Safe-Zone ON (YT Shorts • IG Reels • TikTok)');
        } else {
            showToast('Reels / Shorts Safe-Zone Overlay ON');
        }
    } else {
        state.safeZoneEnabled = false;
        showToast('Safe-Zone Overlay OFF');
    }
    updateSafeZoneUI();
}

function updateSafeZoneUI() {
    const btn = document.getElementById('btn-safe-zone');
    const overlay = document.getElementById('safe-zone-overlay');
    const layout916 = document.getElementById('safe-zone-916-layout');
    const layout169 = document.getElementById('safe-zone-169-layout');
    const hintPill = document.getElementById('paste-hint-pill');

    if (state.safeZoneEnabled) {
        btn.className = "px-2.5 py-1 rounded-lg font-extrabold bg-red-500/20 text-red-300 border border-red-500/50 shadow transition inline-flex items-center gap-1";
        overlay.classList.remove('hidden');

        if (state.aspectRatio === '9:16') {
            layout916.classList.remove('hidden');
            layout169.classList.add('hidden');
        } else {
            layout916.classList.add('hidden');
            layout169.classList.remove('hidden');
        }
        if (hintPill) hintPill.classList.add('hidden');
    } else {
        btn.className = "px-2.5 py-1 rounded-lg font-bold text-gray-300 hover:text-white hover:bg-red-500/15 border border-transparent transition inline-flex items-center gap-1";
        overlay.classList.add('hidden');
        if (hintPill && !state.customScreenshotUrl) {
            hintPill.classList.remove('hidden');
        }
    }
}

// -----------------------------------------------------------------------------
// CLIPBOARD SCREENSHOT PASTE (CTRL+V / WIN+SHIFT+S), DRAG-DROP & UPLOAD
// -----------------------------------------------------------------------------
function loadImageBlobAsBackground(blob, sourceLabel) {
    const reader = new FileReader();
    reader.onload = function(e) {
        state.customScreenshotUrl = e.target.result;
        const customImg = document.getElementById('custom-bg-image');
        const customScrim = document.getElementById('custom-bg-scrim');
        const micGraphic = document.getElementById('mic-graphic');
        const hintPill = document.getElementById('paste-hint-pill');

        customImg.src = state.customScreenshotUrl;
        customImg.classList.remove('hidden');
        customScrim.classList.remove('hidden');
        micGraphic.classList.add('hidden');
        if (hintPill) hintPill.classList.add('hidden');

        ['crimson', 'dark', 'hoodie'].forEach(s => {
            const btn = document.getElementById(`btn-scene-${s}`);
            btn.className = "px-2 py-1 rounded-lg font-medium text-gray-400 hover:text-white transition";
        });

        showToast(sourceLabel || 'Screenshot pasted! Previewing on your frame.');
    };
    reader.readAsDataURL(blob);
}

window.addEventListener('paste', function(e) {
    const items = (e.clipboardData || (e.originalEvent && e.originalEvent.clipboardData))?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            if (blob) {
                e.preventDefault();
                loadImageBlobAsBackground(blob, 'Screenshot pasted! Previewing on your frame.');
                return;
            }
        }
    }
});

async function triggerClipboardPaste() {
    if (navigator.clipboard && navigator.clipboard.read) {
        try {
            const clipboardItems = await navigator.clipboard.read();
            for (const item of clipboardItems) {
                const imageType = item.types.find(t => t.startsWith('image/'));
                if (imageType) {
                    const blob = await item.getType(imageType);
                    loadImageBlobAsBackground(blob, 'Screenshot pasted! Previewing on your frame.');
                    return;
                }
            }
            showToast('No image in clipboard — take a screenshot (Win+Shift+S) and press Ctrl+V.');
        } catch (err) {
            showToast('Press Ctrl+V on your keyboard to paste your copied screenshot.');
        }
    } else {
        showToast('Press Ctrl+V anywhere on this page to paste your screenshot.');
    }
}

function handleDragOver(e) {
    e.preventDefault();
    document.getElementById('drop-zone-wrapper').classList.add('drag-active');
}

function handleDragLeave(e) {
    e.preventDefault();
    document.getElementById('drop-zone-wrapper').classList.remove('drag-active');
}

function handleDrop(e) {
    e.preventDefault();
    document.getElementById('drop-zone-wrapper').classList.remove('drag-active');
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files[0] && files[0].type.startsWith('image/')) {
        loadImageBlobAsBackground(files[0], 'Frame dropped! Previewing on your frame.');
    }
}

function handleFileUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (file) {
        loadImageBlobAsBackground(file, 'Frame uploaded! Previewing on your frame.');
    }
}

// -----------------------------------------------------------------------------
// CONTROLS & INTERACTION HANDLERS
// -----------------------------------------------------------------------------
function setHeroBaseColor(hex) {
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
    state.heroBaseColor = hex.toUpperCase();
    document.getElementById('picker-hero-base').value = state.heroBaseColor;
    document.getElementById('hex-hero-base').value = state.heroBaseColor;

    document.querySelectorAll('.swatch-btn').forEach(btn => {
        const bg = rgbStringToHex(btn.style.backgroundColor);
        btn.style.borderColor = (bg === state.heroBaseColor) ? '#FFFFFF' : 'transparent';
    });

    generateAutoPresets(state.heroBaseColor);
    applyPreset(state.activePresetIndex < 14 ? state.activePresetIndex : 0);
}

function handleManualHexInput(target, value) {
    let clean = value.trim();
    if (!clean.startsWith('#')) clean = '#' + clean;
    if (/^#[0-9A-Fa-f]{6}$/.test(clean) && target === 'heroBase') {
        setHeroBaseColor(clean);
    }
}

function changeFillMode(mode) {
    state.fillMode = mode;
    const balRow = document.getElementById('gradient-balance-row');
    if (mode === 'solid') {
        balRow.style.opacity = '0.4';
        balRow.style.pointerEvents = 'none';
    } else {
        balRow.style.opacity = '1';
        balRow.style.pointerEvents = 'auto';
    }
    renderPreview();
}

function updateManualGradient() {
    state.gradTop = document.getElementById('picker-top-grad').value.toUpperCase();
    state.gradBottom = document.getElementById('picker-bottom-grad').value.toUpperCase();
    state.heroSolidColor = state.gradBottom;
    state.gradBalance = parseInt(document.getElementById('slider-grad-balance').value, 10);

    document.getElementById('label-top-grad').textContent = state.gradTop;
    document.getElementById('label-bottom-grad').textContent = state.gradBottom;
    document.getElementById('val-grad-balance').textContent = `${state.gradBalance}%`;

    renderPreview();
}

function setFontFamily(fontName) {
    state.fontFamily = fontName;
    document.getElementById('select-font-family').value = fontName;
    renderPreview();
    renderPresetMiniCards();
}

function updateSizeAndPosition() {
    state.heroSize = parseInt(document.getElementById('slider-hero-size').value, 10);
    state.posY = parseInt(document.getElementById('slider-pos-y').value, 10);
    document.getElementById('val-hero-size').textContent = `${state.heroSize}px`;
    document.getElementById('val-pos-y').textContent = `${state.posY}%`;
    renderPreview();
}

function updateGlowShadowShape() {
    state.glowEnabled = document.getElementById('toggle-glow').checked;
    state.shadowEnabled = document.getElementById('toggle-shadow').checked;
    state.glowBlur = parseInt(document.getElementById('slider-glow-blur').value, 10);
    state.shadowOpacity = parseInt(document.getElementById('slider-shadow-opacity').value, 10);

    document.getElementById('val-glow-blur').textContent = `${state.glowBlur}px`;
    document.getElementById('val-shadow-opacity').textContent = `${state.shadowOpacity}%`;

    state.shapeStyle = document.getElementById('select-shape-style').value;
    state.shapeColor = document.getElementById('picker-shape-color').value.toUpperCase();
    document.getElementById('label-shape-color').textContent = state.shapeColor;

    const shapeRow = document.getElementById('shape-color-row');
    if (state.shapeStyle === 'none') {
        shapeRow.style.opacity = '0.45';
        shapeRow.style.pointerEvents = 'none';
    } else {
        shapeRow.style.opacity = '1';
        shapeRow.style.pointerEvents = 'auto';
    }

    renderPreview();
}

function syncControlsFromState() {
    document.getElementById('select-fill-mode').value = state.fillMode;
    document.getElementById('picker-top-grad').value = state.gradTop;
    document.getElementById('picker-bottom-grad').value = state.gradBottom;
    document.getElementById('label-top-grad').textContent = state.gradTop;
    document.getElementById('label-bottom-grad').textContent = state.gradBottom;
    document.getElementById('slider-grad-balance').value = state.gradBalance;
    document.getElementById('val-grad-balance').textContent = `${state.gradBalance}%`;

    const balRow = document.getElementById('gradient-balance-row');
    balRow.style.opacity = state.fillMode === 'solid' ? '0.4' : '1';
    balRow.style.pointerEvents = state.fillMode === 'solid' ? 'none' : 'auto';

    document.getElementById('toggle-glow').checked = state.glowEnabled;
    document.getElementById('toggle-shadow').checked = state.shadowEnabled;
    document.getElementById('slider-glow-blur').value = state.glowBlur;
    document.getElementById('slider-shadow-opacity').value = state.shadowOpacity;
    document.getElementById('val-glow-blur').textContent = `${state.glowBlur}px`;
    document.getElementById('val-shadow-opacity').textContent = `${state.shadowOpacity}%`;

    document.getElementById('select-shape-style').value = state.shapeStyle;
    document.getElementById('picker-shape-color').value = state.shapeColor;
    document.getElementById('label-shape-color').textContent = state.shapeColor;

    const shapeRow = document.getElementById('shape-color-row');
    shapeRow.style.opacity = state.shapeStyle === 'none' ? '0.45' : '1';
    shapeRow.style.pointerEvents = state.shapeStyle === 'none' ? 'none' : 'auto';
}

function applySampleCaption(top, hero) {
    state.topText = top;
    state.heroText = hero;
    document.getElementById('input-top-text').value = top;
    document.getElementById('input-hero-text').value = hero;
    renderPreview();
    renderPresetMiniCards();
}

function updateTextInputs() {
    state.topText = document.getElementById('input-top-text').value;
    state.heroText = document.getElementById('input-hero-text').value;
    renderPreview();
    renderPresetMiniCards();
}

function setScene(scene) {
    state.scene = scene;
    state.customScreenshotUrl = null;

    const customImg = document.getElementById('custom-bg-image');
    const customScrim = document.getElementById('custom-bg-scrim');
    const micGraphic = document.getElementById('mic-graphic');
    const hintPill = document.getElementById('paste-hint-pill');

    customImg.src = '';
    customImg.classList.add('hidden');
    customScrim.classList.add('hidden');
    micGraphic.classList.remove('hidden');
    if (hintPill && !state.safeZoneEnabled) {
        hintPill.classList.remove('hidden');
    }

    const stage = document.getElementById('video-stage');
    stage.classList.remove('bg-scene-crimson', 'bg-scene-dark', 'bg-scene-hoodie');
    stage.classList.add(`bg-scene-${scene}`);

    ['crimson', 'dark', 'hoodie'].forEach(s => {
        const btn = document.getElementById(`btn-scene-${s}`);
        btn.className = (s === scene)
            ? "px-2 py-1 rounded-lg font-semibold bg-studio-elevated text-white shadow transition"
            : "px-2 py-1 rounded-lg font-medium text-gray-400 hover:text-white transition";
    });
}

function setAspectRatio(ratio) {
    state.aspectRatio = ratio;
    const stage = document.getElementById('video-stage');
    const btn169 = document.getElementById('btn-ratio-169');
    const btn916 = document.getElementById('btn-ratio-916');
    const posWrapper = document.getElementById('caption-position-wrapper');
    const prevBtn = document.getElementById('btn-prev-preset');
    const nextBtn = document.getElementById('btn-next-preset');

    if (ratio === '9:16') {
        stage.classList.remove('w-full', 'h-72', 'sm:h-[365px]');
        stage.classList.add('w-64', 'sm:w-[270px]', 'h-[430px]', 'sm:h-[475px]');
        btn916.className = "px-2.5 py-1 rounded-lg font-semibold bg-studio-elevated text-white shadow transition";
        btn169.className = "px-2.5 py-1 rounded-lg font-medium text-gray-400 hover:text-white transition";

        posWrapper.classList.remove('px-12');
        posWrapper.classList.add('px-5');
        prevBtn.className = "absolute left-1.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/75 hover:bg-rose-500 text-white border border-white/25 hover:border-rose-400 backdrop-blur-md flex items-center justify-center shadow-2xl transition transform active:scale-90";
        nextBtn.className = "absolute right-1.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/75 hover:bg-rose-500 text-white border border-white/25 hover:border-rose-400 backdrop-blur-md flex items-center justify-center shadow-2xl transition transform active:scale-90";
    } else {
        stage.classList.remove('w-64', 'sm:w-[270px]', 'h-[430px]', 'sm:h-[475px]');
        stage.classList.add('w-full', 'h-72', 'sm:h-[365px]');
        btn169.className = "px-2.5 py-1 rounded-lg font-semibold bg-studio-elevated text-white shadow transition";
        btn916.className = "px-2.5 py-1 rounded-lg font-medium text-gray-400 hover:text-white transition";

        posWrapper.classList.remove('px-5');
        posWrapper.classList.add('px-12');
        prevBtn.className = "absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-rose-500 text-white border border-white/25 hover:border-rose-400 backdrop-blur-md flex items-center justify-center shadow-2xl transition transform active:scale-90";
        nextBtn.className = "absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-black/75 hover:bg-rose-500 text-white border border-white/25 hover:border-rose-400 backdrop-blur-md flex items-center justify-center shadow-2xl transition transform active:scale-90";
    }

    updateSafeZoneUI();
    renderPreview();
}

function resetToDefault() {
    state = { ...defaultState };
    document.getElementById('input-top-text').value = state.topText;
    document.getElementById('input-hero-text').value = state.heroText;
    document.getElementById('slider-hero-size').value = state.heroSize;
    document.getElementById('slider-pos-y').value = state.posY;
    document.getElementById('val-hero-size').textContent = `${state.heroSize}px`;
    document.getElementById('val-pos-y').textContent = `${state.posY}%`;
    setFontFamily('Montserrat');
    setAspectRatio('16:9');
    updateSafeZoneUI();
    setScene('crimson');
    setPresetFilter('all');
    setHeroBaseColor('#FF1E42');
    showToast('Studio reset to default');
}

// -----------------------------------------------------------------------------
// CLIPBOARD TEXT COPY WITH BUTTON BADGE FEEDBACK
// -----------------------------------------------------------------------------
function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
    } catch (err) {}
    document.body.removeChild(textarea);
}

function copyWithFeedback(btnEl, text, label) {
    if (!text) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
    } else {
        fallbackCopyText(text);
    }

    if (btnEl) {
        const originalHtml = btnEl.innerHTML;
        btnEl.innerHTML = `<span class="text-emerald-300 font-extrabold">✓ Copied!</span>`;
        setTimeout(() => {
            btnEl.innerHTML = originalHtml;
        }, 1100);
    }
    showToast(`Copied ${label}: ${text}`);
}

let toastTimer;
function showToast(msg) {
    const toast = document.getElementById('studio-toast');
    if (!toast) return;
    document.getElementById('studio-toast-msg').textContent = msg;
    toast.classList.remove('translate-y-20', 'opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 2300);
}

function rgbStringToHex(rgb) {
    const match = rgb.match(/\d+/g);
    if (!match) return '';
    return rgbToHex(parseInt(match[0], 10), parseInt(match[1], 10), parseInt(match[2], 10));
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[m]));
}

// Keyboard Arrow Support (< / >) when not typing in an input
document.addEventListener('keydown', function(e) {
    const tag = document.activeElement && document.activeElement.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'ArrowLeft') {
        e.preventDefault();
        cyclePreset(-1);
    } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        cyclePreset(1);
    }
});

// Initialize Studio Safely
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setHeroBaseColor('#FF1E42'));
} else {
    setHeroBaseColor('#FF1E42');
}

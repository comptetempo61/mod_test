// ============================================
//  Reality Elements - mod Sandboxels
//  5 nouveaux éléments : Mithril, Poussière d'étoile,
//  Slime arc-en-ciel, Feu glacé, Cristal ardent
// ============================================

// --- Mithril : métal bleu très conducteur et solide ---
elements.mithril = {
    name: "Mithril",
    color: ["#9fd8ff", "#c6ecff", "#7fb8e6"],
    behavior: behaviors.WALL,
    category: "solids",
    state: "solid",
    density: 3500,
    conduct: 0.95,
    hardness: 0.9,
    tempHigh: 2500,
    stateHigh: "molten_steel",
};

// --- Poussière d'étoile : poudre brillante, s'enflamme à haute température ---
elements.poussiere_etoile = {
    name: "Poussière d'étoile",
    color: ["#fff6a8", "#ffe066", "#ffffff", "#ffd1fb"],
    behavior: behaviors.POWDER,
    category: "powders",
    state: "solid",
    density: 1400,
    tempHigh: 800,
    stateHigh: "fire",
    reactions: {
        "water": { elem1: null, elem2: "bubble", chance: 0.05 },
    },
};

// --- Slime arc-en-ciel : liquide visqueux multicolore ---
elements.slime_arc_en_ciel = {
    name: "Slime arc-en-ciel",
    color: ["#ff4d4d", "#ffa64d", "#ffee4d", "#4dff6a", "#4dc3ff", "#a64dff"],
    behavior: behaviors.LIQUID,
    category: "liquids",
    state: "liquid",
    density: 1300,
    viscosity: 3000,
    tempHigh: 150,
    stateHigh: "steam",
    tempLow: -20,
    stateLow: "ice",
};

// --- Feu glacé : gaz qui refroidit tout ce qu'il touche ---
elements.feu_glace = {
    name: "Feu glacé",
    color: ["#b3f0ff", "#7fdcff", "#e6fbff"],
    behavior: behaviors.GAS,
    category: "energy",
    state: "gas",
    density: 0.5,
    temp: -120,
    tick: function (pixel) {
        for (var i = 0; i < adjacentCoords.length; i++) {
            var x = pixel.x + adjacentCoords[i][0];
            var y = pixel.y + adjacentCoords[i][1];
            var p = pixelMap[x] && pixelMap[x][y];
            if (!p || p.element === "feu_glace") continue;
            if (Math.random() < 0.3) {
                p.temp -= 25;
                pixelTempCheck(p);
            }
        }
        if (Math.random() < 0.02) {
            deletePixel(pixel.x, pixel.y);
        }
    },
};

// --- Cristal ardent : bloc fixe qui chauffe ses voisins ---
elements.cristal_ardent = {
    name: "Cristal ardent",
    color: ["#ff5a1f", "#ff8c3a", "#ffc266"],
    behavior: behaviors.WALL,
    category: "solids",
    state: "solid",
    density: 2600,
    temp: 600,
    insulate: false,
    tick: function (pixel) {
        pixel.temp = 600; // reste toujours chaud
        for (var i = 0; i < adjacentCoords.length; i++) {
            var x = pixel.x + adjacentCoords[i][0];
            var y = pixel.y + adjacentCoords[i][1];
            var p = pixelMap[x] && pixelMap[x][y];
            if (!p || p.element === "cristal_ardent") continue;
            if (Math.random() < 0.3) {
                p.temp += 25;
                pixelTempCheck(p);
            }
        }
    },
};

// Message de chargement
if (typeof logMessage === "function") {
    logMessage("Reality Elements chargé : 5 nouveaux éléments !");
}

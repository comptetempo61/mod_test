// =====================================================================
//  Reality Elements v2 - mod Sandboxels
//  - 5 éléments de base (Mithril, Poussière d'étoile, Slime arc-en-ciel,
//    Feu glacé, Cristal ardent)
//  - 12 nouveaux gaz
//  - 140+ machines (transmuteurs, émetteurs et absorbeurs de gaz,
//    mélangeurs de réactions, réchauffeurs, refroidisseurs)
//  - Console JavaScript en jeu (touche F2 ou bouton </> en bas à gauche)
// =====================================================================

(function () {
"use strict";

// ---------------------------------------------------------------
//  1. ÉLÉMENTS DE BASE
// ---------------------------------------------------------------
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

// ---------------------------------------------------------------
//  2. UTILITAIRES
// ---------------------------------------------------------------
function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    var a = s * Math.min(l, 1 - l);
    function f(n) {
        var k = (n + h / 30) % 12;
        var c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * c).toString(16).padStart(2, "0");
    }
    return "#" + f(0) + f(8) + f(4);
}

function voisins(pixel) {
    var r = [];
    for (var i = 0; i < adjacentCoords.length; i++) {
        var x = pixel.x + adjacentCoords[i][0];
        var y = pixel.y + adjacentCoords[i][1];
        var p = pixelMap[x] && pixelMap[x][y];
        if (p) r.push(p);
    }
    return r;
}

var FR = {
    water: "eau", steam: "vapeur", ice: "glace", snow: "neige", sand: "sable",
    glass: "verre", dirt: "terre", mud: "boue", clay: "argile", brick: "brique",
    stone: "pierre", gravel: "gravier", rock: "roche", dust: "poussière",
    wood: "bois", charcoal: "charbon de bois", coal: "charbon", sawdust: "sciure",
    ash: "cendre", iron: "fer", steel: "acier", rust: "rouille", copper: "cuivre",
    gold: "or", silver: "argent", lead: "plomb", zinc: "zinc", tin: "étain",
    salt: "sel", salt_water: "eau salée", sugar: "sucre", sugar_water: "eau sucrée",
    oil: "huile", slime: "slime", acid: "acide", bleach: "javel", ammonia: "ammoniac",
    chlorine: "chlore", hydrogen: "hydrogène", oxygen: "oxygène", nitrogen: "azote",
    methane: "méthane", helium: "hélium", neon: "néon", argon: "argon",
    carbon_dioxide: "CO2", ozone: "ozone", propane: "propane", smoke: "fumée",
    fire: "feu", flour: "farine", dough: "pâte", lava: "lave", cloud: "nuage",
    mercury: "mercure", dirty_water: "eau sale",
};
function lab(x) {
    if (FR[x]) return FR[x];
    if (elements[x] && elements[x].name && /^gaz_/.test(x)) return elements[x].name.toLowerCase();
    return String(x).replace(/_/g, " ");
}

// ---------------------------------------------------------------
//  3. NOUVEAUX GAZ
// ---------------------------------------------------------------
var CUSTOM_GASES = [
    ["gaz_toxique",    "Gaz toxique",     ["#7ad32a", "#5fb81d"], 1.2],
    ["gaz_hilarant",   "Gaz hilarant",    ["#fff59d", "#ffe97a"], 0.9],
    ["gaz_cryo",       "Gaz cryo",        ["#bdefff", "#8fdcff"], 1.0],
    ["gaz_ardent",     "Gaz ardent",      ["#ff9a3c", "#ff7a1a"], 0.6],
    ["gaz_nebuleux",   "Gaz nébuleux",    ["#b388ff", "#9c6bff"], 0.8],
    ["gaz_etoile",     "Gaz d'étoile",    ["#fff3b0", "#ffffff"], 0.4],
    ["gaz_acide",      "Gaz acide",       ["#d4e157", "#c0ca33"], 1.4],
    ["gaz_magique",    "Gaz magique",     ["#ff80ab", "#f06292"], 0.7],
    ["gaz_sombre",     "Gaz sombre",      ["#3b2a52", "#2a1c3d"], 1.1],
    ["gaz_lumineux",   "Gaz lumineux",    ["#fffde7", "#fff9c4"], 0.5],
    ["gaz_radioactif", "Gaz radioactif",  ["#39ff14", "#2ee00f"], 1.3],
    ["gaz_fumigene",   "Gaz fumigène",    ["#9e9e9e", "#bdbdbd"], 1.0],
];

CUSTOM_GASES.forEach(function (g) {
    elements[g[0]] = {
        name: g[1],
        color: g[2],
        behavior: behaviors.GAS,
        category: "gases",
        state: "gas",
        density: g[3],
    };
});

// gaz ardent : chauffe ; gaz cryo : refroidit
function thermalGasTick(delta) {
    return function (pixel) {
        var v = voisins(pixel);
        for (var i = 0; i < v.length; i++) {
            if (Math.random() < 0.2) {
                v[i].temp += delta;
                pixelTempCheck(v[i]);
            }
        }
    };
}
elements.gaz_ardent.tick = thermalGasTick(15);
elements.gaz_cryo.tick = thermalGasTick(-15);
// gaz acide : rouille le fer
elements.gaz_acide.reactions = {
    "iron": { elem2: "rust", chance: 0.02 },
};

// ---------------------------------------------------------------
//  4. FEU GLACÉ ET CRISTAL ARDENT
// ---------------------------------------------------------------
elements.feu_glace = {
    name: "Feu glacé",
    color: ["#b3f0ff", "#7fdcff", "#e6fbff"],
    behavior: behaviors.GAS,
    category: "energy",
    state: "gas",
    density: 0.5,
    temp: -120,
    tick: function (pixel) {
        var v = voisins(pixel);
        for (var i = 0; i < v.length; i++) {
            if (v[i].element === "feu_glace") continue;
            if (Math.random() < 0.3) {
                v[i].temp -= 25;
                pixelTempCheck(v[i]);
            }
        }
        if (Math.random() < 0.02) deletePixel(pixel.x, pixel.y);
    },
};

elements.cristal_ardent = {
    name: "Cristal ardent",
    color: ["#ff5a1f", "#ff8c3a", "#ffc266"],
    behavior: behaviors.WALL,
    category: "solids",
    state: "solid",
    density: 2600,
    temp: 600,
    tick: function (pixel) {
        pixel.temp = 600;
        var v = voisins(pixel);
        for (var i = 0; i < v.length; i++) {
            if (v[i].element === "cristal_ardent") continue;
            if (Math.random() < 0.3) {
                v[i].temp += 25;
                pixelTempCheck(v[i]);
            }
        }
    },
};

// ---------------------------------------------------------------
//  5. CONSTRUCTEURS DE MACHINES
//     (aussi utilisables depuis la console : addTransmuteur, etc.)
// ---------------------------------------------------------------
function baseMachine(name, color, desc, tick) {
    return {
        name: name,
        color: color,
        behavior: behaviors.WALL,
        category: "machines",
        state: "solid",
        density: 7000,
        desc: desc,
        tick: tick,
    };
}

// Transforme tout élément A voisin en élément B
function mkTransmuteur(A, B, color, chance) {
    chance = chance || 0.2;
    return baseMachine(
        "Transmuteur " + lab(A) + " > " + lab(B), color,
        "Transforme " + lab(A) + " en " + lab(B) + " au contact.",
        function (pixel) {
            if (!elements[B]) return;
            var v = voisins(pixel);
            for (var i = 0; i < v.length; i++) {
                if (v[i].element === A && Math.random() < chance) changePixel(v[i], B);
            }
        }
    );
}

// Fabrique du gaz autour de la machine
function mkEmetteur(gaz, color, chance) {
    chance = chance || 0.08;
    return baseMachine(
        "Émetteur de " + lab(gaz), color,
        "Produit du gaz : " + lab(gaz) + ".",
        function (pixel) {
            if (Math.random() > chance || !elements[gaz]) return;
            var c = adjacentCoords[Math.floor(Math.random() * adjacentCoords.length)];
            var x = pixel.x + c[0], y = pixel.y + c[1];
            if (isEmpty(x, y)) createPixel(gaz, x, y);
        }
    );
}

// Détruit le gaz voisin
function mkAbsorbeur(gaz, color, chance) {
    chance = chance || 0.5;
    return baseMachine(
        "Absorbeur de " + lab(gaz), color,
        "Absorbe le gaz : " + lab(gaz) + ".",
        function (pixel) {
            var v = voisins(pixel);
            for (var i = 0; i < v.length; i++) {
                if (v[i].element === gaz && Math.random() < chance) deletePixel(v[i].x, v[i].y);
            }
        }
    );
}

// A + B  ->  C (+ D à la place de B, sinon B disparaît)
function mkMelangeur(A, B, C, D, color, chance) {
    chance = chance || 0.25;
    var nom = "Mélangeur " + lab(A) + " + " + lab(B);
    return baseMachine(
        nom, color,
        lab(A) + " + " + lab(B) + " donne " + lab(C) + (D ? " et " + lab(D) : "") + ".",
        function (pixel) {
            if (Math.random() > chance) return;
            var v = voisins(pixel), a = null, b = null;
            for (var i = 0; i < v.length; i++) {
                var p = v[i];
                if (!a && p.element === A) { a = p; continue; }
                if (!b && p.element === B) { b = p; }
            }
            if (a && b) {
                if (elements[C]) changePixel(a, C);
                if (D && elements[D]) changePixel(b, D);
                else deletePixel(b.x, b.y);
            }
        }
    );
}

// Chauffe ou refroidit les voisins
function mkThermique(delta, name, color) {
    return baseMachine(
        name, color,
        (delta > 0 ? "Chauffe" : "Refroidit") + " les voisins (" + (delta > 0 ? "+" : "") + delta + " par tick).",
        function (pixel) {
            var v = voisins(pixel);
            for (var i = 0; i < v.length; i++) {
                if (v[i].element.indexOf("rm_") === 0) continue;
                if (Math.random() < 0.5) {
                    v[i].temp += delta;
                    pixelTempCheck(v[i]);
                }
            }
        }
    );
}

// ---------------------------------------------------------------
//  6. LES 140+ MACHINES
// ---------------------------------------------------------------
var nbMachines = 0;

// 6a. Transmuteurs ------------------------------------------------
var TRANSMUTEURS = [
    ["water", "steam"], ["steam", "water"], ["water", "ice"], ["ice", "water"],
    ["water", "snow"], ["snow", "water"], ["snow", "ice"], ["ice", "snow"],
    ["sand", "glass"], ["glass", "sand"], ["dirt", "sand"], ["mud", "dirt"],
    ["mud", "clay"], ["clay", "brick"], ["brick", "gravel"], ["stone", "gravel"],
    ["gravel", "sand"], ["rock", "gravel"], ["stone", "dust"], ["dust", "ash"],
    ["ash", "dust"], ["wood", "charcoal"], ["wood", "sawdust"], ["sawdust", "ash"],
    ["charcoal", "coal"], ["coal", "charcoal"], ["coal", "ash"], ["iron", "steel"],
    ["iron", "rust"], ["rust", "iron"], ["steel", "iron"], ["copper", "gold"],
    ["lead", "gold"], ["iron", "copper"], ["zinc", "tin"], ["tin", "silver"],
    ["silver", "gold"], ["gold", "silver"], ["gold", "lead"], ["copper", "iron"],
    ["oil", "methane"], ["oil", "smoke"], ["salt_water", "water"], ["water", "salt_water"],
    ["sugar", "sugar_water"], ["sugar_water", "water"], ["water", "hydrogen"],
    ["water", "oxygen"], ["hydrogen", "water"], ["oxygen", "ozone"], ["ozone", "oxygen"],
    ["carbon_dioxide", "oxygen"], ["smoke", "carbon_dioxide"], ["fire", "smoke"],
    ["methane", "carbon_dioxide"], ["propane", "methane"], ["ammonia", "nitrogen"],
    ["slime", "water"], ["acid", "water"], ["bleach", "water"], ["mercury", "lead"],
    ["lava", "stone"], ["stone", "lava"], ["flour", "dough"],
];
TRANSMUTEURS.forEach(function (r, i) {
    elements["rm_t_" + r[0] + "_" + r[1]] = mkTransmuteur(r[0], r[1], hslToHex((i * 37) % 360, 55, 45));
    nbMachines++;
});

// 6b. Émetteurs et absorbeurs de gaz -------------------------------
var GAZ_VANILLA = [
    "hydrogen", "oxygen", "nitrogen", "methane", "helium", "neon", "argon",
    "carbon_dioxide", "chlorine", "ammonia", "steam", "smoke", "propane", "ozone",
];
var TOUS_GAZ = GAZ_VANILLA.concat(CUSTOM_GASES.map(function (g) { return g[0]; }));
TOUS_GAZ.forEach(function (g, i) {
    elements["rm_e_" + g] = mkEmetteur(g, hslToHex((i * 14) % 360, 65, 55));
    elements["rm_a_" + g] = mkAbsorbeur(g, hslToHex((i * 14) % 360, 20, 30));
    nbMachines += 2;
});

// 6c. Mélangeurs de réactions ---------------------------------------
var MELANGEURS = [
    ["hydrogen", "oxygen", "water", null],
    ["nitrogen", "hydrogen", "ammonia", null],
    ["methane", "oxygen", "carbon_dioxide", "steam"],
    ["propane", "oxygen", "carbon_dioxide", "steam"],
    ["oxygen", "oxygen", "ozone", null],
    ["carbon_dioxide", "water", "water", null],
    ["carbon_dioxide", "steam", "cloud", null],
    ["iron", "water", "rust", null],
    ["iron", "oxygen", "rust", null],
    ["salt", "water", "salt_water", null],
    ["sugar", "water", "sugar_water", null],
    ["dirt", "water", "mud", null],
    ["flour", "water", "dough", null],
    ["ice", "fire", "water", "steam"],
    ["snow", "fire", "water", "steam"],
    ["steam", "ice", "water", null],
    ["acid", "zinc", "hydrogen", null],
    ["acid", "iron", "hydrogen", "rust"],
    ["lava", "water", "stone", "steam"],
    ["coal", "oxygen", "carbon_dioxide", null],
    ["wood", "fire", "charcoal", "smoke"],
    ["chlorine", "hydrogen", "acid", null],
];
MELANGEURS.forEach(function (r, i) {
    elements["rm_m_" + i + "_" + r[0] + "_" + r[1]] =
        mkMelangeur(r[0], r[1], r[2], r[3], hslToHex(270 + ((i * 11) % 80), 55, 50));
    nbMachines++;
});

// 6d. Réchauffeurs et refroidisseurs --------------------------------
["I", "II", "III", "IV"].forEach(function (n, i) {
    var d = [8, 20, 50, 120][i];
    elements["rm_heat_" + (i + 1)] = mkThermique(d, "Réchauffeur " + n, hslToHex(10 + i * 6, 85, 50 - i * 4));
    elements["rm_cool_" + (i + 1)] = mkThermique(-d, "Refroidisseur " + n, hslToHex(200 + i * 8, 85, 55 - i * 4));
    nbMachines += 2;
});

// ---------------------------------------------------------------
//  7. CONSOLE JAVASCRIPT EN JEU
// ---------------------------------------------------------------
var uiReady = false;
var nouveaux = [];
var chipsBox = null, outBox = null, panel = null, ta = null, autoBox = null;
var AUTORUN_KEY = "reality_console_autorun";
var AUTORUN_ON = "reality_console_autorun_on";

function print() {
    var txt = Array.prototype.slice.call(arguments).map(fmt).join(" ");
    addOut(txt, "");
    return undefined;
}
function fmt(v) {
    if (typeof v === "function") return "[fonction]";
    if (typeof v === "string") return v;
    try {
        var s = JSON.stringify(v, null, 2);
        if (s === undefined) return String(v);
        return s.length > 3000 ? s.slice(0, 3000) + "\n…(tronqué)" : s;
    } catch (e) { return String(v); }
}
function addOut(txt, cls) {
    if (!outBox) return;
    var d = document.createElement("div");
    d.className = "rc-line " + (cls || "");
    d.textContent = txt;
    outBox.appendChild(d);
    outBox.scrollTop = outBox.scrollHeight;
}

function registerNew(id) {
    var el = elements[id];
    if (el.id === undefined) {
        var m = 0;
        for (var k in elements) {
            if (typeof elements[k].id === "number" && elements[k].id > m) m = elements[k].id;
        }
        el.id = m + 1;
    }
    if (nouveaux.indexOf(id) < 0) nouveaux.push(id);
    if (uiReady && typeof createElementButton === "function") {
        try { createElementButton(id); } catch (e) { /* le bouton de la liste suffira */ }
    }
    refreshChips();
}

function refreshChips() {
    if (!chipsBox) return;
    chipsBox.innerHTML = "";
    nouveaux.slice(-24).forEach(function (id) {
        var b = document.createElement("button");
        b.className = "rc-chip";
        b.textContent = id;
        b.onclick = function () { try { window.select(id); } catch (e) { addOut(e.message, "err"); } };
        chipsBox.appendChild(b);
    });
}

// --- fonctions disponibles dans la console ---
window.print = print;

window.addElement = function (id, def) {
    if (typeof id !== "string" || !id) throw new Error("addElement(id, {...}) : un id est requis");
    def = def || {};
    var b = def.behavior;
    if (typeof b === "string") {
        var nom = b.toUpperCase();
        b = behaviors[nom];
        if (!b) throw new Error("Comportement inconnu : " + def.behavior + " (essaie POWDER, LIQUID, GAS, WALL)");
    }
    if (!b) b = behaviors.WALL;
    var el = Object.assign({
        name: id.replace(/_/g, " "),
        color: "#ff00ff",
        category: "other",
        state: "solid",
        density: 1000,
    }, def);
    el.behavior = b;
    if (!def.state) {
        if (b === behaviors.GAS) el.state = "gas";
        else if (b === behaviors.LIQUID) el.state = "liquid";
    }
    elements[id] = el;
    registerNew(id);
    return id;
};
window.addPowder = function (id, color, extra) {
    return window.addElement(id, Object.assign({ color: color || "#ffcc66", behavior: "POWDER", category: "powders", density: 1500 }, extra || {}));
};
window.addLiquid = function (id, color, extra) {
    return window.addElement(id, Object.assign({ color: color || "#4488ff", behavior: "LIQUID", category: "liquids", density: 1000 }, extra || {}));
};
window.addGas = function (id, color, extra) {
    return window.addElement(id, Object.assign({ color: color || "#cccccc", behavior: "GAS", category: "gases", density: 1 }, extra || {}));
};
window.addSolid = function (id, color, extra) {
    return window.addElement(id, Object.assign({ color: color || "#888888", behavior: "WALL", category: "solids", density: 2000 }, extra || {}));
};
window.addTransmuteur = function (id, A, B, color, chance) {
    elements[id] = mkTransmuteur(A, B, color || "#cc66ff", chance);
    registerNew(id);
    return id;
};
window.addEmetteur = function (id, gaz, color, chance) {
    elements[id] = mkEmetteur(gaz, color || "#66ccff", chance);
    registerNew(id);
    return id;
};
window.addAbsorbeur = function (id, gaz, color, chance) {
    elements[id] = mkAbsorbeur(gaz, color || "#556677", chance);
    registerNew(id);
    return id;
};
window.addMelangeur = function (id, A, B, C, D, color, chance) {
    elements[id] = mkMelangeur(A, B, C, D || null, color || "#aa55dd", chance);
    registerNew(id);
    return id;
};
window.select = function (id) {
    if (!elements[id]) throw new Error("Élément inconnu : " + id);
    if (typeof selectElement === "function") selectElement(id);
    else window.currentElement = id;
    return "Sélectionné : " + id;
};
window.chercher = function (mot) {
    mot = String(mot || "").toLowerCase();
    var r = Object.keys(elements).filter(function (k) { return k.toLowerCase().indexOf(mot) >= 0; });
    return r.length ? r.join(", ") : "Aucun résultat";
};
window.liste = function () { return nouveaux.length ? nouveaux.join(", ") : "Rien d'ajouté depuis la console."; };
window.aide = function () {
    return [
        "=== Console Reality - aide ===",
        "addElement('id', { color:'#f0f', behavior:'POWDER', category:'powders', ... })",
        "addPowder('id','#couleur')   addLiquid(...)   addGas(...)   addSolid(...)",
        "addTransmuteur('id','sand','glass')        // A devient B au contact",
        "addEmetteur('id','hydrogen')               // produit du gaz",
        "addAbsorbeur('id','hydrogen')              // détruit du gaz",
        "addMelangeur('id','hydrogen','oxygen','water')  // A + B donne C",
        "select('id')    chercher('mot')    liste()    print(...)",
        "Raccourcis : Ctrl+Entrée = exécuter, F2 = ouvrir/fermer.",
        "Astuce : écris 'var x = ...' ou 'function f(){}' (let/const restent locaux).",
        "Tu peux aussi modifier un élément existant : elements.water.color = '#ff0000'",
    ].join("\n");
};

function runCode(code) {
    addOut("> " + code.split("\n")[0] + (code.indexOf("\n") >= 0 ? " …" : ""), "cmd");
    try {
        var r = (0, eval)(code);
        if (r !== undefined) addOut(fmt(r), "res");
        else addOut("OK", "res");
    } catch (e) {
        addOut("Erreur : " + (e && e.message ? e.message : e), "err");
    }
}

function buildUI() {
    if (panel || !document.body) return;
    var st = document.createElement("style");
    st.textContent =
        "#rc-toggle{position:fixed;left:10px;bottom:10px;z-index:99998;background:#1d1d2b;color:#9cf;border:1px solid #446;border-radius:6px;padding:6px 10px;font:bold 13px monospace;cursor:pointer;opacity:.85}" +
        "#rc-toggle:hover{opacity:1}" +
        "#rc-panel{position:fixed;left:10px;bottom:48px;width:min(560px,95vw);z-index:99999;background:rgba(16,16,28,.96);color:#dde;border:1px solid #557;border-radius:8px;padding:8px;font:12px monospace;display:none;box-shadow:0 4px 20px #000a}" +
        "#rc-panel textarea{width:100%;height:130px;box-sizing:border-box;background:#0b0b14;color:#cfe;border:1px solid #446;border-radius:4px;padding:6px;font:12px monospace;resize:vertical}" +
        "#rc-out{height:130px;overflow:auto;background:#0b0b14;border:1px solid #334;border-radius:4px;padding:4px;margin-bottom:6px;white-space:pre-wrap}" +
        ".rc-line.cmd{color:#8cf}.rc-line.res{color:#9e9}.rc-line.err{color:#f88}" +
        "#rc-bar{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}" +
        "#rc-panel button{background:#2a2a44;color:#dde;border:1px solid #557;border-radius:4px;padding:4px 8px;font:12px monospace;cursor:pointer}" +
        "#rc-panel button:hover{background:#3a3a60}" +
        "#rc-chips{display:flex;gap:4px;flex-wrap:wrap;max-height:56px;overflow:auto;margin-top:6px}" +
        ".rc-chip{font-size:11px!important;padding:2px 6px!important}";
    document.head.appendChild(st);

    var tg = document.createElement("button");
    tg.id = "rc-toggle";
    tg.textContent = "</> Console";
    document.body.appendChild(tg);

    panel = document.createElement("div");
    panel.id = "rc-panel";
    panel.innerHTML =
        '<div id="rc-out"></div>' +
        '<textarea id="rc-ta" spellcheck="false" placeholder="// Écris du JavaScript ici. Tape aide() pour voir les commandes."></textarea>' +
        '<div id="rc-bar">' +
        '<button id="rc-run">Exécuter (Ctrl+Entrée)</button>' +
        '<button id="rc-clear">Effacer</button>' +
        '<label><input type="checkbox" id="rc-auto"> relancer ce code au chargement du jeu</label>' +
        "</div>" +
        '<div id="rc-chips"></div>';
    document.body.appendChild(panel);

    outBox = panel.querySelector("#rc-out");
    ta = panel.querySelector("#rc-ta");
    chipsBox = panel.querySelector("#rc-chips");
    autoBox = panel.querySelector("#rc-auto");

    // Empêche les raccourcis du jeu pendant que tu tapes
    ["keydown", "keyup", "keypress"].forEach(function (ev) {
        panel.addEventListener(ev, function (e) { e.stopPropagation(); });
    });

    ta.value =
        "// Exemple : une poudre rose et un transmuteur\n" +
        "addPowder('poudre_rose', '#ff77cc');\n" +
        "addTransmuteur('mon_transmuteur', 'water', 'steam');\n" +
        "select('poudre_rose');";

    try {
        var saved = localStorage.getItem(AUTORUN_KEY);
        if (saved) ta.value = saved;
        autoBox.checked = localStorage.getItem(AUTORUN_ON) === "1";
    } catch (e) {}

    function lancer() {
        var code = ta.value;
        if (!code.trim()) return;
        runCode(code);
        try {
            localStorage.setItem(AUTORUN_KEY, code);
            localStorage.setItem(AUTORUN_ON, autoBox.checked ? "1" : "0");
        } catch (e) {}
    }
    panel.querySelector("#rc-run").onclick = lancer;
    panel.querySelector("#rc-clear").onclick = function () { outBox.innerHTML = ""; };
    autoBox.onchange = function () {
        try { localStorage.setItem(AUTORUN_ON, autoBox.checked ? "1" : "0"); } catch (e) {}
    };
    ta.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); lancer(); }
        if (e.key === "Tab") {
            e.preventDefault();
            var s = ta.selectionStart, t = ta.selectionEnd;
            ta.value = ta.value.slice(0, s) + "  " + ta.value.slice(t);
            ta.selectionStart = ta.selectionEnd = s + 2;
        }
    });

    function basculer() {
        var ouvert = panel.style.display === "block";
        panel.style.display = ouvert ? "none" : "block";
        if (!ouvert) ta.focus();
    }
    tg.onclick = basculer;
    document.addEventListener("keydown", function (e) {
        if (e.key === "F2") { e.preventDefault(); basculer(); }
    });

    addOut("Console Reality prête. Tape aide() pour la liste des commandes.", "res");
    refreshChips();
}

// Code mémorisé : relancé au chargement si la case est cochée
try {
    if (localStorage.getItem(AUTORUN_ON) === "1") {
        var codeSauve = localStorage.getItem(AUTORUN_KEY);
        if (codeSauve) { (0, eval)(codeSauve); }
    }
} catch (e) {
    if (typeof logMessage === "function") logMessage("Console Reality : erreur dans le code mémorisé : " + e.message);
}

if (document.body) buildUI();
else document.addEventListener("DOMContentLoaded", buildUI);

function pret() { setTimeout(function () { uiReady = true; buildUI(); }, 1500); }
if (document.readyState === "complete") pret();
else window.addEventListener("load", pret);
if (typeof runAfterLoad === "function") {
    try { runAfterLoad(function () { uiReady = true; buildUI(); }); } catch (e) {}
}

// ---------------------------------------------------------------
//  8. MESSAGE DE CHARGEMENT
// ---------------------------------------------------------------
if (typeof logMessage === "function") {
    logMessage("Reality Elements v2 : " + nbMachines + " machines + 5 éléments + " + CUSTOM_GASES.length + " gaz. Console : F2");
}

})();

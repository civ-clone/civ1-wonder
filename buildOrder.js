"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildItems = void 0;
const Wonders_1 = require("./Wonders");
/**
 * Civilization's 21 Wonders of the World, in its improvement table's order (civd `GAME.C` `improvements` 25-45,
 * `ECONOMY.C` `find_slot`'s menu). A city's build list keeps this order.
 */
exports.buildItems = [
    Wonders_1.Pyramids,
    Wonders_1.HangingGardens,
    Wonders_1.Colossus,
    Wonders_1.Lighthouse,
    Wonders_1.GreatLibrary,
    Wonders_1.Oracle,
    Wonders_1.GreatWall,
    Wonders_1.MagellansExpedition,
    Wonders_1.MichelangelosChapel,
    Wonders_1.CopernicusObservatory,
    Wonders_1.ShakespearesTheatre,
    Wonders_1.IsaacNewtonsCollege,
    Wonders_1.JsBachsCathedral,
    Wonders_1.DarwinsVoyage,
    Wonders_1.HooverDam,
    Wonders_1.WomensSuffrage,
    Wonders_1.ManhattanProject,
    Wonders_1.UnitedNations,
    Wonders_1.ApolloProgram,
    Wonders_1.SetiProgram,
    Wonders_1.CureForCancer,
];
exports.default = exports.buildItems;
//# sourceMappingURL=buildOrder.js.map
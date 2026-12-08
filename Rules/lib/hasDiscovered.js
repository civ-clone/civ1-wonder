"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notDiscoveredByPlayer = exports.notDiscoveredByAnyOtherPlayer = exports.notDiscoveredByAnyPlayer = exports.discoveredByPlayer = void 0;
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const discoveredByPlayer = (AdvanceType, playerResearchRegistry = PlayerResearchRegistry_1.instance) => new Criterion_1.default((item) => playerResearchRegistry.getByPlayer(item.player()).completed(AdvanceType));
exports.discoveredByPlayer = discoveredByPlayer;
// "Any player" is any civilization: v474.05 counts civilizations 1–7 only (`has_tech(0, …)` is always 0), so what the
//  Barbarians know makes nothing obsolete (civ-clone/web-renderer#1626).
const notDiscoveredByAnyPlayer = (AdvanceType, playerResearchRegistry = PlayerResearchRegistry_1.instance) => new Criterion_1.default(() => AdvanceType === null ||
    !playerResearchRegistry.some((playerResearch) => !(0, isBarbarian_1.default)(playerResearch.player()) &&
        playerResearch.completed(AdvanceType)));
exports.notDiscoveredByAnyPlayer = notDiscoveredByAnyPlayer;
// For a `Complete` rule: true only for the first player to discover `AdvanceType`, because by the time `Complete` is
//  processed the discovering player's research already includes it. This is the moment `notDiscoveredByAnyPlayer`
//  stops holding.
const notDiscoveredByAnyOtherPlayer = (AdvanceType, playerResearchRegistry = PlayerResearchRegistry_1.instance) => new Criterion_1.default((discoveringPlayerResearch) => 
// Nor is it the Barbarians' to discover first: the first civilization to is still the first.
!(0, isBarbarian_1.default)(discoveringPlayerResearch.player()) &&
    !playerResearchRegistry.some((playerResearch) => playerResearch !== discoveringPlayerResearch &&
        !(0, isBarbarian_1.default)(playerResearch.player()) &&
        playerResearch.completed(AdvanceType)));
exports.notDiscoveredByAnyOtherPlayer = notDiscoveredByAnyOtherPlayer;
const notDiscoveredByPlayer = (AdvanceType, playerResearchRegistry = PlayerResearchRegistry_1.instance) => new Criterion_1.default((item) => AdvanceType === null ||
    !playerResearchRegistry.getByPlayer(item.player()).completed(AdvanceType));
exports.notDiscoveredByPlayer = notDiscoveredByPlayer;
//# sourceMappingURL=hasDiscovered.js.map
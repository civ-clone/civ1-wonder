"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.happinessWonders = exports.colossusSquareTrade = exports.colossusTrade = void 0;
const governmentTileYield_1 = require("@civ-clone/civ1-world/lib/governmentTileYield");
const core_pending_effect_1 = require("@civ-clone/core-pending-effect");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const TileImprovements_1 = require("@civ-clone/civ1-world/TileImprovements");
const yield_modifier_1 = require("@civ-clone/civ1-world/Rules/Tile/yield-modifier");
const RequirementRegistry_1 = require("@civ-clone/core-requirement/RequirementRegistry");
const TileImprovementRegistry_1 = require("@civ-clone/core-tile-improvement/TileImprovementRegistry");
const Wonders_1 = require("../../Wonders");
const Yields_1 = require("@civ-clone/civ1-city/Yields");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const hasWonder_1 = require("../lib/hasWonder");
const Yield_1 = require("@civ-clone/core-city/Rules/Yield");
const Description_1 = require("@civ-clone/core-rule/Description");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Priority_1 = require("@civ-clone/core-rule/Priority");
const cityStatus_1 = require("@civ-clone/civ1-city-happiness/lib/cityStatus");
/** The trade the Colossus adds to each square its city works that already gives trade. */
exports.colossusTrade = 1;
// The providers of what the railroad, the government and pollution added to a square's trade, after the point where
//  the Colossus adds its own.
const afterColossus = [
    TileImprovements_1.Railroad.name,
    governmentTileYield_1.DESPOTISM_PENALTY,
    governmentTileYield_1.TRADE_BONUS,
    TileImprovements_1.Pollution.name,
];
/**
 * The trade the Colossus adds to one square its city works (v474.05 `CityWorker.cs`
 *  `F0_1d12_6abc_GetCityResourceCount`, L4089-4093, civ-clone/web-renderer#692). Its +1 goes on the square's trade
 *  before the railroad's half, the government's steps and pollution, and only on a square that already has trade
 *  there, so this is what the rest of the square's chain makes of `base + 1` less what it makes of `base`. Under
 *  Anarchy and Despotism an Ocean's 2 goes to 3 and back to 2, so it adds nothing. The chain only ever grows with
 *  its input, so this is never negative.
 */
const colossusSquareTrade = (tileYields, government, celebrating, railroad, polluted) => {
    const base = tileYields
        .filter((tileYield) => tileYield instanceof Yields_1.Trade)
        .flatMap((tileYield) => tileYield.values())
        .filter(([, provider]) => !afterColossus.includes(provider))
        .reduce((total, [value]) => total + value, 0);
    if (base <= 0) {
        return 0;
    }
    const chain = (value) => {
        const railroaded = railroad
            ? value + Math.floor(value * yield_modifier_1.RAILROAD_BONUS)
            : value, governed = (0, governmentTileYield_1.governmentTileYield)(Yields_1.Trade, railroaded, government, celebrating);
        return polluted ? Math.ceil(governed / 2) : governed;
    };
    return chain(base + exports.colossusTrade) - chain(base);
};
exports.colossusSquareTrade = colossusSquareTrade;
/** The happy citizen each of these adds to every city of its owner. */
exports.happinessWonders = [
    [Wonders_1.HangingGardens, 1],
    [Wonders_1.CureForCancer, 1],
];
const getRules = (playerResearchRegistry = PlayerResearchRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, requirementRegistry = RequirementRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance, tileImprovementRegistry = TileImprovementRegistry_1.instance, pendingEffects = core_pending_effect_1.instance) => [
    // Worked out per square, as tile yields are kept per player and not per city (as celebration is, in
    //  civ1-city-happiness, civ-clone/web-renderer#401). Beside celebration: after the worked squares, and before trade
    //  routes and corruption, which count it. Celebration adds what the square's chain makes of its base less what the
    //  square yields now, and this adds the Colossus' part on top, so the two can run in either order.
    new Yield_1.default(new Priority_1.default(1), (0, hasWonder_1.cityHasWonder)(Wonders_1.Colossus, wonderRegistry, playerResearchRegistry, requirementRegistry), new Effect_1.default((city) => {
        let government = null;
        try {
            government = playerGovernmentRegistry.getByPlayer(city.player());
        }
        catch (e) {
            // A player with no government yet, as civ1-world's tile rules allow for.
            if (!(e instanceof TypeError) ||
                !e.message.match(/Wrong number of PlayerGovernments/)) {
                throw e;
            }
        }
        const celebrating = (0, cityStatus_1.leaderCelebration)(city, pendingEffects) !== null;
        return new Yields_1.Trade(city
            .tilesWorked()
            .entries()
            .reduce((total, tile) => {
            const improvements = tileImprovementRegistry.getByTile(tile), has = (Improvement) => improvements.some((improvement) => improvement instanceof Improvement);
            return (total +
                (0, exports.colossusSquareTrade)(tile.yields(city.player()), government, celebrating, has(TileImprovements_1.Railroad), has(TileImprovements_1.Pollution)));
        }, 0), Wonders_1.Colossus.name);
    }), 
    // What it does, for the Civilopedia (civ-clone/web-renderer#1196).
    new Description_1.default({
        type: 'tile_yield',
        subject: Wonders_1.Colossus,
        yield: Yields_1.Trade,
        value: exports.colossusTrade,
        on: 'producing',
    })),
    ...exports.happinessWonders.map(([WonderType, happiness]) => new Yield_1.default((0, hasWonder_1.playerHasWonder)(WonderType, wonderRegistry, playerResearchRegistry, requirementRegistry), new Effect_1.default(() => new Yields_1.Happiness(happiness, WonderType.name)), new Description_1.default({
        type: 'happy',
        subject: WonderType,
        value: happiness,
        scope: 'player',
    }))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=yield.js.map
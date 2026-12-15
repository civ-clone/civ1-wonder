"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.giveWonder = exports.SHIELDS_PER_CITIZEN = exports.CITY_SLOTS = exports.WONDER_ORDER = void 0;
const CityBuildRegistry_1 = require("@civ-clone/core-city-build/CityBuildRegistry");
const CityGrowthRegistry_1 = require("@civ-clone/core-city-growth/CityGrowthRegistry");
const CityImprovementRegistry_1 = require("@civ-clone/core-city-improvement/CityImprovementRegistry");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const PlayerGovernmentRegistry_1 = require("@civ-clone/core-government/PlayerGovernmentRegistry");
const PlayerRegistry_1 = require("@civ-clone/core-player/PlayerRegistry");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const PlayerTreasuryRegistry_1 = require("@civ-clone/core-treasury/PlayerTreasuryRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const Wonders_1 = require("../Wonders");
const Advance_1 = require("@civ-clone/core-science/Advance");
const Governments_1 = require("@civ-clone/civ1-government/Governments");
const BulidingComplete_1 = require("@civ-clone/core-city-build/Rules/BulidingComplete");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Advances_1 = require("@civ-clone/civ1-science/Advances");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const wonderHistory_1 = require("./wonderHistory");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const RequirementRegistry_1 = require("@civ-clone/core-requirement/RequirementRegistry");
const Requirement_1 = require("@civ-clone/core-requirement/Requirement");
const AIClient_1 = require("@civ-clone/core-ai-client/AIClient");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
const strength_1 = require("@civ-clone/core-power/lib/strength");
const build_cost_1 = require("../Rules/City/build-cost");
const core_random_1 = require("@civ-clone/core-random");
/** The Wonders in v474.05's order, 1 to 21 (`rand_scaled(21) + 1`): the Manhattan Project is the 17th. */
exports.WONDER_ORDER = [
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
/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
exports.CITY_SLOTS = 128;
/** A city given a Wonder has more citizens than a hundredth of its cost in shields (`size > cost / 10`, in tens). */
exports.SHIELDS_PER_CITIZEN = 100;
// What a Wonder costs, as listed.
const costOf = (WonderType) => {
    var _a, _b;
    return (_b = (_a = build_cost_1.wonderCosts.find(([Listed]) => Listed === WonderType)) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : Infinity;
};
/**
 * What v474.05 does once every player has moved (civd `TURN.C` `ai_event`): one try for each level from 0 up to the
 *  game's, so one on Chieftain and five on Emperor, each drawing a Wonder and one of 128 city slots, and stopping at
 *  the first that gives a computer player's city its Wonder.
 *
 * - On Chieftain, a Wonder the people can't build yet is passed over. (v474.05 reads the advance from the wrong table,
 *   the city improvements'; the Wonder's own is meant.)
 * - On Chieftain and Warlord, a Wonder a person's city is building becomes the Manhattan Project instead.
 * - An empty slot, a person's city, or one whose player is in Anarchy, is passed over.
 * - The Manhattan Project goes only to a player with Nuclear Fission; on the first try it takes the draw's place when
 *   that player has Nuclear Fission, no person does, and it has never been built; and it is passed over when a person
 *   has Nuclear Fission and the city's player is the stronger.
 * - The city gets the Wonder if it has never been built, the city has more citizens than a hundredth of its cost, and
 *   its player has the advance. Its shields are spent, and its player pays a third of its gold, at most the Wonder's
 *   cost.
 *
 * The Wonder is completed as a city's own would be (`BuildingComplete`), so it is announced, and a city building it
 *  has to choose again. With no person playing there is nobody to be measured against, and nothing is given.
 * For Darwin's Voyage v474.05 then makes two calls civd names `reduce_attitude` (`TURN.C` 659–660): that is its
 *  free-advance function (`ECONOMY.C` 543), the same two calls a city's own Darwin's Voyage makes (`CITYMGT.C`
 *  761–762), so `BuildingComplete` gives them here too (civ-clone/web-renderer#1690).
 * civ-clone/web-renderer#174.
 */
const giveWonder = (dependencies = {}) => {
    const { cityBuildRegistry = CityBuildRegistry_1.instance, cityGrowthRegistry = CityGrowthRegistry_1.instance, cityImprovementRegistry = CityImprovementRegistry_1.instance, cityRegistry = CityRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, gameDifficultyRegistry = GameDifficultyRegistry_1.instance, playerGovernmentRegistry = PlayerGovernmentRegistry_1.instance, playerRegistry = PlayerRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, playerTreasuryRegistry = PlayerTreasuryRegistry_1.instance, randomNumberGenerator = core_random_1.instance, requirementRegistry = RequirementRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, unitRegistry = UnitRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, } = dependencies, people = playerRegistry
        .entries()
        .filter((player) => (0, isHuman_1.default)(player, clientRegistry));
    if (people.length === 0) {
        return null;
    }
    const level = (0, level_1.levelOf)(gameDifficultyRegistry), cities = cityRegistry
        .entries()
        .filter((city) => !city.destroyed()), has = (player, AdvanceType) => AdvanceType === null ||
        playerResearchRegistry.getByPlayer(player).completed(AdvanceType), aPersonHas = (AdvanceType) => people.some((person) => has(person, AdvanceType)), 
    // Whether `player` knows the advances the Wonder needs, by the game's requirements as they stand: the entries the
    //  build rules are made from, which a plugin may have changed, judged as they judge them (`met`: all of an entry's
    //  targets or any one). An advance is held by the player or, for a `world` entry, by anyone but the barbarians; a
    //  Wonder stands among the player's or, for a `world` entry, has ever been built. There is no city in hand, so a
    //  `city` entry's Wonder, and any other kind of target, isn't asked about here, and counts as held.
    canBuild = (player, WonderType) => requirementRegistry
        .for(WonderType, 'requires')
        .every((entry) => (0, Requirement_1.met)(entry, (target) => {
        if (Object.isPrototypeOf.call(Wonder_1.default, target)) {
            const TargetWonder = target;
            return entry.range === 'world'
                ? (0, wonderHistory_1.everBuilt)(TargetWonder, wonderRegistry, cityImprovementRegistry)
                : entry.range === 'player'
                    ? wonderRegistry
                        .getByPlayer(player)
                        .some((wonder) => wonder instanceof TargetWonder && (0, wonderHistory_1.isStanding)(wonder))
                    : true;
        }
        if (!Object.isPrototypeOf.call(Advance_1.default, target)) {
            return true;
        }
        const AdvanceType = target;
        return entry.range === 'world'
            ? playerResearchRegistry.some((playerResearch) => playerResearch.completed(AdvanceType) &&
                !(0, isBarbarian_1.default)(playerResearch.player()))
            : has(player, AdvanceType);
    })), 
    // A player the computer plays, as the rule that keeps Wonders from their builds has it: one nobody plays yet is
    //  given nothing.
    isComputer = (player) => clientRegistry
        .getBy('player', player)
        .some((client) => client instanceof AIClient_1.default), aPersonBuilds = (WonderType) => people.some((person) => cityRegistry
        .getByPlayer(person)
        .some((city) => {
        var _a;
        return ((_a = cityBuildRegistry.getByCity(city).building()) === null || _a === void 0 ? void 0 : _a.item()) ===
            WonderType;
    })), built = (WonderType) => (0, wonderHistory_1.everBuilt)(WonderType, wonderRegistry, cityImprovementRegistry), power = (player) => (0, strength_1.militaryPower)(unitRegistry.getByPlayer(player), ruleRegistry);
    for (let attempt = 0; attempt <= level; attempt++) {
        let WonderType = exports.WONDER_ORDER[Math.floor(randomNumberGenerator() * exports.WONDER_ORDER.length)];
        if (level === 0 &&
            !people.some((person) => canBuild(person, WonderType))) {
            continue;
        }
        if (level < 2 && aPersonBuilds(WonderType)) {
            WonderType = Wonders_1.ManhattanProject;
        }
        const city = cities[Math.floor(randomNumberGenerator() * exports.CITY_SLOTS)];
        if (city === undefined) {
            continue;
        }
        const player = city.player();
        // The barbarians hold cities but are nobody's rival for a Wonder, so they are skipped.
        if ((0, isBarbarian_1.default)(player)) {
            continue;
        }
        if (playerGovernmentRegistry.getByPlayer(player).is(Governments_1.Anarchy)) {
            continue;
        }
        if (WonderType === Wonders_1.ManhattanProject && !has(player, Advances_1.NuclearFission)) {
            continue;
        }
        if (attempt === 0 &&
            has(player, Advances_1.NuclearFission) &&
            !aPersonHas(Advances_1.NuclearFission) &&
            !built(Wonders_1.ManhattanProject)) {
            WonderType = Wonders_1.ManhattanProject;
        }
        if (WonderType === Wonders_1.ManhattanProject &&
            people.some((person) => has(person, Advances_1.NuclearFission) && power(player) > power(person))) {
            continue;
        }
        if (!isComputer(player)) {
            continue;
        }
        // What it costs anyone, as listed: a computer player's own costs are scaled by the level.
        const cost = costOf(WonderType);
        if (built(WonderType) ||
            !(cityGrowthRegistry.getByCity(city).size() >
                cost / exports.SHIELDS_PER_CITIZEN) ||
            !canBuild(player, WonderType)) {
            continue;
        }
        const cityBuild = cityBuildRegistry.getByCity(city), treasury = playerTreasuryRegistry.getByPlayerAndType(player, Gold_1.default), wonder = WonderType.build(city, ruleRegistry);
        cityBuild.progress().set(0);
        treasury.subtract(Math.max(0, Math.min(Math.floor(treasury.value() / 3), cost)));
        ruleRegistry.process(BulidingComplete_1.default, cityBuild, wonder);
        return wonder;
    }
    return null;
};
exports.giveWonder = giveWonder;
exports.default = exports.giveWonder;
//# sourceMappingURL=computerWonder.js.map
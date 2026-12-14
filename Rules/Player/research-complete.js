"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.greatLibraryRules = exports.GREAT_LIBRARY_RULE = exports.greatLibraryKnownBy = exports.deriveObsoleteRules = exports.obsoleteRulesFor = void 0;
const RequirementRegistry_1 = require("@civ-clone/core-requirement/RequirementRegistry");
const obsolete_1 = require("../lib/obsolete");
const Requirements_1 = require("../../Requirements");
const Wonders_1 = require("../../Wonders");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const WonderRegistry_1 = require("@civ-clone/core-wonder/WonderRegistry");
const Complete_1 = require("@civ-clone/core-science/Rules/Complete");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Description_1 = require("@civ-clone/core-rule/Description");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Obsolete_1 = require("@civ-clone/core-wonder/Rules/Obsolete");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const hasDiscovered_1 = require("../lib/hasDiscovered");
const wonderHistory_1 = require("../../lib/wonderHistory");
// A Wonder of the type standing: not one still in `wonders` whose city is destroyed, which is lost
//  (civ-clone/web-renderer#975). A lost Wonder goes obsolete unannounced, and a lost Great Library gives no one anything.
const standingOfType = (WonderType) => (wonder) => wonder instanceof WonderType && (0, wonderHistory_1.isStanding)(wonder);
/**
 * The rule `entry` is played by: the first time anyone discovers the advance that makes its Wonder obsolete, the Wonder
 * is announced `Obsolete`. A Wonder is obsoleted by one advance, for the world, so an entry naming more, or another
 * range, is refused.
 */
const obsoleteRulesFor = (entry, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance) => {
    if (entry.relation !== 'obsoletedBy') {
        return [];
    }
    // Obsolescence here is the world's: a Wonder stops working for everyone once anyone has the advance, which is what
    //  `isObsolete` reads. An entry saying otherwise would read one way and play another, so it is refused.
    if (entry.range !== 'world') {
        throw new TypeError(`'${entry.id}': a Wonder goes obsolete for the world, so its range must be 'world', not '${entry.range}'.`);
    }
    if (entry.targets.length !== 1) {
        throw new TypeError(`'${entry.id}': a Wonder is made obsolete by one advance, not ${entry.targets.length}.`);
    }
    const WonderType = entry.subject, [ObsoletingAdvance] = entry.targets;
    return [
        new Complete_1.default(entry.id, new Criterion_1.default(() => wonderRegistry.some(standingOfType(WonderType))), new Criterion_1.default((playerResearch, advance) => advance instanceof ObsoletingAdvance), 
        // Only the first discovery makes a wonder obsolete; later ones would process `Obsolete` again.
        (0, hasDiscovered_1.notDiscoveredByAnyOtherPlayer)(ObsoletingAdvance, playerResearchRegistry), new Effect_1.default(() => {
            const [wonder] = wonderRegistry.filter(standingOfType(WonderType));
            ruleRegistry.process(Obsolete_1.default, wonder, wonder.city());
        })),
    ];
};
exports.obsoleteRulesFor = obsoleteRulesFor;
/** What `registerRules` gives the game's `requirements` to make each obsolete entry's rule with. */
const deriveObsoleteRules = (playerResearchRegistry, ruleRegistry, wonderRegistry) => (entry) => (0, exports.obsoleteRulesFor)(entry, playerResearchRegistry, ruleRegistry, wonderRegistry);
exports.deriveObsoleteRules = deriveObsoleteRules;
/**
 * How many other players must know an advance before the Great Library gives it to its owner: two, as in Civ1 v474.05,
 *  which checks as anyone gains an advance (civ-clone/web-renderer#1286).
 */
exports.greatLibraryKnownBy = 2;
/** The Great Library's rule's id, which a plugin can place its own rule against (core-rule's `Before`, `After`). */
exports.GREAT_LIBRARY_RULE = 'civ1-wonder:player/research-complete/great-library';
/** The Great Library's rule: the hand-written part of what happens when research completes. */
const greatLibraryRules = (playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, requirementRegistry = RequirementRegistry_1.instance) => [
    new Complete_1.default(exports.GREAT_LIBRARY_RULE, new Criterion_1.default(() => wonderRegistry.some(standingOfType(Wonders_1.GreatLibrary)) &&
        !(0, obsolete_1.isObsolete)(Wonders_1.GreatLibrary, playerResearchRegistry, requirementRegistry)), new Criterion_1.default((playerResearch, completedResearch) => {
        const [owningPlayer] = wonderRegistry
            .filter(standingOfType(Wonders_1.GreatLibrary))
            .map((greatLibrary) => greatLibrary.city().player()), owningPlayerResearch = playerResearchRegistry.getByPlayer(owningPlayer);
        // The Barbarians learn nothing, from the Great Library either: v474.05's `has_tech()` knows no advance of
        //  theirs (civ-clone/web-renderer#972).
        return (!(0, isBarbarian_1.default)(owningPlayer) &&
            !owningPlayerResearch.completed(completedResearch.sourceClass()));
    }), 
    // Only the civilizations count (v474.05 `ECONOMY.C` ~844, civilizations 1 to 7), not the Barbarians.
    new Criterion_1.default((playerResearch, completedResearch) => playerResearchRegistry.filter((playerResearch) => !(0, isBarbarian_1.default)(playerResearch.player()) &&
        playerResearch.completed(completedResearch.sourceClass())).length >= exports.greatLibraryKnownBy), new Effect_1.default((playerResearch, completedResearch) => {
        const [owningPlayer] = wonderRegistry
            .filter(standingOfType(Wonders_1.GreatLibrary))
            .map((greatLibrary) => greatLibrary.city().player()), owningPlayerResearch = playerResearchRegistry.getByPlayer(owningPlayer);
        return owningPlayerResearch.addAdvance(completedResearch.sourceClass());
    }), 
    // What it does, for the Civilopedia (civ-clone/web-renderer#1196).
    new Description_1.default({
        type: 'shared_advances',
        subject: Wonders_1.GreatLibrary,
        value: exports.greatLibraryKnownBy,
    })),
];
exports.greatLibraryRules = greatLibraryRules;
/**
 * Every rule about what happens when research completes, as `registerRules` registers them: the Great Library's, then
 * one for each of `Requirements`' obsolete entries. For a rule registry without a game's `requirements` (tests).
 */
const getRules = (playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, wonderRegistry = WonderRegistry_1.instance, requirementRegistry = RequirementRegistry_1.instance) => [
    ...(0, exports.greatLibraryRules)(playerResearchRegistry, ruleRegistry, wonderRegistry, requirementRegistry),
    ...Requirements_1.obsoletedBy.flatMap((entry) => (0, exports.obsoleteRulesFor)(entry, playerResearchRegistry, ruleRegistry, wonderRegistry)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=research-complete.js.map
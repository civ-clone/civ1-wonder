"use strict";
// The ids of this package's rules that another package is expected to name (civ-clone/web-renderer#954): a set that
//  supersedes one, or a host that switches or describes it. Imported, a rename breaks the other package's build.
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMPUTER_BUILDS_NO_WONDER_RULE = exports.COMPUTER_WONDER_RULE = exports.HOOVER_DAM_PLANT_RULE_PREFIX = exports.UNITED_NATIONS_PACIFIED_RULE = exports.GREAT_WALL_PACIFIED_RULE = void 0;
/** Every other leader is pacified towards the Great Wall's owner, until anyone discovers Gunpowder. */
exports.GREAT_WALL_PACIFIED_RULE = 'civ1-wonder:player/pacified/great-wall';
/** A computer player's leader is pacified towards the human, when the human owns the United Nations. */
exports.UNITED_NATIONS_PACIFIED_RULE = 'civ1-wonder:player/pacified/united-nations';
/**
 * The prefix of the three rules, one for each plant, by which a city the Hoover Dam powers isn't offered one; each id is
 * this, a slash and the plant's name. Its describing entries share the ids (civ-clone/web-renderer#965).
 */
exports.HOOVER_DAM_PLANT_RULE_PREFIX = 'civ1-wonder:city/build/hoover-dam-plant';
/**
 * Each turn, a computer player's city may be given a Wonder, the more often the higher the level
 * (civ-clone/web-renderer#174).
 */
exports.COMPUTER_WONDER_RULE = 'civ1-wonder:turn/start/computer-wonder';
/**
 * A computer player's city isn't offered one of Civ1's own 21 Wonders to build: it's given them
 *  (`COMPUTER_WONDER_RULE`). A Wonder a plugin adds is built as any other building.
 */
exports.COMPUTER_BUILDS_NO_WONDER_RULE = 'civ1-wonder:city/build/computer-builds-none';
//# sourceMappingURL=RuleIds.js.map
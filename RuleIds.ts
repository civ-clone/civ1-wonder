// The ids of this package's rules that another package is expected to name (civ-clone/web-renderer#954): a set that
//  supersedes one, or a host that switches or describes it. Imported, a rename breaks the other package's build.

/** Every other leader is pacified towards the Great Wall's owner, until anyone discovers Gunpowder. */
export const GREAT_WALL_PACIFIED_RULE =
  'civ1-wonder:player/pacified/great-wall';

/** A computer player's leader is pacified towards the human, when the human owns the United Nations. */
export const UNITED_NATIONS_PACIFIED_RULE =
  'civ1-wonder:player/pacified/united-nations';

/**
 * The prefix of the three rules, one for each plant, by which a city the Hoover Dam powers isn't offered one; each id is
 * this, a slash and the plant's name. Its describing entries share the ids (civ-clone/web-renderer#965).
 */
export const HOOVER_DAM_PLANT_RULE_PREFIX =
  'civ1-wonder:city/build/hoover-dam-plant';

/**
 * Each turn, a computer player's city may be given a Wonder, the more often the higher the level
 * (civ-clone/web-renderer#174).
 */
export const COMPUTER_WONDER_RULE = 'civ1-wonder:turn/start/computer-wonder';

/**
 * A computer player's city isn't offered one of Civ1's own 21 Wonders to build: it's given them
 *  (`COMPUTER_WONDER_RULE`). A Wonder a plugin adds is built as any other building.
 */
export const COMPUTER_BUILDS_NO_WONDER_RULE =
  'civ1-wonder:city/build/computer-builds-none';

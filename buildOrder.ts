import {
  ApolloProgram,
  Colossus,
  CopernicusObservatory,
  CureForCancer,
  DarwinsVoyage,
  GreatLibrary,
  GreatWall,
  HangingGardens,
  HooverDam,
  IsaacNewtonsCollege,
  JsBachsCathedral,
  Lighthouse,
  MagellansExpedition,
  ManhattanProject,
  MichelangelosChapel,
  Oracle,
  Pyramids,
  SetiProgram,
  ShakespearesTheatre,
  UnitedNations,
  WomensSuffrage,
} from './Wonders';

/**
 * Civilization's 21 Wonders of the World, in its improvement table's order (civd `GAME.C` `improvements` 25-45,
 * `ECONOMY.C` `find_slot`'s menu). A city's build list keeps this order.
 */
export const buildItems = [
  Pyramids,
  HangingGardens,
  Colossus,
  Lighthouse,
  GreatLibrary,
  Oracle,
  GreatWall,
  MagellansExpedition,
  MichelangelosChapel,
  CopernicusObservatory,
  ShakespearesTheatre,
  IsaacNewtonsCollege,
  JsBachsCathedral,
  DarwinsVoyage,
  HooverDam,
  WomensSuffrage,
  ManhattanProject,
  UnitedNations,
  ApolloProgram,
  SetiProgram,
  CureForCancer,
];

export default buildItems;

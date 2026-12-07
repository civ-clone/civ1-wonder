import { BuildCost } from '@civ-clone/core-city-build/Rules/BuildCost';
import Wonder from '@civ-clone/core-wonder/Wonder';
/** What each Wonder costs, in shields, as listed. */
export declare const wonderCosts: [typeof Wonder, number][];
export declare const getRules: () => BuildCost[];
export default getRules;

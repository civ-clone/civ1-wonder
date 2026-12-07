"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const computerWonder_1 = require("../../lib/computerWonder");
const RuleIds_1 = require("../../RuleIds");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Start_1 = require("@civ-clone/core-turn-based-game/Rules/Start");
// Once every player has moved, a computer player's city may be given a Wonder (`lib/computerWonder`).
const getRules = (dependencies = {}) => [
    new Start_1.default(RuleIds_1.COMPUTER_WONDER_RULE, new Effect_1.default(() => {
        (0, computerWonder_1.giveWonder)(dependencies);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=start.js.map
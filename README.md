# civ1-wonder

A collection of `Rule`s to handle the cost and effects of `Wonder`s in-line with Civ 1.

## The computer players' Wonders

As in v474.05, the computer players don't build Wonders: their cities aren't offered them
(`COMPUTER_BUILDS_NO_WONDER_RULE`), and once every player has moved one of their cities may be given one
(`COMPUTER_WONDER_RULE`, `lib/computerWonder`): a try for each level from Chieftain up to the game's, each drawing a
Wonder and a city, for a city with more citizens than a hundredth of the Wonder's cost whose player has its advance.
The player pays a third of its gold, at most the cost. With nobody playing, none is given, and the computer players build their own. The barbarians' cities are never given one. `civ1-enhanced` can have
the computer players build their own instead (civ-clone/web-renderer#174).

## The Great Wall and the United Nations

As in v474.05, the Great Wall pacifies every other leader towards its owner (in a parley, and when two computer players
meet), and the United Nations only a computer player's leader towards a human owner: between computer players it does
nothing. "Human" is every seat not played by the computer (`civ1-difficulty`'s `isHuman`). `civ1-enhanced` can have
the United Nations act between computer players too (civ-clone/web-renderer#960). The ids are exported from
`RuleIds.ts`.

## TODO

Implement all the missing benefits:

- `ManhattanProject`

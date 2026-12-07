// The game's version, read from motor/package.json: that file is the one place it is bumped,
// so the title screen and the pause menu never fall behind a release.
import pkg from "../package.json" with { type: "json" };

export const gameVersion=pkg.version;

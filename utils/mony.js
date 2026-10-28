const toPiasters = (egp) => Math.round(egp * 100);
const toEGP = (piasters) => piasters / 100;

module.exports = { toPiasters, toEGP };
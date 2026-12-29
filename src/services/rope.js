// The skipping rope, without the picture: where it is, whether you were off the ground when it came by, and how you did.
const PI2 = Math.PI * 2
export const AIR = 0.52, SLIPS = 3, AUTO = 30
/** Coins for a run you jumped yourself: one for every two jumps, and ten more for beating your best. */
export const coins = (n, best) => Math.min(40, Math.floor(n / 2)) + (n > best && n > 0 ? 10 : 0)

export class Rope {
  constructor(auto) { this.auto = auto; this.turn = Math.PI; this.n = 0; this.slips = 0; this.time = 0; this.air = 9; this.wait = auto ? 0.6 : 1.4 }
  /** Up you go. Not again until you are down. */
  hop() { if (this.auto || this.air < AIR) return false; this.air = 0; return true }
  /** How long one turn takes: a little less with every jump, down to something brisk. */
  get lap() { return this.auto ? 0.7 : Math.max(0.68, 1.15 - this.n * 0.012) }
  /** Answers what just happened: 'jump', 'slip', 'land' or nothing. */
  step(dt) {
    if (this.over) return null
    const was = this.air; this.air += dt; if ((this.wait -= dt) > 0) return null
    this.time += dt; const from = this.turn; this.turn += (dt / this.lap) * PI2
    if (Math.floor(from / PI2) !== Math.floor(this.turn / PI2)) { // under your feet, just now
      if (this.auto || (this.air > 0.03 && this.air < AIR - 0.03)) { this.n++; return 'jump' }
      this.slips++; this.wait = 0.7; this.turn = Math.floor(this.turn / PI2) * PI2 + Math.PI; if (this.slips >= SLIPS) this.over = true; return 'slip'
    }
    return !this.auto && was < AIR && this.air >= AIR ? 'land' : null
  }
  /** How far off the ground you are, 0 to 1. */
  get up() { return this.auto ? Math.max(0, Math.cos(this.turn)) * 0.45 : this.air < AIR ? 4 * (this.air / AIR) * (1 - this.air / AIR) : 0 }
}

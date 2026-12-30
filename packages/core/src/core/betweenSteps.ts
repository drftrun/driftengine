/**
 * A number that the rules count in whole steps, for a picture that is drawn between two of them: how far through a climb, how long since a blow, how full a bar.
 *
 * Everybody draws where a body is between its last step and its next. **What is forgotten are the numbers beside it**: a progress that is read as it is stands still in one picture and goes twice as far in the next, and a pose that is worked out from it with it. At an even sixty pictures a second each picture
 * falls on a step and nothing is to be seen, so nobody finds it: at a hundred and forty-four somebody's hips go forward in jolts of half a metre a second.
 *
 * `step` it once in each step of the rules and read `at(alpha)` in a picture, with the `alpha` that is drawn with. It is a step behind the rules, as everything that is drawn so is. **A number that begins anew has to be said to**, or it runs back through all it was in one step: `cut`.
 */
export class BetweenSteps {
  private was: number;
  private is: number;

  constructor(value = 0) {
    this.was = this.is = value;
  }

  /** What it is after this step of the rules. */
  step(value: number): void {
    this.was = this.is;
    this.is = value;
  }
  /** It is another one from here on: a climb that begins again, a clock that was set back. */
  cut(value: number): void {
    this.was = this.is = value;
  }
  /** What it is in a picture `alpha` of the way from the step before to the last one. */
  at(alpha: number): number {
    return this.was + (this.is - this.was) * alpha;
  }
  /** As the rules have it. */
  get now(): number {
    return this.is;
  }
}

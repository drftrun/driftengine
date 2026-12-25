/** How an agent tells a movement: what a pose is made of, how movements are built, and what to do with what comes back. */
import { LIMBS_THAT_LAND } from './animator.ts';

export const motionGuide = (): string => `# Movements, made with DriftAnimator

make_motion takes a few poses and the frames they are reached at, sixty a second, and makes an animation every person in the game can do. What is between the poses is done the way recorded people did it: a knee leads a kick, the weight goes first, a hand comes last. So say what matters and leave the rest: three to eight poses are a whole movement.

## A pose

Places are metres from where the person stands: [to their left, up, ahead]. Told for somebody whose legs are 0.8 m from hip to ankle, and carried to a child or a giant by itself. Turns are degrees: [turned to the left, leant ahead, leant to the left], each by itself and not added to the one below. What a pose leaves out is as in the pose before it.

- hips: [0, 0.88, 0] standing, 0.83 in a fighting stance, 0.6 in a crouch, 0.48 sitting on a chair.
- pelvis, chest, head: which way each faces and leans. A chest turned 30 degrees beyond the pelvis is wound up; 45 is as far as it goes.
- leftHand, rightHand: { at: where the wrist is } or { fromShoulder: [out to its side, up, ahead] }, which goes along with the chest. An arm is 0.5 long. elbow: the direction it points, [0.3, 0, -1] for the left unless said, and [0.5, -1, 0] in a guard. palm: 0 thumb up, 90 palm down. grip: 0 open, 1 a fist. held: 1 keeps it in its place whatever the chest does, for what lands or holds on to something; say held: 0 again after.
- leftFoot, rightFoot: { at: [to the left, ahead] } is where the ball of a foot stands; [0.1, 0.1] and [-0.1, 0.1] standing. turn: which way it points. heel: degrees it is up. Off the floor: { air: [left, up, ahead] }, where the ankle is, with hang, how far the toes hang. Say at again to put it down. knee: the direction it points.

Shoulders are 1.4 high, eyes 1.65, the belt 1.0.

## Building one

- Begin and end in the pose the person stands in before and after: the same pose for every move of one fighter, {} for somebody just standing.
- Wind up the other way first, then go: 4 to 10 frames of it, more for something heavy. Then hold where it lands for 2 to 5 frames, and come back slower than it went.
- Weight: before a foot leaves the floor the hips go over the other one. In a push or a blow the hips go first and the hand last.
- lands: what arrives and when, { limb: one of ${LIMBS_THAT_LAND.map((one) => `"${one}"`).join(', ')}, at: frame }, for a blow, a kick, a catch. It is exactly there on that frame. A kick lands on a leg that is out; a stamp, which comes down on its sole, says "stamps": true.
- struck: true for what is done to them: a blow they take, a guard that is hit, a fall. It does not ease out of the stance, so put its first pose at frame 3 or 4, already well on its way: the head of somebody knocked down has moved 14 cm by the fourth frame. With falls: true for one that ends on the floor.
- stays: true for what they stay in as it ends, as somebody who has won stands there. Any other comes back to its last pose alone over its last frames, where the next movement begins.
- loop: true for what goes round, as a walk. Its last pose is its first again: give its frame with an empty pose. A walk stays in one place and its feet go back under it.
- looks: the place they look at, [0, 1.6, 2] for somebody in front.
- carried: for a fighter's move with a \`step\`, which the fight itself moves them by: { ahead: step, over: startup + active }. Tell the poses where things really are, with the lead foot stepping and the other standing, and begin again from the stance so much further on. Metres in a pose are for legs of 0.8, and \`ahead\` is the game's own.
- free: bones that go farther than one does on purpose, ["leftLowerArm"] for an arm that is broken in it. Every other joint is kept to how far it goes: an elbow or a knee is swung round so that the hand or the foot stays where you put it.
- rests: a hand that lies on them for part of it, [{ "hand": "left", "on": "hip", "from": 40, "to": 200 }], on one of hip, thigh, belly, chest, head, arm (their other arm). Say it and never leave it to the pose: a hand put near a hip is in the air or in the hip, and one that is said to rest is laid down, palm and fingers, for whatever body they have. Still put it within a hand's length of there in the pose, with its elbow out. \`fingers\` is which way they point, to their left, up, ahead: [-0.4, -0.8, 0.4] for a left hand on a hip. Arms that are crossed are two of them, each on the other arm at the same time: bring both wrists together in front of the chest, a little under the shoulders and one over the other, and they are laid on the chest, each hand in under the other arm. The one said last is on top.
- even: true deals its time out evenly: the same poses, some of them sooner or later, so that it gathers speed and loses it again. For what comes back as off or stopped at once. What lands stays on its frame. With from and nothing else, only that is done to it.
- natural: 1 unless said, as recorded people did it; 0.5 nearer to the poses, for a dance or a gesture nobody would do in a dojo; 0 the poses alone.

A jab from a guard:
{ "id": "jab-long", "name": "Long jab", "lands": { "limb": "left hand", "at": 10 }, "looks": [0, 1.6, 1.5], "poses": [
 { "at": 0, "pose": { "hips": [0, 0.83, 0], "pelvis": [-35, 4, 0], "chest": [-28, 12, 0], "leftHand": { "at": [0.05, 1.32, 0.42], "elbow": [0.5, -1, 0], "palm": 20, "grip": 1 }, "rightHand": { "at": [-0.06, 1.3, 0.2], "elbow": [-0.55, -1, -0.1], "palm": 20, "grip": 1 }, "leftFoot": { "at": [0.1, 0.27], "turn": -8, "heel": 4 }, "rightFoot": { "at": [-0.13, -0.2], "turn": -50, "heel": 20, "knee": [-0.75, 0, 0.7] } } },
 { "at": 10, "pose": { "hips": [0.02, 0.82, 0.07], "pelvis": [-50, 5, 0], "chest": [-60, 16, 0], "leftHand": { "at": [0.05, 1.44, 0.78], "palm": 85, "held": 1 } } },
 { "at": 13, "pose": {} },
 { "at": 30, "pose": { "hips": [0, 0.83, 0], "pelvis": [-35, 4, 0], "chest": [-28, 12, 0], "leftHand": { "at": [0.05, 1.32, 0.42], "palm": 20, "held": 0 } } } ] }

## What comes back

What a body could not do, with the frame and what to change: a foot under the floor, one that slides, a leg turned too far, a knee still bent as a kick lands or folded farther than knees fold, legs that go through each other, a forearm in the trunk, a jump in a hand, all of them off or stopped at once with nothing that would do that, a joint turned farther than it goes where nothing would keep it. Put each right and make it again under the same id. Then look at it on somebody: from the side, at two or three moments.

Use it by its id: a person's motion, a model's animation where the skeleton is a person's, the motion of a fighter's move, whose frame of lands is the move's own startup. With from instead of poses, an animation that is there already is done again the way somebody would.
`;

/**
 * What the estimate is multiplied by before it is stored, and divided by once the blur is done.
 *
 * **Half, because an unblurred estimate is allowed past one.** A pixel's two lines see a plane
 * turned away from the eye from two directions, and the closed form credits one of them more than
 * the whole sky and the other less: it is the average over every turn that is exactly one, and the
 * average is what the blur is for. Stored as it came, an eight-bit target clipped every turn above
 * one before the blur could average it, and every surface seen edge on came back a few percent
 * shaded with nothing on it. A line reaches π/2 at most, so half fits the whole range.
 *
 * What it gives up is one bit of the intermediate: steps of 1/128 rather than 1/256 until the
 * second axis decodes, which the eight taps a pixel averages carry below what a frame can show.
 */
export const AO_STORE = 0.5;

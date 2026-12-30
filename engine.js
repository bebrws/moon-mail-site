// A route has one or two whole-belt transformations and one final fold.
// All weights in the puzzles are nonnegative, so a record can start at zero.
const mapOp = (label, short, description, fn) =>
  ({ kind: 'map', label, short, description, fn });
const reduceOp = (label, short, description, seed, fn) =>
  ({ kind: 'reduce', label, short, description, seed, fn });

export const ops = {
  double: mapOp('Double each', '×2', 'Multiply every weight by 2.', n => n * 2),
  triple: mapOp('Triple each', '×3', 'Multiply every weight by 3.', n => n * 3),
  add1: mapOp('Add 1 to each', '+1', 'Add 1 to every weight.', n => n + 1),
  add2: mapOp('Add 2 to each', '+2', 'Add 2 to every weight.', n => n + 2),
  sub1: mapOp('Take 1 off each', '−1', 'Subtract 1 from every weight.', n => n - 1),
  sub2: mapOp('Take 2 off each', '−2', 'Subtract 2 from every weight.', n => n - 2),
  sum: reduceOp('Add them up', 'Sum', 'Start at 0 and add each weight to the total.', 0, (a, n) => a + n),
  max: reduceOp('Find the heaviest', 'Max', 'Start at 0 and keep the larger of the record and the next weight.', 0, (a, n) => Math.max(a, n)),
  product: reduceOp('Multiply together', 'Product', 'Start at 1 and multiply by each weight in turn.', 1, (a, n) => a * n)
};

export function run(input, ids) {
  const rows = [input.slice()];
  for (const id of ids.slice(0, -1)) {
    const op = ops[id];
    if (op?.kind !== 'map') throw new TypeError('Expected a map rule before the final step.');
    rows.push(rows.at(-1).map(op.fn));
  }
  const last = ops[ids.at(-1)];
  if (last?.kind !== 'reduce') throw new TypeError('A route must end with a reduce rule.');
  const totals = [last.seed];
  const value = rows.at(-1).reduce((acc, weight) => {
    const next = last.fn(acc, weight);
    totals.push(next);
    return next;
  }, last.seed);
  return { rows, totals, value };
}

export const levels = [
  // First flight. One rule changes every parcel, then the scale adds them up.
  {
    name: 'First dispatch', input: [1, 2, 3, 4], goal: 14,
    slots: [['double', 'add1'], ['sum']],
    hint: 'The parcels weigh 10 together. How much should each of the four gain to reach 14?'
  },
  {
    name: 'Twin moons', input: [2, 3, 1], goal: 12,
    slots: [['add1', 'double'], ['sum']],
    hint: 'The original total is 6. Imagine a second copy of every parcel.'
  },
  {
    name: 'Light cargo', input: [4, 5, 3], goal: 9,
    slots: [['add1', 'double', 'sub1'], ['sum']],
    hint: 'You need to lose 3 altogether. Share that loss across all three parcels.'
  },
  {
    name: 'Star stamps', input: [3, 1, 2, 1], goal: 15,
    slots: [['double', 'add2', 'add1'], ['sum']],
    hint: 'Doubling gets you to 14. Can four equal gains add up to 8 instead?'
  },
  {
    name: 'Five in line', input: [2, 2, 1, 3, 2], goal: 30,
    slots: [['add2', 'double', 'triple'], ['sum']],
    hint: 'The starting total is 10. How many copies of 10 make 30?'
  },
  {
    name: 'Fuel limit', input: [5, 3, 4, 2], goal: 6,
    slots: [['sub1', 'add1', 'double', 'sub2'], ['sum']],
    hint: 'Take 8 off the total across four parcels. A parcel can end up at zero.'
  },
  // Two map passes. Each slot offers the same rules in a different order.
  {
    name: 'Stamp first', input: [1, 2, 3], goal: 18,
    slots: [['double', 'add1'], ['add1', 'double'], ['sum']],
    hint: 'Try the two rules in the opposite order. A stamp added before doubling gets doubled too.'
  },
  {
    name: 'Late pickup', input: [1, 3, 2, 2], goal: 20,
    slots: [['add1', 'double'], ['double', 'add1'], ['sum']],
    hint: 'Double the original total in your head. You still need 4 more across four parcels.'
  },
  {
    name: 'Light lift', input: [2, 4, 3], goal: 12,
    slots: [['double', 'sub1'], ['sub1', 'double'], ['sum']],
    hint: 'You want the last pass to turn 6 into 12. Which first pass brings 9 down to 6?'
  },
  {
    name: 'Orbit shift', input: [2, 1, 2, 1], goal: 26,
    slots: [['add2', 'triple'], ['triple', 'add2'], ['sum']],
    hint: 'Adding 2 to each parcel adds 8 altogether. Try saving that for the last pass.'
  },
  {
    name: 'Comet trail', input: [1, 1, 3], goal: 22,
    slots: [['double', 'add1', 'add2'], ['add1', 'double', 'add2'], ['sum']],
    hint: 'Half of 22 is 11. Find a rule that takes the first total from 5 to 11.'
  },
  {
    name: 'Rocket boost', input: [2, 4, 2, 3], goal: 29,
    slots: [['sub1', 'double', 'triple'], ['double', 'sub1', 'triple'], ['sum']],
    hint: 'Try getting to 33 on the first pass. The next pass can take off 4.'
  },
  // A reducer can build a total, track a record, or build a product.
  {
    name: 'Heavy cargo', input: [2, 3, 4], goal: 8,
    slots: [['add1', 'double'], ['sum', 'max']],
    hint: 'The total is already bigger than 8. Aim to make just the heaviest parcel weigh 8.'
  },
  {
    name: 'Cargo cubes', input: [1, 2, 1], goal: 12,
    slots: [['double', 'add1'], ['sum', 'product']],
    hint: 'The same three weights can make very different answers. Try multiplying 2, 3 and 2.'
  },
  {
    name: 'Station scale', input: [1, 2, 3, 3], goal: 17,
    slots: [['double', 'add1', 'add2'], ['max', 'sum']],
    hint: 'No single parcel can reach 17. The original total needs 8 more across four parcels.'
  },
  {
    name: 'Tall order', input: [2, 3, 4], goal: 7,
    slots: [['sub1', 'double'], ['double', 'sub1'], ['sum', 'max']],
    hint: 'Follow the 4. Can you turn it into 7 and report just the biggest weight?'
  },
  {
    name: 'Three crates', input: [1, 2, 1], goal: 45,
    slots: [['add1', 'double'], ['double', 'add1'], ['sum', 'product', 'max']],
    hint: 'The two outside parcels match. Try to make them both 3, with a 5 in the middle.'
  },
  {
    name: 'Homeward bound', input: [3, 3, 4], goal: 16,
    slots: [['sub1', 'sub2'], ['add1', 'double'], ['max', 'sum', 'product']],
    hint: 'Try to make the first two parcels weigh 2 each and the last one weigh 4. Which rule turns those into 16?'
  }
];

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filename = path.join(__dirname, '..', 'src', 'model.js');
const source = fs.readFileSync(filename, 'utf8');
const { Net, model, samples } = vm.runInNewContext(
  source + '\n;({ Net, model, samples })', {}, { filename }
);

const rates = [0.2, 0.6, 1.2];

// Continuous play checks the mission after every pair of full-batch updates.
function reach(net, train, rate, maxEpoch, ready) {
  for (let epoch = 2; epoch <= maxEpoch; epoch += 2) {
    net.step(train, rate);
    net.step(train, rate);
    const metrics = net.measure(train);
    assert.ok(Number.isFinite(metrics.loss));
    if (ready(metrics)) return;
  }
  assert.fail(`No qualifying checkpoint in ${maxEpoch} epochs at rate ${rate}`);
}

test('01 · manual slider settings separate all 20 echoes', () => {
  const { train } = samples(0);
  const net = model(0);
  assert.equal(train.length, 20);
  assert.ok(net.measure(train).hit < train.length);
  net.layers[0][0][0] = 0.5;
  net.layers[0][0][2] = 0.1;
  assert.equal(net.measure(train).hit, 20);
  for (const [x, y, c] of train) {
    assert.equal(+(0.5 * x + y + 0.1 >= 0), c);
  }
});

test('02 · gradient descent meets both objectives at every selectable rate', () => {
  const { train } = samples(1);
  for (const rate of rates) {
    const net = model(1);
    assert.ok(net.measure(train).loss > 0.4);
    reach(net, train, rate, 300, m => m.acc >= 95 && m.loss <= 0.4);
  }
});

test('03 · a nonlinear hidden layer solves the same XOR data that defeats the linear baseline', () => {
  const { train } = samples(2);
  for (const rate of rates) {
    const baseline = model(2, false);
    for (let i = 0; i < 20; i++) baseline.step(train, rate);
    assert.ok(baseline.measure(train).acc < 95);
    reach(model(2, true), train, rate, 350, m => m.acc >= 95 && m.loss <= 0.28);
  }
});

test('05 · validation echoes share neither rows nor coordinates with either training region', () => {
  const { train, extra, val } = samples(4);
  assert.deepEqual([train.length, extra.length, val.length], [14, 14, 36]);
  assert.ok(train.every(([, y]) => y > 0));
  assert.ok(extra.every(([, y]) => y < 0));
  assert.ok(val.some(([, y]) => y > 0) && val.some(([, y]) => y < 0));
  const all = [...train, ...extra, ...val];
  assert.equal(new Set(all).size, all.length);
  assert.equal(new Set(all.map(([x, y]) => x + ',' + y)).size, all.length);
  const net = model(4);
  const before = JSON.stringify(net.layers);
  net.measure(val);
  assert.equal(JSON.stringify(net.layers), before, 'evaluation must not update parameters');
});

test('05 · northern data alone leaves a validation gap, adding southern samples clears both gates', () => {
  const { train, extra, val } = samples(4);
  const untouched = JSON.stringify(val);
  for (const rate of rates) {
    const north = model(4);
    for (let i = 0; i < 20; i++) north.step(train, rate);
    assert.ok(north.measure(train).acc >= 90);
    assert.ok(north.measure(val).acc < 90);
    const both = model(4);
    reach(both, [...train, ...extra], rate, 200, m =>
      m.acc >= 90 && both.measure(val).acc >= 90
    );
  }
  assert.equal(JSON.stringify(val), untouched);
});

test('Backpropagation · one full update matches central differences for all weights and biases', () => {
  const net = new Net([2, 8, 6, 1], 37);
  const { train } = samples(3);
  const eps = 1e-5;
  const rate = 0.01;
  const original = JSON.parse(JSON.stringify(net.layers));
  // Compute the reference objective independently of Net.measure.
  const loss = () => train.reduce((sum, [x, y, c]) => {
    const p = net.forward(x, y);
    return sum - (c ? Math.log(p) : Math.log1p(-p));
  }, 0) / train.length;
  const gradients = net.layers.map(layer => layer.map(row => row.map((w, j) => {
    row[j] = w + eps;
    const high = loss();
    row[j] = w - eps;
    const low = loss();
    row[j] = w;
    return (high - low) / (2 * eps);
  })));
  net.step(train, rate);
  let count = 0;
  gradients.forEach((layer, l) => layer.forEach((row, i) => row.forEach((expected, j) => {
    const actual = (original[l][i][j] - net.layers[l][i][j]) / rate;
    assert.ok(Math.abs(actual - expected) < 1e-7,
      `Parameter [${l}][${i}][${j}] got ${actual}, expected ${expected}`);
    count++;
  })));
  assert.equal(count, 8 * 3 + 6 * 9 + 7);
});

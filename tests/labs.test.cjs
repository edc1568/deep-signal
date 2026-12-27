'use strict';
// Run with node --test tests/labs.test.cjs. No browser or dependencies needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The lab fragments only need class, tag and data-* selectors, click bubbling
// and a few HTML element properties. This does not attempt to test layout.
class Element {
  constructor(tag = 'div', attrs = {}, parent = null) {
    this.tag = tag;
    this.attrs = attrs;
    this.dataset = Object.fromEntries(Object.entries(attrs)
      .filter(([k]) => k.startsWith('data-')).map(([k,v]) => [k.slice(5),v]));
    this.parent = parent;
    this.children = [];
    this.style = {};
    this.clientWidth = 320;
    this.hidden = 'hidden' in attrs;
    this.disabled = 'disabled' in attrs;
    this.className = attrs.class || '';
    this.classList = {
      toggle: (name, yes) => {
        const classes = new Set(this.className.split(/\s+/).filter(Boolean));
        if (yes) classes.add(name);
        else classes.delete(name);
        this.className = [...classes].join(' ');
      }
    };
    this.textContent = '';
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  get firstChild() { return this.children[0]; }
  get lastElementChild() { return this.children.at(-1); }
  get innerHTML() { return this.html || ''; }
  set innerHTML(html) {
    this.html = html;
    this.children = [];
    // SVG and CSS are output only. Parse just the interactive HTML.
    const markup = html.replace(/<(style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    let current = this;
    for (const [,close,tag,raw] of markup.matchAll(/<(\/?)(\w+)\b([^>]*)>/g)) {
      if (close) { current = current.parent; continue; }
      const attrs = {};
      for (const [,k,v] of raw.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[k] = v ?? '';
      const child = new Element(tag,attrs,current);
      current.children.push(child);
      if (!/^(br|hr|input|img)$/.test(tag) && !raw.endsWith('/')) current = child;
    }
  }
  matches(selector) {
    const parts = selector.split(' ');
    const [,tag,cls,key,value] = /^(\w+)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/.exec(parts.pop());
    if (tag && this.tag !== tag) return false;
    if (cls && !this.className.split(/\s+/).includes(cls)) return false;
    if (key && (!(key in this.attrs) || value !== undefined && this.attrs[key] !== value)) return false;
    return !parts.length || !!this.parent?.closest(parts.join(' '));
  }
  closest(s) { return this.matches(s) ? this : this.parent?.closest(s); }
  querySelectorAll(s) {
    const found = [];
    const visit = parent => {
      for (const child of parent.children) {
        if (child.matches(s)) found.push(child);
        visit(child);
      }
    };
    visit(this);
    return found;
  }
  querySelector(s) { return this.querySelectorAll(s)[0] ?? null; }
  contains(node) { return this === node || this.children.some(child => child.contains(node)); }
  addEventListener(type,fn) { this['on'+type] = fn; }
  click() {
    assert.ok(!this.disabled, 'Tried to click a disabled control');
    for (let el=this; el; el=el.parent) {
      assert.ok(!el.hidden, 'Tried to click a hidden control');
      el.onclick?.({target:this});
    }
  }
}

function mount(name) {
  const src = ['../src','./src','.'].map(dir => path.resolve(__dirname,dir,name+'.js')).find(f=>fs.existsSync(f));
  assert.ok(src, 'Missing src/'+name+'.js');
  const host = new Element(), timers = new Map();
  let passes = 0, seq = 0;
  const context = vm.createContext({
    setInterval(fn) { timers.set(++seq,fn); return seq; },
    clearInterval(id) { timers.delete(id); }
  });
  const lab = vm.runInContext(fs.readFileSync(src,'utf8')+'\n;'+name+'Lab',context,{filename:src});
  lab(host, () => ++passes);
  const find = selector => {
    const el = host.querySelector(selector);
    assert.ok(el, 'Control not rendered: '+selector);
    return el;
  };
  const control = key => '['+({vision:'data-vision',language:'data-ll'})[name]+'="'+key+'"]';
  return {
    host, find, timers,
    passes: n => assert.equal(passes,n,'Unexpected pass callback count'),
    click: (...keys) => keys.forEach(key=>find(control(key)).click()),
    tick(n) {
      for (let i=0;i<n;i++) {
        assert.equal(timers.size,1,'Expected one running scanner');
        timers.values().next().value();
      }
    }
  };
}

test('06 / Xavier, standardization, then learning rate decay',()=>{
  const {find,passes} = mount('trainer');
  const metric = () => [find('.tlacc').textContent,+find('.tlloss').textContent];
  assert.deepEqual(metric(),['50%',0.693]);
  find('[data-fix="0"]').click();
  assert.ok(metric()[1] > 1, 'Expect unstable training on unscaled inputs');
  find('[data-fix="1"]').click();
  assert.ok(metric()[1] > .15);
  passes(0);
  find('[data-fix="2"]').click();
  assert.deepEqual(metric(),['96%',0.113]);
  passes(1);
});

test('06 / changing schedule alone fails, re-solving does not repeat pass',()=>{
  const {find,passes} = mount('trainer');
  const set = (i,on=true) => find('[data-'+(on?'fix':'base')+'="'+i+'"]').click();
  set(2); set(1);
  assert.equal(find('.tlacc').textContent,'50%');
  passes(0);
  set(0); passes(1);
  set(0,false);
  assert.equal(find('.tlacc').textContent,'50%');
  set(0); set(0);
  assert.equal(find('.tlacc').textContent,'96%');
  passes(1);
});

test('07 / vertical kernel, max pool and classify two unseen frames',()=>{
  const {find,click,tick,timers,passes} = mount('vision');
  click('vertical','scan'); tick(36);
  assert.equal(timers.size,0);
  const readGrid = id => find('[data-grid="'+id+'"]').children.slice(0,-1).map(c=>Number(c.textContent));
  assert.equal(readGrid('map').length,36);
  assert.equal(Math.max(...readGrid('map')),3);
  click('pool','max');
  const pooled = readGrid('pool');
  assert.equal(pooled.length,9);
  assert.equal(Math.max(...pooled),3);
  click('classify','pipe');
  assert.match(find('[data-v="scene"]').textContent,/B/);
  passes(0);
  click('cable'); passes(1);
  assert.equal(find('[data-v="actions"]').hidden,true);
  click('horizontal','vertical'); passes(1);
});

test('07 / wrong kernel, pause and retry, wrong pooling and classifications',()=>{
  const {host,find,click,tick,timers,passes} = mount('vision');
  const retry = () => assert.match(find('[data-v="msg"]').className,/vretry/);
  click('horizontal','scan'); tick(5); click('scan');
  assert.equal(timers.size,0);
  click('step');
  assert.match(find('[data-v="progress"]').textContent,/6 \/ 36/);
  click('scan'); tick(30); retry();
  assert.equal(host.querySelector('[data-vision="pool"]'),null);
  click('retry','vertical','scan'); tick(36);
  click('pool','mean'); retry();
  assert.equal(host.querySelector('[data-vision="classify"]'),null);
  click('max','classify','cable'); retry();
  assert.match(find('[data-v="scene"]').textContent,/A/);
  click('pipe','pipe'); retry();
  passes(0); click('cable'); passes(1);
});

test('07 / leaving the lab stops the automatic scanner',()=>{
  const {host,click,tick,timers,passes} = mount('vision');
  click('scan'); tick(1);
  host.innerHTML = '';
  tick(1);
  assert.equal(timers.size,0);
  passes(0);
});

test('08 / ordered directions, gate the warning, terminate with EOS',()=>{
  const {find,click,passes} = mount('language');
  click('dir2','dir0','next','write','hold','write','next');
  click('code2','code0');
  assert.match(find('.ll-bottom').innerHTML,/\(\+1, \+1\)/);
  passes(0);
  click('end');
  assert.match(find('.ll-state').innerHTML,/E1.*N1.*EOS/);
  assert.equal(find('[data-ll="end"]').disabled,true);
  passes(1);
});

test('08 / right endpoint in wrong order fails, gate and decoder errors are recoverable',()=>{
  const {find,click,passes} = mount('language');
  const error = () => assert.match(find('.ll-note').className,/ll-error/);
  click('dir0','dir2'); error();
  assert.match(find('.ll-bottom').innerHTML,/\(\+1, \+1\)/);
  assert.equal(find('[data-ll="next"]').hidden,true);
  click('undo','undo','dir2','dir0','next');
  click('hold'); error();
  click('write','write'); error();
  click('hold','write','next','end'); error();
  click('code0'); error();
  click('code2','undo','code2','code0','code1'); error();
  passes(0);
  click('end'); passes(1);
});

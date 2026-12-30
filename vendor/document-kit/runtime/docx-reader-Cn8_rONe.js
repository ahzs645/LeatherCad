import { $ as e, A as t, At as n, B as r, C as i, Ct as a, D as o, E as s, Et as c, F as l, Ft as u, Gt as d, H as f, Ht as p, I as m, It as h, J as g, Kt as _, L as v, M as y, Mt as b, N as x, Nt as S, O as C, Ot as w, P as T, Q as E, Qt as D, R as ee, S as O, St as k, T as A, Tt as j, U as te, V as M, Vt as N, W as P, Wt as ne, X as re, Xt as ie, Y as ae, Yt as oe, Zt as se, _t as ce, a as le, an as ue, at as de, b as fe, bt as F, c as pe, cn as me, ct as he, dt as ge, ft as I, g as _e, gt as ve, ht as ye, i as be, in as L, j as xe, jt as Se, k as Ce, kt as we, l as Te, lt as Ee, mt as R, nt as De, ot as Oe, p as ke, pt as Ae, q as je, qt as Me, r as Ne, rn as z, s as Pe, st as Fe, t as Ie, tn as B, tt as Le, ut as Re, vt as V, w as ze, wt as Be, x as Ve, xt as He, y as Ue, yt as H, z as We } from "./pptx-reader-Bqky1fmx.js";
import { c as Ge, l as Ke, o as qe, r as Je, s as Ye, t as Xe } from "./primitives-BWL0qa3h.js";
import { C as Ze, S as U, _ as Qe, b as W, d as $e, g as et, h as tt, l as nt, m as rt, p as it, v as at, w as ot, x as G, y as st } from "./document-CN5_WE3A.js";
import { XMLParser as ct } from "fast-xml-parser";
// src/ream/core/bidi/segments.ts
var lt = 65532, ut = 8235, dt = 8236;
function ft(e, t) {
	let n = [], r = [], i = 0;
	for (let t of e) {
		let e = t.object === !0, a = t.rtl === !0 ? ut : 0;
		if (a && (n.push(a), r.push(-1)), e) n.push(lt), r.push(i), i++;
		else for (let e of t.text) n.push(e.codePointAt(0)), r.push(i), i++;
		a && (n.push(dt), r.push(-1));
	}
	let { levels: a } = _(n, t), o = Array(i).fill(+(t === "rtl"));
	for (let e = 0; e < n.length; e++) {
		let t = r[e];
		t >= 0 && (o[t] = a[e]);
	}
	return o;
}
// src/ream/core/font/ttf-subset.ts
var pt = 8, mt = 50, ht = 2981146554, gt = /* @__PURE__ */ new Set([
	"glyf",
	"head",
	"hhea",
	"hmtx",
	"loca",
	"maxp",
	"cvt ",
	"fpgm",
	"prep",
	"OS/2"
]), _t = 1, vt = 8, yt = 32, bt = 64, xt = 128;
function St(e, t) {
	let n = e.tables.get("glyf"), r = e.tables.get("loca");
	if (!n || !r) throw Error("Subsetting requires a TrueType font with glyf+loca tables");
	let { newGlyf: i, newLoca: a } = Dt(e, n, wt(e, n, t));
	return Ot(e, i, a);
}
function Ct(e, t) {
	let n = e.tables.get("glyf");
	return n ? wt(e, n, t) : /* @__PURE__ */ new Set([0, ...t]);
}
function wt(e, t, n) {
	let r = /* @__PURE__ */ new Set([0]);
	for (let e of n) r.add(e);
	let i = [...r];
	for (; i.length > 0;) {
		let n = Tt(e, t, i.pop());
		if (!(!n || n.length < 10) && !(jt(n, 0) >= 0)) for (let e of Et(n)) r.has(e) || (r.add(e), i.push(e));
	}
	return r;
}
function Tt(e, t, n) {
	if (n < 0 || n >= e.numGlyphs) return null;
	let r = e.glyphOffsets[n], i = e.glyphOffsets[n + 1];
	return i <= r ? null : e.raw.subarray(t.offset + r, t.offset + i);
}
function Et(e) {
	let t = [], n = 10, r = 0;
	do {
		if (n + 4 > e.length) break;
		r = e[n] << 8 | e[n + 1], n += 2;
		let i = e[n] << 8 | e[n + 1];
		n += 2, t.push(i), n += r & _t ? 4 : 2, r & vt ? n += 2 : r & bt ? n += 4 : r & xt && (n += 8);
	} while (r & yt);
	return t;
}
function Dt(e, t, n) {
	let r = [], i = Array(e.numGlyphs + 1), a = 0;
	for (let o = 0; o < e.numGlyphs; o++) {
		if (i[o] = a, !n.has(o)) continue;
		let s = Tt(e, t, o);
		s && (r.push(s), a += s.length, a & 1 && (r.push(/* @__PURE__ */ new Uint8Array(1)), a++));
	}
	return i[e.numGlyphs] = a, {
		newGlyf: Mt(r),
		newLoca: i
	};
}
function Ot(e, t, n) {
	let r = new Uint8Array((e.numGlyphs + 1) * 4), i = new DataView(r.buffer);
	for (let t = 0; t <= e.numGlyphs; t++) i.setUint32(t * 4, n[t], !1);
	let a = e.tables.get("head"), o = e.raw.subarray(a.offset, a.offset + a.length), s = new Uint8Array(o);
	s[pt] = 0, s[9] = 0, s[10] = 0, s[11] = 0, s[mt] = 0, s[51] = 1;
	let c = [...e.tables.keys()].filter((e) => gt.has(e)), l = /* @__PURE__ */ new Map();
	for (let n of c) if (n === "glyf") l.set(n, t);
	else if (n === "loca") l.set(n, r);
	else if (n === "head") l.set(n, s);
	else {
		let t = e.tables.get(n);
		l.set(n, e.raw.subarray(t.offset, t.offset + t.length));
	}
	let u = c.length, d = 12 + 16 * u, f = [], p = d;
	for (let e of c) {
		let t = l.get(e), n = p, r = t.length, i = At(t);
		for (f.push({
			tag: e,
			offset: n,
			length: r,
			checksum: i,
			data: t
		}), p += r; p & 3;) p++;
	}
	let m = new Uint8Array(p), h = new DataView(m.buffer);
	h.setUint32(0, e.sfntVersion, !1), h.setUint16(4, u, !1);
	let { searchRange: g, entrySelector: _, rangeShift: v } = kt(u);
	h.setUint16(6, g, !1), h.setUint16(8, _, !1), h.setUint16(10, v, !1);
	for (let e = 0; e < f.length; e++) {
		let t = f[e], n = 12 + e * 16;
		m[n] = t.tag.charCodeAt(0), m[n + 1] = t.tag.charCodeAt(1), m[n + 2] = t.tag.charCodeAt(2), m[n + 3] = t.tag.charCodeAt(3), h.setUint32(n + 4, t.checksum, !1), h.setUint32(n + 8, t.offset, !1), h.setUint32(n + 12, t.length, !1);
	}
	for (let e of f) m.set(e.data, e.offset);
	let y = ht - At(m) >>> 0, b = f.find((e) => e.tag === "head");
	return h.setUint32(b.offset + pt, y, !1), m;
}
function kt(e) {
	let t = 0, n = 1;
	for (; n * 2 <= e;) n *= 2, t++;
	let r = n * 16, i = e * 16 - r;
	return {
		searchRange: r,
		entrySelector: t,
		rangeShift: i
	};
}
function At(e) {
	let t = 0, n = e.length, r = 0;
	for (; r + 4 <= n;) {
		let n = e[r], i = e[r + 1], a = e[r + 2], o = e[r + 3], s = n * 16777216 + (i << 16 | a << 8 | o);
		t = t + s >>> 0, r += 4;
	}
	if (r < n) {
		let i = 0;
		for (let t = 0; t < 4; t++) i = i * 256 + (r + t < n ? e[r + t] : 0);
		t = t + i >>> 0;
	}
	return t;
}
function jt(e, t) {
	let n = e[t] << 8 | e[t + 1];
	return n >= 32768 ? n - 65536 : n;
}
function Mt(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
// src/ream/core/font/ligatures.ts
function Nt(e) {
	let t = It.get(e);
	if (t !== void 0) return t;
	if (e >= 119808 && e <= 120831) return Lt(e);
	if (e >= 8448 && e <= 8527) {
		let t = Lt(e);
		return t?.length === 1 ? t : void 0;
	}
}
function Pt(e) {
	for (let t of e) if (Nt(t.codePointAt(0)) !== void 0) return !0;
	return !1;
}
function Ft(e) {
	return It.get(e);
}
var It = /* @__PURE__ */ new Map([
	[64256, "ff"],
	[64257, "fi"],
	[64258, "fl"],
	[64259, "ffi"],
	[64260, "ffl"],
	[64261, "st"],
	[64262, "st"]
]);
function Lt(e) {
	let t = String.fromCodePoint(e), n = t.normalize("NFKD");
	return n === t ? void 0 : n;
}
// src/ream/core/font/indic-table.ts
var Rt = "8d8d8d8d2424242424242424242424242424242424141414141414141414141414141414141414141414141414141414g4141414141414141414797938id7972797979797979797979797979794872790eadad8d8d7979791414141414141414242479790e0eb4b4b4b4b4b4b4b4b4b40e0e2424242424241414141414141414b48d8d8d0e24242424242424240e0e24240e0e242414141414141414141414141414141414141414140e141414141414g40e140e0e0e141414140e0e38id7c727c797979790e0e72720e0e7c7c48140e0e0e0e0e0e0e0e7c0e0e0e0e14140e14242479790e0eb4b4b4b4b4b4b4b4b4b4g4140e0e0e0e0e0e0e0e0e0eb40e8d0e0e8d8d8d0e2424242424240e0e0e0e24240e0e242414141414141414141414141414141414141414140e141414141414g40e14140e14140e14140e0e380e7c72ec7c7c0e0e0e0e7c7c0e0e7c7c480e0e0e780e0e0e0e0e0e0e141414140e140e0e0e0e0e0e0eb4b4b4b4b4b4b4b4b4b48d8d14140eh40e0e0e0e0e0e0e0e0e0e0e8d8d8d0e2424242424242424240e2424240e242414141414141414141414141414141414141414140e141414141414g40e14140e14141414140e0e38id7c727c7c7c7c7c790e79797c0e7c7c480e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0e24247c7c0e0eb4b4b4b4b4b4b4b4b4b40e0e0e0e0e0e0e0e0e14ad36ad3636360e878d8d0e24242424242424240e0e24240e0e242414141414141414141414141414141414141414140e141414141414g40e14140e14141414140e0e38id7c757c797979790e0e72750e0e7c7c480e0e0e0e0e757536757c0e0e0e0e14140e14242479790e0eb4b4b4b4b4b4b4b4b4b40e140e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0e8d0e0e2424242424240e0e0e2424240e242424140e0e0e14140e140e14140e0e0e14140e0e0e1414140e0e0e1414g41414141414141414140e0e0e0e7c7c797c7c0e0e0e7272720e7c7c7c460e0e0e0e0e0e0e0e0e7c0e0e0e0e0e0e0e0e0e0e0e0e0e0eb4b4b4b4b4b4b4b4b4b40e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0e8d8d8d8d8d24242424242424240e2424240e24242414141414141414141414141414141414141414140e141414141414g41414141414141414140e0e38id777777777779790e7777770e777777460e0e0e0e0e0e0e77770e1414140e0e140e0e242477770e0eb4b4b4b4b4b4b4b4b4b40e0e0e0e0e0e0e0e0e0e0e0e0e0e0e0eb48d8d8d0e24242424242424240e2424240e24242414141414141414141414141414141414141414140e141414141414g41414140e14141414140e0e38id777777777779790e7779790e797977460e0e0e0e0e0e0e79790e0e0e0e0e0e14140e242477770e0eb4b4b4b4b4b4b4b4b4b40ej4j48d0e0e0e0e0e0e0e0e0e0e0e0e8d8d8d8d8d24242424242424240e2424240e242424141414141414141414141414141414141414141414141414141414g4141414141414141414147979id7c7c7c7c7c7c7c0e7272720e7c7c7c46f60e0e0e0e0e1414147c0e0e0e0e0e0e0e2424247c7c0e0eb4b4b4b4b4b4b4b4b4b40e0e0e0e0e0e0e0e0e0e141414141414", zt = "adadad0eadadadadadadadadadadadadadadadadadadadadadididididadidididid1414adj4j4adadadb40e0e0e0e0e", Bt = "adadadadadadadadadadadadadadadadadadidididididid0e0e0e0e0e0e2479", Vt = [
	[
		45,
		11,
		4
	],
	[
		48,
		11,
		4
	],
	[
		49,
		11,
		4
	],
	[
		50,
		11,
		4
	],
	[
		51,
		11,
		4
	],
	[
		52,
		11,
		4
	],
	[
		53,
		11,
		4
	],
	[
		54,
		11,
		4
	],
	[
		55,
		11,
		4
	],
	[
		56,
		11,
		4
	],
	[
		57,
		11,
		4
	],
	[
		160,
		11,
		4
	],
	[
		178,
		8,
		13
	],
	[
		179,
		8,
		13
	],
	[
		215,
		11,
		4
	],
	[
		8204,
		5,
		14
	],
	[
		8205,
		6,
		14
	],
	[
		8208,
		11,
		4
	],
	[
		8209,
		11,
		4
	],
	[
		8210,
		11,
		4
	],
	[
		8211,
		11,
		4
	],
	[
		8212,
		11,
		4
	],
	[
		8308,
		8,
		13
	],
	[
		8322,
		8,
		13
	],
	[
		8323,
		8,
		13
	],
	[
		8324,
		8,
		13
	],
	[
		9676,
		12,
		4
	]
], Ht = [
	[
		2345,
		2344,
		2364,
		!1
	],
	[
		2353,
		2352,
		2364,
		!1
	],
	[
		2356,
		2355,
		2364,
		!1
	],
	[
		2392,
		2325,
		2364,
		!0
	],
	[
		2393,
		2326,
		2364,
		!0
	],
	[
		2394,
		2327,
		2364,
		!0
	],
	[
		2395,
		2332,
		2364,
		!0
	],
	[
		2396,
		2337,
		2364,
		!0
	],
	[
		2397,
		2338,
		2364,
		!0
	],
	[
		2398,
		2347,
		2364,
		!0
	],
	[
		2399,
		2351,
		2364,
		!0
	],
	[
		2507,
		2503,
		2494,
		!1
	],
	[
		2508,
		2503,
		2519,
		!1
	],
	[
		2524,
		2465,
		2492,
		!0
	],
	[
		2525,
		2466,
		2492,
		!0
	],
	[
		2527,
		2479,
		2492,
		!0
	],
	[
		2611,
		2610,
		2620,
		!0
	],
	[
		2614,
		2616,
		2620,
		!0
	],
	[
		2649,
		2582,
		2620,
		!0
	],
	[
		2650,
		2583,
		2620,
		!0
	],
	[
		2651,
		2588,
		2620,
		!0
	],
	[
		2654,
		2603,
		2620,
		!0
	],
	[
		2888,
		2887,
		2902,
		!1
	],
	[
		2891,
		2887,
		2878,
		!1
	],
	[
		2892,
		2887,
		2903,
		!1
	],
	[
		2908,
		2849,
		2876,
		!0
	],
	[
		2909,
		2850,
		2876,
		!0
	],
	[
		2964,
		2962,
		3031,
		!1
	],
	[
		3018,
		3014,
		3006,
		!1
	],
	[
		3019,
		3015,
		3006,
		!1
	],
	[
		3020,
		3014,
		3031,
		!1
	],
	[
		3144,
		3142,
		3158,
		!1
	],
	[
		3264,
		3263,
		3285,
		!1
	],
	[
		3271,
		3270,
		3285,
		!1
	],
	[
		3272,
		3270,
		3286,
		!1
	],
	[
		3274,
		3270,
		3266,
		!1
	],
	[
		3275,
		3274,
		3285,
		!1
	],
	[
		3402,
		3398,
		3390,
		!1
	],
	[
		3403,
		3399,
		3390,
		!1
	],
	[
		3404,
		3398,
		3415,
		!1
	]
], Ut = [
	[2364, 7],
	[2381, 9],
	[2385, 230],
	[2386, 220],
	[2387, 230],
	[2388, 230],
	[2492, 7],
	[2509, 9],
	[2558, 230],
	[2620, 7],
	[2637, 9],
	[2748, 7],
	[2765, 9],
	[2876, 7],
	[2893, 9],
	[3021, 9],
	[3132, 7],
	[3149, 9],
	[3157, 84],
	[3158, 91],
	[3260, 7],
	[3277, 9],
	[3387, 9],
	[3388, 9],
	[3405, 9],
	[7376, 230],
	[7377, 230],
	[7378, 230],
	[7380, 1],
	[7381, 220],
	[7382, 220],
	[7383, 220],
	[7384, 220],
	[7385, 220],
	[7386, 230],
	[7387, 230],
	[7388, 220],
	[7389, 220],
	[7390, 220],
	[7391, 220],
	[7392, 230],
	[7394, 1],
	[7395, 1],
	[7396, 1],
	[7397, 1],
	[7398, 1],
	[7399, 1],
	[7400, 1],
	[7405, 220],
	[7412, 230],
	[7416, 230],
	[7417, 230],
	[43232, 230],
	[43233, 230],
	[43234, 230],
	[43235, 230],
	[43236, 230],
	[43237, 230],
	[43238, 230],
	[43239, 230],
	[43240, 230],
	[43241, 230],
	[43242, 230],
	[43243, 230],
	[43244, 230],
	[43245, 230],
	[43246, 230],
	[43247, 230],
	[43248, 230],
	[43249, 230]
], Wt = 1, Gt = 14, Kt = 8, qt = 16, Jt = 65280, Yt = 3, Xt = 6, Zt = 8, Qt = 1024, K = (e, t) => e[t] << 8 | e[t + 1], $t = (e, t) => {
	let n = K(e, t);
	return n >= 32768 ? n - 65536 : n;
}, en = (e, t) => e[t] * 16777216 + (e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]), tn = (e, t) => String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]), nn = class e {
	parsed;
	static cache = /* @__PURE__ */ new WeakMap();
	gsub;
	gpos;
	raw;
	glyphClasses;
	attachClasses;
	markSets;
	coverages = /* @__PURE__ */ new Map();
	classDefs = /* @__PURE__ */ new Map();
	constructor(e) {
		this.parsed = e, this.raw = e.raw;
		let t = e.tables.get("GDEF"), n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = [];
		if (t) try {
			let e = t.offset, a = K(this.raw, e + 2), o = K(this.raw, e + 4), s = K(this.raw, e + 10);
			o && (n = this.classDef(e + o)), s && (r = this.classDef(e + s));
			let c = a >= 2 ? K(this.raw, e + 12) : 0;
			if (c) {
				let t = e + c, n = K(this.raw, t + 2);
				for (let e = 0; e < n; e++) i.push(t + en(this.raw, t + 4 + 4 * e));
			}
		} catch {
			n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = [];
		}
		this.glyphClasses = n, this.attachClasses = r, this.markSets = i;
		let a = this.readTable("GSUB"), o = this.readTable("GPOS");
		a && (this.gsub = a), o && (this.gpos = o);
	}
	static of(t) {
		let n = e.cache.get(t);
		return n || (n = new e(t), e.cache.set(t, n)), n;
	}
	glyphClass(e) {
		return this.glyphClasses.get(e) ?? 0;
	}
	attachClass(e) {
		return this.attachClasses.get(e) ?? 0;
	}
	inMarkSet(e, t) {
		let n = this.markSets[e];
		return n !== void 0 && this.coverage(n).has(t);
	}
	coverage(e) {
		let t = this.coverages.get(e);
		if (t) return t;
		let n = this.raw, r = /* @__PURE__ */ new Map(), i = K(n, e);
		if (i === 1) {
			let t = K(n, e + 2);
			for (let i = 0; i < t; i++) r.set(K(n, e + 4 + 2 * i), i);
		} else if (i === 2) {
			let t = K(n, e + 2);
			for (let i = 0; i < t; i++) {
				let t = e + 4 + 6 * i, a = K(n, t), o = K(n, t + 2), s = K(n, t + 4);
				for (let e = a; e <= o; e++) r.set(e, s + e - a);
			}
		}
		return t = r, this.coverages.set(e, t), t;
	}
	classDef(e) {
		let t = this.classDefs.get(e);
		if (t) return t;
		let n = this.raw, r = /* @__PURE__ */ new Map(), i = K(n, e);
		if (i === 1) {
			let t = K(n, e + 2), i = K(n, e + 4);
			for (let a = 0; a < i; a++) {
				let i = K(n, e + 6 + 2 * a);
				i && r.set(t + a, i);
			}
		} else if (i === 2) {
			let t = K(n, e + 2);
			for (let i = 0; i < t; i++) {
				let t = e + 4 + 6 * i, a = K(n, t + 4);
				if (a) for (let e = K(n, t); e <= K(n, t + 2); e++) r.set(e, a);
			}
		}
		return t = r, this.classDefs.set(e, t), t;
	}
	get bytes() {
		return this.raw;
	}
	readTable(e) {
		let t = this.parsed.tables.get(e);
		if (t) try {
			let n = this.raw, r = t.offset, i = r + K(n, r + 4), a = r + K(n, r + 6), o = r + K(n, r + 8), s = (e) => {
				let t = K(n, e + 4), r = [];
				for (let i = 0; i < t; i++) r.push(K(n, e + 6 + 2 * i));
				return {
					required: K(n, e + 2),
					features: r
				};
			}, c = /* @__PURE__ */ new Map();
			for (let e = 0, t = K(n, i); e < t; e++) {
				let t = i + 2 + 6 * e, r = i + K(n, t + 4), a = K(n, r), o = /* @__PURE__ */ new Map();
				for (let e = 0, t = K(n, r + 2); e < t; e++) {
					let t = r + 4 + 6 * e;
					o.set(tn(n, t), s(r + K(n, t + 4)));
				}
				c.set(tn(n, t), {
					...a ? { defaultLangSys: s(r + a) } : {},
					langSys: o
				});
			}
			let l = [];
			for (let e = 0, t = K(n, a); e < t; e++) {
				let t = a + 2 + 6 * e, r = a + K(n, t + 4), i = [];
				for (let e = 0, t = K(n, r + 2); e < t; e++) i.push(K(n, r + 4 + 2 * e));
				l.push({
					tag: tn(n, t),
					lookups: i
				});
			}
			let u = e === "GSUB" ? 7 : 9, d = [];
			for (let e = 0, t = K(n, o); e < t; e++) {
				let t = o + K(n, o + 2 + 2 * e), r = K(n, t), i = r, a = K(n, t + 2), s = K(n, t + 4), c = [];
				for (let e = 0; e < s; e++) {
					let a = t + K(n, t + 6 + 2 * e);
					r === u && (i = K(n, a + 2), a += en(n, a + 4)), c.push(a);
				}
				let l = a & qt ? K(n, t + 6 + 2 * s) : 0;
				d.push({
					type: i,
					flag: a,
					markSet: l,
					subtables: c
				});
			}
			return {
				kind: e,
				scripts: c,
				features: l,
				lookups: d
			};
		} catch {
			return;
		}
	}
};
function rn(e, t) {
	if (e) {
		for (let n of [
			...t,
			"DFLT",
			"dflt",
			"latn"
		]) if (e.scripts.has(n)) return n;
	}
}
function an(e, t, n, r) {
	if (!e) return [];
	let i = rn(e, t), a = i === void 0 ? void 0 : e.scripts.get(i), o = (r === void 0 ? void 0 : a?.langSys.get(r)) ?? a?.defaultLangSys;
	if (!o) return [];
	let s = /* @__PURE__ */ new Map(), c = (t, n) => {
		if (t >= e.lookups.length) return;
		let r = s.get(t);
		s.set(t, {
			lookup: t,
			mask: (r?.mask ?? 0) | n.mask,
			autoZwj: (r?.autoZwj ?? !0) && n.manualZwj !== !0,
			autoZwnj: (r?.autoZwnj ?? !0) && n.manualZwnj !== !0,
			perSyllable: (r?.perSyllable ?? !0) && n.perSyllable === !0
		});
	}, l = e.features[o.required];
	if (o.required !== 65535 && l) for (let e of l.lookups) c(e, {
		tag: l.tag,
		mask: -1
	});
	for (let t of n) for (let n of o.features) {
		let r = e.features[n];
		if (r?.tag === t.tag) for (let e of r.lookups) c(e, t);
	}
	return [...s.values()].sort((e, t) => e.lookup - t.lookup);
}
function on(e, t, n, r) {
	let i = t.cls;
	return i >= 1 && i <= 3 && n & Gt & 1 << i ? !1 : i === Yt ? n & qt ? e.inMarkSet(r, t.gid) : n & Jt ? e.attachClass(t.gid) === n >> 8 : !0 : !0;
}
function sn(e, t, n, r, i, a, o = e.lookup.flag) {
	let s = [], c = e.table.kind === "GPOS", l = c || a && e.step.autoZwnj, u = a || e.step.autoZwj, d = e.step.perSyllable && !c && t === e.idx ? e.buf[e.idx]?.syllable ?? 0 : 0, f = t;
	for (; s.length < r;) {
		f += n;
		let t = e.buf[f];
		if (!t) return;
		if (!on(e.face, t, o, e.lookup.markSet)) continue;
		let r = t.joiner !== void 0 && (l || t.joiner !== "zwnj") && (u || t.joiner !== "zwj");
		if ((a || (t.mask & e.step.mask) !== 0) && (d === 0 || t.syllable === d) && (i ? i(t, s.length) : !r)) s.push(f);
		else if (!r) return;
	}
	return s;
}
function cn(e, t, n) {
	let r = e.gsub;
	if (!r) return;
	let i = Math.max(64, n.length * Zt);
	for (let a of t) {
		let t = r.lookups[a.lookup];
		if (!t) continue;
		let o = dn(e, r, a.lookup), s = {
			face: e,
			table: r,
			buf: n,
			pos: void 0,
			step: a,
			lookup: t,
			idx: 0,
			depth: 0,
			ops: 0,
			maxLength: i
		};
		if (t.type === 8) {
			for (let r = n.length - 1; r >= 0; r--) {
				let i = n[r];
				i.mask & a.mask && o.has(i.gid) && on(e, i, t.flag, t.markSet) && (s.idx = r, pn(s));
			}
			continue;
		}
		let c = 0;
		for (; c < n.length;) {
			let r = n[c];
			if (r.mask & a.mask && o.has(r.gid) && on(e, r, t.flag, t.markSet)) {
				s.idx = c, s.lookup = t;
				let e = pn(s);
				if (e >= 0) {
					if (c = e, ++s.ops > Qt * Math.max(1, n.length)) break;
					continue;
				}
			}
			c++;
		}
	}
}
function ln(e, t, n) {
	let r = e.parsed.advanceWidths, i = n.map((e) => ({
		xAdvance: r[e.gid] ?? 0,
		yAdvance: 0,
		xOffset: 0,
		yOffset: 0,
		attachChain: 0,
		attachType: 0
	})), a = e.gpos;
	if (a) for (let r of t) {
		let t = a.lookups[r.lookup];
		if (!t) continue;
		let o = dn(e, a, r.lookup), s = {
			face: e,
			table: a,
			buf: n,
			pos: i,
			step: r,
			lookup: t,
			idx: 0,
			depth: 0,
			ops: 0,
			maxLength: n.length
		}, c = 0;
		for (; c < n.length;) {
			let i = n[c];
			if (i.mask & r.mask && o.has(i.gid) && on(e, i, t.flag, t.markSet)) {
				s.idx = c, s.lookup = t;
				let e = pn(s);
				if (e >= 0) {
					c = Math.max(e, c + 1);
					continue;
				}
			}
			c++;
		}
	}
	for (let e = 0; e < i.length; e++) Pn(i, e, 24);
	return i;
}
var un = /* @__PURE__ */ new WeakMap();
function dn(e, t, n) {
	let r = un.get(t);
	r || (r = /* @__PURE__ */ new Map(), un.set(t, r));
	let i = r.get(n);
	if (i) return i;
	let a = e.bytes, o = t.lookups[n], s = /* @__PURE__ */ new Set(), c = t.kind === "GSUB" ? o.type === 5 || o.type === 6 : o.type >= 7;
	for (let t of o.subtables) {
		let n = t + K(a, t + 2);
		if (c && K(a, t) === 3) {
			if (o.type === 6 || o.type === 8) {
				let e = K(a, t + 2);
				n = t + K(a, t + 6 + 2 * e);
			} else n = t + K(a, t + 6);
		}
		for (let t of e.coverage(n).keys()) s.add(t);
	}
	return r.set(n, s), s;
}
function fn(e, t, n, r) {
	let i = e.gsub;
	if (!i || n.length === 0) return !1;
	let a = e.bytes, o = n.length, s = n[0];
	for (let c of t) {
		let t = i.lookups[c.lookup];
		if (t) for (let i of t.subtables) {
			let c = K(a, i);
			switch (t.type) {
				case 1:
				case 2:
				case 3:
					if (o === 1 && e.coverage(i + K(a, i + 2)).has(s)) return !0;
					break;
				case 4: {
					let t = e.coverage(i + K(a, i + 2)).get(s);
					if (t === void 0) break;
					let r = i + K(a, i + 6 + 2 * t);
					for (let e = 0, t = K(a, r); e < t; e++) {
						let t = r + K(a, r + 2 + 2 * e);
						if (K(a, t + 2) !== o) continue;
						let i = !0;
						for (let e = 1; e < o && i; e++) i = K(a, t + 2 + 2 * e) === n[e];
						if (i) return !0;
					}
					break;
				}
				case 5:
				case 6: {
					let a = xn(e, t.type, c, i, s);
					for (let e of a) {
						if (e.input.length + 1 !== o || r && (e.backtrack.length > 0 || e.lookahead.length > 0)) continue;
						let t = !0;
						for (let r = 1; r < o && t; r++) t = e.input[r - 1](n[r]);
						if (t) return !0;
					}
					break;
				}
			}
		}
	}
	return !1;
}
function pn(e) {
	for (let t of e.lookup.subtables) {
		let n = e.table.kind === "GSUB" ? mn(e, t) : kn(e, t);
		if (n >= 0) return n;
	}
	return -1;
}
function mn(e, t) {
	let n = e.face.bytes, r = e.buf[e.idx], i = K(n, t);
	switch (e.lookup.type) {
		case 1: {
			if (i !== 1 && i !== 2) return -1;
			let a = e.face.coverage(t + K(n, t + 2)).get(r.gid);
			if (a === void 0) return -1;
			let o = i === 1 ? r.gid + $t(n, t + 4) & 65535 : K(n, t + 6 + 2 * a);
			return hn(e, e.idx, o), e.idx + 1;
		}
		case 2: {
			if (i !== 1) return -1;
			let a = e.face.coverage(t + K(n, t + 2)).get(r.gid);
			if (a === void 0) return -1;
			let o = t + K(n, t + 6 + 2 * a), s = K(n, o);
			if (e.buf.length + s - 1 > e.maxLength) return -1;
			if (s === 1) return hn(e, e.idx, K(n, o + 2)), e.idx + 1;
			let c = [], l = (r.props ?? 0) | 5;
			for (let t = 0; t < s; t++) {
				let i = K(n, o + 2 + 2 * t);
				c.push({
					...r,
					gid: i,
					cls: e.face.glyphClass(i),
					props: l
				});
			}
			return e.buf.splice(e.idx, 1, ...c), e.idx + s;
		}
		case 3: {
			if (i !== 1) return -1;
			let a = e.face.coverage(t + K(n, t + 2)).get(r.gid);
			if (a === void 0) return -1;
			let o = t + K(n, t + 6 + 2 * a);
			return K(n, o) === 0 ? -1 : (hn(e, e.idx, K(n, o + 2)), e.idx + 1);
		}
		case 4: return i === 1 ? vn(e, t) : -1;
		case 5:
		case 6: return wn(e, t);
		case 8: return i === 1 ? bn(e, t) : -1;
		default: return -1;
	}
}
function hn(e, t, n) {
	let r = e.buf[t];
	r.gid = n, r.cls = e.face.glyphClass(n), r.props = (r.props ?? 0) | 1;
}
var gn = 1;
function _n(e, t, n) {
	if (n - t < 2) return;
	let r = e[t].cluster;
	for (let i = t + 1; i < n; i++) r = Math.min(r, e[i].cluster);
	if (r !== e[n - 1].cluster) for (; n < e.length && e[n - 1].cluster === e[n].cluster;) n++;
	if (r !== e[t].cluster) for (; t > 0 && e[t - 1].cluster === e[t].cluster;) t--;
	for (let i = t; i < n; i++) e[i].cluster = r;
}
function vn(e, t) {
	let n = e.face.bytes, r = e.face.coverage(t + K(n, t + 2)).get(e.buf[e.idx].gid);
	if (r === void 0) return -1;
	let i = t + K(n, t + 6 + 2 * r);
	for (let t = 0, r = K(n, i); t < r; t++) {
		let r = i + K(n, i + 2 + 2 * t), a = K(n, r + 2), o = a <= 1 ? [] : sn(e, e.idx, 1, a - 1, (e, t) => e.gid === K(n, r + 4 + 2 * t), !1);
		if (!o) continue;
		let s = o.length > 0 ? o[o.length - 1] : e.idx, c = yn([e.buf[e.idx], ...o.map((t) => e.buf[t])]);
		_n(e.buf, e.idx, s + 1);
		let l = gn++, u = 1;
		for (let t = e.idx + 1; t <= s; t++) {
			let n = e.buf[t];
			o.includes(t) ? u++ : (n.ligId = l, n.ligComp = u);
		}
		let d = e.buf[e.idx];
		d.ligId = l, d.ligComp = 0, hn(e, e.idx, K(n, r)), d.props = ((d.props ?? 0) | 2) & -5, c && (d.sources = c);
		for (let t = o.length - 1; t >= 0; t--) e.buf.splice(o[t], 1);
		return s + 1 - o.length;
	}
	return -1;
}
function yn(e) {
	if (!e.every((e) => e.sources === void 0)) return [...new Set(e.flatMap((e) => e.sources ?? []))].sort((e, t) => e - t);
}
function bn(e, t) {
	let n = e.face.bytes, r = e.face.coverage(t + K(n, t + 2)).get(e.buf[e.idx].gid);
	if (r === void 0) return -1;
	let i = t + 4, a = K(n, i), o = Array.from({ length: a }, (e, r) => t + K(n, i + 2 + 2 * r));
	i += 2 + 2 * a;
	let s = K(n, i), c = Array.from({ length: s }, (e, r) => t + K(n, i + 2 + 2 * r));
	i += 2 + 2 * s;
	let l = (t) => (n, r) => e.face.coverage(t[r]).has(n.gid);
	return !sn(e, e.idx, -1, a, l(o), !0) || !sn(e, e.idx, 1, s, l(c), !0) ? -1 : (hn(e, e.idx, K(n, i + 2 + 2 * r)), e.idx + 1);
}
function xn(e, t, n, r, i) {
	let a = Sn.get(e);
	a || (a = /* @__PURE__ */ new Map(), Sn.set(e, a));
	let o = a.get(r);
	o || (o = /* @__PURE__ */ new Map(), a.set(r, o));
	let s = o.get(i);
	return s || (s = Cn(e, t, n, r, i), o.set(i, s)), s;
}
var Sn = /* @__PURE__ */ new WeakMap();
function Cn(e, t, n, r, i) {
	let a = e.bytes, o = t === 6 || t === 8, s = (e, t) => Array.from({ length: t }, (t, n) => [K(a, e + 4 * n), K(a, e + 4 * n + 2)]), c = (e) => (t) => t === e, l = [];
	if (n === 1 || n === 2) {
		let t, u, d = [];
		if (n === 1) t = e.coverage(r + K(a, r + 2)).get(i), u = r + 6;
		else if (o) {
			if (!e.coverage(r + K(a, r + 2)).has(i)) return l;
			let n = (t) => K(a, r + t) ? e.classDef(r + K(a, r + t)) : /* @__PURE__ */ new Map();
			d = [
				n(4),
				n(6),
				n(8)
			], t = d[1].get(i) ?? 0, u = r + 12;
		} else {
			if (!e.coverage(r + K(a, r + 2)).has(i)) return l;
			let n = e.classDef(r + K(a, r + 4));
			d = [
				n,
				n,
				n
			], t = n.get(i) ?? 0, u = r + 8;
		}
		if (t === void 0) return l;
		let f = K(a, u - 2);
		if (t >= f) return l;
		let p = K(a, u + 2 * t);
		if (!p) return l;
		let m = r + p, h = n === 1 ? (e) => c : (e) => (t) => (n) => (d[e].get(n) ?? 0) === t;
		for (let e = 0, t = K(a, m); e < t; e++) {
			let t = m + K(a, m + 2 + 2 * e);
			if (!o) {
				let e = K(a, t), n = K(a, t + 2), r = Array.from({ length: Math.max(0, e - 1) }, (e, n) => h(1)(K(a, t + 4 + 2 * n)));
				l.push({
					backtrack: [],
					input: r,
					lookahead: [],
					records: s(t + 4 + 2 * r.length, n)
				});
				continue;
			}
			let n = K(a, t), r = Array.from({ length: n }, (e, n) => h(0)(K(a, t + 2 + 2 * n)));
			t += 2 + 2 * n;
			let i = K(a, t), c = Array.from({ length: Math.max(0, i - 1) }, (e, n) => h(1)(K(a, t + 2 + 2 * n)));
			t += 2 + 2 * c.length;
			let u = K(a, t), d = Array.from({ length: u }, (e, n) => h(2)(K(a, t + 2 + 2 * n)));
			t += 2 + 2 * u, l.push({
				backtrack: r,
				input: c,
				lookahead: d,
				records: s(t + 2, K(a, t))
			});
		}
		return l;
	}
	if (n !== 3) return l;
	let u = (t) => (n) => e.coverage(t).has(n);
	if (!o) {
		let t = K(a, r + 2), n = K(a, r + 4), o = Array.from({ length: t }, (e, t) => r + K(a, r + 6 + 2 * t));
		return o.length === 0 || !e.coverage(o[0]).has(i) || l.push({
			backtrack: [],
			input: o.slice(1).map(u),
			lookahead: [],
			records: s(r + 6 + 2 * t, n)
		}), l;
	}
	let d = r + 2, f = K(a, d), p = Array.from({ length: f }, (e, t) => u(r + K(a, d + 2 + 2 * t)));
	d += 2 + 2 * f;
	let m = K(a, d), h = Array.from({ length: m }, (e, t) => r + K(a, d + 2 + 2 * t));
	d += 2 + 2 * m;
	let g = K(a, d), _ = Array.from({ length: g }, (e, t) => u(r + K(a, d + 2 + 2 * t)));
	return d += 2 + 2 * g, h.length === 0 || !e.coverage(h[0]).has(i) || l.push({
		backtrack: p,
		input: h.slice(1).map(u),
		lookahead: _,
		records: s(d + 2, K(a, d))
	}), l;
}
function wn(e, t) {
	let n = e.face.bytes, r = xn(e.face, e.lookup.type, K(n, t), t, e.buf[e.idx].gid);
	for (let t of r) {
		let n = sn(e, e.idx, 1, t.input.length, (e, n) => t.input[n](e.gid), !1);
		if (!n) continue;
		let r = n.length > 0 ? n[n.length - 1] : e.idx;
		if (sn(e, e.idx, -1, t.backtrack.length, (e, n) => t.backtrack[n](e.gid), !0) && sn(e, r, 1, t.lookahead.length, (e, n) => t.lookahead[n](e.gid), !0)) return Tn(e, [e.idx, ...n], t.records);
	}
	return -1;
}
function Tn(e, t, n) {
	let r = [...t], i = r[r.length - 1] + 1;
	if (e.depth >= Xt) return i;
	let a = {
		lookup: e.lookup,
		idx: e.idx
	};
	for (let [t, o] of n) {
		if (t >= r.length) continue;
		let n = e.table.lookups[o];
		if (!n) continue;
		let s = r[t];
		if (s >= e.buf.length) continue;
		let c = e.buf.length;
		e.lookup = n, e.idx = s, e.depth++;
		let l = pn(e) >= 0;
		if (e.depth--, e.lookup = a.lookup, e.idx = a.idx, !l) continue;
		let u = e.buf.length - c;
		if (u === 0) continue;
		i += u, i < s && (u += s - i, i = s);
		let d = t + 1;
		u < 0 && (u = Math.max(u, d - r.length), d -= u);
		let f = r.slice(d);
		r.length = d + u;
		for (let e = t + 1; e < d + u; e++) r[e] = r[e - 1] + 1;
		for (let e of f) r.push(e + u);
	}
	return i;
}
function En(e) {
	let t = 0;
	for (let n = e & 255; n; n >>= 1) t += n & 1;
	return 2 * t;
}
function Dn(e, t, n, r) {
	n & 1 && (r.xOffset += $t(e, t), t += 2), n & 2 && (r.yOffset += $t(e, t), t += 2), n & 4 && (r.xAdvance += $t(e, t), t += 2);
}
function On(e, t) {
	return [$t(e, t + 2), $t(e, t + 4)];
}
function kn(e, t) {
	let n = e.face.bytes, r = e.pos, i = e.buf[e.idx], a = K(n, t);
	switch (e.lookup.type) {
		case 1: {
			let o = e.face.coverage(t + K(n, t + 2)).get(i.gid);
			if (o === void 0) return -1;
			let s = K(n, t + 4);
			if (a === 1) Dn(n, t + 6, s, r[e.idx]);
			else if (a === 2) Dn(n, t + 8 + o * En(s), s, r[e.idx]);
			else return -1;
			return e.idx + 1;
		}
		case 2: return An(e, t, a);
		case 3: return a === 1 ? jn(e, t) : -1;
		case 4:
		case 5:
		case 6: return a === 1 ? Nn(e, t) : -1;
		case 7:
		case 8: return wn(e, t);
		default: return -1;
	}
}
function An(e, t, n) {
	let r = e.face.bytes, i = e.pos, a = e.buf[e.idx], o = e.face.coverage(t + K(r, t + 2)).get(a.gid);
	if (o === void 0) return -1;
	let s = sn(e, e.idx, 1, 1, void 0, !1);
	if (!s) return -1;
	let c = s[0], l = e.buf[c].gid, u = K(r, t + 4), d = K(r, t + 6), f = En(u), p = En(d), m;
	if (n === 1) {
		let e = t + K(r, t + 10 + 2 * o), n = 2 + f + p, i = 0, a = K(r, e) - 1;
		for (; i <= a;) {
			let t = i + a >> 1, o = e + 2 + t * n, s = K(r, o);
			if (s === l) {
				m = o + 2;
				break;
			}
			s < l ? i = t + 1 : a = t - 1;
		}
	} else if (n === 2) {
		let n = e.face.classDef(t + K(r, t + 8)).get(a.gid) ?? 0, i = e.face.classDef(t + K(r, t + 10)).get(l) ?? 0, o = K(r, t + 12), s = K(r, t + 14);
		if (n >= o || i >= s) return -1;
		m = t + 16 + (n * s + i) * (f + p);
	} else return -1;
	return m === void 0 ? -1 : (Dn(r, m, u, i[e.idx]), Dn(r, m + f, d, i[c]), d ? c + 1 : c);
}
function jn(e, t) {
	let n = e.face.bytes, r = e.pos, i = e.face.coverage(t + K(n, t + 2)), a = (e) => {
		let n = i.get(e);
		return n === void 0 ? void 0 : t + 6 + 4 * n;
	}, o = a(e.buf[e.idx].gid);
	if (o === void 0 || !K(n, o)) return -1;
	let s = sn(e, e.idx, -1, 1, void 0, !1);
	if (!s) return -1;
	let c = s[0], l = a(e.buf[c].gid);
	if (l === void 0 || !K(n, l + 2)) return -1;
	let u = e.idx, [d, f] = On(n, t + K(n, l + 2)), [p, m] = On(n, t + K(n, o));
	r[c].xAdvance = d + r[c].xOffset;
	let h = p + r[u].xOffset;
	r[u].xAdvance -= h, r[u].xOffset -= h;
	let g = c, _ = u, v = m - f;
	return e.lookup.flag & Wt || (g = u, _ = c, v = -v), Mn(r, g, _), r[g].attachType = 2, r[g].attachChain = _ - g, r[g].yOffset = v, r[_].attachChain === -r[g].attachChain && (r[_].attachChain = 0, r[_].yOffset = 0), e.idx + 1;
}
function Mn(e, t, n) {
	let r = e[t], i = r.attachChain;
	if (!i || r.attachType !== 2) return;
	r.attachChain = 0;
	let a = t + i, o = e[a];
	a !== n && o && (Mn(e, a, n), o.yOffset = -r.yOffset, o.attachChain = -i, o.attachType = 2);
}
function Nn(e, t) {
	let n = e.face.bytes, r = e.pos, i = e.buf[e.idx], a = e.face.coverage(t + K(n, t + 2)).get(i.gid);
	if (a === void 0) return -1;
	let o = K(n, t + 6), s = t + K(n, t + 8), c = t + K(n, t + 10), l = e.face.coverage(t + K(n, t + 4)), u = -1;
	if (e.lookup.type === 6) {
		let t = sn(e, e.idx, -1, 1, void 0, !1, e.lookup.flag & -15);
		if (!t || (u = t[0], e.buf[u].cls !== Yt)) return -1;
	} else {
		let t = sn(e, e.idx, -1, 1, void 0, !1, Kt);
		if (!t) return -1;
		u = t[0];
	}
	let d = l.get(e.buf[u].gid);
	if (d === void 0) return -1;
	let f = s + 2 + 4 * a, p = K(n, f), m = On(n, s + K(n, f + 2));
	if (p >= o) return -1;
	let h;
	if (e.lookup.type === 5) {
		let t = c + K(n, c + 2 + 2 * d), r = K(n, t);
		if (r === 0) return -1;
		let a = e.buf[u], s = i.ligId !== 0 && i.ligId === a.ligId && i.ligComp > 0 ? Math.min(i.ligComp, r) : r;
		if (h = K(n, t + 2 + 2 * ((s - 1) * o + p)), !h) return -1;
		h += t;
	} else {
		if (h = K(n, c + 2 + 2 * (d * o + p)), !h) return -1;
		h += c;
	}
	let [g, _] = On(n, h), v = r[e.idx];
	return v.xOffset = g - m[0], v.yOffset = _ - m[1], v.attachType = 1, v.attachChain = u - e.idx, e.idx + 1;
}
function Pn(e, t, n) {
	let r = e[t], i = r.attachChain;
	if (!i) return;
	r.attachChain = 0;
	let a = t + i, o = e[a];
	if (o && n !== 0) {
		if (Pn(e, a, n - 1), r.attachType === 2) r.yOffset += o.yOffset;
		else {
			r.xOffset += o.xOffset, r.yOffset += o.yOffset;
			for (let n = a; n < t; n++) r.xOffset -= e[n].xAdvance, r.yOffset -= e[n].yAdvance;
		}
	}
}
// src/ream/core/font/indic-shaper.ts
var Fn = 0, In = 1, Ln = 2, Rn = 3, zn = 4, Bn = 5, Vn = 6, Hn = 7, Un = 8, Wn = 10, Gn = 11, Kn = 12, qn = 13, Jn = 14, Yn = 15, Xn = 16, Zn = 17, Qn = 18, $n = 19, er = 1, tr = 2, nr = 3, rr = 4, ir = 5, ar = 7, or = 8, sr = 9, cr = 10, lr = 11, ur = 12, dr = 13, fr = 14, pr = (e) => 1 << e, mr = pr(In) | pr($n) | pr(Xn) | pr(Zn) | pr(Ln) | pr(Gn) | pr(Kn), hr = pr(Vn) | pr(Bn), gr = 0, _r = 1, vr = 2, yr = 3, br = 4, xr = 5, Sr = [
	[2304, {
		tags: ["dev2", "deva"],
		virama: 2381,
		rephPos: cr,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[2432, {
		tags: ["bng2", "beng"],
		virama: 2509,
		rephPos: sr,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[2560, {
		tags: ["gur2", "guru"],
		virama: 2637,
		rephPos: ar,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[2688, {
		tags: ["gjr2", "gujr"],
		virama: 2765,
		rephPos: cr,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[2816, {
		tags: ["ory2", "orya"],
		virama: 2893,
		rephPos: ir,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[2944, {
		tags: ["tml2", "taml"],
		virama: 3021,
		rephPos: ur,
		rephMode: "implicit",
		blwfPostOnly: !1
	}],
	[3072, {
		tags: ["tel2", "telu"],
		virama: 3149,
		rephPos: ur,
		rephMode: "explicit",
		blwfPostOnly: !0
	}],
	[3200, {
		tags: ["knd2", "knda"],
		virama: 3277,
		rephPos: ur,
		rephMode: "implicit",
		blwfPostOnly: !0
	}],
	[3328, {
		tags: ["mlm2", "mlym"],
		virama: 3405,
		rephPos: ir,
		rephMode: "logical",
		blwfPostOnly: !1
	}]
];
function Cr(e) {
	if (e >= 43232 && e <= 43263) return Sr[0][1];
	if (!(e < 2304 || e > 3455) && !(e === 2404 || e === 2405 || e >= 2385 && e <= 2388)) return Sr[e - 2304 >> 7][1];
}
function wr(e) {
	for (let t = 0; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (n >= 2304 && n <= 3455 && n !== 2404 && n !== 2405) return !0;
	}
	return !1;
}
var Tr = "0123456789abcdefghijklmnopqrstuv", Er = new Map(Vt.map(([e, t, n]) => [e, [t, n]]));
function Dr(e) {
	let t, n = 0;
	return e >= 2304 && e <= 3455 ? (t = Rt, n = e - 2304) : e >= 7376 && e <= 7423 ? (t = zt, n = e - 7376) : e >= 43232 && e <= 43263 && (t = Bt, n = e - 43232), t === void 0 ? Er.get(e) ?? [Fn, fr] : [Tr.indexOf(t[2 * n]), Tr.indexOf(t[2 * n + 1])];
}
var Or = new Map(Ht.map(([e, t, n]) => [e, [t, n]])), kr = new Map(Ht.filter(([, , , e]) => !e).map(([e, t, n]) => [`${t},${n}`, e]));
kr.set("2479,2492", 2527);
var Ar = /* @__PURE__ */ new Set([
	2353,
	2524,
	2525,
	2964
]), jr = new Map([
	...Ut,
	[3157, 4],
	[3158, 5]
]), Mr = /\p{M}/u, Nr = (e) => Mr.test(String.fromCodePoint(e)), Pr = /[\p{L}\p{M}\p{Cf}\p{Co}\p{Cs}\p{Cn}]/u, Fr = (...e) => ({
	kind: "sym",
	set: e.reduce((e, t) => e | pr(t), 0)
}), Ir = (...e) => ({
	kind: "seq",
	parts: e
}), Lr = (...e) => ({
	kind: "alt",
	parts: e
}), Rr = (e) => ({
	kind: "opt",
	part: e
}), zr = (e) => ({
	kind: "star",
	part: e
});
function Br(e) {
	let t = [], n = [], r = [], i = () => (t.push(0), n.push(-1), r.push([]), t.length - 1), a = (e) => {
		let o = i(), s = i();
		switch (e.kind) {
			case "sym":
				t[o] = e.set, n[o] = s;
				break;
			case "seq": {
				let t = o;
				for (let n of e.parts) {
					let [e, i] = a(n);
					r[t].push(e), t = i;
				}
				r[t].push(s);
				break;
			}
			case "alt":
				for (let t of e.parts) {
					let [e, n] = a(t);
					r[o].push(e), r[n].push(s);
				}
				break;
			case "opt": {
				let [t, n] = a(e.part);
				r[o].push(t, s), r[n].push(s);
				break;
			}
			case "star": {
				let [t, n] = a(e.part);
				r[o].push(t, s), r[n].push(t, s);
				break;
			}
		}
		return [o, s];
	}, [o, s] = a(e);
	return {
		on: t,
		to: n,
		free: r,
		start: o,
		accept: s
	};
}
function Vr(e, t, n, r) {
	let i = (t) => {
		let n = /* @__PURE__ */ new Set(), r = [...t];
		for (; r.length > 0;) {
			let t = r.pop();
			if (!n.has(t)) {
				n.add(t);
				for (let n of e.free[t]) r.push(n);
			}
		}
		return n;
	}, a = i([e.start]), o = 0;
	for (let s = n; s < t.length && s - n < r; s++) {
		let r = pr(t[s]), c = [];
		for (let t of a) e.on[t] & r && c.push(e.to[t]);
		if (c.length === 0) break;
		a = i(c), a.has(e.accept) && (o = s - n + 1);
	}
	return o;
}
var Hr = (() => {
	let e = Fr(In, Xn), t = Ir(Rr(Ir(Rr(Fr(Bn)), Fr(qn))), Rr(Ir(Fr(Rn), Rr(Fr(Rn))))), n = Fr(Vn, Bn), r = Lr(Ir(Fr(Xn), Fr(zn)), Fr(Yn)), i = Ir(e, Rr(Fr(Vn)), Rr(t)), a = Ir(Fr(Qn), Rr(Fr(Rn))), o = Ir(zr(n), Lr(Fr(Hn), Ir(Rr(Fr(Un)), Fr(Jn))), Rr(Fr(Rn)), Rr(Fr(zn))), s = Ir(Rr(Ir(Rr(n), Fr(Un), Rr(Fr(Un)), Rr(Fr(Bn)))), zr(Fr(Wn))), c = Ir(Rr(n), Fr(zn), Rr(Ir(Fr(Vn), Rr(Fr(Rn))))), l = Lr(Lr(c, Ir(Fr(zn), Fr(Bn))), zr(o)), u = Ir(zr(Ir(c, i)), Rr(Fr(Zn)), l, s);
	return [
		[gr, Br(Ir(Rr(Fr(Yn, $n)), i, u))],
		[_r, Br(Ir(Rr(r), Fr(Ln), Rr(t), Lr(Fr(Vn), u)))],
		[vr, Br(Ir(Lr(Ir(Rr(Fr(Yn, $n)), Fr(Gn)), Ir(Rr(r), Fr(Kn))), Rr(t), u))],
		[yr, Br(Ir(a, s))],
		[br, Br(Ir(Rr(r), Rr(t), u))]
	];
})(), Ur = 64;
function Wr(e) {
	let t = [], n = 0;
	for (; n < e.length;) {
		let r = 0, i = xr;
		for (let [t, a] of Hr) {
			let o = Vr(a, e, n, Ur);
			o > r && (r = o, i = t);
		}
		r === 0 && (r = 1), t.push([
			n,
			n + r,
			i
		]), n += r;
	}
	return t;
}
function Gr(e) {
	let t = [...e].map((e) => Dr(e.codePointAt(0))[0]), n = t.map(() => !1);
	for (let [e] of Wr(t)) n[e] = !0;
	return n;
}
var Kr = 1, qr = 2, Jr = 4, Yr = 8, Xr = 16, Zr = 32, Qr = 64, $r = 128, ei = (e, t = Kr) => ({
	tag: e,
	mask: t,
	manualZwj: !0,
	manualZwnj: !0,
	perSyllable: !0
}), ti = (e) => ({
	tag: e,
	mask: Kr
}), ni = (e) => ({
	tag: e,
	mask: Kr,
	manualZwj: !0,
	manualZwnj: !0
}), ri = [
	ei("nukt"),
	ei("akhn"),
	ei("rphf", qr),
	ei("rkrf"),
	ei("pref", Jr),
	ei("blwf", Yr),
	ei("abvf", Xr),
	ei("half", Zr),
	ei("pstf", Qr),
	ei("vatu"),
	ei("cjct")
], ii = [
	ei("init", $r),
	ei("pres"),
	ei("abvs"),
	ei("blws"),
	ei("psts"),
	ei("haln"),
	...[
		"abvm",
		"blwm",
		"rlig",
		"calt",
		"clig",
		"curs",
		"dist",
		"liga",
		"rclt"
	].map(ti),
	ni("mark"),
	ni("mkmk")
], ai = /* @__PURE__ */ new WeakMap();
function oi(e, t) {
	let n = ai.get(e);
	n || (n = /* @__PURE__ */ new Map(), ai.set(e, n));
	let r = n.get(t);
	if (r !== void 0) return r ?? void 0;
	let i = nn.of(e), a = rn(i.gsub, t.tags);
	if (a === void 0 || !t.tags.includes(a)) {
		n.set(t, null);
		return;
	}
	let o = t.tags, s = !a.endsWith("2"), c = /* @__PURE__ */ new Set();
	for (let e of [...ri, ...ii]) an(i.gsub, o, [e]).length > 0 && c.add(e.tag);
	let l = (e) => an(i.gsub, o, [ri.find((t) => t.tag === e)]), u = {
		config: t,
		face: i,
		oldSpec: s,
		early: an(i.gsub, o, [
			ti("rvrn"),
			ti("ltra"),
			ti("ltrm"),
			{
				tag: "locl",
				mask: Kr,
				perSyllable: !0
			},
			{
				tag: "ccmp",
				mask: Kr,
				perSyllable: !0
			}
		]),
		basic: ri.map((e) => an(i.gsub, o, [e])),
		late: an(i.gsub, o, ii),
		has: c,
		rphf: l("rphf"),
		pref: l("pref"),
		blwf: l("blwf"),
		pstf: l("pstf"),
		vatu: l("vatu"),
		zeroContext: !s && t !== Sr[8][1],
		virama: e.glyphForCodepoint(t.virama),
		consonants: /* @__PURE__ */ new Map()
	};
	return n.set(t, u), u;
}
function si(e, t, n = !0) {
	let r = [...t].map((e) => e.codePointAt(0)), i = [];
	if (r.forEach((e, t) => {
		let n = Cr(e), r = i[i.length - 1];
		r && (!n || n === r.config) ? r.to = t + 1 : n && i.push({
			config: n,
			from: r ? t : 0,
			to: t + 1
		});
	}), i.length === 0) return;
	i[i.length - 1].to = r.length;
	let a = ci(), o = !1;
	for (let t of i) {
		let i = oi(e, t.config), s = i ? ui(i, e, r.slice(t.from, t.to), n) : li(e, r.slice(t.from, t.to));
		o ||= i !== void 0, a.gids.push(...s.gids), a.clusters.push(...s.clusters.map((e) => e + t.from)), a.sources.push(...s.sources.map((e) => e.map((e) => e + t.from))), a.advances.push(...s.advances), a.xOffsets.push(...s.xOffsets), a.yOffsets.push(...s.yOffsets);
	}
	return o ? a : void 0;
}
function ci() {
	return {
		gids: [],
		clusters: [],
		sources: [],
		advances: [],
		xOffsets: [],
		yOffsets: []
	};
}
function li(e, t) {
	let n = t.map((t) => e.glyphForCodepoint(t));
	return {
		gids: n,
		clusters: t.map((e, t) => t),
		sources: t.map((e, t) => [t]),
		advances: n.map((t) => e.advanceWidths[t] ?? 0),
		xOffsets: n.map(() => 0),
		yOffsets: n.map(() => 0)
	};
}
function ui(e, t, n, r) {
	let { config: i } = e, a = hi(t, e.face, n);
	for (let e of a) [e.cat, e.pos] = Dr(e.cp), e.cat === Vn ? e.joiner = "zwj" : e.cat === Bn && (e.joiner = "zwnj");
	let o = 0;
	for (let [e, t, n] of Wr(a.map((e) => e.cat))) {
		o++;
		for (let r = e; r < t; r++) a[r].syllable = o, a[r].type = n;
	}
	cn(e.face, e.early, a), Ci(e, t, a);
	for (let t of e.basic) cn(e.face, t, a);
	Di(e, a), cn(e.face, e.late, a);
	let s = an(e.face.gpos, i.tags, [
		...[
			"abvm",
			"blwm",
			"curs",
			"dist",
			...r ? ["kern"] : []
		].map(ti),
		ni("mark"),
		ni("mkmk")
	]), c = ln(e.face, s, a);
	fi(a, c);
	let l = ci();
	return a.forEach((e, t) => {
		let n = c[t];
		l.gids.push(e.gid), l.clusters.push(e.cluster), l.sources.push(e.sources), l.advances.push(n.xAdvance), l.xOffsets.push(n.xOffset), l.yOffsets.push(n.yOffset);
	}), l;
}
var di = /* @__PURE__ */ new Set([
	8203,
	8204,
	8205,
	8206,
	8207,
	8288,
	65279
]);
function fi(e, t) {
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		if (!di.has(r.cp) || gi(r)) continue;
		let i = e[n - 1], a = e[n + 1];
		if (a?.cluster !== r.cluster && i?.cluster !== r.cluster) {
			if (i) {
				if (r.cluster < i.cluster) {
					let t = i.cluster;
					for (let i = n; i > 0 && e[i - 1].cluster === t; i--) e[i - 1].cluster = r.cluster;
				}
			} else a && _n(e, n, n + 2);
		}
		e.splice(n, 1), t.splice(n, 1), n--;
	}
}
var pi = new Map([
	[2309, [
		2362,
		2363,
		2366,
		2373,
		2374,
		2377,
		2378,
		2379,
		2380,
		2383,
		2390,
		2391
	]],
	[2310, [
		2362,
		2373,
		2374,
		2375,
		2376
	]],
	[2313, [2369]],
	[2319, [
		2373,
		2374,
		2375
	]],
	[2437, [2494]],
	[2443, [2499]],
	[2444, [2530]],
	[2565, [
		2622,
		2632,
		2636
	]],
	[2674, [
		2623,
		2624,
		2631
	]],
	[2675, [
		2625,
		2626,
		2635
	]],
	[2693, [
		2750,
		2757,
		2759,
		2760,
		2761,
		2763,
		2764
	]],
	[2757, [2750]],
	[2821, [2878]],
	[2831, [2903]],
	[2835, [2903]],
	[2949, [3010]],
	[3090, [3148, 3157]],
	[3135, [3157]],
	[3142, [3157]],
	[3146, [3157]],
	[3209, [3262]],
	[3211, [3262]],
	[3218, [3276]],
	[3335, [3415]],
	[3337, [3415]],
	[3342, [3398]],
	[3346, [3390, 3415]]
].map(([e, t]) => [e, new Set(t)]));
function mi(e, t) {
	let n = [], r = (r) => {
		n.push([
			e[r],
			t[r],
			[r]
		]);
	}, i = 0;
	for (; i < e.length;) {
		let a = e[i], o = i + 1 < e.length && pi.get(a)?.has(e[i + 1]) === !0;
		a === 2352 && e[i + 1] === 2381 && e[i + 2] === 2311 && (r(i), i++, o = !0), r(i), i++, o && i < e.length && (n.push([
			9676,
			t[i],
			[]
		]), r(i), i++);
	}
	return n;
}
function hi(e, t, n) {
	let r = (t) => e.glyphForCodepoint(t), i = (e, n, i) => {
		let a = r(e);
		return {
			gid: a,
			cluster: n,
			mask: Kr,
			cls: t.glyphClass(a),
			syllable: 0,
			ligId: 0,
			ligComp: 0,
			sources: i,
			cp: e,
			cat: Fn,
			pos: fr,
			type: xr
		};
	}, a = [];
	n.forEach((e, t) => {
		let n = t > 0 && (Nr(e) || e === 8205);
		a.push(n ? a[t - 1] : t);
	});
	let o = (e, t) => {
		if (Ar.has(e)) return !1;
		let n = Or.get(e);
		if (!n) return !1;
		let [i, a] = n;
		if (r(a) === 0) return !1;
		let s = t.length;
		return o(i, t) ? (t.push(a), !0) : (t.length = s, r(i) !== 0 && (t.push(i, a), !0));
	}, s = [];
	for (let [e, t, r] of mi(n, a)) {
		let n = [];
		if (o(e, n)) for (let e of n) s.push(i(e, t, r));
		else s.push(i(e, t, r));
	}
	let c = (e) => jr.get(e.cp) ?? 0;
	for (let e = 0; e < s.length; e++) {
		if (c(s[e]) === 0) continue;
		let t = e + 1;
		for (; t < s.length && c(s[t]) !== 0;) t++;
		for (let n = e + 1; n < t; n++) {
			let t = n;
			for (; t > e && c(s[t - 1]) > c(s[n]);) t--;
			if (t === n) continue;
			_n(s, t, n + 1);
			let [r] = s.splice(n, 1);
			s.splice(t, 0, r);
		}
		e = t;
	}
	let l = [], u = -1;
	for (let e of s) {
		if (Nr(e.cp) && u >= 0) {
			let n = l[u], i = l[l.length - 1], a = Nr(n.cp) ? void 0 : kr.get(`${n.cp},${e.cp}`);
			if (a !== void 0 && (u === l.length - 1 || c(i) < c(e)) && r(a) !== 0) {
				n.cluster = Math.min(n.cluster, e.cluster), n.sources = yn([n, e]) ?? [], n.cp = a, n.gid = r(a), n.cls = t.glyphClass(n.gid);
				continue;
			}
		}
		l.push(e), c(e) === 0 && (u = l.length - 1);
	}
	return l;
}
var gi = (e) => !!((e.props ?? 0) & 2), _i = (e, t) => !gi(e) && (pr(e.cat) & t) !== 0, vi = (e) => _i(e, mr), yi = (e) => _i(e, hr), bi = (e) => _i(e, pr(zn));
function xi(e, t) {
	let n = e.consonants.get(t);
	if (n !== void 0) return n;
	let r = e.virama, i = (n) => fn(e.face, n, [r, t], e.zeroContext) || fn(e.face, n, [t, r], e.zeroContext), a = i(e.blwf) || i(e.vatu) ? or : i(e.pstf) || i(e.pref) ? lr : rr;
	return e.consonants.set(t, a), a;
}
function Si(e, t) {
	let n = 0;
	for (; n < e.length;) {
		let r = n + 1;
		for (; r < e.length && e[r].syllable === e[n].syllable;) r++;
		t(n, r), n = r;
	}
}
function Ci(e, t, n) {
	if (e.virama) for (let t of n) t.pos === rr && (t.pos = xi(e, t.gid));
	wi(t, e.face, n), Si(n, (t, r) => {
		let i = n[t].type;
		i !== yr && i !== xr && Ti(e, n, t, r);
	});
}
function wi(e, t, n) {
	if (!n.some((e) => e.type === br)) return;
	let r = e.glyphForCodepoint(9676);
	if (!r) return;
	let i = 0;
	for (let e = 0; e < n.length; e++) {
		let a = n[e];
		if (a.type !== br || a.syllable === i) continue;
		i = a.syllable;
		let o = e;
		for (; o < n.length && n[o].syllable === i && n[o].cat === Yn;) o++;
		n.splice(o, 0, {
			gid: r,
			cluster: a.cluster,
			mask: a.mask,
			cls: t.glyphClass(r),
			syllable: a.syllable,
			ligId: 0,
			ligComp: 0,
			sources: [],
			cp: 9676,
			cat: Kn,
			pos: fr,
			type: br
		}), e = o;
	}
}
function Ti(e, t, n, r) {
	let { config: i } = e;
	i === Sr[7][1] && n + 3 <= r && t[n].cat === Xn && t[n + 1].cat === zn && t[n + 2].cat === Vn && (_n(t, n + 1, n + 3), [t[n + 1], t[n + 2]] = [t[n + 2], t[n + 1]]);
	let a = r, o = !1, s = n;
	if (e.has.has("rphf") && n + 3 <= r && (i.rephMode === "implicit" && !yi(t[n + 2]) || i.rephMode === "explicit" && t[n + 2].cat === Vn)) {
		let c = [t[n].gid, t[n + 1].gid];
		if (fn(e.face, e.rphf, c, e.zeroContext) || i.rephMode === "explicit" && fn(e.face, e.rphf, [...c, t[n + 2].gid], e.zeroContext)) {
			for (s += 2; s < r && yi(t[s]);) s++;
			a = n, o = !0;
		}
	} else if (i.rephMode === "logical" && t[n].cat === Yn) {
		for (s += 1; s < r && yi(t[s]);) s++;
		a = n, o = !0;
	}
	{
		let e = r, i = !1;
		do {
			e--;
			let r = t[e];
			if (vi(r)) {
				if (r.pos !== or && (r.pos !== lr || i)) {
					a = e;
					break;
				}
				r.pos === or && (i = !0), a = e;
			} else if (n < e && r.cat === Vn && t[e - 1].cat === zn) break;
		} while (e > s);
	}
	o && a === n && s - a <= 2 && (o = !1);
	for (let e = n; e < a; e++) t[e].pos = Math.min(nr, t[e].pos);
	if (a < r && (t[a].pos = rr), o && (t[n].pos = er), e.oldSpec) {
		let e = i === Sr[7][1];
		for (let n = a + 1; n < r; n++) {
			if (t[n].cat !== zn) continue;
			let i = r - 1;
			for (; i > n && !(vi(t[i]) || e && t[i].cat === zn); i--);
			if (t[i].cat !== zn && i > n) {
				let [e] = t.splice(n, 1);
				t.splice(i, 0, e);
			}
			break;
		}
	}
	{
		let e = 0;
		for (let i = n; i < r; i++) {
			let r = t[i];
			if (pr(r.cat) & (hr | pr(Rn) | pr(qn) | pr(Zn) | pr(zn))) {
				if (r.pos = e, r.cat === zn && r.pos === tr) {
					for (let e = i; e > n; e--) if (t[e - 1].pos !== tr) {
						r.pos = t[e - 1].pos;
						break;
					}
				}
			} else r.pos !== dr && (r.cat === Jn && i > n && t[i - 1].cat === Un && (t[i - 1].pos = r.pos), e = r.pos);
		}
	}
	{
		let e = a;
		for (let n = a + 1; n < r; n++) {
			let r = t[n];
			if (vi(r)) {
				for (let i = e + 1; i < n; i++) t[i].pos < dr && (t[i].pos = r.pos);
				e = n;
			} else (r.cat === Hn || r.cat === Jn) && (e = n);
		}
	}
	{
		let i = t.slice(n, r);
		i.forEach((e, t) => e.ord = t), i.sort((e, t) => e.pos - t.pos || e.ord - t.ord);
		for (let e = n; e < r; e++) t[e] = i[e - n];
		a = r;
		let o = r, s = r;
		for (let e = n; e < r; e++) {
			if (t[e].pos === rr) {
				a = e;
				break;
			}
			t[e].pos === tr && (o === r && (o = e), s = e);
		}
		if (o < s) {
			Ei(t, o, s + 1);
			let e = o;
			for (let n = e; n <= s; n++) (t[n].cat === Hn || t[n].cat === Jn) && (Ei(t, e, n + 1), e = n + 1);
		}
		if (e.oldSpec || r - n > 127) _n(t, a, r);
		else {
			let e = /* @__PURE__ */ new Set(), i = (e) => n + t[e].ord;
			for (let n = a; n < r; n++) {
				if (e.has(n)) continue;
				let r = n, o = n, s = i(n);
				for (; s !== n && !e.has(s);) r = Math.min(r, s), o = Math.max(o, s), e.add(s), s = i(s);
				_n(t, Math.max(a, r), o + 1);
			}
		}
	}
	for (let e = n; e < r && t[e].pos === er; e++) t[e].mask |= qr;
	let c = Zr | (!e.oldSpec && !i.blwfPostOnly ? Yr : 0);
	for (let e = n; e < a; e++) t[e].mask |= c;
	for (let e = a + 1; e < r; e++) t[e].mask |= 88;
	if (e.oldSpec && i === Sr[0][1]) for (let e = n; e + 1 < a; e++) t[e].cat === Xn && t[e + 1].cat === zn && (e + 2 === a || t[e + 2].cat !== Vn) && (t[e].mask |= Yr, t[e + 1].mask |= Yr);
	if (e.has.has("pref") && a + 2 < r) {
		for (let n = a + 1; n + 1 < r; n++) if (fn(e.face, e.pref, [t[n].gid, t[n + 1].gid], e.zeroContext)) {
			t[n].mask |= Jr, t[n + 1].mask |= Jr;
			break;
		}
	}
	for (let e = n + 1; e < r; e++) {
		if (!yi(t[e]) || t[e].cat !== Bn) continue;
		let r = e;
		do
			r--, t[r].mask &= -33;
		while (r > n && !vi(t[r]));
	}
}
function Ei(e, t, n) {
	for (let r = t, i = n - 1; r < i; r++, i--) [e[r], e[i]] = [e[i], e[r]];
}
function Di(e, t) {
	Si(t, (n, r) => Oi(e, t, n, r));
}
function Oi(e, t, n, r) {
	let { config: i } = e, a = i === Sr[8][1] || i === Sr[5][1];
	if (e.virama) for (let i = n; i < r; i++) {
		let n = t[i], r = n.props ?? 0;
		n.gid === e.virama && r & 2 && r & 4 && (n.cat = zn, n.props = r & -7);
	}
	let o = e.has.has("pref"), s = (e) => {
		let t = e.props ?? 0;
		return !!(t & 2) && !(t & 4);
	}, c = n;
	for (; c < r; c++) if (!(t[c].pos < rr)) {
		if (o && c + 1 < r) {
			for (let e = c + 1; e < r; e++) if ((t[e].mask & Jr) !== 0) {
				if (!((t[e].props ?? 0) & 1 && s(t[e]))) {
					for (c = e; c < r && bi(t[c]);) c++;
					c < r && (t[c].pos = rr), o = !1;
				}
				break;
			}
			if (c === r) break;
		}
		if (i === Sr[8][1]) for (let e = c + 1; e < r; e++) {
			for (; e < r && yi(t[e]);) e++;
			if (e === r || !bi(t[e])) break;
			for (e++; e < r && yi(t[e]);) e++;
			e < r && vi(t[e]) && t[e].pos === or && (c = e, t[c].pos = rr);
		}
		n < c && t[c].pos > rr && c--;
		break;
	}
	if (c === r && n < c && _i(t[c - 1], pr(Vn)) && c--, c < r) for (; n < c && _i(t[c], pr(Rn) | pr(zn));) c--;
	if (n + 1 < r && n < c) {
		let e = c === r ? c - 2 : c - 1;
		if (!a) for (;;) {
			for (; e > n && !_i(t[e], pr(Hn) | pr(Jn) | pr(zn));) e--;
			if (bi(t[e]) && t[e].pos !== tr) {
				if (e + 1 < r && t[e + 1].cat === Vn && e > n) {
					e--;
					continue;
				}
			} else e = n;
			break;
		}
		if (n < e && t[e].pos !== tr) for (let i = e; i > n; i--) {
			if (t[i - 1].pos !== tr) continue;
			let n = i - 1;
			n < c && c <= e && c--;
			let [a] = t.splice(n, 1);
			t.splice(e, 0, a), _n(t, e, Math.min(r, c + 1)), e--;
		}
		else for (let e = n; e < c; e++) if (t[e].pos === tr) {
			_n(t, e, Math.min(r, c + 1));
			break;
		}
	}
	if (n + 1 < r && t[n].pos === er && t[n].cat === Yn !== s(t[n])) {
		let e = () => {
			let e = n + 1;
			for (; e < c && !bi(t[e]);) e++;
			if (e < c && bi(t[e])) return e + 1 < c && yi(t[e + 1]) && e++, e;
		}, a, o = i.rephPos;
		if (o !== ur) {
			if (a = e(), a === void 0 && o === ir) {
				let e = c;
				for (; e + 1 < r && t[e + 1].pos <= ir;) e++;
				e < r && (a = e);
			}
			if (a === void 0 && o === sr) {
				let e = c;
				for (; e + 1 < r && !(pr(t[e + 1].pos) & (pr(lr) | pr(ur) | pr(dr)));) e++;
				e < r && (a = e);
			}
		}
		if (a ??= e(), a === void 0) {
			let e = r - 1;
			for (; e > n && t[e].pos === dr;) e--;
			if (bi(t[e])) for (let n = c + 1; n < e; n++) (t[n].cat === Hn || t[n].cat === Jn) && e--;
			a = e;
		}
		_n(t, n, a + 1);
		let [s] = t.splice(n, 1);
		t.splice(a, 0, s), n < c && c <= a && c--;
	}
	if (o && c + 1 < r) {
		for (let e = c + 1; e < r; e++) if ((t[e].mask & Jr) !== 0) {
			if (s(t[e])) {
				let i = c;
				if (!a) for (; i > n && !_i(t[i - 1], pr(Hn) | pr(Jn) | pr(zn));) i--;
				i > n && bi(t[i - 1]) && i < r && yi(t[i]) && i++, _n(t, i, e + 1);
				let [o] = t.splice(e, 1);
				t.splice(i, 0, o), i <= c && c < e && c++;
			}
			break;
		}
	}
	if (t[n].pos === tr) {
		let e = n > 0 ? t[n - 1] : void 0;
		e && Pr.test(String.fromCodePoint(e.cp)) || (t[n].mask |= $r);
	}
}
// src/ream/core/font/mark-shaper.ts
var ki = [
	[768, 879],
	[1155, 1161],
	[6832, 6911],
	[7616, 7679],
	[8400, 8447],
	[65056, 65071]
], Ai = 3;
function ji(e) {
	for (let t = 0; t < e.length; t++) if (Mi(e.charCodeAt(t))) return !0;
	return !1;
}
function Mi(e) {
	if (e < 768) return !1;
	for (let [t, n] of ki) if (e >= t && e <= n) return !0;
	return !1;
}
function Ni(e) {
	for (let t of e) {
		if (t >= 1024 && t <= 1327) return ["cyrl"];
		if (t >= 880 && t <= 1023 || t >= 7936 && t <= 8191) return ["grek"];
		if (t >= 65 && t <= 591 || t >= 7680 && t <= 7935) return ["latn"];
	}
	return ["latn"];
}
var Pi = (e) => ({
	tag: e,
	mask: 1
});
function Fi(e, t, n = !0) {
	if (!ji(t)) return;
	let r = nn.of(e);
	if (!r.gpos) return;
	let i = [...t].map((e) => e.codePointAt(0)), a = Ni(i), o = 0, s = i.map((t, n) => {
		let i = n > 0 && Mi(t);
		i || (o = n);
		let a = e.glyphForCodepoint(t), s = r.glyphClass(a) || (i ? Ai : 1);
		return {
			gid: a,
			cluster: o,
			mask: 1,
			cls: s,
			syllable: 0,
			ligId: 0,
			ligComp: 0,
			sources: [n]
		};
	});
	cn(r, an(r.gsub, a, [
		"ccmp",
		"liga",
		"clig"
	].map(Pi)), s);
	let c = ln(r, an(r.gpos, a, [
		...n ? ["kern"] : [],
		"mark",
		"mkmk"
	].map(Pi)), s), l = {
		gids: [],
		clusters: [],
		sources: [],
		advances: [],
		xOffsets: [],
		yOffsets: []
	};
	return s.forEach((e, t) => {
		let n = c[t];
		l.gids.push(e.gid), l.clusters.push(e.cluster), l.sources.push(e.sources ?? [e.cluster]), l.advances.push(e.cls === Ai ? 0 : n.xAdvance), l.xOffsets.push(n.xOffset), l.yOffsets.push(n.yOffset);
	}), l;
}
// src/ream/core/font/measure.ts
var Ii = /* @__PURE__ */ new Map(), Li = 4096;
function Ri(e, t) {
	let n = wr(t) ? si(e, t) : ji(t) ? Fi(e, t) : void 0;
	return n ? {
		gids: n.gids,
		glyphText: Wi(e, t, n)
	} : { gids: je(t, e.glyphForCodepoint, e.advanceWidths, e.ligatures, e.kerning, e.joiningForms).gids };
}
var zi = /* @__PURE__ */ new WeakMap();
function Bi(e) {
	let t = zi.get(e);
	if (!t) {
		let n = /* @__PURE__ */ new Map();
		for (let t = 9; t <= 65535; t++) {
			if (t >= 55296 && t <= 57343) continue;
			let r = e.glyphForCodepoint(t);
			if (r === 0) continue;
			let i = n.get(r);
			i ? i.push(t) : n.set(r, [t]);
		}
		t = n, zi.set(e, t);
	}
	return t;
}
function Vi(e, t) {
	let n = Bi(e).get(t);
	return n !== void 0 && n.length > 1 ? n : void 0;
}
var Hi = (e) => [...String.fromCodePoint(e).normalize("NFD")].map((e) => e.codePointAt(0)), Ui = /\p{Default_Ignorable_Code_Point}/u;
function Wi(e, t, n) {
	let r = [...t].map((e) => e.codePointAt(0)), i = Bi(e), a = n.gids.map((e) => e !== 0 && !i.has(e)), o = [...new Set(n.clusters)].sort((e, t) => e - t), s = /* @__PURE__ */ new Map(), c = [];
	o.forEach((e, t) => {
		let n = [];
		for (let i = t === 0 ? 0 : e; i < (o[t + 1] ?? r.length); i++) n.push(i), c[i] = e;
		s.set(e, n);
	});
	let l = r.map(() => []), u = /* @__PURE__ */ new Map();
	n.sources.forEach((e, t) => {
		for (let n of e) l[n]?.push(t);
		if (!a[t]) return;
		let r = u.get(n.clusters[t]);
		r ? r.push(t) : u.set(n.clusters[t], [t]);
	});
	let d = r.map(Hi), f = (e, t, n) => {
		let r = t.map((e) => [...d[e]]);
		for (let t of e) {
			let e = -1;
			if (r.forEach((r, i) => {
				r.includes(t) && (e < 0 || n) && (e = i);
			}), e < 0) return !1;
			r[e].splice(r[e].indexOf(t), 1);
		}
		return t.forEach((e, t) => d[e] = r[t]), !0;
	}, p = /* @__PURE__ */ new Set();
	n.gids.forEach((e, t) => {
		let r = n.sources[t];
		if (a[t]) for (let e of r) p.add(e);
		let o = i.get(e);
		if (!o) return;
		let c = r.some((e) => p.has(e));
		if (o.some((e) => f(Hi(e), r, c))) return;
		let l = (s.get(n.clusters[t]) ?? []).filter((e) => !r.includes(e));
		if (!o.some((e) => f(Hi(e), l, c)) && r.length > 1 && !o.some((e) => Ui.test(String.fromCodePoint(e)))) for (let e of r) d[e] = [];
	});
	let m = n.gids.map(() => []), h = (e) => {
		let t = d[e];
		return t.length === Hi(r[e]).length ? String.fromCodePoint(r[e]) : String.fromCodePoint(...t).normalize("NFC");
	};
	r.forEach((e, t) => {
		let n = d[t], r = l[t].filter((e) => a[e]);
		n.length !== 0 && r.length !== 0 && (r.length === 1 ? m[r[0]].push([t, h(t)]) : r.forEach((e, i) => {
			let a = i === r.length - 1 ? n.slice(i) : n.slice(i, i + 1);
			a.length > 0 && m[e].push([t, String.fromCodePoint(...a).normalize("NFC")]);
		}), d[t] = []);
	}), r.forEach((e, t) => {
		if (d[t].length === 0 || Ui.test(String.fromCodePoint(e))) return;
		let n = u.get(c[t]) ?? [], r = l[t][0] ?? -1, i = n.find((e) => m[e].length === 0) ?? n.find((e) => e > r) ?? n.at(-1);
		i !== void 0 && m[i].push([t, h(t)]);
	});
	let g = /* @__PURE__ */ new Map();
	return n.gids.forEach((e, t) => {
		if (!a[t] || g.has(e)) return;
		let i = [...m[t].length > 0 ? m[t] : n.sources[t].map((e) => [e, String.fromCodePoint(r[e])])].sort((e, t) => e[0] - t[0]).map(([, e]) => e).join("");
		i !== "" && g.set(e, i);
	}), g;
}
function Gi(e, t = !0) {
	let n = 1e3 / e.unitsPerEm, r = t ? e.kerning : Ii, i = Array(e.numGlyphs);
	for (let t = 0; t < e.numGlyphs; t++) i[t] = Math.round((e.advanceWidths[t] ?? 0) * n);
	let a = (t) => t < 0 || t >= e.numGlyphs ? 1e3 : i[t], o = /* @__PURE__ */ new Map(), s = (n) => {
		if (wr(n)) {
			let r = o.get(n);
			if (r === void 0 && (o.size >= Li && o.clear(), r = si(e, n, t) ?? null, o.set(n, r)), r) return {
				gids: r.gids,
				advances: r.advances,
				indic: r
			};
		} else if (ji(n)) {
			let r = o.get(n);
			if (r === void 0 && (o.size >= Li && o.clear(), r = Fi(e, n, t) ?? null, o.set(n, r)), r) return {
				gids: r.gids,
				advances: r.advances,
				indic: r
			};
		}
		return je(n, e.glyphForCodepoint, e.advanceWidths, e.ligatures, r, e.joiningForms);
	}, c = (t, n) => {
		let r = s(t), i = 0;
		for (let e of r.advances) i += e;
		return i * n / e.unitsPerEm;
	}, l = (e) => {
		let t = s(e), n = "";
		for (let e of t.gids) n += e.toString(16).padStart(4, "0").toUpperCase();
		return n;
	}, u = (t, n, r, i) => {
		let a = s(t);
		if (a.indic) return d(a.indic, n, r ?? 0, i);
		let o = [], c = "", l = !1;
		for (let t = 0; t < a.gids.length; t++) {
			let n = a.gids[t];
			c += n.toString(16).padStart(4, "0").toUpperCase();
			let r = (a.advances[t] ?? 0) - (e.advanceWidths[n] ?? 0);
			if (r === 0) continue;
			let i = -r * 1e3 / e.unitsPerEm;
			o.push(`<${c}>`, String(Number(i.toFixed(2)))), c = "", l = !0;
		}
		return l ? (c !== "" && o.push(`<${c}>`), `[${o.join(" ")}] TJ`) : `<${c}> Tj`;
	}, d = (t, n, r, i) => {
		let a = e.unitsPerEm, o = [], s = [], c = "", l = 0, u = 0, d = () => {
			l !== 0 && (c !== "" && s.push(`<${c}>`), c = "", s.push(String(Number(l.toFixed(2)))), l = 0);
		}, f = () => {
			c !== "" && s.push(`<${c}>`), c = "", s.length === 1 && s[0].startsWith("<") ? o.push(`${s[0]} Tj`) : s.length > 0 && o.push(`[${s.join(" ")}] TJ`), s = [];
		}, p = (e) => {
			l -= e * 1e3 / a;
		};
		for (let s = 0; s < t.gids.length; s++) {
			let m = t.gids[s], h = t.xOffsets[s] ?? 0, g = n === void 0 ? 0 : (t.yOffsets[s] ?? 0) * n / a, _ = i?.get(s);
			_ !== void 0 && (d(), f(), o.push(_)), g !== u && (d(), f(), o.push(`${String(Number(g.toFixed(3)))} Ts`), u = g), p(h), d(), c += m.toString(16).padStart(4, "0").toUpperCase(), p((t.advances[s] ?? 0) - (e.advanceWidths[m] ?? 0) - h), t.clusters[s + 1] !== t.clusters[s] && r !== 0 && n && (l -= r * 1e3 / n);
		}
		return d(), f(), u !== 0 && o.push("0 Ts"), o.join(" ");
	}, f = (e) => {
		let t = s(e), n = t.indic;
		return n ? {
			gids: n.gids,
			advances: n.advances,
			xOffsets: n.xOffsets,
			yOffsets: n.yOffsets,
			clusterEnds: n.clusters.map((e, t) => n.clusters[t + 1] !== e)
		} : {
			gids: t.gids,
			advances: t.advances
		};
	}, p = (e) => s(e).indic !== void 0, m = (e) => {
		let t = s(e).indic;
		return t?.sources.map((e, n) => e[0] ?? t.clusters[n]);
	}, h = (e) => {
		let t = s(e).indic;
		return t ? new Set(t.clusters).size : [...e].length;
	}, g = e.tables.get("glyf"), _ = (t) => {
		if (!g || t < 0 || t >= e.numGlyphs) return;
		let n = e.glyphOffsets[t] ?? 0;
		if ((e.glyphOffsets[t + 1] ?? 0) - n < 10) return;
		let r = g.offset + n, i = (t) => {
			let n = (e.raw[r + t] ?? 0) << 8 | (e.raw[r + t + 1] ?? 0);
			return n >= 32768 ? n - 65536 : n;
		};
		return {
			yMin: i(4),
			yMax: i(8)
		};
	};
	return {
		pdfWidthForGid: a,
		textWidthPt: c,
		textInkPt: (t, n) => {
			let r = s(t), i = -Infinity, a = Infinity;
			r.gids.forEach((e, t) => {
				let n = _(e);
				if (!n) return;
				let o = r.indic?.yOffsets[t] ?? 0;
				n.yMax + o > i && (i = n.yMax + o), n.yMin + o < a && (a = n.yMin + o);
			}), Number.isFinite(i) && Number.isFinite(a) || (i = e.capHeight || e.ascender, a = 0);
			let o = n / e.unitsPerEm;
			return {
				above: i * o,
				below: -a * o
			};
		},
		encodeTextAsCidHex: l,
		showText: u,
		glyphRun: f,
		clustered: p,
		glyphSources: m,
		spacingSlots: h
	};
}
// src/ream/core/font/ttf-build.ts
var Ki = 10920, qi = 14, Ji = 8;
function Yi(e) {
	if (e === void 0) return !0;
	if (e & 768) return !1;
	let t = e & qi;
	return t === 0 || (t & Ji) !== 0;
}
var Xi = 1e3, Zi = .5, Qi = 16, $i = 8e3;
function ea(e) {
	let t = Ca(e);
	if (e.glyphs.length + t.length > 8e3) throw Error(`A built face holds at most ${$i} glyphs`);
	let n = [...e.glyphs, ...t], r = [oa(), ...n.map((e) => pa(ta(e.outline)))], i = [0, ...n.map((e) => Ba(Math.round(e.advance), 0, 65535))], a = r.filter((e) => e.contours > 0), o = {
		xMin: Math.min(0, ...a.map((e) => e.xMin)),
		yMin: Math.min(0, ...a.map((e) => e.yMin)),
		xMax: Math.max(0, ...a.map((e) => e.xMax)),
		yMax: Math.max(0, ...a.map((e) => e.yMax))
	}, s = Ba(Math.round(e.ascent), 1, 32767), c = Ba(Math.round(e.descent), -32767, 0), l = {
		ascent: s,
		descent: c,
		winAscent: Math.max(s, o.yMax),
		winDescent: Math.max(-c, -o.yMin),
		bounds: o
	}, u = ma(e.glyphs);
	return Ia([
		["OS/2", Aa(e, r, i, l)],
		["cmap", u],
		["glyf", za(r.map((e) => e.bytes))],
		["head", _a(e, o)],
		["hhea", va(e, r, i, l)],
		["hmtx", ba(r, i)],
		...Ea(e),
		...wa(e, t),
		["loca", xa(r)],
		["maxp", ka(r)],
		["name", Pa(e)],
		["post", Fa(e)]
	]);
}
function ta(e) {
	let t = [], n = [], r = 0, i = 0, a = 0, o = 0, s = () => {
		let e = ia(n);
		e.length >= 3 && t.push(e), n = [];
	};
	for (let t of e) if (t.op === "move") s(), r = t.x * Xi, i = t.y * Xi, a = r, o = i, n.push({
		x: r,
		y: i,
		on: !0
	});
	else if (t.op === "line") n.length === 0 && n.push({
		x: r,
		y: i,
		on: !0
	}), r = t.x * Xi, i = t.y * Xi, n.push({
		x: r,
		y: i,
		on: !0
	});
	else if (t.op === "cubic") {
		n.length === 0 && n.push({
			x: r,
			y: i,
			on: !0
		});
		let e = {
			x: t.x * Xi,
			y: t.y * Xi
		};
		na({
			x: r,
			y: i
		}, {
			x: t.x1 * Xi,
			y: t.y1 * Xi
		}, {
			x: t.x2 * Xi,
			y: t.y2 * Xi
		}, e, n), r = e.x, i = e.y;
	} else s(), r = a, i = o;
	s();
	let c = 0;
	for (let e of t) {
		let t = aa(e);
		Math.abs(t) > Math.abs(c) && (c = t);
	}
	if (c > 0) for (let e of t) e.reverse();
	return t;
}
function na(e, t, n, r, i) {
	let a = {
		x: (3 * t.x - e.x) / 2,
		y: (3 * t.y - e.y) / 2
	}, o = {
		x: (3 * n.x - r.x) / 2,
		y: (3 * n.y - r.y) / 2
	};
	if (Math.hypot(a.x - o.x, a.y - o.y) <= ra) {
		i.push({
			x: (a.x + o.x) / 2,
			y: (a.y + o.y) / 2,
			on: !1
		}), i.push({
			x: r.x,
			y: r.y,
			on: !0
		});
		return;
	}
	let s = r.x - 3 * n.x + 3 * t.x - e.x, c = r.y - 3 * n.y + 3 * t.y - e.y, l = Math.hypot(s, c) * Math.sqrt(3) / 36, u = Ba(Math.ceil(Math.cbrt(l / Zi)), 1, Qi), d = (i) => {
		let a = 1 - i;
		return {
			x: a * a * a * e.x + 3 * a * a * i * t.x + 3 * a * i * i * n.x + i * i * i * r.x,
			y: a * a * a * e.y + 3 * a * a * i * t.y + 3 * a * i * i * n.y + i * i * i * r.y
		};
	}, f = (i) => {
		let a = 1 - i, o = 1 / u;
		return {
			x: o * (a * a * (t.x - e.x) + 2 * a * i * (n.x - t.x) + i * i * (r.x - n.x)),
			y: o * (a * a * (t.y - e.y) + 2 * a * i * (n.y - t.y) + i * i * (r.y - n.y))
		};
	};
	for (let e = 0; e < u; e++) {
		let t = e / u, n = (e + 1) / u, a = d(t), o = e + 1 === u ? r : d(n), s = f(t), c = f(n), l = {
			x: a.x + s.x,
			y: a.y + s.y
		}, p = {
			x: o.x - c.x,
			y: o.y - c.y
		};
		i.push({
			x: (3 * (l.x + p.x) - (a.x + o.x)) / 4,
			y: (3 * (l.y + p.y) - (a.y + o.y)) / 4,
			on: !1
		}), i.push({
			x: o.x,
			y: o.y,
			on: !0
		});
	}
}
var ra = .01;
function ia(e) {
	let t = [];
	for (let n of e) {
		let e = {
			x: Ba(Math.round(n.x), -32768, 32767),
			y: Ba(Math.round(n.y), -32768, 32767),
			on: n.on
		}, r = t[t.length - 1];
		r && r.x === e.x && r.y === e.y ? r.on = r.on || e.on : t.push(e);
	}
	for (; t.length > 1;) {
		let e = t[0], n = t[t.length - 1];
		if (e.x !== n.x || e.y !== n.y) break;
		e.on = e.on || n.on, t.pop();
	}
	return t;
}
function aa(e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n], i = e[(n + 1) % e.length];
		t += r.x * i.y - i.x * r.y;
	}
	return t;
}
function oa() {
	return {
		bytes: /* @__PURE__ */ new Uint8Array(),
		contours: 0,
		points: 0,
		xMin: 0,
		yMin: 0,
		xMax: 0,
		yMax: 0
	};
}
var sa = 1, ca = 2, la = 4, ua = 8, da = 16, fa = 32;
function pa(e) {
	let t = e.flat();
	if (t.length === 0) return oa();
	let n = t.map((e) => e.x), r = t.map((e) => e.y), i = {
		xMin: Math.min(...n),
		yMin: Math.min(...r),
		xMax: Math.max(...n),
		yMax: Math.max(...r)
	}, a = [], o = [], s = [], c = 0, l = 0, u = (e, t, n, r) => e === 0 ? n : Math.abs(e) <= 255 ? (r.push(Math.abs(e)), t | (e > 0 ? n : 0)) : (r.push(e >> 8 & 255, e & 255), 0);
	for (let e of t) {
		let t = e.on ? sa : 0;
		t |= u(e.x - c, ca, da, o), t |= u(e.y - l, la, fa, s), a.push(t), c = e.x, l = e.y;
	}
	let d = [];
	for (let e = 0; e < a.length;) {
		let t = 1;
		for (; e + t < a.length && a[e + t] === a[e] && t < 256;) t++;
		t > 1 ? d.push(a[e] | ua, t - 1) : d.push(a[e]), e += t;
	}
	let f = 10 + e.length * 2 + 2 + d.length + o.length + s.length, p = new La(f + (4 - f % 4) % 4);
	p.i16(e.length), p.i16(i.xMin), p.i16(i.yMin), p.i16(i.xMax), p.i16(i.yMax);
	let m = -1;
	for (let t of e) m += t.length, p.u16(m);
	return p.u16(0), p.bytes(d), p.bytes(o), p.bytes(s), {
		bytes: p.data,
		contours: e.length,
		points: t.length,
		...i
	};
}
function ma(e) {
	let t = [];
	e.forEach((e, n) => {
		for (let r of e.codePoints) t.push([r, n + 1]);
	}), t.sort((e, t) => e[0] - t[0]);
	let n = t.filter((e, n) => n === 0 || e[0] !== t[n - 1][0]), r = ha(n.filter(([e]) => e <= 65535 && (e < 55296 || e > 57343))), i = n.some(([e]) => e > 65535) ? ga(n) : void 0, a = [
		[
			0,
			3,
			"bmp"
		],
		...i ? [[
			0,
			4,
			"wide"
		]] : [],
		[
			3,
			1,
			"bmp"
		],
		...i ? [[
			3,
			10,
			"wide"
		]] : []
	], o = 4 + a.length * 8, s = new La(o + r.length + (i?.length ?? 0));
	s.u16(0), s.u16(a.length);
	for (let [e, t, n] of a) s.u16(e), s.u16(t), s.u32(n === "bmp" ? o : o + r.length);
	return s.bytes(r), i && s.bytes(i), s.data;
}
function ha(e) {
	let t = [];
	for (let [n, r] of e) {
		let e = t[t.length - 1];
		e && n === e.end + 1 && r === e.gid + (n - e.start) ? e.end = n : t.push({
			start: n,
			end: n,
			gid: r
		});
	}
	t[t.length - 1]?.end !== 65535 && t.push({
		start: 65535,
		end: 65535,
		gid: 0
	});
	let n = t.length, r = Math.floor(Math.log2(n)), i = 2 * 2 ** r, a = 16 + n * 8, o = new La(a);
	o.u16(4), o.u16(a), o.u16(0), o.u16(n * 2), o.u16(i), o.u16(r), o.u16(n * 2 - i);
	for (let e of t) o.u16(e.end);
	o.u16(0);
	for (let e of t) o.u16(e.start);
	for (let e of t) o.u16(e.gid === 0 ? 1 : e.gid - e.start & 65535);
	for (let e = 0; e < n; e++) o.u16(0);
	return o.data;
}
function ga(e) {
	let t = [];
	for (let [n, r] of e) {
		if (n >= 55296 && n <= 57343) continue;
		let e = t[t.length - 1];
		e && n === e.end + 1 && r === e.gid + (n - e.start) ? e.end = n : t.push({
			start: n,
			end: n,
			gid: r
		});
	}
	let n = 16 + t.length * 12, r = new La(n);
	r.u16(12), r.u16(0), r.u32(n), r.u32(0), r.u32(t.length);
	for (let e of t) r.u32(e.start), r.u32(e.end), r.u32(e.gid);
	return r.data;
}
function _a(e, t) {
	let n = new La(54);
	return n.u32(65536), n.u32(65536), n.u32(0), n.u32(1594834165), n.u16(11), n.u16(Xi), n.u32(0), n.u32(0), n.u32(0), n.u32(0), n.i16(t.xMin), n.i16(t.yMin), n.i16(t.xMax), n.i16(t.yMax), n.u16(+!!e.bold | (e.italic ? 2 : 0)), n.u16(8), n.i16(2), n.i16(1), n.i16(0), n.data;
}
function va(e, t, n, r) {
	let i = t.map((e, t) => ({
		g: e,
		advance: n[t]
	})).filter((e) => e.g.contours > 0), a = ya(e.italicAngle ?? 0), o = new La(36);
	o.u32(65536), o.i16(r.ascent), o.i16(r.descent), o.i16(0), o.u16(Math.max(0, ...n)), o.i16(Math.min(0, ...i.map((e) => e.g.xMin))), o.i16(Math.min(0, ...i.map((e) => e.advance - e.g.xMax))), o.i16(Math.max(0, ...i.map((e) => e.g.xMax))), o.i16(a.rise), o.i16(a.run), o.i16(0);
	for (let e = 0; e < 4; e++) o.i16(0);
	return o.i16(0), o.u16(t.length), o.data;
}
function ya(e) {
	return !Number.isFinite(e) || e === 0 ? {
		rise: 1,
		run: 0
	} : {
		rise: Xi,
		run: Math.round(-Math.tan(e * Math.PI / 180) * Xi)
	};
}
function ba(e, t) {
	let n = new La(e.length * 4);
	return e.forEach((e, r) => {
		n.u16(t[r]), n.i16(e.contours > 0 ? e.xMin : 0);
	}), n.data;
}
function xa(e) {
	let t = new La((e.length + 1) * 4), n = 0;
	for (let r of e) t.u32(n), n += r.bytes.length;
	return t.u32(n), t.data;
}
function Sa(e) {
	let t = /* @__PURE__ */ new Map();
	return e.glyphs.forEach((e, n) => {
		for (let r of e.codePoints) t.has(r) || t.set(r, n + 1);
	}), t;
}
function Ca(e) {
	let t = Sa(e), n = /* @__PURE__ */ new Set();
	return (e.ligatures ?? []).filter((e) => {
		let r = e.codePoints.join(",");
		return e.codePoints.length < 2 || n.has(r) ? !1 : (n.add(r), e.codePoints.every((e) => t.has(e)));
	});
}
function wa(e, t) {
	if (t.length === 0) return [];
	let n = Sa(e), r = /* @__PURE__ */ new Map();
	t.forEach((t, i) => {
		let [a, ...o] = t.codePoints.map((e) => n.get(e)), s = {
			glyph: e.glyphs.length + 1 + i,
			rest: o
		};
		r.set(a, [...r.get(a) ?? [], s]);
	});
	let i = [...r.keys()].sort((e, t) => e - t), a = i.map((e) => [...r.get(e)].sort((e, t) => t.rest.length - e.rest.length || e.rest.join(",").localeCompare(t.rest.join(",")))), o = 6 + i.length * 2, s = 4 + i.length * 2, c = (e) => 2 + e.length * 2 + e.reduce((e, t) => e + 4 + t.rest.length * 2, 0), l = new La(62 + o + s + a.reduce((e, t) => e + c(t), 0));
	l.u16(1), l.u16(0), l.u16(10), l.u16(36), l.u16(50), l.u16(2);
	for (let e of ["DFLT", "latn"]) l.bytes([...e].map((e) => e.charCodeAt(0))), l.u16(14);
	l.u16(4), l.u16(0), l.u16(0), l.u16(65535), l.u16(1), l.u16(0), l.u16(1), l.bytes([..."liga"].map((e) => e.charCodeAt(0))), l.u16(8), l.u16(0), l.u16(1), l.u16(0), l.u16(1), l.u16(4), l.u16(4), l.u16(0), l.u16(1), l.u16(8), l.u16(1), l.u16(o), l.u16(i.length);
	let u = o + s;
	for (let e of a) l.u16(u), u += c(e);
	l.u16(1), l.u16(i.length);
	for (let e of i) l.u16(e);
	for (let e of a) {
		l.u16(e.length);
		let t = 2 + e.length * 2;
		for (let n of e) l.u16(t), t += 4 + n.rest.length * 2;
		for (let t of e) {
			l.u16(t.glyph), l.u16(t.rest.length + 1);
			for (let e of t.rest) l.u16(e);
		}
	}
	return [["GSUB", l.data]];
}
function Ta(e) {
	let t = Sa(e), n = /* @__PURE__ */ new Map();
	for (let r of e.kerning ?? []) {
		let e = t.get(r.left), i = t.get(r.right), a = Math.round(r.value);
		if (e === void 0 || i === void 0 || a === 0) continue;
		let o = e * 65536 + i;
		n.has(o) || n.set(o, [
			e,
			i,
			Ba(a, -32768, 32767)
		]);
	}
	return [...n.entries()].sort((e, t) => e[0] - t[0]).slice(0, Ki).map(([, e]) => e);
}
function Ea(e) {
	let t = Ta(e);
	return t.length === 0 ? [] : [["GPOS", Oa(t)], ["kern", Da(t)]];
}
function Da(e) {
	let t = Math.floor(Math.log2(e.length)), n = 2 ** t * 6, r = 14 + e.length * 6, i = new La(4 + r);
	i.u16(0), i.u16(1), i.u16(0), i.u16(r), i.u16(1), i.u16(e.length), i.u16(n), i.u16(t), i.u16(e.length * 6 - n);
	for (let [t, n, r] of e) i.u16(t), i.u16(n), i.i16(r);
	return i.data;
}
function Oa(e) {
	let t = /* @__PURE__ */ new Map();
	for (let [n, r, i] of e) t.set(n, [...t.get(n) ?? [], [r, i]]);
	let n = [...t.keys()].sort((e, t) => e - t), r = 10 + n.length * 2, i = 4 + n.length * 2, a = n.reduce((e, n) => e + 2 + t.get(n).length * 4, 0), o = new La(62 + r + i + a);
	o.u16(1), o.u16(0), o.u16(10), o.u16(36), o.u16(50), o.u16(2);
	for (let e of ["DFLT", "latn"]) o.bytes([...e].map((e) => e.charCodeAt(0))), o.u16(14);
	o.u16(4), o.u16(0), o.u16(0), o.u16(65535), o.u16(1), o.u16(0), o.u16(1), o.bytes([..."kern"].map((e) => e.charCodeAt(0))), o.u16(8), o.u16(0), o.u16(1), o.u16(0), o.u16(1), o.u16(4), o.u16(2), o.u16(0), o.u16(1), o.u16(8), o.u16(1), o.u16(r), o.u16(4), o.u16(0), o.u16(n.length);
	let s = r + i;
	for (let e of n) o.u16(s), s += 2 + t.get(e).length * 4;
	o.u16(1), o.u16(n.length);
	for (let e of n) o.u16(e);
	for (let e of n) {
		let n = [...t.get(e)].sort((e, t) => e[0] - t[0]);
		o.u16(n.length);
		for (let [e, t] of n) o.u16(e), o.i16(t);
	}
	return o.data;
}
function ka(e) {
	let t = new La(32);
	t.u32(65536), t.u16(e.length), t.u16(Math.max(0, ...e.map((e) => e.points))), t.u16(Math.max(0, ...e.map((e) => e.contours))), t.u16(0), t.u16(0), t.u16(2);
	for (let e = 0; e < 8; e++) t.u16(0);
	return t.data;
}
function Aa(e, t, n, r) {
	let i = e.glyphs.flatMap((e) => e.codePoints), a = n.filter((e, n) => e > 0 && (t[n]?.contours ?? 0) > 0), o = a.length > 0 ? a.reduce((e, t) => e + t, 0) / a.length : Xi / 2, s = i.filter((e) => e <= 65535), c = new La(96);
	c.u16(4), c.i16(Math.round(o)), c.u16(e.bold ? 700 : 400), c.u16(5), c.u16(e.fsType & 65535);
	for (let e of [
		650,
		600,
		0,
		75,
		650,
		600,
		0,
		350
	]) c.i16(e);
	c.i16(50), c.i16(Math.round((e.xHeight ?? 500) / 2)), c.i16(0), c.bytes([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0
	]);
	let l = Ma(i);
	for (let e of l) c.u32(e);
	c.bytes([
		32,
		32,
		32,
		32
	]), c.u16(+!!e.italic | (e.bold ? 32 : 0) | (!e.bold && !e.italic ? 64 : 0)), c.u16(s.length > 0 ? Math.min(...s) : 32), c.u16(s.length > 0 ? Math.max(...s) : 32), c.i16(r.ascent), c.i16(r.descent), c.i16(0), c.u16(Ba(r.winAscent, 0, 65535)), c.u16(Ba(r.winDescent, 0, 65535));
	let u = Na(i);
	return c.u32(u[0]), c.u32(u[1]), c.i16(Math.round(e.xHeight ?? 500)), c.i16(Math.round(e.capHeight ?? 700)), c.u16(0), c.u16(32), c.u16(0), c.data;
}
var ja = [
	[
		0,
		0,
		127
	],
	[
		1,
		128,
		255
	],
	[
		2,
		256,
		383
	],
	[
		3,
		384,
		591
	],
	[
		4,
		592,
		687
	],
	[
		5,
		688,
		767
	],
	[
		6,
		768,
		879
	],
	[
		7,
		880,
		1023
	],
	[
		9,
		1024,
		1327
	],
	[
		10,
		1328,
		1423
	],
	[
		11,
		1424,
		1535
	],
	[
		13,
		1536,
		1791
	],
	[
		24,
		3584,
		3711
	],
	[
		29,
		7680,
		7935
	],
	[
		30,
		7936,
		8191
	],
	[
		31,
		8192,
		8303
	],
	[
		32,
		8304,
		8351
	],
	[
		33,
		8352,
		8399
	],
	[
		35,
		8448,
		8527
	],
	[
		36,
		8528,
		8591
	],
	[
		37,
		8592,
		8703
	],
	[
		38,
		8704,
		8959
	],
	[
		39,
		8960,
		9215
	],
	[
		43,
		9472,
		9599
	],
	[
		44,
		9600,
		9631
	],
	[
		45,
		9632,
		9727
	],
	[
		46,
		9728,
		9983
	],
	[
		47,
		9984,
		10175
	],
	[
		48,
		12288,
		12351
	],
	[
		49,
		12352,
		12447
	],
	[
		50,
		12448,
		12543
	],
	[
		56,
		44032,
		55215
	],
	[
		59,
		19968,
		40959
	],
	[
		60,
		57344,
		63743
	],
	[
		62,
		64256,
		64335
	],
	[
		68,
		65280,
		65519
	]
];
function Ma(e) {
	let t = [
		0,
		0,
		0,
		0
	], n = (e) => {
		t[e >> 5] = (t[e >> 5] | 1 << (e & 31)) >>> 0;
	};
	for (let t of e) {
		t > 65535 && n(57);
		for (let [e, r, i] of ja) t >= r && t <= i && n(e);
	}
	return t;
}
function Na(e) {
	let t = 0, n = (t, n) => e.some((e) => e >= t && e <= n);
	return n(32, 255) && (t |= 1), n(256, 383) && (t |= 146), n(1024, 1279) && (t |= 4), n(880, 1023) && (t |= 8), n(1424, 1535) && (t |= 32), n(1536, 1791) && (t |= 64), n(7840, 7929) && (t |= 256), n(3584, 3711) && (t |= 65536), n(12352, 12543) && (t |= 1 << 17), n(19968, 40959) && (t |= 1310720), n(44032, 55215) && (t |= 1 << 19), t === 0 && (t = 1), [t >>> 0, 0];
}
function Pa(e) {
	let t = e.bold && e.italic ? "Bold Italic" : e.bold ? "Bold" : e.italic ? "Italic" : "Regular", n = e.family.trim() || "Embedded", r = e.postScriptName.replace(/[^!-~]|[[\](){}<>/%]/gu, "").slice(0, 63) || n.replace(/[^A-Za-z0-9-]/gu, ""), i = t === "Regular" ? n : `${n} ${t}`, a = [
		[1, n],
		[2, t],
		[3, `${r};${t}`],
		[4, i],
		[5, "Version 1.000"],
		[6, r]
	], o = a.map(([, e]) => Ra(e)), s = 6 + a.length * 12, c = new La(s + o.reduce((e, t) => e + t.length, 0));
	c.u16(0), c.u16(a.length), c.u16(s);
	let l = 0;
	a.forEach(([e], t) => {
		c.u16(3), c.u16(1), c.u16(1033), c.u16(e), c.u16(o[t].length), c.u16(l), l += o[t].length;
	});
	for (let e of o) c.bytes(e);
	return c.data;
}
function Fa(e) {
	let t = new La(32);
	t.u32(196608), t.u32(Math.round((e.italicAngle ?? 0) * 65536) >>> 0), t.i16(-100), t.i16(50), t.u32(+(e.fixedPitch === !0));
	for (let e = 0; e < 4; e++) t.u32(0);
	return t.data;
}
function Ia(e) {
	let t = [...e].sort((e, t) => e[0] < t[0] ? -1 : +(e[0] > t[0])), n = 12 + t.length * 16, r = [], i = n;
	for (let [e, n] of t) r.push({
		tag: e,
		data: n,
		offset: i
	}), i += n.length + (4 - n.length % 4) % 4;
	let a = new Uint8Array(i), o = new DataView(a.buffer);
	o.setUint32(0, 65536), o.setUint16(4, t.length);
	let s = kt(t.length);
	o.setUint16(6, s.searchRange), o.setUint16(8, s.entrySelector), o.setUint16(10, s.rangeShift), r.forEach((e, t) => {
		let n = 12 + t * 16;
		for (let t = 0; t < 4; t++) a[n + t] = e.tag.charCodeAt(t);
		o.setUint32(n + 4, At(e.data)), o.setUint32(n + 8, e.offset), o.setUint32(n + 12, e.data.length), a.set(e.data, e.offset);
	});
	let c = r.find((e) => e.tag === "head");
	return c && o.setUint32(c.offset + 8, 2981146554 - At(a) >>> 0), a;
}
var La = class {
	data;
	view;
	at = 0;
	constructor(e) {
		this.data = new Uint8Array(e), this.view = new DataView(this.data.buffer);
	}
	u16(e) {
		this.view.setUint16(this.at, e & 65535), this.at += 2;
	}
	i16(e) {
		this.view.setInt16(this.at, Ba(Math.round(e), -32768, 32767)), this.at += 2;
	}
	u32(e) {
		this.view.setUint32(this.at, e >>> 0), this.at += 4;
	}
	bytes(e) {
		for (let t = 0; t < e.length; t++) this.data[this.at + t] = e[t];
		this.at += e.length;
	}
};
function Ra(e) {
	let t = new Uint8Array(e.length * 2);
	for (let n = 0; n < e.length; n++) t[n * 2] = e.charCodeAt(n) >> 8, t[n * 2 + 1] = e.charCodeAt(n) & 255;
	return t;
}
function za(e) {
	let t = new Uint8Array(e.reduce((e, t) => e + t.length, 0)), n = 0;
	for (let r of e) t.set(r, n), n += r.length;
	return t;
}
function Ba(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
// src/ream/core/style-cascade/table.ts
function Va(e, t) {
	let n = (e) => {
		if (e.kind === "table") {
			Ha(e.table, t);
			for (let t of e.table.rows) for (let e of t.cells) for (let t of e.content) n(t);
		} else if (e.kind === "shape" && e.shape.text) for (let t of e.shape.text.content) n(t);
	};
	for (let t of e) n(t);
	return e;
}
function Ha(e, t) {
	let n = e.properties.styleId;
	if (!n) return;
	let r = Ka(n, t);
	if (!r) return;
	let i = e.properties, a = i.borders;
	!i.borders && r.base.borders && (i.borders = r.base.borders), !i.defaultCellMargins && r.base.cellMargins && (i.defaultCellMargins = r.base.cellMargins), i.indentPt === void 0 && r.base.indentPt !== void 0 && (i.indentPt = r.base.indentPt);
	let o = e.properties.look ?? {}, s = e.rows, c = Math.max(e.grid.length, ...s.map((e) => e.cells.reduce((e, t) => e + (t.properties.colSpan ?? 1), 0)));
	for (let e = 0; e < s.length; e++) {
		let t = s[e], n = 0;
		for (let i of t.cells) {
			let l = i.properties.colSpan ?? 1, u = Ga(r, o, {
				firstRow: e === 0 || t.properties.conditional?.firstRow === !0,
				lastRow: e === s.length - 1 || t.properties.conditional?.lastRow === !0,
				firstCol: n === 0,
				lastCol: n + l >= c,
				rowBand: Wa(e, o.firstRow === !0, r.rowBandSize),
				colBand: Wa(n, o.firstColumn === !0, r.colBandSize),
				noHBand: o.noHBand === !0,
				noVBand: o.noVBand === !0
			}), d = {
				firstRow: e === 0 || t.properties.conditional?.firstRow === !0,
				lastRow: e === s.length - 1 || t.properties.conditional?.lastRow === !0,
				firstCol: n === 0,
				lastCol: n + l >= c
			};
			n += l, u && Ua(i, u, a, d);
		}
	}
}
function Ua(e, t, n, r) {
	let i = e;
	if (t.shading && !i.properties.shading && (i.properties.shading = t.shading), t.cellMargins && !i.properties.margins && (i.properties.margins = t.cellMargins), t.borders) {
		let e = i.properties.borders ?? {}, a = { ...t.borders };
		if (n) {
			let e = (e, t) => (t ? n[e] : n[e === "top" || e === "bottom" ? "insideH" : "insideV"]) !== void 0;
			e("top", r.firstRow) && delete a.top, e("bottom", r.lastRow) && delete a.bottom, e("left", r.firstCol) && delete a.left, e("right", r.lastCol) && delete a.right;
		}
		let o = {
			...a,
			...Ja(e)
		};
		i.properties.borders = o;
	}
	if (t.runProperties || t.paragraphProperties) for (let e of i.content) {
		if (e.kind !== "paragraph") continue;
		let n = e.paragraph;
		t.paragraphProperties && (n.properties = {
			...n.properties,
			tableStyle: {
				...n.properties.tableStyle,
				...t.paragraphProperties
			}
		}), t.runProperties && (n.properties = {
			...n.properties,
			inheritedRun: v(n.properties.inheritedRun ?? {}, t.runProperties)
		});
	}
}
function Wa(e, t, n) {
	let r = e - +!!t;
	return r < 0 ? -1 : Math.floor(r / Math.max(1, n));
}
function Ga(e, t, n) {
	let { borders: r, ...i } = e.base, a = [i], o = (t) => e.conditions.get(t);
	!n.noVBand && n.colBand >= 0 && a.push(n.colBand % 2 == 0 ? o("band1Vert") : o("band2Vert")), !n.noHBand && n.rowBand >= 0 && a.push(n.rowBand % 2 == 0 ? o("band1Horz") : o("band2Horz")), t.firstColumn && n.firstCol && a.push(o("firstCol")), t.lastColumn && n.lastCol && a.push(o("lastCol")), t.firstRow && n.firstRow && a.push(o("firstRow")), t.lastRow && n.lastRow && a.push(o("lastRow")), t.firstRow && t.firstColumn && n.firstRow && n.firstCol && a.push(o("nwCell")), t.firstRow && t.lastColumn && n.firstRow && n.lastCol && a.push(o("neCell")), t.lastRow && t.firstColumn && n.lastRow && n.firstCol && a.push(o("swCell")), t.lastRow && t.lastColumn && n.lastRow && n.lastCol && a.push(o("seCell"));
	let s;
	for (let e of a) e && (s = s ? qa(s, e) : e);
	return s;
}
function Ka(e, t) {
	let n = [], r = /* @__PURE__ */ new Set(), i = e;
	for (; i && !r.has(i);) {
		r.add(i);
		let e = t.styles.get(i);
		if (!e || e.type !== "table") break;
		n.unshift(e), i = e.basedOn;
	}
	if (n.length === 0) return;
	let a = {}, o = /* @__PURE__ */ new Map(), s = 1, c = 1;
	for (let e of n) {
		let t = {
			...e.tableLayer ?? {},
			...Object.keys(e.runProperties).length > 0 && !e.tableLayer?.runProperties ? { runProperties: e.runProperties } : {},
			...Object.keys(e.paragraphProperties).length > 0 && !e.tableLayer?.paragraphProperties ? { paragraphProperties: e.paragraphProperties } : {}
		};
		a = qa(a, t);
		for (let t of e.tableConditions ?? []) {
			let e = o.get(t.type);
			o.set(t.type, e ? qa(e, t.layer) : t.layer);
		}
		e.rowBandSize !== void 0 && (s = e.rowBandSize), e.colBandSize !== void 0 && (c = e.colBandSize);
	}
	return {
		base: a,
		conditions: o,
		rowBandSize: s,
		colBandSize: c
	};
}
function qa(e, t) {
	return {
		...t.borders ?? e.borders ? { borders: {
			...e.borders,
			...Ja(t.borders ?? {})
		} } : {},
		...t.cellMargins ?? e.cellMargins ? { cellMargins: {
			...e.cellMargins,
			...Ja(t.cellMargins ?? {})
		} } : {},
		...(t.indentPt ?? e.indentPt) === void 0 ? {} : { indentPt: t.indentPt ?? e.indentPt },
		...t.shading ?? e.shading ? { shading: t.shading ?? e.shading } : {},
		...t.runProperties ?? e.runProperties ? { runProperties: v(e.runProperties ?? {}, t.runProperties ?? {}) } : {},
		...t.paragraphProperties ?? e.paragraphProperties ? { paragraphProperties: {
			...e.paragraphProperties,
			...Ja(t.paragraphProperties ?? {})
		} } : {}
	};
}
function Ja(e) {
	let t = {};
	for (let n of Object.keys(e)) {
		let r = e[n];
		r !== void 0 && (t[n] = r);
	}
	return t;
}
// src/ream/core/converter/project.ts
function Ya(e) {
	return {
		styles: m,
		...e.sections.length > 0 ? { sections: e.sections } : {},
		...e.section ? { section: e.section } : {},
		...e.headersFooters ? { headersFooters: e.headersFooters } : {},
		...e.footnotes ? { footnotes: e.footnotes } : {},
		...e.endnotes ? { endnotes: e.endnotes } : {},
		...e.comments ? { comments: e.comments } : {},
		resources: e.resources,
		...e.charts ? { charts: e.charts } : {},
		...e.embeddedFonts ? { embeddedFonts: e.embeddedFonts } : {},
		...e.language ? { language: e.language } : {},
		...e.doNotExpandShiftReturn ? { doNotExpandShiftReturn: !0 } : {},
		...e.pageBackgroundColorHex ? { pageBackgroundColorHex: e.pageBackgroundColorHex } : {},
		...e.pageBackgroundFill ? { pageBackgroundFill: e.pageBackgroundFill } : {},
		...e.gutterAtTop ? { gutterAtTop: !0 } : {},
		...e.typesetBy ? { typesetBy: e.typesetBy } : {},
		...e.floatsOverText ? { floatsOverText: !0 } : {},
		...e.compatibilityMode === void 0 ? {} : { compatibilityMode: e.compatibilityMode }
	};
}
// src/ream/core/ole/cfb.ts
var Xa = [
	208,
	207,
	17,
	224,
	161,
	177,
	26,
	225
], Za = 4294967294, Qa = 4294967295, $a = 512, eo = 128, to = 536870912, no = class extends Error {};
function ro(e) {
	if (e.length < $a) return !1;
	for (let t = 0; t < Xa.length; t++) if (e[t] !== Xa[t]) return !1;
	return !0;
}
function io(e) {
	if (!ro(e)) throw new no("not a compound file (bad signature)");
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint16(30, !0), r = t.getUint16(32, !0);
	if (n !== 9 && n !== 12) throw new no(`unsupported sector shift ${n}`);
	if (r !== 6) throw new no(`unsupported mini-sector shift ${r}`);
	let i = 1 << n, a = 1 << r, o = t.getUint32(56, !0), s = t.getUint16(26, !0), c = Math.floor((e.length - $a) / i), l = (e) => {
		if (e < 0 || e >= c) throw new no(`sector ${e} out of range`);
		return $a + e * i;
	}, u = t.getUint32(48, !0), d = t.getUint32(60, !0), f = t.getUint32(68, !0), p = t.getUint32(72, !0), m = [];
	for (let e = 0; e < 109; e++) {
		let n = t.getUint32(76 + e * 4, !0);
		n !== Qa && n < c && m.push(n);
	}
	let h = i / 4 - 1, g = f;
	for (let e = 0; g !== Za && g !== Qa; e++) {
		if (e > p || e > c) throw new no("DIFAT chain too long (corrupt)");
		let n = l(g);
		for (let e = 0; e < h; e++) {
			let r = t.getUint32(n + e * 4, !0);
			r !== Qa && r < c && m.push(r);
		}
		g = t.getUint32(n + h * 4, !0);
	}
	let _ = i / 4, v = new Uint32Array(m.length * _);
	for (let e = 0; e < m.length; e++) {
		let n = l(m[e]);
		for (let r = 0; r < _; r++) v[e * _ + r] = t.getUint32(n + r * 4, !0);
	}
	let y = (e) => {
		let t = [], n = e;
		for (; n !== Za && n !== Qa;) {
			if (n >= c || t.length > c) throw new no("FAT chain corrupt (out of range or cyclic)");
			t.push(n), n = v[n] ?? Za;
		}
		return t;
	}, b = (t, n) => {
		let r = y(t), a = r.length * i;
		if (a > n) throw new no("stream exceeds size limit");
		let o = new Uint8Array(a);
		for (let t = 0; t < r.length; t++) {
			let n = l(r[t]);
			o.set(e.subarray(n, n + i), t * i);
		}
		return o;
	}, x = b(u, to), S = new DataView(x.buffer, x.byteOffset, x.byteLength), C = [], w = Math.floor(x.length / eo), T = Array(w);
	for (let e = 0; e < w; e++) {
		let t = e * eo, n = S.getUint8(t + 66);
		if (n !== 1 && n !== 2 && n !== 5) continue;
		let r = ao(x, t, S.getUint16(t + 64, !0)), i = S.getUint32(t + 120, !0), a = S.getUint32(t + 124, !0), o = s === 3 ? i : a * 4294967296 + i, c = {
			name: r,
			type: n === 5 ? "root" : n === 1 ? "storage" : "stream",
			startSector: S.getUint32(t + 116, !0),
			size: o
		};
		C.push(c), T[e] = {
			entry: c,
			left: S.getUint32(t + 68, !0),
			right: S.getUint32(t + 72, !0),
			child: S.getUint32(t + 76, !0),
			isRoot: n === 5
		};
	}
	let E = C.find((e) => e.type === "root");
	if (!E) throw new no("compound file has no root entry");
	let D, ee, O = () => {
		if (D && ee) return;
		D = b(E.startSector, to).subarray(0, E.size);
		let e = d === Za ? /* @__PURE__ */ new Uint8Array() : b(d, to), t = new DataView(e.buffer, e.byteOffset, e.byteLength);
		ee = new Uint32Array(Math.floor(e.length / 4));
		for (let e = 0; e < ee.length; e++) ee[e] = t.getUint32(e * 4, !0);
	}, k = (e) => {
		O();
		let t = D, n = ee, r = Math.floor(t.length / a), i = new Uint8Array(e.size), o = e.startSector, s = 0, c = 0;
		for (; o !== Za && o !== Qa && s < e.size;) {
			if (o >= r || c++ > n.length) throw new no("mini-FAT chain corrupt (out of range or cyclic)");
			let l = o * a, u = Math.min(a, e.size - s);
			i.set(t.subarray(l, l + u), s), s += u, o = n[o] ?? Za;
		}
		return i;
	}, A = (e) => {
		if (e.size === 0) return /* @__PURE__ */ new Uint8Array();
		if (e.size > to) throw new no("stream exceeds size limit");
		return e.size >= o ? b(e.startSector, to).subarray(0, e.size) : k(e);
	}, j = /* @__PURE__ */ new Set(), te = T.find((e) => e?.isRoot);
	if (te) {
		let e = [te.child], t = /* @__PURE__ */ new Set();
		for (; e.length > 0;) {
			let n = e.pop();
			if (n >= w || t.has(n)) continue;
			t.add(n);
			let r = T[n];
			r && (j.add(r.entry), e.push(r.left, r.right));
		}
	}
	let M = /* @__PURE__ */ new Map(), N = (e) => {
		for (let t of e) t.type === "stream" && !M.has(t.name.toLowerCase()) && M.set(t.name.toLowerCase(), t);
	};
	return N(j), N(C), {
		entries: C,
		hasStream: (e) => M.has(e.toLowerCase()),
		readStream: (e) => {
			let t = M.get(e.toLowerCase());
			return t ? A(t) : void 0;
		}
	};
}
function ao(e, t, n) {
	let r = Math.max(0, Math.min(64, n) - 2), i = "";
	for (let n = 0; n < r; n += 2) i += String.fromCharCode(e[t + n] | e[t + n + 1] << 8);
	return i;
}
// src/ream/core/crypto/password-error.ts
var oo = class extends Error {
	constructor(e = "Wrong password for this document") {
		super(e), this.name = "WrongPasswordError";
	}
};
// src/ream/core/crypto/offcrypto.ts
function so(e) {
	try {
		let t = io(e);
		return t.hasStream("EncryptedPackage") && t.hasStream("EncryptionInfo");
	} catch {
		return !1;
	}
}
function co(e, t) {
	let n = io(e), r = n.readStream("EncryptionInfo"), i = n.readStream("EncryptedPackage");
	if (!r || !i) throw Error("Not an encrypted OOXML package");
	let a = new DataView(r.buffer, r.byteOffset, r.byteLength), o = a.getUint16(0, !0), s = a.getUint16(2, !0);
	if (o === 4 && s === 4) return vo(r, i, t);
	if ((o === 3 || o === 4) && s === 2) return uo(r, i, t);
	throw Error(`Unsupported OOXML encryption (version ${String(o)}.${String(s)})`);
}
function lo(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint32(0, !0);
	return t.getUint32(4, !0) * 4294967296 + n;
}
function uo(e, t, n) {
	let r = new DataView(e.buffer, e.byteOffset, e.byteLength), i = r.getUint32(8, !0), a = r.getUint32(20, !0), o = r.getUint32(28, !0), s = 12 + i, c = r.getUint32(s, !0);
	s += 4;
	let l = e.subarray(s, s + c);
	s += c;
	let u = e.subarray(s, s + 16);
	s += 16, r.getUint32(s, !0), s += 4;
	let d = e.subarray(s, s + 32);
	if (a !== 0 && (a < 26126 || a > 26128)) throw Error(`Unsupported OOXML cipher (algId 0x${a.toString(16)})`);
	let f = fo(n, l, Math.max(16, Math.floor((o || 128) / 8))), p = Je(f, u), m = Je(f, d).subarray(0, 20);
	if (!Fo(qe(p), m)) throw new oo();
	let h = Je(f, t.subarray(8));
	return h.subarray(0, Math.min(lo(t), h.length));
}
function fo(e, t, n) {
	let r = qe(Po(t, No(e))), i = /* @__PURE__ */ new Uint8Array(4);
	for (let e = 0; e < 5e4; e++) new DataView(i.buffer).setUint32(0, e, !0), r = qe(Po(i, r));
	return r = qe(Po(r, /* @__PURE__ */ new Uint8Array(4))), Po(qe(po(r, 54)), qe(po(r, 92))).subarray(0, n);
}
function po(e, t) {
	let n = (/* @__PURE__ */ new Uint8Array(64)).fill(t);
	for (let t = 0; t < e.length && t < 64; t++) n[t] = n[t] ^ e[t];
	return n;
}
var mo = Uint8Array.of(254, 167, 210, 118, 59, 75, 158, 121), ho = Uint8Array.of(215, 170, 15, 109, 48, 97, 52, 78), go = Uint8Array.of(20, 110, 11, 231, 171, 172, 208, 214), _o = 4096;
function vo(e, t, n) {
	let r = new TextDecoder().decode(e.subarray(8)), i = Co(To(r, "keyData")), a = wo(r), o = Co(a), s = Number(a.spinCount ?? "0"), c = Lo(a.encryptedKeyValue ?? ""), l = Lo(a.encryptedVerifierHashInput ?? ""), u = Lo(a.encryptedVerifierHashValue ?? ""), d = yo(n, o, s), f = (e) => bo(d, o, e), p = xo(f(mo), o.saltValue, l, o.cbc), m = xo(f(ho), o.saltValue, u, o.cbc), h = o.hash(p.subarray(0, o.saltValue.length));
	if (!Fo(h, m.subarray(0, h.length))) throw new oo();
	let g = xo(f(go), o.saltValue, c, o.cbc).subarray(0, i.keyBits / 8), _ = t.subarray(8), v = new Uint8Array(_.length), y = /* @__PURE__ */ new Uint8Array(4);
	for (let e = 0; e * _o < _.length; e++) {
		new DataView(y.buffer).setUint32(0, e, !0);
		let t = i.hash(Po(i.saltValue, y)).subarray(0, i.blockSize || 16), n = _.subarray(e * _o, Math.min((e + 1) * _o, _.length));
		v.set(xo(g, t, n, i.cbc), e * _o);
	}
	return v.subarray(0, Math.min(lo(t), v.length));
}
function yo(e, t, n) {
	let r = t.hash(Po(t.saltValue, No(e))), i = /* @__PURE__ */ new Uint8Array(4);
	for (let e = 0; e < n; e++) new DataView(i.buffer).setUint32(0, e, !0), r = t.hash(Po(i, r));
	return r;
}
function bo(e, t, n) {
	let r = t.keyBits / 8, i = t.hash(Po(e, n));
	if (i.length >= r) return i.subarray(0, r);
	let a = new Uint8Array(r).fill(54);
	return a.set(i), a;
}
function xo(e, t, n, r) {
	if (!r) return Je(e, n);
	let i = t.length >= 16 ? t.subarray(0, 16) : Po(t, new Uint8Array(16 - t.length));
	return Xe(e, i, n, !1);
}
var So = /* @__PURE__ */ new Map([
	["sha1", qe],
	["sha-1", qe],
	["sha256", Ye],
	["sha-256", Ye],
	["sha384", Ge],
	["sha-384", Ge],
	["sha512", Ke],
	["sha-512", Ke]
]);
function Co(e) {
	let t = (e.hashAlgorithm ?? "sha512").toLowerCase(), n = So.get(t);
	if (!n) throw Error(`Unsupported OOXML hash (${t})`);
	let r = (e.cipherAlgorithm ?? "AES").toUpperCase();
	if (!r.startsWith("AES")) throw Error(`Unsupported OOXML cipher (${r})`);
	return {
		saltValue: Lo(e.saltValue ?? ""),
		blockSize: Number(e.blockSize ?? "16"),
		keyBits: Number(e.keyBits ?? "256"),
		hash: n,
		cbc: (e.cipherChaining ?? "ChainingModeCBC") !== "ChainingModeECB"
	};
}
function wo(e) {
	for (let t of Eo(e, "encryptedKey")) {
		let e = Oo(t);
		if (e.spinCount !== void 0) return e;
	}
	throw Error("No password key encryptor in the encryption descriptor");
}
function To(e, t) {
	let n = Eo(e, t)[0];
	return n === void 0 ? {} : Oo(n);
}
function Eo(e, t) {
	let n = [], r = e.indexOf("<");
	for (; r >= 0;) {
		let i = Do(e, r + 1, t);
		if (i < 0) {
			r = e.indexOf("<", r + 1);
			continue;
		}
		let a = e.indexOf(">", i);
		if (a < 0) break;
		n.push(e.slice(i, a)), r = e.indexOf("<", a + 1);
	}
	return n;
}
function Do(e, t, n) {
	let r = t;
	for (; ko(e.charCodeAt(r));) r++;
	let i = r + 1 + n.length;
	return e[r] === ":" && e.startsWith(n, r + 1) && !Ao(e.charCodeAt(i)) ? i : r - t >= n.length && e.startsWith(n, r - n.length) ? Ao(e.charCodeAt(r)) ? -1 : r : -1;
}
function Oo(e) {
	let t = {}, n = 0;
	for (; n < e.length;) {
		if (!jo(e.charCodeAt(n))) {
			n++;
			continue;
		}
		let r = n;
		for (; jo(e.charCodeAt(r));) r++;
		let i = Mo(e, r);
		if (e[i] === "=") {
			i = Mo(e, i + 1);
			let a = e[i] === "\"" ? e.indexOf("\"", i + 1) : -1;
			if (a >= 0) {
				let o = e.slice(n, r);
				t[o.slice(o.lastIndexOf(":") + 1)] = e.slice(i + 1, a), n = a + 1;
				continue;
			}
		}
		n = r;
	}
	return t;
}
var ko = (e) => e >= 48 && e <= 57 || e >= 65 && e <= 90 || e >= 97 && e <= 122, Ao = (e) => ko(e) || e === 95, jo = (e) => Ao(e) || e === 58;
function Mo(e, t) {
	let n = t;
	for (; n < e.length && /\s/u.test(e[n]);) n++;
	return n;
}
function No(e) {
	let t = new Uint8Array(e.length * 2), n = new DataView(t.buffer);
	for (let t = 0; t < e.length; t++) n.setUint16(t * 2, e.charCodeAt(t), !0);
	return t;
}
function Po(e, t) {
	let n = new Uint8Array(e.length + t.length);
	return n.set(e), n.set(t, e.length), n;
}
function Fo(e, t) {
	if (e.length !== t.length) return !1;
	let n = 0;
	for (let r = 0; r < e.length; r++) n |= e[r] ^ t[r];
	return n === 0;
}
var Io = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function Lo(e) {
	let t = e.replace(/[^A-Za-z0-9+/]/gu, ""), n = new Uint8Array(Math.floor(t.length * 3 / 4)), r = 0, i = 0, a = 0;
	for (let e of t) {
		let t = Io.indexOf(e);
		t < 0 || (r = r << 6 | t, i += 6, i >= 8 && (i -= 8, n[a++] = r >> i & 255));
	}
	return n.subarray(0, a);
}
// src/ream/core/fonts/remote-fonts.ts
var Ro = "https://cdn.jsdelivr.net/npm/@expo-google-fonts", zo = (e) => Promise.reject(/* @__PURE__ */ Error(`document-kit does not download fonts (no fetch was injected for ${e})`)), Bo = {
	regular: "400Regular",
	bold: "700Bold",
	italic: "400Regular_Italic",
	boldItalic: "700Bold_Italic"
}, Vo = {
	jp: {
		pkg: "noto-sans-jp",
		file: "NotoSansJP"
	},
	kr: {
		pkg: "noto-sans-kr",
		file: "NotoSansKR"
	},
	sc: {
		pkg: "noto-sans-sc",
		file: "NotoSansSC"
	},
	arabic: {
		pkg: "noto-sans-arabic",
		file: "NotoSansArabic"
	},
	hebrew: {
		pkg: "noto-sans-hebrew",
		file: "NotoSansHebrew"
	},
	thai: {
		pkg: "noto-sans-thai",
		file: "NotoSansThai"
	},
	devanagari: {
		pkg: "noto-sans-devanagari",
		file: "NotoSansDevanagari"
	},
	bengali: {
		pkg: "noto-sans-bengali",
		file: "NotoSansBengali"
	},
	gurmukhi: {
		pkg: "noto-sans-gurmukhi",
		file: "NotoSansGurmukhi"
	},
	gujarati: {
		pkg: "noto-sans-gujarati",
		file: "NotoSansGujarati"
	},
	oriya: {
		pkg: "noto-sans-oriya",
		file: "NotoSansOriya"
	},
	tamil: {
		pkg: "noto-sans-tamil",
		file: "NotoSansTamil"
	},
	telugu: {
		pkg: "noto-sans-telugu",
		file: "NotoSansTelugu"
	},
	kannada: {
		pkg: "noto-sans-kannada",
		file: "NotoSansKannada"
	},
	malayalam: {
		pkg: "noto-sans-malayalam",
		file: "NotoSansMalayalam"
	},
	symbols1: {
		pkg: "noto-sans-symbols",
		file: "NotoSansSymbols"
	},
	symbols2: {
		pkg: "noto-sans-symbols-2",
		file: "NotoSansSymbols2"
	}
};
async function Ho(e, t = zo) {
	let n = Vo[e], r = await us(`${Ro}/${n.pkg}/400Regular/${n.file}_400Regular.ttf`, t, !1);
	return r ? { regular: r } : void 0;
}
var Uo = {
	arimo: {
		pkg: "arimo",
		file: "Arimo"
	},
	tinos: {
		pkg: "tinos",
		file: "Tinos"
	},
	cousine: {
		pkg: "cousine",
		file: "Cousine"
	},
	carlito: {
		pkg: "carlito",
		file: "Carlito",
		nested: !0
	},
	caladea: {
		pkg: "caladea",
		file: "Caladea"
	},
	notoserif: {
		pkg: "noto-serif",
		file: "NotoSerif",
		nested: !0
	}
}, Wo = {
	regular: .894,
	bold: .918,
	italic: .9,
	boldItalic: .915
}, Go = {
	regular: .932,
	bold: .953,
	italic: .909,
	boldItalic: .938
}, Ko = { caladea: {
	family: "notoserif",
	ranges: [
		[
			880,
			1023,
			Go
		],
		[
			1024,
			1327,
			Wo
		],
		[
			7936,
			8191,
			Go
		]
	]
} };
function qo(e) {
	return Object.hasOwn(Ko, e) ? Ko[e] : void 0;
}
function Jo(e, t, n) {
	for (let [r, i, a] of e.ranges) if (t >= r && t <= i) return a[n];
}
var Yo = {
	calibri: "carlito",
	"calibri light": "carlito",
	cambria: "caladea",
	arial: "arimo",
	helvetica: "arimo",
	"liberation sans": "arimo",
	"times new roman": "tinos",
	times: "tinos",
	"liberation serif": "tinos",
	"courier new": "cousine",
	courier: "cousine",
	"liberation mono": "cousine"
}, Xo = /* @__PURE__ */ new Set([
	"georgia",
	"garamond",
	"book antiqua",
	"palatino",
	"pt serif",
	"minion pro",
	"serif"
]), Zo = /* @__PURE__ */ new Set([
	"roboto",
	"noto sans",
	"notosans",
	"dejavu sans",
	"dejavusans",
	"lucida sans",
	"lucidasans",
	"ubuntu",
	"lato",
	"inter",
	"din",
	"sans",
	"sans serif"
]), Qo = /* @__PURE__ */ new Set([
	"mono",
	"monospaced",
	"consolas",
	"monaco",
	"menlo",
	"lucida console",
	"dejavu sans mono",
	"monospace"
]), $o = [
	["latinmodernroman", "tinos"],
	["latinmodernmath", "tinos"],
	["latinmodernmono", "cousine"],
	["latinmodernsans", "arimo"],
	["lmroman", "tinos"],
	["lmmath", "tinos"],
	["lmmono", "cousine"],
	["lmsans", "arimo"],
	["cmbx", "tinos"],
	["cmcsc", "tinos"],
	["cmti", "tinos"],
	["cmsl", "tinos"],
	["cmmi", "tinos"],
	["cmsy", "tinos"],
	["cmss", "arimo"],
	["cmtt", "cousine"],
	["cmr", "tinos"],
	["nimbusrom", "tinos"],
	["nimbussan", "arimo"],
	["nimbusmon", "cousine"],
	["urwpalladio", "tinos"],
	["urwbookman", "tinos"],
	["centuryschlbk", "tinos"],
	["centuryschoolbook", "tinos"],
	["newcenturyschlbk", "tinos"],
	["bookman", "tinos"],
	["palatino", "tinos"],
	["utopia", "tinos"],
	["charter", "tinos"],
	["baskerville", "tinos"],
	["caslon", "tinos"],
	["minion", "tinos"],
	["stix", "tinos"],
	["stoneserif", "tinos"],
	["stonesans", "arimo"],
	["myriad", "arimo"],
	["arial", "arimo"],
	["helvetica", "arimo"],
	["frutiger", "arimo"],
	["univers", "arimo"],
	["futura", "arimo"],
	["gillsans", "arimo"],
	["optima", "arimo"],
	["avenir", "arimo"],
	["verdana", "arimo"],
	["tahoma", "arimo"],
	["trebuchet", "arimo"],
	["segoeui", "arimo"],
	["franklingothic", "arimo"],
	["newsgothic", "arimo"],
	["tradegothic", "arimo"],
	["centurygothic", "arimo"],
	["akzidenz", "arimo"],
	["eurostile", "arimo"],
	["avantgarde", "arimo"],
	["gotham", "arimo"],
	["proximanova", "arimo"],
	["opensans", "arimo"],
	["sourcesans", "arimo"],
	["ptsans", "arimo"],
	["firasans", "arimo"],
	["montserrat", "arimo"],
	["candara", "arimo"],
	["corbel", "arimo"],
	["lucidagrande", "arimo"],
	["mssansserif", "arimo"],
	["microsoftsansserif", "arimo"],
	["dinpro", "arimo"],
	["dinnext", "arimo"],
	["monospace", "cousine"],
	["lucidatypewriter", "cousine"],
	["lucidasanstypewriter", "cousine"]
];
function es(e) {
	for (let [t, n] of $o) if (e.startsWith(t)) {
		if (n === "arimo") {
			let n = e.slice(t.length);
			if (/mono|typewriter/u.test(n)) return "cousine";
			if (/serif|slab/u.test(n)) return "tinos";
		}
		return n;
	}
}
var ts = /* @__PURE__ */ new Map([
	["black", "bold"],
	["heavy", "bold"],
	["bold", "bold"],
	["semibold", "bold"],
	["demibold", "bold"],
	["demi", "bold"],
	["italic", "italic"],
	["oblique", "italic"],
	["light", "none"],
	["thin", "none"],
	["medium", "none"],
	["regular", "none"],
	["book", "none"],
	["narrow", "narrow"],
	["condensed", "narrow"],
	["cond", "narrow"],
	["expanded", "none"],
	["extra", "none"],
	["ultra", "none"],
	["pro", "none"]
]), ns = .82;
function rs(e) {
	if (!e) return { key: "arimo" };
	let { words: t, bold: n, italic: r, narrow: i } = as(e);
	return {
		key: os(t) ?? "arimo",
		...n ? { bold: n } : {},
		...r ? { italic: r } : {},
		...i ? { widthScale: ns } : {}
	};
}
function is(e) {
	return e !== void 0 && e !== "" && os(as(e).words) !== void 0;
}
function as(e) {
	let t = e.trim().toLowerCase().split(/[\s\-_,]+/u).filter((e) => e !== ""), n = !1, r = !1, i = !1;
	for (; t.length > 1;) {
		let e = ts.get(t[t.length - 1]);
		if (e === void 0) break;
		e === "bold" && (n = !0), e === "italic" && (r = !0), e === "narrow" && (i = !0), t.pop();
	}
	return {
		words: t,
		bold: n,
		italic: r,
		narrow: i
	};
}
function os(e) {
	if (e.length === 0) return;
	let t = e.join(" "), n = [
		t,
		e[e.length - 1],
		e[0]
	];
	for (let e of n) {
		let n = Yo[e] ?? (Qo.has(e) ? "cousine" : Xo.has(e) ? "tinos" : void 0) ?? (e === t && Zo.has(e) ? "arimo" : void 0) ?? es(e.replace(/[^a-z]/gu, ""));
		if (n) return n;
	}
}
function ss(e) {
	return rs(e).key;
}
function cs(e, t) {
	let n = Bo[t], r = `${e.file}_${n}.ttf`;
	return e.nested ? `${Ro}/${e.pkg}/${n}/${r}` : `${Ro}/${e.pkg}/${r}`;
}
var ls = /* @__PURE__ */ new Map();
async function us(e, t, n) {
	let r = ls.get(e);
	r || (r = (async () => {
		let n = await t(e);
		if (!n.ok) return;
		let r = await n.arrayBuffer(), i = new Uint8Array(r);
		if (i.length < 4) return;
		let a = i[0] << 24 | i[1] << 16 | i[2] << 8 | i[3];
		return a === 65536 || a === 1330926671 || a === 1953658213 || a === 1953784678 ? i : void 0;
	})(), ls.set(e, r));
	let i;
	try {
		i = await r;
	} catch (t) {
		if (ls.get(e) === r && ls.delete(e), !n) return;
		throw Error(`Failed to download font from ${e}`, { cause: t });
	}
	if (!i && n) throw ls.delete(e), Error(`Failed to download font from ${e}`);
	return i;
}
async function ds(e = {}) {
	let t = e.fetch ?? zo, n = Uo[e.family && e.family in Uo ? e.family : ss(e.family)], r = await us(cs(n, "regular"), t, !0), [i, a, o] = await Promise.all([
		us(cs(n, "bold"), t, !1),
		us(cs(n, "italic"), t, !1),
		us(cs(n, "boldItalic"), t, !1)
	]);
	return {
		regular: r,
		...i ? { bold: i } : {},
		...a ? { italic: a } : {},
		...o ? { boldItalic: o } : {}
	};
}
// src/ream/core/fonts/scripts.ts
var fs = [
	[
		1424,
		1535,
		"hebrew"
	],
	[
		1536,
		1791,
		"arabic"
	],
	[
		1872,
		1919,
		"arabic"
	],
	[
		2208,
		2303,
		"arabic"
	],
	[
		2304,
		2403,
		"devanagari"
	],
	[
		2406,
		2431,
		"devanagari"
	],
	[
		2432,
		2559,
		"bengali"
	],
	[
		2560,
		2687,
		"gurmukhi"
	],
	[
		2688,
		2815,
		"gujarati"
	],
	[
		2816,
		2943,
		"oriya"
	],
	[
		2944,
		3071,
		"tamil"
	],
	[
		3072,
		3199,
		"telugu"
	],
	[
		3200,
		3327,
		"kannada"
	],
	[
		3328,
		3455,
		"malayalam"
	],
	[
		3584,
		3711,
		"thai"
	],
	[
		4352,
		4607,
		"kr"
	],
	[
		7376,
		7423,
		"devanagari"
	],
	[
		8592,
		8703,
		"symbols1"
	],
	[
		8960,
		9215,
		"symbols1"
	],
	[
		9312,
		9471,
		"symbols1"
	],
	[
		9472,
		10175,
		"symbols2"
	],
	[
		11008,
		11263,
		"symbols2"
	],
	[
		12288,
		12351,
		"han"
	],
	[
		12352,
		12543,
		"jp"
	],
	[
		12592,
		12687,
		"kr"
	],
	[
		13312,
		19903,
		"han"
	],
	[
		19968,
		40959,
		"han"
	],
	[
		43232,
		43263,
		"devanagari"
	],
	[
		44032,
		55215,
		"kr"
	],
	[
		63744,
		64255,
		"han"
	],
	[
		64285,
		64335,
		"hebrew"
	],
	[
		64336,
		65023,
		"arabic"
	],
	[
		65136,
		65279,
		"arabic"
	],
	[
		65280,
		65519,
		"han"
	]
];
function ps(e, t = "sc") {
	for (let [n, r, i] of fs) {
		if (e < n) break;
		if (e <= r) return i === "han" ? t : i;
	}
}
var ms = /* @__PURE__ */ new Set([
	"hebrew",
	"arabic",
	"thai",
	"devanagari",
	"bengali",
	"gurmukhi",
	"gujarati",
	"oriya",
	"tamil",
	"telugu",
	"kannada",
	"malayalam"
]);
function hs(e, t = !1) {
	if (t) return "cs";
	if (e <= 127) return "ascii";
	let n = ps(e);
	return n !== void 0 && ms.has(n) ? "cs" : n === "kr" || n === "jp" || n === "sc" ? "eastAsia" : "hAnsi";
}
function gs(e) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Set();
	_s(e, (e) => {
		for (let r of e) {
			let e = r.codePointAt(0) ?? 0;
			if (e < 1424) continue;
			let i = ps(e, "sc");
			i !== void 0 && (i === "sc" ? n.add("han") : i === "symbols1" || i === "symbols2" ? (t.add("symbols1"), t.add("symbols2")) : t.add(i));
		}
	});
	let r = t.has("jp") ? "jp" : t.has("kr") ? "kr" : "sc";
	return n.has("han") && t.add(r), {
		scripts: t,
		hanFace: r
	};
}
function _s(e, t) {
	let n = (e) => {
		e.text && r(e.text.content);
		for (let t of e.children ?? []) n(t.shape);
	}, r = (e) => {
		for (let i of e) if (i.kind === "paragraph") for (let e of i.paragraph.runs) t(e.text);
		else if (i.kind === "table") {
			for (let e of i.table.rows) for (let t of e.cells) r(t.content);
			r(i.table.overlay?.drawings ?? []);
		} else i.kind === "shape" && n(i.shape);
	};
	r(e.body);
	for (let t of e.headersFooters?.values() ?? []) r(t);
	for (let t of e.footnotes?.values() ?? []) r(t);
	for (let t of e.endnotes?.values() ?? []) r(t);
	for (let t of e.comments?.values() ?? []) r(t.content);
}
function vs(e, t) {
	let n = [...t].flatMap((e) => {
		let t = qo(e);
		return t ? [t] : [];
	}), r = /* @__PURE__ */ new Set();
	return n.length === 0 || _s(e, (e) => {
		if (r.size !== n.length) for (let t of e) {
			let e = t.codePointAt(0) ?? 0;
			if (!(e < 880)) for (let t of n) t.ranges.some(([t, n]) => e >= t && e <= n) && r.add(t.family);
		}
	}), r;
}
// src/ream/core/fonts/families.ts
var ys = [
	"ascii",
	"hAnsi",
	"eastAsia",
	"cs"
];
function bs(e) {
	let t = /* @__PURE__ */ new Set(["arimo"]);
	for (let n of xs(e)) t.add(ss(n));
	return t;
}
function xs(e) {
	let t = {
		ascii: /* @__PURE__ */ new Set(),
		hAnsi: /* @__PURE__ */ new Set(),
		eastAsia: /* @__PURE__ */ new Set(),
		cs: /* @__PURE__ */ new Set()
	}, n = /* @__PURE__ */ new Set(["ascii"]), r = (e) => {
		for (let n of ys) {
			let r = e?.fontFamily?.[n];
			r !== void 0 && r.trim() !== "" && t[n].add(r.trim().toLowerCase());
		}
		e?.rtl === !0 && n.add("cs");
	}, i = (e) => {
		for (let t of e) {
			if (n.size === ys.length) return;
			let e = t.codePointAt(0) ?? 0;
			e > 127 && n.add(hs(e));
		}
	};
	r(e.styles.defaultRunProperties);
	for (let t of e.styles.styles.values()) {
		r(t.runProperties), r(t.paragraphProperties.runProperties), r(t.tableLayer?.runProperties);
		for (let e of t.tableConditions ?? []) r(e.layer.runProperties);
	}
	for (let t of e.numbering?.abstractNums.values() ?? []) for (let e of t.levels.values()) r(e.runProperties);
	let a = (e) => {
		e.text && o(e.text.content);
		for (let t of e.children ?? []) a(t.shape);
	}, o = (e) => {
		for (let t of e) if (t.kind === "paragraph") {
			r(t.paragraph.properties.runProperties);
			for (let e of t.paragraph.runs) r(e.properties), i(e.text);
		} else if (t.kind === "table") {
			for (let e of t.table.rows) for (let t of e.cells) o(t.content);
			o(t.table.overlay?.drawings ?? []);
		} else t.kind === "shape" && a(t.shape);
	};
	o(e.body);
	for (let t of e.headersFooters?.values() ?? []) o(t);
	for (let t of e.footnotes?.values() ?? []) o(t);
	for (let t of e.endnotes?.values() ?? []) o(t);
	for (let t of e.comments?.values() ?? []) o(t.content);
	let s = /* @__PURE__ */ new Set();
	for (let e of n) for (let n of t[e]) s.add(n);
	return s;
}
// src/ream/core/drawingml/sparkline-geometry.ts
var Ss = "376092", Cs = "D00000";
function ws(e, t, n, r, i) {
	if (n <= 0 || r <= 0 || t.every((e) => e === null)) return [];
	let a = i ?? Ss;
	switch (e) {
		case "line": return Ts(t, n, r, a);
		case "column": return Es(t, n, r, a);
		case "winLoss": return Ds(t, n, r, a);
	}
}
function Ts(e, t, n, r) {
	let i = e.length, a = Math.min(1, n * .12), { min: o, span: s } = Os(e), c = (e) => i === 1 ? t / 2 : e / (i - 1) * t, l = (e) => a + (e - o) / s * (n - 2 * a), u = new x(), d = !1;
	for (let t = 0; t < i; t++) {
		let n = e[t];
		n == null ? d = !1 : d ? u.lineTo(c(t), l(n)) : (u.moveTo(c(t), l(n)), d = !0);
	}
	return [{
		paths: [u.build()],
		stroke: {
			colorHex: r,
			widthPt: .75,
			join: "round"
		}
	}];
}
function Es(e, t, n, r) {
	let i = e.length, { min: a, span: o } = Os(e), s = t / i, c = s * .72, l = (s - c) / 2, u = [], d = (e) => (e - a) / o * n, f = Math.min(n, Math.max(0, d(0)));
	for (let t = 0; t < i; t++) {
		let n = e[t];
		if (n == null) continue;
		let r = d(n), i = Math.min(f, r), a = Math.max(.4, Math.abs(r - f));
		u.push(ks(t * s + l, i, c, a));
	}
	return u.length > 0 ? [{
		paths: u,
		fillColorHex: r
	}] : [];
}
function Ds(e, t, n, r) {
	let i = e.length, a = t / i, o = a * .72, s = (a - o) / 2, c = n / 2, l = n * .4, u = [], d = [];
	for (let t = 0; t < i; t++) {
		let n = e[t];
		if (n == null || n === 0) continue;
		let r = t * a + s;
		n > 0 ? u.push(ks(r, c, o, l)) : d.push(ks(r, c - l, o, l));
	}
	let f = [];
	return u.length > 0 && f.push({
		paths: u,
		fillColorHex: r
	}), d.length > 0 && f.push({
		paths: d,
		fillColorHex: Cs
	}), f;
}
function Os(e) {
	let t = Infinity, n = -Infinity;
	for (let r of e) r !== null && (r < t && (t = r), r > n && (n = r));
	return t === Infinity ? {
		min: 0,
		span: 1
	} : {
		min: t,
		span: n - t || 1
	};
}
function ks(e, t, n, r) {
	return new x().moveTo(e, t).lineTo(e + n, t).lineTo(e + n, t + r).lineTo(e, t + r).close().build();
}
var As = "595959", js = "D9D9D9", Ms = "595959", Ns = "404040";
function Ps(e, t) {
	let n = e.text?.[t], r = t === "title";
	return {
		sizePt: n?.sizePt ?? (r ? 13 : 9),
		colorHex: n?.colorHex ?? (r ? Ns : Ms),
		...n?.family ? { family: n.family } : {},
		...n?.bold ? { bold: !0 } : {},
		...n?.italic ? { italic: !0 } : {}
	};
}
var Fs = (e, t, n) => e(t, n.sizePt, n), Is = [
	"4472C4",
	"ED7D31",
	"A5A5A5",
	"FFC000",
	"5B9BD5",
	"70AD47"
], Ls = (e, t, n) => e.colorHex ?? (n && n.length > 0 ? n[t % n.length] : Is[t % Is.length]);
function Rs(e, t, n = 10) {
	let r = zs(e, t), i = Us(r.lo, r.hi, n);
	return {
		min: Vs(r.lo, i),
		max: Hs(r.hi, i),
		step: i
	};
}
function zs(e, t, n = .05) {
	let r = Math.min(e, t), i = Math.max(e, t);
	r === i && (i > 0 ? r = 0 : i = r < 0 ? 0 : 1);
	let a = i - r;
	if (r >= 0) {
		let e = a < i / 6 ? r - a / 2 : 0;
		return {
			lo: e,
			hi: Bs(i + (i - e) * n)
		};
	}
	if (i <= 0) {
		let e = a < -r / 6 ? i + a / 2 : 0;
		return {
			lo: Bs(r - (e - r) * n),
			hi: e
		};
	}
	return {
		lo: Bs(r - a * n),
		hi: Bs(i + a * n)
	};
}
var Bs = (e) => Math.min(Number.MAX_VALUE, Math.max(-Number.MAX_VALUE, e)), Vs = (e, t) => Bs(Math.floor(e / t + 1e-9) * t), Hs = (e, t) => Bs(Math.ceil(e / t - 1e-9) * t);
function Us(e, t, n) {
	let r = Math.max(1, n), i = t - e, a = Math.abs(Number.isFinite(i) ? i / r : t / r - e / r);
	if (!(a > 0 && a < Infinity)) return 1;
	let o = Math.max(Number.MIN_VALUE, 10 ** Math.floor(Math.log10(a)));
	for (;;) {
		for (let e of [
			1,
			2,
			5
		]) if (a <= e * o * (1 + 1e-9)) return Math.min(e * o, Number.MAX_VALUE);
		o *= 10;
	}
}
function Ws(e) {
	let t = e.max - e.min;
	return Number.isFinite(t) ? t / e.step : (e.max / 2 - e.min / 2) / (e.step / 2);
}
function Gs(e, t) {
	let n = t.max - t.min, r = e - t.min;
	return Number.isFinite(n) && Number.isFinite(r) ? r / n : (e / 2 - t.min / 2) / (t.max / 2 - t.min / 2);
}
var Ks = 500, qs = 9;
function Js(e) {
	return me(e, qs, !0).next().value ?? String(e);
}
var Ys = (e) => {
	let t = Math.min(Math.floor(Ws(e) + 1e-9), 501), n = [];
	for (let r = 0; r <= t; r++) {
		let t = e.min + r * e.step, i = Number.isFinite(t) ? t : 2 * (e.min / 2 + r * (e.step / 2));
		n.push(Math.abs(i) < e.step * 1e-9 ? 0 : i);
	}
	return n;
};
function Xs(e, t, n, r, i = !1, a = .05) {
	let o = e.valAxisMin, s = e.valAxisMax, c = zs(o ?? t, s ?? n, a), l = o ?? c.lo, u = s ?? c.hi, d = (e) => ({
		min: o ?? Vs(l, e),
		max: s ?? Hs(u, e),
		step: e
	}), f = d(e.valAxisMajorUnit ?? Us(l, u, Pc(r, i)));
	if (Ws(f) <= Ks) return f;
	let p = u - l;
	return d(Number.isFinite(p) ? p / Ks : u / Ks - l / Ks);
}
function Zs(e, t, n) {
	let r = e.plotBox;
	if (r?.inner) return {
		x0: r.x * t,
		y0: n - (r.y + r.h) * n,
		plotW: Math.max(1, r.w * t),
		plotH: Math.max(1, r.h * n)
	};
}
function Qs(e, t, n, r) {
	if (r.min === void 0 && r.max === void 0 && r.unit === void 0) return Rs(e, t, n);
	let i = Rs(r.min ?? e, r.max ?? t, n), a = r.unit ?? (r.min !== void 0 && r.max !== void 0 ? Us(r.min, r.max, n) : i.step), o = {
		min: r.min ?? Vs(i.min, a),
		max: r.max ?? Hs(i.max, a),
		step: a
	};
	if (Ws(o) <= Ks) return o;
	let s = o.max - o.min;
	return {
		...o,
		step: Number.isFinite(s) ? s / Ks : o.max / Ks - o.min / Ks
	};
}
function $s(e, t, n) {
	if (!e.title) return [];
	let r = Ps(e, "title"), i = t * .8, a = [], o = "";
	for (let t of e.title.split(/\s+/).filter((e) => e.length > 0)) {
		let e = o ? `${o} ${t}` : t;
		o && Fs(n, e, r) > i ? (a.push(o), o = t) : o = e;
	}
	return o && a.push(o), a;
}
var ec = (e, t) => e.length === 0 ? 0 : Ps(t, "title").sizePt * (1.6 + 1.2 * (e.length - 1));
function tc(e, t, n, r, i) {
	let a = Ps(i, "title");
	t.forEach((t, i) => {
		e.push({
			text: t,
			x: n / 2,
			y: r - 4 - a.sizePt * (1 + 1.2 * i),
			...a,
			align: "center"
		});
	});
}
function nc(e, t, n, r) {
	let i = e.series.map((t, n) => ({
		name: Dc(t, n),
		colorHex: Ls(t, n, e.seriesColorCycle),
		...t.line?.none ? { marker: "box" } : Oc(t) ? { marker: "line" } : {}
	})), a = e.type === "line" || e.type === "scatter" ? "line" : "box";
	return Xc(i, e.hasLegend, e.legendPos ?? "b", t, n, r, Ps(e, "legend"), a);
}
function rc(e, t, n, r, i, a, o, s, c, l, u, d, f = !1, p = !0) {
	let m = u?.none ? void 0 : {
		strokeHex: u?.colorHex ?? js,
		widthPt: u?.widthPt ?? .75
	};
	for (let u of n) if (i === "x") {
		let n = a(u);
		m && e.push({
			points: [[n, s], [n, s + l]],
			...m
		}), p && t.push({
			text: r(u),
			x: n,
			y: f ? s + l + d.sizePt * .4 : s - d.sizePt,
			...d,
			align: "center"
		});
	} else {
		let n = a(u);
		m && e.push({
			points: [[o, n], [o + c, n]],
			...m
		}), p && t.push({
			text: r(u),
			x: f ? o + c + 3 : o - 3,
			y: n - d.sizePt / 3,
			...d,
			align: f ? "left" : "right"
		});
	}
}
function ic(e) {
	return e?.none ? null : {
		hex: e?.colorHex ?? As,
		widthPt: e?.widthPt ?? 1
	};
}
function ac(e, t, n, r, i, a, o = {}, s = {}) {
	let c = s.upright ?? {
		dx: 0,
		dy: 0
	}, l = ic(a.valAxisLine), u = t + (o.x ?? 0) + c.dx, d = n + (o.y ?? 0);
	l && e.push({
		points: [[u, n + c.dy], [u, n + i + c.dy]],
		strokeHex: l.hex,
		widthPt: l.widthPt
	});
	let f = ic(a.catAxisLine);
	f && e.push({
		points: [[t, d], [t + r, d]],
		strokeHex: f.hex,
		widthPt: f.widthPt
	});
}
function oc(e, t, n, r, i) {
	let a = e.perSlot / Math.max(1, r), o = i ? n / (1 + a * Math.abs(e.sinX)) : t / (1 + a * Math.abs(e.sinY)), s = Math.abs(i ? e.sinY : e.sinX), c = (i ? t : n) * .9, l = s > 0 ? Math.min(a * o, c / s) : a * o;
	return {
		dx: l * e.sinY,
		dy: l * e.sinX
	};
}
var sc = {
	colorHex: js,
	widthPt: .75
};
function cc(e, t, n, r, i) {
	let a = lc(n, r, "back"), o = r.dx >= 0, s = i ? lc(n, r, o ? "left" : "right") : r.dy >= 0 ? lc(n, r, "bottom") : void 0, c = i ? lc(n, r, "bottom") : lc(n, r, o ? "left" : "right"), l = (t, n, r) => {
		let i = r && !r.none && r.colorHex ? r : void 0;
		t && (n || i) && e.push({
			points: t,
			...n ? { fillHex: n } : {},
			...i ? {
				strokeHex: i.colorHex,
				widthPt: i.widthPt ?? .75
			} : {}
		});
	};
	l(a, t.backWall?.fillHex, t.backWall?.line), l(c, t.sideWall?.fillHex, t.sideWall?.line), l(s, t.floor?.fillHex, t.floor ? t.floor.line : sc);
}
function lc(e, t, n) {
	let { x0: r, y0: i, plotW: a, plotH: o } = e;
	if (n === "back") return [
		[r + t.dx, i + t.dy],
		[r + a + t.dx, i + t.dy],
		[r + a + t.dx, i + o + t.dy],
		[r + t.dx, i + o + t.dy]
	];
	if (n === "bottom") return [
		[r, i],
		[r + a, i],
		[r + a + t.dx, i + t.dy],
		[r + t.dx, i + t.dy]
	];
	let s = n === "left" ? r : r + a;
	return [
		[s, i],
		[s + t.dx, i + t.dy],
		[s + t.dx, i + o + t.dy],
		[s, i + o]
	];
}
function uc(e, t, n, r, i, a) {
	if (t?.none) return;
	let o = {
		strokeHex: t?.colorHex ?? js,
		widthPt: t?.widthPt ?? .75
	}, { x0: s, y0: c, plotW: l, plotH: u } = r;
	for (let t of n) if (a) {
		let n = s + t;
		e.push({
			points: [
				[n, c],
				[n + i.dx, c + i.dy],
				[n + i.dx, c + u + i.dy]
			],
			...o
		});
	} else {
		let n = c + t;
		e.push({
			points: i.dx >= 0 ? [
				[s, n],
				[s + i.dx, n + i.dy],
				[s + l + i.dx, n + i.dy]
			] : [
				[s + i.dx, n + i.dy],
				[s + l + i.dx, n + i.dy],
				[s + l, n]
			],
			...o
		});
	}
}
function dc(e, t, n, r, i, a = {}) {
	let o = [], s = [], c = [], l = [], u = mc(e), d = e.series.filter((e) => e.secondaryAxis), f = (d.length > 0 ? e.series.filter((e) => !e.secondaryAxis) : e.series).flatMap((e) => e.values.slice(0, u)), [p, m] = a.dataRange ?? hc(f) ?? [0, 1], h = a.exactRange ? {
		min: p,
		max: m,
		step: Rs(p, m, Pc(i ? t : n, i)).step
	} : Xs(e, p, m, i ? t : n, i, a.unpadded ? 0 : .05), g = a.formatValue ?? Js, _ = Ys(h), v = hc(d.flatMap((e) => e.values.slice(0, u))), y = v ? Rs(v[0], v[1], Pc(n, !1)) : void 0, b = y ? Ys(y) : [], x = e.catAxisCrosses, S = Math.min(Math.max(x === "min" ? h.min : x === "max" ? h.max : x ?? 0, h.min), h.max), C = (a.depth?.sinX ?? 0) < 0, w = e.catAxisDeleted === !0 || e.catTickLabelPos === "none" || C && !i ? "none" : e.catTickLabelPos === "low" ? "start" : e.catTickLabelPos === "high" ? "end" : S <= h.min ? "start" : S >= h.max ? "end" : "cross", T = (t) => e.categories[t] ?? String(t + 1), E = Ps(e, "catAxis"), D = Ps(e, "valAxis"), ee = Ps(e, "secondaryValAxis"), O = 0;
	for (let e = 0; e < u; e++) O = Math.max(O, Fs(r, T(e), E));
	let k = E.sizePt * 1.6, A = i ? [] : e.categoryGroups ?? [], j = e.catAxisReversed === !0 ? e.valAxisCrosses !== "max" : e.valAxisCrosses === "max", te = e.valAxisDeleted !== !0 && !(C && i), M = $s(e, t, r), N = 4 + ec(M, e) + (!i && w === "end" ? k : 0) + (i && j && te ? k : 0), P = nc(e, t, n, r), ne = y && !i ? Math.max(0, ...b.map((e) => Fs(r, Js(e), ee))) + 4 + (e.secondaryValAxisTitle ? Ps(e, "secondaryValAxisTitle").sizePt * 1.5 : 0) : 0, re = (e) => i && te && e !== void 0 ? Fs(r, g(e), D) / 2 : 0, ie = re(_[_.length - 1]), ae = Math.min(t * .4, O + 6), oe = te ? Math.max(0, ..._.map((e) => Fs(r, g(e), D))) + 4 : 0, se = t - 4 - P.rightWidth - ne - (i && w === "end" ? ae : ie) - (!i && j ? oe : 0), ce = i ? e.catAxisTitle : e.valAxisTitle, le = i ? e.valAxisTitle : e.catAxisTitle, ue = Ps(e, i ? "catAxisTitle" : "valAxisTitle"), de = Ps(e, i ? "valAxisTitle" : "catAxisTitle"), fe = Zs(e, t, n), F = fe?.x0 ?? 4 + (ce ? ue.sizePt * 1.5 : 0) + (i ? w === "start" ? ae : re(_[0]) : j ? 0 : oe), pe = fe?.y0 ?? 4 + P.bottomHeight + (le ? de.sizePt * 1.5 : 0) + ((i ? !j && te : w === "start") ? k : 0) + (!i && w === "start" ? A.length * k : 0), me = fe?.plotW ?? Math.max(1, se - F), he = fe?.plotH ?? Math.max(1, n - N - pe), ge = a.depth ? oc(a.depth, me, he, u, i) : void 0, I = F + Math.max(0, -(ge?.dx ?? 0)), _e = pe + Math.max(0, -(ge?.dy ?? 0)), ve = Math.max(1, me - Math.abs(ge?.dx ?? 0)), ye = Math.max(1, he - Math.abs(ge?.dy ?? 0)), be = ge && ge.dx < 0 ? ge : {
		dx: 0,
		dy: 0
	}, L = i ? {
		dx: 0,
		dy: 0
	} : be, xe = (e) => Gs(e, h) * (i ? ve : ye), Se = xe(S), Ce = e.plotFillHex ?? e.plotLine?.colorHex ? {
		x: F,
		y: pe,
		w: me,
		h: he,
		...e.plotFillHex ? { fillHex: e.plotFillHex } : {},
		...e.plotLine?.colorHex ? {
			strokeHex: e.plotLine.colorHex,
			strokeWidthPt: e.plotLine.widthPt ?? .75,
			...e.plotLine.dash ? { strokeDash: e.plotLine.dash } : {}
		} : {}
	} : void 0;
	tc(l, M, t, n, e), ce && l.push({
		text: ce,
		x: 4 + ue.sizePt * .9,
		y: _e + ye / 2,
		...ue,
		align: "center",
		rotationDeg: 90
	}), le && l.push({
		text: le,
		x: I + ve / 2,
		y: P.bottomHeight + 2,
		...de,
		align: "center"
	});
	let we = ge ? { none: !0 } : e.gridLine;
	i ? rc(c, l, _, g, "x", (e) => I + L.dx + xe(e), I + L.dx, _e + L.dy, ve, ye, we, D, j, te) : rc(c, l, _, g, "y", (e) => _e + L.dy + xe(e), I + L.dx, _e + L.dy, ve, ye, we, D, j, te);
	let Te = [];
	if (ge) {
		let t = {
			x0: I,
			y0: _e,
			plotW: ve,
			plotH: ye
		};
		cc(Te, e, t, ge, i), uc(c, e.gridLine, _.map((e) => xe(e)), t, ge, i);
	}
	let Ee = y && !i ? (e) => Gs(e, y) * ye : void 0;
	if (y && Ee) {
		for (let e of b) l.push({
			text: Js(e),
			x: I + ve + 3,
			y: _e + Ee(e) - ee.sizePt / 3,
			...ee,
			align: "left"
		});
		let n = ic(e.secondaryValAxisLine);
		n && s.push({
			points: [[I + ve, _e], [I + ve, _e + ye]],
			strokeHex: n.hex,
			widthPt: n.widthPt
		}), e.secondaryValAxisTitle && l.push({
			text: e.secondaryValAxisTitle,
			x: t - 4,
			y: _e + ye / 2,
			...Ps(e, "secondaryValAxisTitle"),
			align: "center",
			rotationDeg: 90
		});
	}
	let R = (i ? ye : ve) / u, De = i ? E.sizePt * 1.4 : O + 4, Oe = Math.max(1, Math.ceil(De / Math.max(R, .01))), ke = w === "start" ? 0 : w === "end" ? i ? ve : ye : Se, Ae = [];
	if (w !== "none") {
		if (e.catAxisReversed === !0) for (let e = u - 1; e >= 0; e -= Oe) Ae.push(e);
		else for (let e = 0; e < u; e += Oe) Ae.push(e);
	}
	for (let e of Ae) {
		let t = T(e);
		if (!t) continue;
		let n = (i ? _e : I) + e * R + R / 2;
		i ? l.push({
			text: t,
			x: (w === "end" ? I + ke + 3 : I + ke - 3) + be.dx,
			y: n - E.sizePt / 3 + be.dy,
			...E,
			align: w === "end" ? "left" : "right"
		}) : l.push({
			text: t,
			x: n,
			y: w === "end" ? _e + ke + E.sizePt * .4 : _e + ke - E.sizePt,
			...E,
			align: "center"
		});
	}
	return w !== "none" && w !== "end" && A.forEach((e, t) => {
		let n = _e + ke - E.sizePt - (t + 1) * k;
		e.forEach((t, r) => {
			let i = Math.min(u, e[r + 1]?.start ?? u);
			i <= t.start || (l.push({
				text: t.label,
				x: I + (t.start + i) / 2 * R,
				y: n,
				...E,
				align: "center"
			}), r > 0 && s.push({
				points: [[I + t.start * R, _e + ke], [I + t.start * R, n - E.sizePt * .4]],
				strokeHex: js,
				widthPt: .75
			}));
		});
	}), ac(s, I, _e, ve, ye, C ? {
		...e,
		catAxisLine: { none: !0 }
	} : e, i ? {
		x: Se,
		...j ? { y: ye } : {}
	} : {
		y: Se,
		...j ? { x: ve } : {}
	}, { upright: be }), P.emit(o, l), {
		x0: I,
		y0: _e,
		plotW: ve,
		plotH: ye,
		nCats: u,
		slot: R,
		horizontal: i,
		zeroOffset: Se,
		valueOffset: xe,
		...Ee ? { valueOffset2: Ee } : {},
		rects: o,
		polylines: s,
		gridlines: c,
		...Ce ? { plotBackground: Ce } : {},
		labels: l,
		...ge ? {
			depth: ge,
			walls: Te
		} : {}
	};
}
var fc = (e) => `${Math.round(e * 100)}%`, pc = (e, t) => xc(e)?.(t) ?? String(Number.isInteger(t) ? t : Math.round(t * 100) / 100);
function mc(e) {
	let t = Math.max(e.categories.length, 1);
	for (let n of e.series) t = Math.max(t, n.values.length);
	return t;
}
function hc(e) {
	let t = Infinity, n = -Infinity;
	for (let r of e) r < t && (t = r), r > n && (n = r);
	return t <= n ? [t, n] : void 0;
}
function gc(e, t) {
	let n = 0, r = 0;
	for (let i = 0; i < t; i++) {
		let t = 0, a = 0;
		for (let n of e.series) {
			let e = n.values[i] ?? 0;
			e >= 0 ? t += e : a += e;
		}
		n = Math.max(n, t), r = Math.min(r, a);
	}
	return {
		min: r,
		max: n
	};
}
function _c(e, t) {
	let n = e.grouping ?? "clustered";
	if (n === "percentStacked") return {
		dataRange: [0, 1],
		exactRange: !0,
		formatValue: fc
	};
	let r = xc(e);
	if (n === "stacked") {
		let n = gc(e, t);
		return {
			dataRange: [Math.min(0, n.min), Math.max(0, n.max)],
			...r ? { formatValue: r } : {}
		};
	}
	return r ? { formatValue: r } : {};
}
var vc = 1e6, yc = /* @__PURE__ */ new WeakMap();
function bc(e) {
	if (e === void 0) return;
	let t = /* @__PURE__ */ new Map([[vc, e]]);
	return (e) => ue(String(e), vc, t);
}
function xc(e) {
	let t = yc.get(e);
	if (t !== void 0) return t ?? void 0;
	let n = e.numberFormat, r = n === void 0 ? null : ((e) => (t) => ue(String(t), vc, e))(/* @__PURE__ */ new Map([[vc, n]]));
	return yc.set(e, r), r ?? void 0;
}
function Sc(e, t) {
	let n = e.map((e) => e > 0 && t > 0 ? e / t * 100 : 0), r = n.map((e) => Math.floor(e)), i = 100 - r.reduce((e, t) => e + t, 0), a = n.map((e, t) => ({
		i: t,
		rest: e - (r[t] ?? 0)
	})).filter(({ i: t }) => (e[t] ?? 0) > 0).sort((e, t) => t.rest - e.rest || e.i - t.i);
	for (let { i: e } of a) {
		if (i <= 0) break;
		r[e] = (r[e] ?? 0) + 1, i--;
	}
	return r;
}
function Cc(e, t, n, r, i, a) {
	let o = e.dataLabels;
	if (!o) return;
	let s = bc(o.numberFormat), c = [];
	return o.showSerName && c.push(t.name ?? Dc(t, 0)), o.showCatName && c.push(e.categories[n] ?? String(n + 1)), o.showVal && c.push(s ? s(r) : pc(e, r)), o.showPercent && c.push(s && !o.showVal ? s(r / i) : `${String(a)}%`), c.length > 0 ? c.join(o.separator ?? ", ") : void 0;
}
function wc(e) {
	let t = e.line;
	return !t || t.none === !0 || !t.colorHex ? {} : {
		strokeHex: t.colorHex,
		strokeWidthPt: t.widthPt ?? .75,
		...t.dash && t.dash !== "solid" ? { strokeDash: t.dash } : {}
	};
}
function Tc(e, t, n, r) {
	let i = e.grouping ?? "clustered", a = i === "stacked" || i === "percentStacked", o = i === "percentStacked", s = e.barDir === "bar", c = mc(e), l = [], u = [];
	e.series.forEach((e, t) => (Oc(e) ? u : l).push(t));
	let d = Math.max(1, l.length), f = (e.gapPercent ?? 150) / 100, p = (e.overlapPercent ?? 0) / 100, m = 1 / (a ? 1 + f : d - (d - 1) * p + f), h = e.bar3D, g = h ? Math.sin(h.rotX * Math.PI / 180) : 0, _ = h ? Math.sin(h.rotY * Math.PI / 180) : 0, v = h !== void 0 && (Math.abs(g) > 1e-9 || Math.abs(_) > 1e-9), y = dc(e, t, n, r, s, {
		..._c(e, c),
		...h ? { unpadded: !0 } : {},
		...h && v ? { depth: {
			perSlot: m * (h.depthPercent / 100) * (1 + h.gapDepth / 100),
			sinX: g,
			sinY: _
		} } : {}
	}), b = y.slot * m, x = [], S = (e, t = [0, 0]) => {
		y.depth ? x.push({
			rect: e,
			lift: t
		}) : y.rects.push(e);
	}, C = [];
	if (a) {
		let t = (y.slot - b) / 2;
		for (let n = 0; n < y.nCats; n++) {
			let r = (s ? y.y0 : y.x0) + n * y.slot + t, i = o && l.reduce((t, r) => t + Math.abs(e.series[r].values[n] ?? 0), 0) || 1, a = 0, c = 0;
			for (let t of l) {
				let o = e.series[t], l = (o.values[n] ?? 0) / i, u = l >= 0 ? a : c, d = u + l, f = y.valueOffset(u), p = y.valueOffset(d), m = Math.min(f, p), h = Math.abs(p - f), g = qc(o, n) ?? Ls(o, t, e.seriesColorCycle), _ = wc(o);
				if (S(s ? {
					x: y.x0 + m,
					y: r,
					w: h,
					h: b,
					fillHex: g,
					..._
				} : {
					x: r,
					y: y.y0 + m,
					w: b,
					h,
					fillHex: g,
					..._
				}), e.showValues && h > Ps(e, "dataLabels").sizePt) {
					let t = o.values[n] ?? 0, i = Ps(e, "dataLabels");
					C.push({
						label: s ? Ac(pc(e, t), y.x0 + m + h / 2, y.depth ? r + b / 2 - i.sizePt * .35 : r + b * .3, i) : Ac(pc(e, t), r + b / 2, y.y0 + m + h / 2 - 3, i),
						lift: [0, 0]
					});
				}
				l >= 0 ? a = d : c = d;
			}
		}
	} else {
		let t = b * (1 - p), n = (y.slot - b - (d - 1) * t) / 2;
		for (let r = 0; r < y.nCats; r++) {
			let i = (s ? y.y0 : y.x0) + r * y.slot + n;
			for (let n = 0; n < l.length; n++) {
				let a = l[n], o = e.series[a], c = y.valueOffset(o.values[r] ?? 0) - y.zeroOffset, u = qc(o, r) ?? Ls(o, a, e.seriesColorCycle), d = i + n * t, f = wc(o);
				if (S(s ? {
					x: y.x0 + y.zeroOffset + Math.min(0, c),
					y: d,
					w: Math.abs(c),
					h: b,
					fillHex: u,
					...f
				} : {
					x: d,
					y: y.y0 + y.zeroOffset + Math.min(0, c),
					w: b,
					h: Math.abs(c),
					fillHex: u,
					...f
				}), e.showValues) {
					let t = pc(e, o.values[r] ?? 0), n = Ps(e, "dataLabels");
					if (s) {
						let e = y.x0 + y.zeroOffset + c;
						C.push({
							label: {
								text: t,
								x: e + (c >= 0 ? 3 : -3),
								y: y.depth ? d + b / 2 - n.sizePt * .35 : d + b * .25,
								...n,
								align: c >= 0 ? "left" : "right"
							},
							lift: [c >= 0 ? .5 : 0, 0]
						});
					} else {
						let e = y.y0 + y.zeroOffset + c, r = y.depth ? e - n.sizePt * .35 : e + 2;
						C.push({
							label: Ac(t, d + b * .45, c >= 0 ? r : e - n.sizePt, n),
							lift: [0, +(c >= 0)]
						});
					}
				}
			}
		}
	}
	let w = [], T = {
		dx: 0,
		dy: 0
	}, E = {
		dx: 0,
		dy: 0
	};
	if (y.depth && h) {
		let e = 1 / (1 + h.gapDepth / 100);
		E = {
			dx: y.depth.dx * e,
			dy: y.depth.dy * e
		};
		let t = h.gapDepth / 200;
		T = {
			dx: E.dx * t,
			dy: E.dy * t
		};
		let n = (e) => s ? e.y + e.h / 2 : e.x + e.w / 2, r = (e) => s ? e.x + e.w / 2 : e.y + e.h / 2, i = Math.sign(s ? g : _) || 1, a = Math.sign(s ? _ : g) || 1;
		x.sort((e, t) => i * (n(e.rect) - n(t.rect)) || a * (r(e.rect) - r(t.rect)));
		for (let { rect: e } of x) {
			let t = {
				...e,
				x: e.x + T.dx,
				y: e.y + T.dy
			};
			Ec(w, t, E), y.rects.push(t);
		}
	}
	for (let { label: e, lift: t } of C) y.labels.push(y.depth ? {
		...e,
		x: e.x + T.dx + t[0] * E.dx,
		y: e.y + T.dy + t[1] * E.dy
	} : e);
	return kc(e, y, u), {
		rects: y.rects,
		polylines: y.polylines,
		gridlines: y.gridlines,
		...y.plotBackground ? { plotBackground: y.plotBackground } : {},
		...y.walls && y.walls.length > 0 ? { walls: y.walls } : {},
		...w.length > 0 ? { polygons: w } : {},
		wedges: [],
		labels: y.labels
	};
}
function Ec(e, t, n) {
	let r = t.fillHex ?? "000000", i = t.strokeHex ? {
		strokeHex: t.strokeHex,
		widthPt: t.strokeWidthPt ?? .75
	} : {}, { x: a, y: o, w: s, h: c } = t;
	if (n.dy !== 0) {
		let t = n.dy > 0 ? o + c : o;
		e.push({
			points: [
				[a, t],
				[a + s, t],
				[a + s + n.dx, t + n.dy],
				[a + n.dx, t + n.dy]
			],
			fillHex: Hc(r, n.dy > 0 ? .76 : .4),
			...i
		});
	}
	if (n.dx !== 0) {
		let t = n.dx > 0 ? a + s : a;
		e.push({
			points: [
				[t, o],
				[t + n.dx, o + n.dy],
				[t + n.dx, o + c + n.dy],
				[t, o + c]
			],
			fillHex: Hc(r, n.dx > 0 ? .635 : .4),
			...i
		});
	}
}
function Dc(e, t) {
	return e.name && e.name.length > 0 ? e.name : `Series${t + 1}`;
}
function Oc(e) {
	return e.type === "line" || e.type === "scatter";
}
function kc(e, t, n) {
	for (let r of n) {
		let n = e.series[r], i = Ls(n, r, e.seriesColorCycle), a = (n.secondaryAxis ? t.valueOffset2 : void 0) ?? t.valueOffset, o = [];
		for (let e = 0; e < t.nCats; e++) o.push([t.x0 + e * t.slot + t.slot / 2, t.y0 + a(n.values[e] ?? 0)]);
		if (o.length >= 2) t.polylines.push({
			points: o,
			strokeHex: i,
			widthPt: 1.5
		});
		else if (o.length === 1) {
			let [e, n] = o[0];
			t.rects.push({
				x: e - 1.5,
				y: n - 1.5,
				w: 3,
				h: 3,
				fillHex: i
			});
		}
	}
}
function Ac(e, t, n, r) {
	return {
		text: e,
		x: t,
		y: n,
		...r,
		align: "center"
	};
}
function jc(e, t, n, r, i) {
	let a = [];
	for (let t = 0; t < n.nCats; t++) a.push([r(t), n.y0 + n.valueOffset(e[t] ?? 0)]);
	for (let e = n.nCats - 1; e >= 0; e--) a.push([r(e), n.y0 + n.valueOffset(t[e] ?? 0)]);
	return {
		points: a,
		fillHex: i,
		strokeHex: i,
		widthPt: 1
	};
}
function Mc(e, t, n, r) {
	let i = e.grouping ?? "standard", a = i === "stacked" || i === "percentStacked", o = i === "percentStacked", s = mc(e), c = dc(e, t, n, r, !1, _c(e, s)), l = (e) => c.x0 + e * c.slot + c.slot / 2, u = [];
	if (a) {
		let t = Array(s).fill(0);
		for (let n = 0; n < e.series.length; n++) {
			let r = e.series[n], i = t.slice(), a = t.map((t, n) => {
				let i = o && e.series.reduce((e, t) => e + Math.abs(t.values[n] ?? 0), 0) || 1;
				return t + (r.values[n] ?? 0) / i;
			});
			u.push(jc(a, i, c, l, Ls(r, n, e.seriesColorCycle)));
			for (let e = 0; e < s; e++) t[e] = a[e];
		}
	} else {
		let t = Array(s).fill(0);
		for (let n = e.series.length - 1; n >= 0; n--) {
			let r = e.series[n], i = Array.from({ length: s }, (e, t) => r.values[t] ?? 0);
			u.push(jc(i, t, c, l, Ls(r, n, e.seriesColorCycle)));
		}
	}
	return {
		rects: c.rects,
		polylines: c.polylines,
		gridlines: c.gridlines,
		...c.plotBackground ? { plotBackground: c.plotBackground } : {},
		wedges: [],
		labels: c.labels,
		polygons: u
	};
}
function Nc(e, t, n, r) {
	let i = [], a = [], o = [], s = [], c = [], l = [];
	for (let t of e.series) for (let e = 0; e < t.values.length; e++) c.push(t.xValues?.[e] ?? e), l.push(t.values[e] ?? 0);
	if (c.length === 0) return {
		rects: i,
		polylines: a,
		gridlines: o,
		wedges: [],
		labels: s
	};
	let [u, d] = hc(c) ?? [0, 1], [f, p] = hc(l) ?? [0, 1], m = Qs(u, d, Pc(t, !0), {
		min: e.xAxisMin,
		max: e.xAxisMax,
		unit: e.xAxisMajorUnit
	}), h = Qs(f, p, Pc(n, !1), {
		min: e.valAxisMin,
		max: e.valAxisMax,
		unit: e.valAxisMajorUnit
	}), g = Ys(m), _ = Ys(h), v = bc(e.xNumberFormat) ?? Js, y = bc(e.numberFormat) ?? Js, b = $s(e, t, r), x = 4 + ec(b, e), S = nc(e, t, n, r), C = Ps(e, "catAxis"), w = Ps(e, "valAxis"), T = Ps(e, "valAxisTitle"), E = Ps(e, "catAxisTitle"), D = e.valAxisDeleted === !0 ? 0 : Math.max(0, ..._.map((e) => Fs(r, y(e), w))) + 4, ee = Zs(e, t, n), O = ee?.x0 ?? 4 + (e.valAxisTitle ? T.sizePt * 1.5 : 0) + D, k = ee?.y0 ?? 4 + S.bottomHeight + (e.catAxisTitle ? E.sizePt * 1.5 : 0) + (e.catAxisDeleted === !0 ? 0 : C.sizePt * 1.6), A = ee?.plotW ?? Math.max(1, t - 4 - S.rightWidth - O), j = ee?.plotH ?? Math.max(1, n - x - k), te = (e) => O + Gs(e, m) * A, M = (e) => k + Gs(e, h) * j;
	tc(s, b, t, n, e), e.valAxisTitle && s.push({
		text: e.valAxisTitle,
		x: 4 + T.sizePt * .9,
		y: k + j / 2,
		...T,
		align: "center",
		rotationDeg: 90
	}), e.catAxisTitle && s.push({
		text: e.catAxisTitle,
		x: O + A / 2,
		y: S.bottomHeight + 2,
		...E,
		align: "center"
	}), rc(o, s, _, y, "y", M, O, k, A, j, e.gridLine, w, !1, e.valAxisDeleted !== !0), rc(o, s, g, v, "x", te, O, k, A, j, e.xGridLine, C, !1, e.catAxisDeleted !== !0), ac(a, O, k, A, j, e);
	let N = e.scatterStyle ?? "marker", P = N === "line" || N === "lineMarker" || N.startsWith("smooth"), ne = N === "marker" || N === "lineMarker" || N === "smoothMarker", re = [];
	for (let t = 0; t < e.series.length; t++) {
		let n = e.series[t], r = Ls(n, t, e.seriesColorCycle), o = [];
		for (let e = 0; e < n.values.length; e++) {
			let t = te(n.xValues?.[e] ?? e), a = M(n.values[e] ?? 0);
			o.push([t, a]), ne && Ic(i, re, n.marker, t, a, r);
		}
		P && !n.line?.none && o.length >= 2 && a.push({
			points: o,
			strokeHex: r,
			widthPt: n.line?.widthPt ?? 1.5
		});
	}
	return S.emit(i, s), {
		rects: i,
		polylines: a,
		gridlines: o,
		wedges: re,
		labels: s
	};
}
var Pc = (e, t) => Math.min(10, Math.max(2, Math.floor(e * .75 / (9 * (t ? 3.5 : 1.4))))), Fc = 4;
function Ic(e, t, n, r, i, a) {
	if (n?.symbol === "none") return;
	let o = n?.sizePt ?? Fc;
	n?.symbol === "circle" || n?.symbol === "dot" ? t.push({
		cx: r,
		cy: i,
		r: o / 2,
		startRad: 0,
		sweepRad: -2 * Math.PI,
		fillHex: a
	}) : e.push({
		x: r - o / 2,
		y: i - o / 2,
		w: o,
		h: o,
		fillHex: a
	});
}
function Lc(e, t, n, r) {
	let i = hc(e.series.flatMap((e) => e.values)) ?? [0, 1], a = xc(e), o = dc(e, t, n, r, !1, {
		dataRange: i,
		...a ? { formatValue: a } : {}
	}), s = [];
	for (let t = 0; t < e.series.length; t++) {
		let n = e.series[t], r = Ls(n, t, e.seriesColorCycle), i = [];
		for (let t = 0; t < o.nCats; t++) {
			let a = o.x0 + t * o.slot + o.slot / 2, c = o.y0 + o.valueOffset(n.values[t] ?? 0);
			i.push([a, c]), e.lineMarkers && Ic(o.rects, s, n.marker, a, c, r), e.showValues && o.labels.push(Ac(pc(e, n.values[t] ?? 0), a, c + 3, Ps(e, "dataLabels")));
		}
		if (i.length >= 2) o.polylines.push({
			points: i,
			strokeHex: r,
			widthPt: 1.5
		});
		else if (i.length === 1) {
			let [e, t] = i[0];
			o.rects.push({
				x: e - 1.5,
				y: t - 1.5,
				w: 3,
				h: 3,
				fillHex: r
			});
		}
	}
	return {
		rects: o.rects,
		polylines: o.polylines,
		gridlines: o.gridlines,
		...o.plotBackground ? { plotBackground: o.plotBackground } : {},
		wedges: s,
		labels: o.labels
	};
}
var Rc = (e, t, n) => {
	let r = n && n.length > 0 ? n : Is;
	return qc(e, t) ?? r[t % r.length];
};
function zc(e, t, n, r) {
	let i = [], a = [], o = [], s = e.series[0], c = s ? s.values.map((e) => Math.max(0, e)) : [], l = c.reduce((e, t) => e + t, 0);
	if (!s || l <= 0) return {
		rects: i,
		polylines: [],
		wedges: a,
		labels: o
	};
	let u = $s(e, t, r), d = 4 + ec(u, e), f = Xc(c.map((t, n) => ({
		name: e.categories[n] ?? String(n + 1),
		colorHex: Rc(s, n, e.seriesColorCycle)
	})), e.hasLegend, e.legendPos ?? "r", t, n, r, Ps(e, "legend")), p = e.plotBox, m = p ? p.w * t : Math.max(1, t - 8 - f.rightWidth), h = p ? p.h * n : Math.max(1, n - d - 4 - f.bottomHeight), g = p ? (p.x + p.w / 2) * t : 4 + m / 2, _ = p ? n - (p.y + p.h / 2) * n : 4 + f.bottomHeight + h / 2, v = e.pie3D, y = v ? Math.min(90, Math.max(0, v.rotX)) * Math.PI / 180 : Math.PI / 2, b = Math.max(Math.sin(y), .02), x = v ? .25 * Math.cos(y) ** 2 : 0, S = (e) => (Yc(s.pointExplosions, e)?.percent ?? s.explosion ?? 0) / 100, C = 0;
	for (let e = 0; e < c.length; e++) (c[e] ?? 0) > 0 && (C = Math.max(C, S(e)));
	let w = Math.max(1, Math.min(m / 2 / (1 + C), h / (2 * b * (1 + C) + x)) * (p ? 1 : .95)), T = (v ? v.rotY : e.firstSliceAngle ?? 0) * Math.PI / 180, E = c.map((e) => e > 0 ? -(e / l) * 2 * Math.PI : 0), D = [], ee = Math.PI / 2 - T;
	for (let e of E) D.push(ee), ee += e;
	let O = (e) => (D[e] ?? 0) + (E[e] ?? 0) / 2, k = Gc(e, s, c, l, E, D, w, t, r), A = w;
	for (let e of p ? [] : k) {
		if (e.where !== "out" || e.placement) continue;
		let t = Math.abs(Math.cos(e.mid)), n = Math.abs(Math.sin(e.mid)) * b;
		t > .05 && (A = Math.min(A, (m / 2 - Uc - e.width) / t)), n > .05 && (A = Math.min(A, (h / 2 - Uc - e.height) / n));
	}
	let j = (e) => {
		let t = x * e, n = _ + t / 2, r = (t) => {
			let r = S(t) * e, i = O(t);
			return [g + Math.cos(i) * r, n + Math.sin(i) * r * b];
		};
		return {
			thickness: t,
			cyTop: n,
			centre: r,
			point: (e, t, n) => {
				let [i, a] = r(e);
				return [i + Math.cos(t) * n, a + Math.sin(t) * n * b];
			}
		};
	}, te = (r, i) => {
		let a = r.placement ? w : i, o = j(a), s = r.index, c = Math.cos(r.mid), l = Math.sin(r.mid), u, d;
		if (r.where === "out") {
			let [e, t] = o.point(s, r.mid, a + Uc / Math.max(b, .2)), n = l < 0 ? t - o.thickness : t;
			u = e + (c >= 0 ? r.width / 2 : -r.width / 2), d = n + l * r.height / 2;
		} else {
			let t = e.doughnut ? (a * .5 + a) / 2 : a * (r.where === "ctr" ? .5 : r.where === "end" ? .75 : .6);
			[u, d] = o.point(s, r.mid, t);
		}
		let f = r.placement;
		return f?.edge ? (f.x !== void 0 && (u = f.x * t + r.width / 2), f.y !== void 0 && (d = n - f.y * n - r.height / 2)) : f && (u += (f.x ?? 0) * t, d -= (f.y ?? 0) * n), {
			bx: Math.min(Math.max(u, r.width / 2 + 2), t - r.width / 2 - 2),
			by: Math.min(Math.max(d, r.height / 2 + 2), n - r.height / 2 - 2)
		};
	}, M = (e, t, n) => Math.hypot(e - g, (t - n) / b), N = Math.max(w * .4, A);
	for (let e of p ? [] : k) {
		if (e.where !== "out" || !e.placement) continue;
		let { bx: t, by: n } = te(e, N), r = j(w).cyTop;
		if (M(t, n, r) < w * .9) continue;
		let i = Math.min(Math.max(g, t - e.width / 2), t + e.width / 2), a = Math.min(Math.max(r, n - e.height / 2), n + e.height / 2);
		N = Math.max(w * .4, Math.min(N, M(i, a, r) - Uc / 2));
	}
	let P = j(N), ne = e.doughnut ? N * .5 : 0, re = [];
	if (v) {
		let t = [];
		for (let n = 0; n < c.length; n++) {
			if ((c[n] ?? 0) <= 0) continue;
			let r = Hc(Rc(s, n, e.seriesColorCycle), .7), i = D[n], a = i + E[n];
			for (let [e, o] of Bc(a, i)) {
				let i = Vc(e, o, (e) => P.point(n, e, N)), a = i.map(([e, t]) => [e, t - P.thickness]).reverse();
				t.push({
					points: [...i, ...a],
					fillHex: r,
					strokeHex: r,
					widthPt: .5,
					depth: Math.min(...i.map(([, e]) => e))
				});
			}
			if (S(n) > 0) {
				let [e, o] = P.centre(n);
				for (let s of [i, a]) {
					let [i, a] = P.point(n, s, N);
					t.push({
						points: [
							[e, o],
							[i, a],
							[i, a - P.thickness],
							[e, o - P.thickness]
						],
						fillHex: r,
						strokeHex: r,
						widthPt: .5,
						depth: Math.min(o, a)
					});
				}
			}
		}
		t.sort((e, t) => t.depth - e.depth);
		for (let { depth: e, ...n } of t) re.push(n);
		for (let t = 0; t < c.length; t++) {
			if ((c[t] ?? 0) <= 0) continue;
			let n = D[t];
			re.push({
				points: [P.centre(t), ...Vc(n, n + E[t], (e) => P.point(t, e, N))],
				fillHex: Rc(s, t, e.seriesColorCycle),
				strokeHex: "FFFFFF",
				widthPt: .75
			});
		}
	} else {
		for (let t = 0; t < c.length; t++) {
			if ((c[t] ?? 0) <= 0) continue;
			let [n, r] = P.centre(t);
			a.push({
				cx: n,
				cy: r,
				r: N,
				startRad: D[t],
				sweepRad: E[t],
				fillHex: Rc(s, t, e.seriesColorCycle),
				strokeHex: "FFFFFF"
			});
		}
		ne > 0 && a.push({
			cx: g,
			cy: _,
			r: ne,
			startRad: 0,
			sweepRad: -2 * Math.PI,
			fillHex: "FFFFFF"
		});
	}
	let ie = [], ae = Ps(e, "dataLabels"), oe = ae.sizePt * 1.2, se = k.map((e) => ({
		box: e,
		...te(e, N)
	})), ce = se.filter((e) => e.box.where === "out" || M(e.bx, e.by, P.cyTop) >= N).sort((e, t) => t.by - e.by), le = (e, t) => Math.abs(e.bx - t.bx) < (e.box.width + t.box.width) / 2 && Math.abs(e.by - t.by) < (e.box.height + t.box.height) / 2 + 2, ue = ce.filter((e) => e.box.placement), de = ce.filter((e) => !e.box.placement);
	if (ue.length + de.length <= Wc) {
		de.forEach((e, t) => {
			let n = (t) => le(t, e);
			for (let r = 0; r <= ue.length + t; r++) {
				let r = ue.find(n) ?? de.slice(0, t).find(n);
				if (!r) break;
				e.by = r.by - (r.box.height + e.box.height) / 2 - 2;
			}
		});
		let e = de.reduce((e, t) => e === void 0 || t.by < e.by ? t : e, void 0), t = e ? 2 - (e.by - e.box.height / 2) : 0;
		if (t > 0) for (let e of de) e.by += t;
	}
	for (let { box: t, bx: n, by: r } of se) {
		let i = t.placement;
		if ((t.where === "out" || i !== void 0) && M(n, r, P.cyTop) >= N && e.dataLabels?.showLeaderLines) {
			let [e, i] = P.point(t.index, t.mid, N), a = Math.min(Math.max(e, n - t.width / 2), n + t.width / 2), o = Math.min(Math.max(i, r - t.height / 2), r + t.height / 2);
			Math.hypot(a - e, o - i) > 3 && ie.push({
				points: [[e, i], [a, o]],
				strokeHex: Ms,
				widthPt: .75
			});
		}
		let a = t.where === "out" || i !== void 0 || t.custom || e.doughnut || e.text?.dataLabels?.colorHex ? ae.colorHex : "FFFFFF";
		t.lines.forEach((e, i) => {
			o.push({
				text: e,
				x: n,
				y: r - ae.sizePt / 3 + ((t.lines.length - 1) / 2 - i) * oe,
				...ae,
				colorHex: a,
				align: "center"
			});
		});
	}
	return tc(o, u, t, n, e), f.emit(i, o), {
		rects: i,
		polylines: ie,
		wedges: a,
		labels: o,
		...re.length > 0 ? { polygons: re } : {}
	};
}
function Bc(e, t) {
	let n = [], r = 2 * Math.PI, i = Math.floor((e - Math.PI) / r) - 1, a = Math.ceil((t - Math.PI) / r) + 1;
	for (let o = i; o <= a; o++) {
		let i = Math.max(e, Math.PI + o * r), a = Math.min(t, r + o * r);
		a - i > 1e-6 && n.push([i, a]);
	}
	return n;
}
function Vc(e, t, n) {
	let r = Math.max(2, Math.ceil(Math.abs(t - e) / (Math.PI / 48))), i = [];
	for (let a = 0; a <= r; a++) i.push(n(e + (t - e) * a / r));
	return i;
}
function Hc(e, t) {
	let n = parseInt(e, 16), r = (e) => Math.max(0, Math.min(255, Math.round((n >> e & 255) * t))).toString(16).padStart(2, "0");
	return `${r(16)}${r(8)}${r(0)}`.toUpperCase();
}
var Uc = 6, Wc = 64;
function Gc(e, t, n, r, i, a, o, s, c) {
	let l = Ps(e, "dataLabels"), u = l.sizePt * 1.2, d = Sc(n, r), f = (e) => e.reduce((e, t) => Math.max(e, Fs(c, t, l)), 0), p = [];
	for (let m = 0; m < n.length; m++) {
		let h = n[m] ?? 0;
		if (h <= 0) continue;
		let g = Yc(t.pointLabels, m)?.text, _ = g ?? Cc(e, t, m, h, r, d[m] ?? 0);
		if (_ === void 0 || _.length === 0) continue;
		let v = Yc(t.pointLabelPlacements, m), y = v?.position ?? e.dataLabels?.position ?? "bestFit", b = Math.abs(i[m] ?? 0), x = (a[m] ?? 0) - b / 2, S = _.split("\n"), C = f(S), w = b >= Math.PI ? o * 1.6 : 2 * o * .6 * Math.sin(Math.min(b, Math.PI) / 2), T = C + 4 <= w && S.length * u <= o * .7, E = v !== void 0 && !v.edge && (v.x !== void 0 || v.y !== void 0);
		if (!T && y === "bestFit" && !E) {
			let e = S.flatMap((e) => Kc(e, Math.min(w * .9, s * .3), (e) => Fs(c, e, l))), t = f(e);
			t + 4 <= w && e.length * u <= o * .7 && (S = e, C = t, T = !0);
		}
		let D = e.doughnut ? "in" : y === "outEnd" || y === "bestFit" && !T ? "out" : y === "ctr" || y === "inBase" ? "ctr" : y === "inEnd" ? "end" : "in";
		if (D === "out") {
			let e = Math.max(40, s * .3);
			S = S.flatMap((t) => Kc(t, e, (e) => Fs(c, e, l))), C = f(S);
		}
		p.push({
			index: m,
			mid: x,
			lines: S,
			width: C,
			height: S.length * u,
			where: D,
			...v && (v.x !== void 0 || v.y !== void 0) ? { placement: {
				...v.x === void 0 ? {} : { x: v.x },
				...v.y === void 0 ? {} : { y: v.y },
				...v.edge ? { edge: !0 } : {}
			} } : {},
			custom: g !== void 0
		});
	}
	return p;
}
function Kc(e, t, n) {
	let r = e.split(" "), i = [], a = "";
	for (let e of r) {
		let r = a ? `${a} ${e}` : e;
		a && n(r) > t ? (i.push(a), a = e) : a = r;
	}
	return i.push(a), i;
}
function qc(e, t) {
	return Yc(e.pointColors, t)?.colorHex;
}
var Jc = /* @__PURE__ */ new WeakMap();
function Yc(e, t) {
	if (!e) return;
	let n = Jc.get(e);
	if (!n) {
		let t = /* @__PURE__ */ new Map();
		for (let n of e) t.has(n.idx) || t.set(n.idx, n);
		Jc.set(e, t), n = t;
	}
	return n.get(t);
}
function Xc(e, t, n, r, i, a, o, s = "box") {
	if (!t || e.length === 0) return {
		rightWidth: 0,
		bottomHeight: 0,
		emit: () => {}
	};
	let c = o.sizePt, l = c * 2.2, u = c * .55, d = (e, t, n) => (n.marker ?? s) === "line" ? {
		x: e,
		y: t + c / 2 - .75,
		w: l,
		h: 1.5,
		fillHex: n.colorHex
	} : {
		x: e,
		y: t + (c - u) / 2,
		w: l,
		h: u,
		fillHex: n.colorHex
	}, f = (e) => l + 3 + Fs(a, e.name, o) + 8;
	if (n === "r" || n === "l") {
		let t = e.reduce((e, t) => Math.max(e, f(t)), 0);
		return {
			rightWidth: n === "r" ? t : 0,
			bottomHeight: 0,
			emit: (a, s) => {
				let u = n === "r" ? r - t + 4 : 4, f = i / 2 + e.length * (c + 4) / 2 - c;
				for (let t of e) a.push(d(u, f, t)), s.push({
					text: t.name,
					x: u + l + 3,
					y: f + 1,
					...o,
					align: "left"
				}), f -= c + 4;
			}
		};
	}
	let p = e.reduce((e, t) => e + f(t), 0);
	return {
		rightWidth: 0,
		bottomHeight: c + 6,
		emit: (t, n) => {
			let i = (r - p) / 2 + 4;
			for (let r of e) t.push(d(i, 2, r)), n.push({
				text: r.name,
				x: i + l + 3,
				y: 3,
				...o,
				align: "left"
			}), i += f(r);
		}
	};
}
function Zc(e, t, n, r) {
	let i = $c(e.catAxisReversed ? Qc(e) : e, t, n, r);
	return i && el(i, e, t, n);
}
function Qc(e) {
	let t = mc(e), n = (e) => t - 1 - e;
	return {
		...e,
		categories: Array.from({ length: t }, (t, r) => e.categories.length > 0 ? e.categories[n(r)] ?? "" : String(n(r) + 1)),
		series: e.series.map((e) => ({
			...e,
			values: Array.from({ length: t }, (t, r) => e.values[n(r)] ?? 0),
			...e.pointColors ? { pointColors: e.pointColors.map((e) => ({
				...e,
				idx: n(e.idx)
			})) } : {},
			...e.pointLabels ? { pointLabels: e.pointLabels.map((e) => ({
				...e,
				idx: n(e.idx)
			})) } : {},
			...e.pointLabelPlacements ? { pointLabelPlacements: e.pointLabelPlacements.map((e) => ({
				...e,
				idx: n(e.idx)
			})) } : {}
		}))
	};
}
function $c(e, t, n, r) {
	return e.type === "bar" ? Tc(e, t, n, r) : e.type === "line" ? Lc(e, t, n, r) : e.type === "pie" ? zc(e, t, n, r) : e.type === "area" ? Mc(e, t, n, r) : e.type === "scatter" ? Nc(e, t, n, r) : null;
}
function el(e, t, n, r) {
	if (!t.frameFillHex && !t.frameLineHex) return e;
	let i = {
		x: 0,
		y: 0,
		w: n,
		h: r,
		...t.frameFillHex ? { fillHex: t.frameFillHex } : {},
		...t.frameLineHex ? {
			strokeHex: t.frameLineHex,
			strokeWidthPt: t.frameLineWidthPt ?? .75,
			...t.frameLineDash ? { strokeDash: t.frameLineDash } : {}
		} : {}
	};
	return {
		...e,
		background: i
	};
}
// src/ream/core/links.ts
var tl = /* @__PURE__ */ new Set([
	"http",
	"https",
	"mailto"
]);
function nl(e) {
	let t = e.trim(), n = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(t);
	if (n) return tl.has(n[1].toLowerCase()) ? t : void 0;
}
// src/ream/core/outline.ts
var rl = 6;
function il(e) {
	let t = e.outlineLevel;
	return t !== void 0 && t >= 0 && t <= 8 ? Math.min(t + 1, rl) : al(e.styleId);
}
function al(e) {
	if (e === void 0) return;
	let t = /^Heading\s*([1-9])$/i.exec(e);
	if (t) return Math.min(Number(t[1]), rl);
	if (/^(Title|Subtitle)$/i.test(e)) return 1;
}
// src/ream/html/html-writer.ts
function ol(e) {
	let t = [], n = [], r = fl(e), i = {
		resources: e.resources,
		losses: t,
		notes: r,
		referencedAnchors: dl(e.body),
		...e.charts ? { charts: e.charts } : {}
	}, a = e.language ?? "en-US", o = e.info?.title ?? "Document";
	n.push("<!DOCTYPE html>"), n.push(`<html lang="${au(a)}">`), n.push("<head>"), n.push("<meta charset=\"utf-8\"/>"), n.push("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"/>"), n.push(`<title>${iu(o)}</title>`), n.push(`<style>${cl}</style>`), n.push("</head>"), n.push("<body>");
	let s = e.sections.some((e) => e.sheet !== void 0);
	if (n.push(s ? "<article>" : `<article style="max-width: ${q(ru(e))}pt">`), e.headersFooters && e.headersFooters.size > 0 && t.push({
		severity: "dropped",
		feature: L.headersFooters,
		detail: "headers/footers have no fixed pages to band onto in flowed HTML"
	}), s) ll(n, e, i);
	else for (let t of e.body) hl(n, t, i);
	return pl(n, e.footnotes, i.notes.footnotes, "fn", i), pl(n, e.endnotes, i.notes.endnotes, "en", i), ml(n, e.comments, i.notes.comments, i), n.push("</article>"), n.push("</body>"), n.push("</html>"), {
		bytes: new TextEncoder().encode(n.join("\n")),
		losses: t
	};
}
var sl = {
	id: "html",
	consumes: "flow",
	supports: /* @__PURE__ */ new Set([
		L.text,
		L.tables,
		L.tablesNested,
		L.lists,
		L.images,
		L.hyperlinks,
		L.charts,
		L.shapes,
		L.rtl,
		L.trackedChanges
	]),
	write: (e) => ol(e)
}, cl = "body{margin:24pt;color:#000;background:#fff}article{margin:0 auto}p,h1,h2,h3,h4,h5,h6,figure{margin:0}table{border-collapse:collapse}td,th{vertical-align:top}th{text-align:inherit}.tab{display:inline-block;min-width:18pt}img{vertical-align:baseline}.sheet{margin:0 0 24pt}.sheet-name{font:600 11pt/1.4 sans-serif;margin:0 0 6pt;color:#333}.surface{position:relative}.drawing{z-index:1}.notes{margin-top:18pt;font-size:smaller}.notes hr{margin:0 0 6pt;border:none;border-top:0.75pt solid #000;width:144pt;margin-left:0}.comment-range{background:#fff3a3}.comment-replies{margin-left:18pt}.comments .resolved>.comment-meta::after{content:\" \\2713\";color:#3a7d3a}";
function ll(e, t, n) {
	let r = 0;
	for (let i of t.sections) {
		let a = t.body.slice(r, i.endIndex);
		if (r = i.endIndex, !i.sheet) {
			for (let t of a) hl(e, t, n);
			continue;
		}
		let o = i.sheet.name;
		e.push(`<section class="sheet" data-sheet="${au(o)}">`), e.push(`<h2 class="sheet-name">${iu(o)}</h2>`);
		let s = 0, c = 0;
		for (let e of a) {
			let t = ul(e);
			t && (s = Math.max(s, t.x + t.width), c = Math.max(c, t.y + t.height));
		}
		let l = s > 0 || c > 0 ? `min-width:${q(s)}pt;min-height:${q(c)}pt` : "";
		e.push(`<div class="surface"${l ? ` style="${l}"` : ""}>`);
		let u = {
			...n,
			surface: !0
		};
		for (let t of a) hl(e, t, u);
		e.push("</div>"), e.push("</section>");
	}
	for (let i of t.body.slice(r)) hl(e, i, n);
}
function ul(e) {
	if (e.kind === "paragraph" || e.kind === "table") return;
	let t = e.kind === "image" ? e.image : e.kind === "chart" ? e.chart : e.shape, n = t.float?.posH?.offsetPt, r = t.float?.posV?.offsetPt;
	if (n !== void 0 && r !== void 0) return {
		x: n,
		y: r,
		width: t.width,
		height: t.height
	};
}
function dl(e) {
	let t = /* @__PURE__ */ new Set(), n = (e) => {
		for (let i of e) if (i.kind === "paragraph") for (let e of i.paragraph.runs) e.anchor !== void 0 && t.add(e.anchor);
		else if (i.kind === "table") for (let e of i.table.rows) for (let t of e.cells) n(t.content);
		else i.kind === "shape" && r(i.shape);
	}, r = (e) => {
		e.text && n(e.text.content);
		for (let t of e.children ?? []) r(t.shape);
	};
	return n(e), t;
}
function fl(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = (e) => {
		for (let o of e) if (o.kind === "paragraph") for (let e of o.paragraph.runs) e.footnoteRef !== void 0 && !t.has(e.footnoteRef) && t.set(e.footnoteRef, t.size + 1), e.endnoteRef !== void 0 && !n.has(e.endnoteRef) && n.set(e.endnoteRef, n.size + 1), e.commentRef !== void 0 && !r.has(e.commentRef) && r.set(e.commentRef, r.size + 1);
		else if (o.kind === "table") for (let e of o.table.rows) for (let t of e.cells) i(t.content);
		else o.kind === "shape" && a(o.shape);
	}, a = (e) => {
		e.text && i(e.text.content);
		for (let t of e.children ?? []) a(t.shape);
	};
	return i(e.body), {
		footnotes: t,
		endnotes: n,
		comments: r
	};
}
function pl(e, t, n, r, i) {
	if (!t || n.size === 0) return;
	let a = [...n.entries()].sort((e, t) => e[1] - t[1]);
	e.push("<section class=\"notes\"><hr/><ol>");
	for (let [n, o] of a) {
		let a = t.get(n);
		if (e.push(`<li id="${r}-${o}">`), a) for (let t of a) hl(e, t, i);
		e.push(`<a href="#${r}ref-${o}">\u21a9</a></li>`);
	}
	e.push("</ol></section>");
}
function ml(e, t, n, r) {
	if (!t || n.size === 0) return;
	let i = [...n.entries()].sort((e, t) => e[1] - t[1]).map(([e]) => e), a = /* @__PURE__ */ new Map(), o = [];
	for (let e of i) {
		let r = t.get(e)?.parentId;
		if (r !== void 0 && r !== e && n.has(r)) {
			let t = a.get(r);
			t ? t.push(e) : a.set(r, [e]);
		} else o.push(e);
	}
	let s = /* @__PURE__ */ new Set(), c = (i) => {
		if (s.has(i)) return;
		s.add(i);
		let o = t.get(i), l = n.get(i);
		if (!o || l === void 0) return;
		e.push(`<li id="cm-${l}" class="${o.done ? "comment resolved" : "comment"}">`);
		let u = [[o.author === void 0 ? o.authorId : o.author + (o.authorId ? ` <${o.authorId}>` : ""), o.date].filter((e) => e !== void 0 && e.length > 0).join(", "), o.done ? "Resolved" : void 0].filter((e) => e).join(" — ");
		u && e.push(`<p class="comment-meta">${Rl(u)}</p>`);
		for (let t of o.content) hl(e, t, r);
		e.push(`<a href="#cmref-${l}">\u21a9</a>`);
		let d = a.get(i);
		if (d && d.length > 0) {
			e.push("<ol class=\"comment-replies\">");
			for (let e of d) c(e);
			e.push("</ol>");
		}
		e.push("</li>");
	};
	e.push("<section class=\"comments\"><hr/><h2>Comments</h2><ol>");
	for (let e of o) c(e);
	e.push("</ol></section>");
}
function hl(e, t, n) {
	let r = n.surface ? ul(t) : void 0;
	r ? (e.push(`<div class="drawing" style="position:absolute;left:${q(r.x)}pt;top:${q(r.y)}pt;width:${q(r.width)}pt;height:${q(r.height)}pt">`), hl(e, t, {
		...n,
		surface: !1
	}), e.push("</div>")) : t.kind === "paragraph" ? jl(e, t.paragraph, n) : t.kind === "table" ? zl(e, t.table, n) : t.kind === "image" ? eu(e, t.image, n) : t.kind === "chart" ? xl(e, t.chart, n) : kl(e, t.shape, n);
}
var gl = (e, t) => e.length * t * .55, _l = (e) => {
	let t = [], n = e.alignment === "center" || e.alignment === "right" ? e.alignment : void 0;
	return n && t.push(`text-align:${n}`), e.spacingBefore !== void 0 && e.spacingBefore > 0 && t.push(`margin-top:${q(e.spacingBefore)}pt`), e.spacingAfter !== void 0 && e.spacingAfter > 0 && t.push(`margin-bottom:${q(e.spacingAfter)}pt`), t.length > 0 ? ` style="${t.join(";")}"` : "";
}, vl = .5, yl = (e, t, n) => {
	let r = e < 2 * vl ? vl : 0, i = t < 2 * vl ? vl : 0, a = r > 0 || i > 0 ? `margin:${q(-i)}pt 0 0 ${q(-r)}pt;vertical-align:top` : "max-width:100%;height:auto";
	return `<svg viewBox="${q(-r)} ${q(-i)} ${q(e + 2 * r)} ${q(t + 2 * i)}" width="${q(e + 2 * r)}pt" height="${q(t + 2 * i)}pt" style="${a}" overflow="visible" xmlns="http://www.w3.org/2000/svg" role="img"${n ? ` aria-label="${au(n)}"` : ""}>`;
}, bl = (e) => {
	if (!e) return "";
	let t = ` stroke="#${e.colorHex}" stroke-width="${q(e.widthPt)}"`;
	return e.dash && e.dash.length > 0 && (t += ` stroke-dasharray="${e.dash.map(q).join(" ")}"`), e.cap && e.cap !== "butt" && (t += ` stroke-linecap="${e.cap}"`), e.join && (t += ` stroke-linejoin="${e.join}"`), t;
};
function xl(e, t, n) {
	let r = n.charts?.get(t.chartRelId), i = t.altText ?? r?.title, a = `<figure${_l(t.paragraphProperties)}>`;
	if (!r) {
		n.losses.push({
			severity: "dropped",
			feature: L.charts,
			detail: `chart part '${t.chartRelId}' not supplied`
		});
		return;
	}
	let o = t.width, s = t.height, c = Zc(r, o, s, gl);
	if (!c) {
		n.losses.push({
			severity: "degraded",
			feature: L.charts,
			detail: `unsupported chart type '${r.type}' — placeholder box`
		}), e.push(a + yl(o, s, i) + `<rect x="0.5" y="0.5" width="${q(o - 1)}" height="${q(s - 1)}" fill="none" stroke="#D9D9D9"/></svg></figure>`);
		return;
	}
	let l = [a, yl(o, s, i)];
	l.push(`<g transform="matrix(1 0 0 -1 0 ${q(s)})">`), c.background && l.push(Sl(c.background)), c.plotBackground && l.push(Sl(c.plotBackground));
	for (let e of c.walls ?? []) l.push(Tl(e));
	for (let e of c.gridlines ?? []) l.push(wl(e));
	for (let e of c.polygons ?? []) l.push(Tl(e));
	for (let e of c.rects) l.push(Sl(e));
	for (let e of c.polylines) l.push(wl(e));
	for (let e of c.wedges) l.push(El(e));
	l.push("</g>");
	let u = {
		left: "start",
		center: "middle",
		right: "end"
	};
	for (let e of c.labels) l.push(Dl(e, s, u[e.align]));
	l.push("</svg></figure>"), e.push(l.join(""));
}
function Sl(e) {
	let t = e.fillHex ? `#${e.fillHex}` : "none", n = e.strokeHex ? ` stroke="#${e.strokeHex}" stroke-width="${q(e.strokeWidthPt ?? 1)}"` : "";
	return `<rect x="${q(e.x)}" y="${q(e.y)}" width="${q(e.w)}" height="${q(e.h)}" fill="${t}"${n}/>`;
}
var Cl = (e) => e.map(([e, t]) => `${q(e)},${q(t)}`).join(" ");
function wl(e) {
	return `<polyline points="${Cl(e.points)}" fill="none" stroke="#${e.strokeHex}" stroke-width="${q(e.widthPt)}"/>`;
}
function Tl(e) {
	let t = e.strokeHex ? ` stroke="#${e.strokeHex}" stroke-width="${q(e.widthPt ?? 1)}"` : "", n = e.fillHex ? `#${e.fillHex}` : "none";
	return `<polygon points="${Cl(e.points)}" fill="${n}"${t}/>`;
}
function El(e) {
	let t = s(e.cx, e.cy, e.r, e.r, e.startRad), n = new x().moveTo(e.cx, e.cy).lineTo(t[0], t[1]).append(o(e.cx, e.cy, e.r, e.r, e.startRad, e.sweepRad)).close(), r = e.strokeHex ? ` stroke="#${e.strokeHex}" stroke-width="1"` : "";
	return `<path d="${l(n.build().segments, q)}" fill="#${e.fillHex}"${r}/>`;
}
function Dl(e, t, n) {
	let r = e.rotationDeg ? ` transform="rotate(${q(-e.rotationDeg)} ${q(e.x)} ${q(t - e.y)})"` : "", i = e.family ? au(Fl(e.family)) : "sans-serif", a = e.bold ? " font-weight=\"bold\"" : "", o = e.italic ? " font-style=\"italic\"" : "";
	return `<text x="${q(e.x)}" y="${q(t - e.y)}"${r} font-size="${q(e.sizePt)}" font-family="${i}"${a}${o} fill="#${e.colorHex}" text-anchor="${n}">${iu(e.text)}</text>`;
}
function Ol(e) {
	let t = parseInt(e, 16);
	return `${String(t >> 16 & 255)},${String(t >> 8 & 255)},${String(t & 255)}`;
}
function kl(e, t, n) {
	let r = t.children ?? [];
	r.length > 0 && t.fill.kind === "none" && t.line === void 0 && (t.text?.content.length ?? 0) === 0 || Al(e, t, n);
	for (let t of r) kl(e, t.shape, n);
}
function Al(e, t, n) {
	let r = t.width, i = t.height, a = Ue(t.geometry, r, i), o = t.fill.kind === "gradient" && t.fill.gradient ? O("grad0", t.fill.gradient) : void 0, s = o ? "url(#grad0)" : t.fill.kind === "solid" && t.fill.colorHex ? `#${t.fill.colorHex}` : "none", c = Ve(t.line), u = bl(c), d = t.transform, f = ` transform="matrix(${T(fe(0, 0, r, i, d?.rotation60k ?? 0, d?.flipH ?? !1, d?.flipV ?? !1), i).map(q).join(" ")})"`, p = [yl(r, i, t.altText)];
	o && p.push(`<defs>${o}</defs>`);
	let m = t.shadow;
	m && p.push(`<g filter="drop-shadow(${q(m.dxPt)}px ${q(m.dyPt)}px ${q(m.blurPt / 2)}px rgba(${Ol(m.colorHex)},${q(m.alpha)}))">`);
	for (let e of a) {
		let t = e.fillRule === "evenodd" ? " fill-rule=\"evenodd\"" : "";
		p.push(`<path d="${l(e.segments, q)}" fill="${s}"${t}${u}${f}/>`);
	}
	if (m && p.push("</g>"), c) for (let e of ze(a, t.line, c.widthPt)) p.push(`<path d="${l(e.segments, q)}" fill="#${c.colorHex}"${f}/>`);
	p.push("</svg>");
	let h = _l(t.paragraphProperties), g = t.text;
	if (!g || g.content.length === 0) {
		e.push(`<figure${h}>${p.join("")}</figure>`);
		return;
	}
	let _ = g.anchor === "ctr" ? "center" : g.anchor === "b" ? "flex-end" : "flex-start", v = g.insetLeft ?? 7.2, y = g.insetRight ?? 7.2, b = g.insetTop ?? 3.6, x = g.insetBottom ?? 3.6;
	e.push(`<figure${h}><div style="position:relative;width:${q(r)}pt;height:${q(i)}pt;max-width:100%"><div style="position:absolute;left:0;top:0">${p.join("")}</div><div style="position:absolute;left:${q(v)}pt;right:${q(y)}pt;top:${q(b)}pt;bottom:${q(x)}pt;display:flex;flex-direction:column;justify-content:${_};overflow:hidden">`);
	for (let t of g.content) hl(e, t, n);
	e.push("</div></div></figure>");
}
function jl(e, t, n) {
	let i = r(t.properties, m), a = il(i), o = a === void 0 ? "p" : `h${String(a)}`, s = Ml(i), c = i.bidi ? " dir=\"rtl\"" : "", l = (t.bookmarks ?? []).filter((e) => n.referencedAnchors.has(e)), u = l.length > 0 ? ` id="bm-${encodeURIComponent(l[0])}"` : "", d = l.slice(1).map((e) => `<span id="bm-${encodeURIComponent(e)}"></span>`).join(""), f = `<${o}${c}${u}${s ? ` style="${s}"` : ""}>${d}`, p = [];
	for (let e of t.runs) p.push(Nl(e, t, n));
	e.push(`${f}${p.join("") || "&nbsp;"}</${o}>`);
}
function Ml(e) {
	let t = [], n = e.bidi === !0, r = n && e.alignment === "left" ? "right" : n && e.alignment === "right" ? "left" : e.alignment;
	r === "center" || r === "right" || n && r === "left" ? t.push(`text-align:${r}`) : (r === "both" || r === "distribute") && t.push("text-align:justify"), e.spacingBefore > 0 && t.push(`margin-top:${q(e.spacingBefore)}pt`), e.spacingAfter > 0 && t.push(`margin-bottom:${q(e.spacingAfter)}pt`);
	let i = n ? e.indentRight : e.indentLeft, a = n ? e.indentLeft : e.indentRight;
	return i !== 0 && t.push(`margin-left:${q(i)}pt`), a !== 0 && t.push(`margin-right:${q(a)}pt`), e.indentFirstLine !== 0 && t.push(`text-indent:${q(e.indentFirstLine)}pt`), e.spacingLine > 0 && (e.spacingLineRule === "auto" ? t.push(`line-height:${q(e.spacingLine / 12)}`) : t.push(`line-height:${q(e.spacingLine)}pt`)), e.pageBreakBefore && t.push("break-before:page"), t.join(";");
}
function Nl(e, t, n) {
	if (e.footnoteRef !== void 0 || e.endnoteRef !== void 0) {
		let t = e.footnoteRef !== void 0, r = t ? n.notes.footnotes.get(e.footnoteRef) : n.notes.endnotes.get(e.endnoteRef);
		if (r === void 0) return "";
		let i = t ? "fn" : "en";
		return `<sup><a href="#${i}-${r}" id="${i}ref-${r}">${r}</a></sup>`;
	}
	if (e.commentRef !== void 0) {
		let t = n.notes.comments.get(e.commentRef);
		return t === void 0 ? "" : `<sup class="comment-ref"><a href="#cm-${t}" id="cmref-${t}">[${t}]</a></sup>`;
	}
	if (e.noteNumber) return "";
	if (e.math !== void 0) return n.losses.push({
		severity: "dropped",
		feature: L.math,
		detail: "inline math not rendered by the HTML writer (v0)"
	}), "";
	if (e.inlineImage) {
		let t = e.inlineImage, r = nu(t.resource, n.resources);
		return r ? `<img src="${r}" style="width:${q(t.width)}pt;height:${q(t.height)}pt" alt=""/>` : "";
	}
	if (e.text.length === 0) return "";
	let r = M(e.properties, t.properties, m), i = Pl(r), a = `<span${r.rtl ? " dir=\"rtl\"" : ""}${i ? ` style="${au(i)}"` : ""}>${Rl(e.text)}</span>`;
	if (r.verticalAlign === "superscript" ? a = `<sup>${a}</sup>` : r.verticalAlign === "subscript" && (a = `<sub>${a}</sub>`), e.commentRangeRefs && e.commentRangeRefs.length > 0 && (a = `<span class="comment-range">${a}</span>`), e.href === void 0 && e.anchor !== void 0) return `<a href="#bm-${encodeURIComponent(e.anchor)}">${a}</a>`;
	if (e.href !== void 0) {
		let t = nl(e.href);
		t === void 0 ? n.losses.push({
			severity: "degraded",
			feature: L.hyperlinks,
			detail: "hyperlink target with a disallowed scheme rendered as plain text"
		}) : a = `<a href="${au(t)}">${a}</a>`;
	}
	return a;
}
function Pl(e) {
	let t = [], n = e.fontFamily.ascii;
	n && t.push(`font-family:${Fl(n)}`), t.push(`font-size:${q(e.fontSizePt)}pt`), e.bold && t.push("font-weight:700"), e.italic && t.push("font-style:italic");
	let r = [], i = e.underline !== "none";
	if (i && r.push("underline"), e.strike && r.push("line-through"), r.length > 0) {
		t.push(`text-decoration-line:${r.join(" ")}`);
		let n = i ? Ll(e.underline) : void 0;
		n && t.push(`text-decoration-style:${n}`);
	}
	return e.colorHex !== "000000" && t.push(`color:#${e.colorHex}`), t.join(";");
}
function Fl(e) {
	return [`'${e.replace(/\s+/gu, " ").replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`, ...Il[rs(e).key]].join(",");
}
var Il = {
	carlito: ["Carlito", "sans-serif"],
	caladea: [
		"Caladea",
		"Noto Serif",
		"serif"
	],
	arimo: ["sans-serif"],
	tinos: ["serif"],
	cousine: ["monospace"],
	notoserif: ["Noto Serif", "serif"]
};
function Ll(e) {
	switch (e) {
		case "double": return "double";
		case "dotted":
		case "dottedHeavy": return "dotted";
		case "dash":
		case "dashHeavy": return "dashed";
		case "wave": return "wavy";
		default: return;
	}
}
function Rl(e) {
	return iu(e).replaceAll("	", "<span class=\"tab\"></span>").replaceAll("\n", "<br/>");
}
function zl(e, t, n) {
	let r = [], i = t.properties.layout === "fixed";
	if (t.properties.widthPt === void 0 ? t.properties.widthFraction === void 0 ? i && t.grid.length > 0 && r.push(`width:${q(t.grid.reduce((e, t) => e + t, 0))}pt`) : r.push(`width:${q(t.properties.widthFraction * 100)}%`) : r.push(`width:${q(t.properties.widthPt)}pt`), i && r.push("table-layout:fixed"), t.properties.alignment === "center" ? r.push("margin-left:auto;margin-right:auto") : t.properties.alignment === "right" && r.push("margin-left:auto"), e.push(`<table${r.length > 0 ? ` style="${r.join(";")}"` : ""}>`), t.grid.length > 0) {
		e.push("<colgroup>");
		for (let n of t.grid) e.push(`<col style="width:${q(n)}pt"/>`);
		e.push("</colgroup>");
	}
	let a = t.rows.map((e) => {
		let t = 0;
		return e.cells.map((e) => {
			let n = t;
			return t += e.properties.colSpan ?? 1, n;
		});
	}), o = t.properties.gridlines ? Vl(t, a) : void 0, s = t.properties.frozen, c = [], l = [];
	if (s) {
		let e = 0;
		for (let n of t.grid) c.push(e), e += n;
		let n = 0;
		for (let e of t.rows) l.push(n), n += e.properties.height ?? 15;
	}
	for (let r = 0; r < t.rows.length; r++) {
		let i = t.rows[r], { height: u, heightRule: d } = i.properties;
		e.push(u !== void 0 && d !== "auto" ? `<tr style="height:${q(u)}pt">` : "<tr>");
		for (let u = 0; u < i.cells.length; u++) {
			let d = i.cells[u], f = d.properties.merge;
			if (f === "middle" || f === "end") continue;
			let p = a[r][u], m = f === "start" ? Ul(t, a, r, p) : 1, h = o ? Hl(o, r, p, p + (d.properties.colSpan ?? 1) - 1, m) : void 0, g = Bl(d, p, t.grid);
			Wl(e, d, t, n, {
				...g > 0 ? { flagInsetPt: g } : {},
				...h && h.size > 0 ? { claimed: h } : {},
				isHeader: i.properties.isHeader === !0,
				firstRow: r === 0,
				lastRow: r === t.rows.length - 1,
				firstCol: p === 0,
				lastCol: p + (d.properties.colSpan ?? 1) >= t.grid.length,
				rowSpan: m,
				...s && r < s.rows ? { stickyTop: l[r] } : {},
				...s && p < s.cols ? { stickyLeft: c[p] } : {}
			});
		}
		e.push("</tr>");
	}
	e.push("</table>");
}
function Bl(e, t, n) {
	let r = e.properties, i = r.colSpan ?? 1;
	return !r.noteFlag || r.paintColumns === void 0 || r.paintColumns >= i ? 0 : (r.paintAtEnd ? n.slice(t, t + i - r.paintColumns) : n.slice(t + r.paintColumns, t + i)).reduce((e, t) => e + t, 0);
}
function Vl(e, t) {
	return e.rows.map((n, r) => {
		let i = Array(e.grid.length).fill(void 0);
		return n.cells.forEach((e, n) => {
			let a = t[r][n];
			for (let t = 0; t < (e.properties.colSpan ?? 1); t++) i[a + t] = e;
		}), i;
	});
}
function Hl(e, t, n, r, i) {
	let a = (e, t) => {
		if (!e) return !1;
		if (e.properties.shading) return !0;
		let n = e.properties.borders?.[t];
		return n !== void 0 && n.style !== "none";
	}, o = /* @__PURE__ */ new Set();
	for (let s = n; s <= r; s++) a(e[t - 1]?.[s], "bottom") && o.add("top"), a(e[t + i]?.[s], "top") && o.add("bottom");
	for (let s = t; s < t + i; s++) a(e[s]?.[n - 1], "right") && o.add("left"), a(e[s]?.[r + 1], "left") && o.add("right");
	return o;
}
function Ul(e, t, n, r) {
	let i = 1;
	for (let a = n + 1; a < e.rows.length; a++) {
		let n = e.rows[a], o = t[a].findIndex((e) => e === r), s = (o >= 0 ? n.cells[o] : void 0)?.properties.merge;
		if (s !== "middle" && s !== "end" || (i++, s === "end")) break;
	}
	return i;
}
function Wl(e, t, n, r, i) {
	let a = i.isHeader ? "th" : "td", o = [], s = t.properties.colSpan ?? 1;
	s > 1 && o.push(`colspan="${s}"`), i.rowSpan > 1 && o.push(`rowspan="${i.rowSpan}"`);
	let c = [], l = n.properties.borders, u = t.properties.borders, d = t.properties.shading ? void 0 : n.properties.gridlines, f = (e) => i.claimed?.has(e) ? void 0 : d;
	if ($l(c, "top", u?.top ?? (i.firstRow ? l?.top : l?.insideH) ?? f("top")), $l(c, "bottom", u?.bottom ?? (i.lastRow ? l?.bottom : l?.insideH) ?? f("bottom")), $l(c, "left", u?.left ?? (i.firstCol ? l?.left : l?.insideV) ?? f("left")), $l(c, "right", u?.right ?? (i.lastCol ? l?.right : l?.insideV) ?? f("right")), t.properties.shading && c.push(`background-color:#${t.properties.shading.colorHex}`), t.properties.verticalAlign === "center" ? c.push("vertical-align:middle") : t.properties.verticalAlign === "bottom" && c.push("vertical-align:bottom"), t.properties.noWrap && c.push("white-space:nowrap", "overflow:hidden"), t.properties.dataBar) {
		let e = t.properties.dataBar, n = (e) => Math.max(0, Math.min(1, e)), r = (n(e.startFraction ?? 0) * 100).toFixed(2), i = (n((e.startFraction ?? 0) + e.fraction) * 100).toFixed(2), a = e.colorHex, [o, s] = e.solid ? [a, a] : e.negative ? ["FFFFFF", a] : [a, "FFFFFF"];
		c.push(`background-image:linear-gradient(to right,transparent ${r}%,#${o} ${r}%,#${s} ${i}%,transparent ${i}%)`, "background-repeat:no-repeat", "background-size:calc(100% - 3pt) calc(100% - 3pt)", "background-position:1.5pt 1.5pt");
	}
	let p = t.properties.margins ?? n.properties.defaultCellMargins, m = p?.top ?? 0, h = p?.right ?? 5.4, g = p?.bottom ?? 0, _ = p?.left ?? 5.4;
	if (c.push(`padding:${q(m)}pt ${q(h)}pt ${q(g)}pt ${q(_)}pt`), i.stickyTop !== void 0 || i.stickyLeft !== void 0) {
		c.push("position:sticky"), i.stickyTop !== void 0 && c.push(`top:${q(i.stickyTop)}pt`), i.stickyLeft !== void 0 && c.push(`left:${q(i.stickyLeft)}pt`);
		let e = i.stickyTop !== void 0 && i.stickyLeft !== void 0 ? 3 : i.stickyTop === void 0 ? 1 : 2;
		c.push(`z-index:${e}`), t.properties.shading || c.push("background-color:#fff");
	}
	let v = t.properties.noteFlag;
	v && (o.push(`title="${au(v.text)}"`), i.stickyTop === void 0 && i.stickyLeft === void 0 && c.push("position:relative")), e.push(`<${a}${o.length > 0 ? ` ${o.join(" ")}` : ""} style="${c.join(";")}">`), v && e.push(Gl(v, i.flagInsetPt ?? 0)), t.properties.dropdown && e.push(ql()), t.properties.icon && e.push(Yl(t.properties.icon)), t.properties.sparkline && e.push(Kl(t.properties.sparkline));
	for (let n of t.content) hl(e, n, r);
	e.push(`</${a}>`);
}
function Gl(e, t) {
	return `<span aria-hidden="true" style="position:absolute;top:0;${e.atLeft ? "left" : "right"}:${q(t)}pt;width:0;height:0;border-top:4.5pt solid #${e.kind === "thread" ? "7030A0" : "FF0000"};border-${e.atLeft ? "right" : "left"}:4.5pt solid transparent"></span>`;
}
function Kl(e) {
	if (e.values.length === 0) return "";
	let t = ws(e.kind, e.values, 56, 16, e.colorHex), n = (e) => (Math.round(e * 100) / 100).toString(), r = [];
	for (let e of t) {
		let t = e.paths.map((e) => l(e.segments, n)).join(" ");
		r.push(e.stroke ? `<path d="${t}" fill="none" stroke="#${e.stroke.colorHex}" stroke-width="${e.stroke.widthPt}"/>` : `<path d="${t}" fill="#${e.fillColorHex ?? "376092"}"/>`);
	}
	return `<svg width="56" height="16" viewBox="0 0 56 16" style="vertical-align:middle"><g transform="translate(0,16) scale(1,-1)">${r.join("")}</g></svg>`;
}
function ql() {
	return "<svg width=\"13\" height=\"13\" viewBox=\"0 0 13 13\" style=\"float:right;margin-left:3px\"><rect x=\"0.5\" y=\"0.5\" width=\"12\" height=\"12\" fill=\"#F0F0F0\" stroke=\"#B0B0B0\"/><polygon points=\"3.4,5 9.6,5 6.5,8.6\" fill=\"#595959\"/></svg>";
}
var Jl = "BFBFBF";
function Yl(e) {
	let t = `#${e.colorHex}`, n;
	switch (e.shape) {
		case "square":
			n = `<rect x="1" y="1" width="8" height="8" fill="${t}"/>`;
			break;
		case "diamond":
			n = `<polygon points="5,1 9,5 5,9 1,5" fill="${t}"/>`;
			break;
		case "triangleUp":
			n = `<polygon points="5,1 9,9 1,9" fill="${t}"/>`;
			break;
		case "triangleDown":
			n = `<polygon points="1,1 9,1 5,9" fill="${t}"/>`;
			break;
		case "triangleRight":
			n = `<polygon points="9,5 1,1 1,9" fill="${t}"/>`;
			break;
		case "check":
			n = `<polyline points="1.6,5 4,7.4 8.4,2.6" fill="none" stroke="${t}" stroke-width="1.6"/>`;
			break;
		case "cross":
			n = `<path d="M2.4 2.4 L7.6 7.6 M2.4 7.6 L7.6 2.4" fill="none" stroke="${t}" stroke-width="1.6"/>`;
			break;
		case "exclamation":
			n = `<rect x="4.1" y="1" width="1.8" height="5.6" fill="${t}"/><rect x="4.1" y="7.4" width="1.8" height="1.6" fill="${t}"/>`;
			break;
		case "bars":
			n = Zl(e.fill, t, `#${Jl}`);
			break;
		case "pie":
			n = Ql(e.fill, t, `#${Jl}`);
			break;
		case "circle": n = `<circle cx="5" cy="5" r="4" fill="${t}"/>`;
	}
	return `<svg width="10" height="10" viewBox="0 0 10 10" style="float:left;margin:2px 3px 0 0">${n}</svg>`;
}
var Xl = (e) => (Math.round(e * 100) / 100).toString();
function Zl(e, t, n) {
	let r = Math.max(1, e?.levels ?? 4), i = e?.filled ?? 0, a = 1.2, o = (10 - a * (r - 1)) / r, s = "";
	for (let e = 0; e < r; e++) {
		let c = 10 * (.32 + .68 * (e + 1) / r);
		s += `<rect x="${Xl(e * (o + a))}" y="${Xl(10 - c)}" width="${Xl(o)}" height="${Xl(c)}" fill="${e < i ? t : n}"/>`;
	}
	return s;
}
function Ql(e, t, n) {
	let r = 4.4, i = Math.max(1, e?.levels ?? 4), a = Math.max(0, Math.min(i, e?.filled ?? 0)), o = `<circle cx="5" cy="5" r="${r}" fill="${n}"/>`;
	if (a >= i) o += `<circle cx="5" cy="5" r="${r}" fill="${t}"/>`;
	else if (a > 0) {
		let e = a / i, n = -Math.PI / 2 + e * 2 * Math.PI, s = 5 + r * Math.cos(n), c = 5 + r * Math.sin(n), l = +(e > .5);
		o += `<path d="M5 5 L5 ${Xl(.5999999999999996)} A${r} ${r} 0 ${l} 1 ${Xl(s)} ${Xl(c)} Z" fill="${t}"/>`;
	}
	return o;
}
function $l(e, t, n) {
	if (!n || n.style === "none") return;
	let r = n.width ?? .5, i = n.style === "double" ? "double" : n.style === "dotted" ? "dotted" : n.style === "dashed" || n.style === "dashSmallGap" ? "dashed" : "solid";
	e.push(`border-${t}:${q(r)}pt ${i} #${n.colorHex ?? "000000"}`);
}
function eu(e, t, n) {
	let r = nu(t.resource, n.resources);
	if (!r) return;
	let i = t.paragraphProperties, a = i.alignment === "center" || i.alignment === "right" ? i.alignment : void 0, o = [];
	a && o.push(`text-align:${a}`), i.spacingBefore !== void 0 && i.spacingBefore > 0 && o.push(`margin-top:${q(i.spacingBefore)}pt`), i.spacingAfter !== void 0 && i.spacingAfter > 0 && o.push(`margin-bottom:${q(i.spacingAfter)}pt`);
	let s = t.altText ?? "";
	e.push(`<figure${o.length > 0 ? ` style="${o.join(";")}"` : ""}><img src="${r}" style="width:${q(t.width)}pt;height:${q(t.height)}pt" alt="${au(s)}"/></figure>`);
}
var tu = {
	jpeg: "image/jpeg",
	png: "image/png",
	jpeg2000: "image/jp2",
	gif: "image/gif",
	tiff: "image/tiff",
	bmp: "image/bmp"
};
function nu(e, t) {
	if (e === void 0) return;
	let n = t.get(e);
	if (!n) return;
	let r = S(n);
	if (r) return `data:${tu[r]};base64,${we(n)}`;
}
function ru(e) {
	let t = e.sections[0]?.properties ?? e.section, n = t?.pageSize?.width ?? 595, r = t?.margins?.left ?? 72, i = t?.margins?.right ?? 72;
	return Math.max(72, n - r - i);
}
function iu(e) {
	return e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function au(e) {
	return iu(e).replaceAll("\"", "&quot;");
}
function q(e) {
	let t = Math.round(e * 100) / 100;
	return Object.is(t, -0) ? "0" : String(t);
}
// src/ream/core/border-conflict.ts
var ou = {
	single: 1,
	thick: 2,
	double: 3,
	dotted: 4,
	dashed: 5,
	dashDot: 6,
	dashDotDot: 7,
	dashSmallGap: 20
}, su = .5, cu = (e) => e !== void 0 && e.style !== "none";
function lu(e) {
	return e.style === "none" ? 0 : Math.round((e.width ?? su) * 8) * ou[e.style];
}
function uu(e) {
	let t = /^[0-9a-f]{6}$/iu.test(e.colorHex ?? "") ? e.colorHex : "000000", n = Number.parseInt(t.slice(0, 2), 16), r = Number.parseInt(t.slice(2, 4), 16), i = Number.parseInt(t.slice(4, 6), 16);
	return [
		n + i + 2 * r,
		i + 2 * r,
		r
	];
}
function du(e, t) {
	let n = lu(e), r = lu(t);
	if (n !== r) return n - r;
	let i = e.style === "none" ? 0 : ou[e.style], a = t.style === "none" ? 0 : ou[t.style];
	if (i !== a) return a - i;
	let [o, s, c] = uu(e), [l, u, d] = uu(t);
	return o === l ? s === u ? d - c : u - s : l - o;
}
function fu(e, t) {
	let n = cu(e.border), r = cu(t.border);
	if (n || r) return r ? n ? e.fromCell === t.fromCell ? du(e.border, t.border) >= 0 ? e.border : t.border : e.fromCell ? e.border : t.border : t.border : e.border;
}
function pu(e) {
	let t = e.borderStyle ?? "single";
	return t === "none" ? 0 : Math.round(e.borderSizePt * 8) * ou[t];
}
// src/ream/layout/page-doc.ts
function mu(e) {
	let t = [], n = [], r = [], i = [], a = [], o = /* @__PURE__ */ new Map(), s = [], c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
	for (let u of e) if (u.behind === !0) s.push(u);
	else if (u.z !== void 0 && u.type !== "fill" && u.type !== "border" && (u.type !== "line" || u.pictureId !== void 0)) {
		let e = u.pictureId === void 0 ? `i${l.size}` : `p${u.pictureId}`, t = c.get(e);
		t ? t.push(u) : (c.set(e, [u]), l.set(e, u.z));
	} else if (u.pictureId !== void 0) {
		let e = o.get(u.pictureId);
		e ? e.push(u) : o.set(u.pictureId, [u]);
	} else switch (u.type) {
		case "fill":
			t.push(u);
			break;
		case "image":
			n.push(u);
			break;
		case "border":
			r.push(u);
			break;
		case "shape":
			i.push(u);
			break;
		case "line":
			a.push(u);
			break;
		default: _u(u);
	}
	return {
		behind: s,
		fills: t,
		images: n,
		borders: r.some((e, t) => t > 0 && pu(e) < pu(r[t - 1])) ? [...r].sort((e, t) => pu(e) - pu(t)) : r,
		shapes: i,
		lines: a,
		pictures: [...o.values()],
		ordered: [...c.entries()].sort((e, t) => (l.get(e[0]) ?? 0) - (l.get(t[0]) ?? 0)).map(([, e]) => e)
	};
}
function hu(e) {
	if (!e.some((e) => e.over === !0 || e.window !== void 0)) return [{ items: [...e] }];
	let t = [];
	for (let n of [!1, !0]) {
		let r = e.filter((e) => e.over === !0 === n), i = r.filter((e) => e.window === void 0);
		(i.length > 0 || !n) && t.push({ items: i });
		let a = /* @__PURE__ */ new Map();
		for (let e of r) {
			let t = e.window;
			if (!t) continue;
			let n = `${t.x} ${t.y} ${t.width} ${t.height}`, r = a.get(n);
			r ? r.items.push(e) : a.set(n, {
				items: [e],
				window: t
			});
		}
		t.push(...a.values());
	}
	return t;
}
function gu(e) {
	switch (e.type) {
		case "fill": return {
			x0: e.x,
			y0: e.y,
			x1: e.x + e.width,
			y1: e.y + e.height
		};
		case "border": {
			let t = e.borderSizePt / 2;
			return {
				x0: e.x - t,
				y0: e.y - t,
				x1: e.x + e.width + t,
				y1: e.y + e.height + t
			};
		}
		case "image": {
			if (!e.rotationDeg) return {
				x0: e.x,
				y0: e.y,
				x1: e.x + e.width,
				y1: e.y + e.height
			};
			let t = Math.hypot(e.width, e.height) / 2, n = e.x + e.width / 2, r = e.y + e.height / 2;
			return {
				x0: n - t,
				y0: r - t,
				x1: n + t,
				y1: r + t
			};
		}
		case "line": {
			if (e.clip) return {
				x0: e.clip.x,
				y0: e.clip.y,
				x1: e.clip.x + e.clip.width,
				y1: e.clip.y + e.clip.height
			};
			let t = e.line.maxFontSizePt, n = e.line.contentWidthPt;
			if (e.rotationDeg || e.warp) {
				let r = n + t;
				return {
					x0: e.originX - r,
					y0: e.baselineY - r,
					x1: e.originX + r,
					y1: e.baselineY + r
				};
			}
			return {
				x0: e.originX,
				y0: e.baselineY - t,
				x1: e.originX + n,
				y1: e.baselineY + (e.line.metricDescentPt ?? t * .25)
			};
		}
		case "shape": {
			let [t, n, r, i, a, o] = e.shape.transform, s = Infinity, c = Infinity, l = -Infinity, u = -Infinity, d = (e, d) => {
				let f = t * e + r * d + a, p = n * e + i * d + o;
				s = Math.min(s, f), c = Math.min(c, p), l = Math.max(l, f), u = Math.max(u, p);
			};
			for (let t of e.shape.paths) for (let e of t.segments) e.op !== "close" && (e.op === "cubic" && (d(e.x1, e.y1), d(e.x2, e.y2)), d(e.x, e.y));
			if (s > l) return {
				x0: 0,
				y0: 0,
				x1: 0,
				y1: 0
			};
			let f = (e.shape.stroke?.widthPt ?? 0) / 2 + 1, p = e.shape.shadow;
			return {
				x0: s - f + Math.min(0, p?.dxPt ?? 0) - (p?.blurPt ?? 0),
				y0: c - f + Math.min(0, p?.dyPt ?? 0) - (p?.blurPt ?? 0),
				x1: l + f + Math.max(0, p?.dxPt ?? 0) + (p?.blurPt ?? 0),
				y1: u + f + Math.max(0, p?.dyPt ?? 0) + (p?.blurPt ?? 0)
			};
		}
	}
}
function _u(e) {
	throw Error(`Unhandled PageItem kind: ${String(e.type)}`);
}
// src/ream/core/metafile/picture.ts
var vu = {
	kind: "pen",
	colorHex: "000000",
	widthLu: 1,
	style: "solid"
}, yu = {
	kind: "brush",
	colorHex: "FFFFFF",
	hollow: !1
};
function bu() {
	return {
		pen: vu,
		brush: yu,
		textColorHex: "000000",
		bkColorHex: "FFFFFF",
		bkOpaque: !0,
		alignH: "left",
		alignBaseline: !1,
		fillRule: "evenodd",
		x: 0,
		y: 0,
		transform: [
			1,
			0,
			0,
			1,
			0,
			0
		]
	};
}
function xu(e) {
	return { ...e };
}
function Su(e, t) {
	let n = e.clip;
	return n ? t.right < n.left || t.left > n.right || t.bottom < n.top || t.top > n.bottom : !1;
}
function Cu(e, t) {
	let n = e.clip;
	return n ? {
		left: Math.max(n.left, t.left),
		top: Math.max(n.top, t.top),
		right: Math.min(n.right, t.right),
		bottom: Math.min(n.bottom, t.bottom)
	} : t;
}
function wu(e) {
	if (e.kind === "text") return {
		left: e.x,
		top: e.y,
		right: e.x,
		bottom: e.y
	};
	if (e.kind === "image") return {
		left: e.x,
		top: e.y,
		right: e.x + e.width,
		bottom: e.y + e.height
	};
	let t = Infinity, n = Infinity, r = -Infinity, i = -Infinity;
	for (let a of e.paths) for (let e of a.segments) "x" in e && (t = Math.min(t, e.x), r = Math.max(r, e.x), n = Math.min(n, e.y), i = Math.max(i, e.y));
	return Number.isFinite(t) ? {
		left: t,
		top: n,
		right: r,
		bottom: i
	} : {
		left: 0,
		top: 0,
		right: 0,
		bottom: 0
	};
}
function Tu(e) {
	return [
		e & 255,
		e >>> 8 & 255,
		e >>> 16 & 255
	].map((e) => e.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function Eu(e, t, n) {
	return {
		x: e[0] * t + e[2] * n + e[4],
		y: e[1] * t + e[3] * n + e[5]
	};
}
// src/ream/core/metafile/dib.ts
var Du = 3e7;
function Ou(e, t, n = {}) {
	let { bitsAt: r, cbBits: i } = n;
	if (t < 0 || t + 12 > e.length) return;
	let a = new DataView(e.buffer, e.byteOffset, e.byteLength), o = a.getUint32(t, !0), s = o === 12;
	if (!s && (o < 40 || t + 40 > e.length)) return;
	let c = s ? a.getInt16(t + 4, !0) : a.getInt32(t + 4, !0), l = s ? a.getInt16(t + 6, !0) : a.getInt32(t + 8, !0), u = s ? a.getUint16(t + 10, !0) : a.getUint16(t + 14, !0), d = s ? 0 : a.getUint32(t + 16, !0), f = l < 0, p = Math.abs(l);
	if (c <= 0 || p <= 0 || c * p > Du || d !== 0 && d !== 3 || u !== 1 && u !== 4 && u !== 8 && u !== 16 && u !== 24 && u !== 32) return;
	let m = t + o, h = s ? 3 : 4, g = s || o < 40 ? 0 : a.getUint32(t + 32, !0), _ = u <= 8 ? g > 0 ? Math.min(g, 1 << u) : 1 << u : 0, v = d === 3 ? m : void 0, y = d === 3 ? 12 : _ * h, b = r ?? m + y, x = (c * u + 7 >> 3) + 3 & -4, S = x * p;
	if (b < 0 || b + Math.min(S, i ?? S) > e.length) return;
	let C = Nu(a, m, _, h), w = v === void 0 ? void 0 : [
		Pu(a.getUint32(v, !0)),
		Pu(a.getUint32(v + 4, !0)),
		Pu(a.getUint32(v + 8, !0))
	], T = new Uint8Array(c * p * 4);
	for (let t = 0; t < p; t++) {
		let r = b + (f ? t : p - 1 - t) * x, i = t * c * 4;
		for (let t = 0; t < c; t++) {
			let a = 0, o = 0, s = 0, c = 255;
			if (u <= 8) {
				let n = u, i = t * n, c = C[(e[r + (i >> 3)] ?? 0) >> 8 - n - (i & 7) & (1 << n) - 1] ?? 0;
				a = c >>> 16 & 255, o = c >>> 8 & 255, s = c & 255;
			} else if (u === 16) {
				let n = (e[r + t * 2] ?? 0) | (e[r + t * 2 + 1] ?? 0) << 8;
				w ? [a, o, s] = [
					w[0](n),
					w[1](n),
					w[2](n)
				] : (a = Fu(n >> 10 & 31), o = Fu(n >> 5 & 31), s = Fu(n & 31));
			} else {
				let i = r + t * (u >> 3);
				if (s = e[i] ?? 0, o = e[i + 1] ?? 0, a = e[i + 2] ?? 0, u === 32) {
					let t = (s | o << 8 | a << 16 | (e[i + 3] ?? 0) << 24) >>> 0 >>> 0;
					w && ([a, o, s] = [
						w[0](t),
						w[1](t),
						w[2](t)
					]), n.alpha === !0 && (c = e[i + 3] ?? 0, c > 0 && c < 255 && (a = Math.min(255, Math.round(a * 255 / c)), o = Math.min(255, Math.round(o * 255 / c)), s = Math.min(255, Math.round(s * 255 / c))));
				}
			}
			T[i] = a, T[i + 1] = o, T[i + 2] = s, T[i + 3] = c, i += 4;
		}
	}
	return {
		width: c,
		height: p,
		rgba: T,
		...f ? {} : { bottomUp: !0 }
	};
}
function ku(e, t) {
	let n = new Uint8Array(e.rgba);
	for (let r = 0; r < e.height; r++) {
		let i = Math.min(t.height - 1, Math.floor(r * t.height / e.height));
		for (let a = 0; a < e.width; a++) {
			let o = Math.min(t.width - 1, Math.floor(a * t.width / e.width)), s = i * t.width * 4 + o * 4;
			(t.rgba[s] + t.rgba[s + 1] + t.rgba[s + 2]) / 3 >= 128 && (n[(r * e.width + a) * 4 + 3] = 0);
		}
	}
	return {
		width: e.width,
		height: e.height,
		rgba: n
	};
}
function Au(e) {
	let t = !0;
	for (let n = 3; n < e.rgba.length; n += 4) if (e.rgba[n] !== 255) {
		t = !1;
		break;
	}
	if (!t) return h(e.width, e.height, "rgba", e.rgba);
	let n = new Uint8Array(e.width * e.height * 3);
	for (let t = 0, r = 0; t < e.rgba.length; t += 4, r += 3) n[r] = e.rgba[t], n[r + 1] = e.rgba[t + 1], n[r + 2] = e.rgba[t + 2];
	return h(e.width, e.height, "rgb", n);
}
function ju(e, t) {
	let n = new Uint8Array(e.rgba);
	for (let e = 3; e < n.length; e += 4) n[e] = Math.round(n[e] * t);
	return {
		width: e.width,
		height: e.height,
		rgba: n
	};
}
function Mu(e, t, n, r, i) {
	let a = Math.max(0, Math.min(e.width - 1, t)), o = Math.max(0, Math.min(e.height - 1, n)), s = Math.max(1, Math.min(e.width - a, r)), c = Math.max(1, Math.min(e.height - o, i));
	if (a === 0 && o === 0 && s === e.width && c === e.height) return e;
	let l = new Uint8Array(s * c * 4);
	for (let t = 0; t < c; t++) {
		let n = ((o + t) * e.width + a) * 4;
		l.set(e.rgba.subarray(n, n + s * 4), t * s * 4);
	}
	return {
		width: s,
		height: c,
		rgba: l
	};
}
function Nu(e, t, n, r) {
	let i = new Uint32Array(Math.max(n, 2));
	i[1] = 16777215;
	for (let a = 0; a < n; a++) {
		let n = t + a * r;
		if (n + 3 > e.byteLength) break;
		i[a] = e.getUint8(n + 2) << 16 | e.getUint8(n + 1) << 8 | e.getUint8(n);
	}
	return i;
}
function Pu(e) {
	if (e === 0) return () => 0;
	let t = 0;
	for (; !(e >>> t & 1);) t++;
	let n = (e >>> t) + 1;
	return (r) => Math.round(((r & e) >>> t) * 255 / (n - 1));
}
function Fu(e) {
	return e << 3 | e >> 2;
}
// src/ream/core/metafile/blit.ts
function Iu(e) {
	switch (e >>> 0) {
		case 13369376:
		case 14812998: return "opaque";
		case 8913094: return "mask";
		case 15597702: return "or";
		case 6684742:
		case 15728673:
		case 66:
		case 16711778: return "skip";
		default: return (e >>> 2 & 3342336) == (e & 3342336) ? "skip" : "opaque";
	}
}
function Lu(e) {
	let t, n = (t, n) => {
		e({
			kind: "image",
			...n,
			png: Au(t)
		});
	};
	return { blit: (e, r, i) => {
		let a = Iu(i);
		if (a === "skip") return;
		if (a === "mask") {
			t = {
				img: e,
				dest: r
			};
			return;
		}
		let o = t;
		t = void 0, n(a === "or" ? o && Ru(o.dest, r) ? ku(e, o.img) : zu(e) : e, r);
	} };
}
function Ru(e, t) {
	return e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height;
}
function zu(e) {
	let t = new Uint8Array(e.rgba);
	for (let e = 0; e < t.length; e += 4) t[e] === 0 && t[e + 1] === 0 && t[e + 2] === 0 && (t[e + 3] = 0);
	return {
		width: e.width,
		height: e.height,
		rgba: t
	};
}
// src/ream/core/metafile/emf.ts
function Bu(e) {
	if (e.length < 44) return !1;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength);
	return t.getUint32(0, !0) === 1 && t.getUint32(40, !0) === 1179469088;
}
var Vu = /* @__PURE__ */ new Map([
	[48, "palette"],
	[49, "palette"],
	[50, "palette"],
	[51, "palette"],
	[52, "palette"],
	[70, "comment"],
	[71, "region fill"],
	[72, "region frame"],
	[73, "region invert"],
	[74, "region paint"],
	[78, "masked blit"],
	[79, "parallelogram blit"],
	[116, "transparent blit"],
	[118, "gradient fill"]
]);
function Hu(e) {
	if (!Bu(e)) throw Error("EMF: not an enhanced metafile");
	let n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = {
		left: n.getInt32(8, !0),
		top: n.getInt32(12, !0),
		right: n.getInt32(16, !0),
		bottom: n.getInt32(20, !0)
	}, i = [], a = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Map(), s = [], c = bu(), l = {
		x: 0,
		y: 0,
		cx: 1,
		cy: 1
	}, u = {
		x: 0,
		y: 0,
		cx: 1,
		cy: 1
	}, d = !1, f = !1, p = () => d && f && l.cx !== 0 ? u.cx / l.cx : 1, m = () => d && f && l.cy !== 0 ? u.cy / l.cy : 1, h = (e, t) => {
		let n = Eu(c.transform, e, t);
		return {
			x: (n.x - l.x) * p() + u.x,
			y: (n.y - l.y) * m() + u.y
		};
	}, g, _ = () => g ?? [], v = () => {
		let e = g?.[g.length - 1];
		return e !== void 0 && e.op !== "close";
	}, y = (e) => {
		Su(c, wu(e)) || i.push(e);
	}, b = Lu(y), S = (t) => {
		let n = t.cbBmi > 0 ? Ou(e, D + t.bmiAt, {
			bitsAt: D + t.bitsAt,
			cbBits: t.cbBits,
			...t.blend?.perPixel === !0 ? { alpha: !0 } : {}
		}) : void 0;
		if (!n) {
			a.add("bitmap");
			return;
		}
		let r = t.src, i = r && (r.x !== 0 || r.y !== 0 || r.w !== n.width || r.h !== n.height) ? Mu(n, r.x, t.inBitmap === !0 && n.bottomUp === !0 ? n.height - r.y - r.h : r.y, r.w, r.h) : n, o = h(t.dest.x, t.dest.y), s = h(t.dest.x + t.dest.w, t.dest.y + t.dest.h);
		b.blit(t.blend && t.blend.alpha < 255 ? ju(i, t.blend.alpha / 255) : i, {
			x: Math.min(o.x, s.x),
			y: Math.min(o.y, s.y),
			width: Math.abs(s.x - o.x),
			height: Math.abs(s.y - o.y)
		}, t.rop);
	}, C = () => {
		if (c.pen.style === "none") return;
		let e = c.transform, t = Math.sqrt(Math.abs(e[0] * e[3] - e[1] * e[2])) || 1, n = c.pen.widthLu * t, r = n <= 1 ? 1 : n * Math.abs(p());
		return {
			colorHex: c.pen.colorHex,
			widthPt: r,
			...c.pen.style === "solid" ? {} : { dash: c.pen.style === "dot" ? [r, 2 * r] : [4 * r, 3 * r] }
		};
	}, w = (e, t, n) => {
		if (e.length === 0) return;
		let r = {
			segments: e,
			fillRule: c.fillRule
		}, i = n ? C() : void 0, a = t && !c.brush.hollow ? c.brush.colorHex : void 0;
		(a !== void 0 || i) && y({
			kind: "path",
			paths: [r],
			...a === void 0 ? {} : { fillColorHex: a },
			...i ? { stroke: i } : {}
		});
	};
	function T(e, t) {
		return {
			left: Math.min(e.x, t.x),
			top: Math.min(e.y, t.y),
			right: Math.max(e.x, t.x),
			bottom: Math.max(e.y, t.y)
		};
	}
	let E = (e, t, n, r) => {
		let i = h(e, t), a = h(n, t), o = h(n, r), s = h(e, r);
		return new x().moveTo(i.x, i.y).lineTo(a.x, a.y).lineTo(o.x, o.y).lineTo(s.x, s.y).close().build().segments;
	}, D = 0, ee = 0;
	for (; D + 8 <= e.length && ee++ < 2e5;) {
		let r = n.getUint32(D, !0), i = n.getUint32(D + 4, !0);
		if (i < 8 || D + i > e.length) break;
		let p = (e) => n.getInt32(D + e, !0), b = (e) => n.getUint32(D + e, !0);
		switch (r) {
			case 14:
				D = e.length;
				continue;
			case 9:
				l = {
					...l,
					cx: p(8),
					cy: p(12)
				}, d = !0;
				break;
			case 10:
				l = {
					...l,
					x: p(8),
					y: p(12)
				}, d = !0;
				break;
			case 11:
				u = {
					...u,
					cx: p(8),
					cy: p(12)
				}, f = !0;
				break;
			case 12:
				u = {
					...u,
					x: p(8),
					y: p(12)
				}, f = !0;
				break;
			case 30: {
				let e = h(p(8), p(12)), t = h(p(16), p(20));
				c = {
					...c,
					clip: Cu(c, T(e, t))
				};
				break;
			}
			case 75: {
				let e = b(8), t = b(12);
				if (e === 0 && t === 5) {
					let { clip: e, ...t } = c;
					c = t;
				} else if (t === 5 && e >= 32 && b(20) === 1) {
					let e = D + 16 + 32, t = h(n.getInt32(e, !0), n.getInt32(e + 4, !0)), r = h(n.getInt32(e + 8, !0), n.getInt32(e + 12, !0));
					c = {
						...c,
						clip: T(t, r)
					};
				}
				break;
			}
			case 33:
				s.push(xu(c));
				break;
			case 34:
				{
					let e = Math.max(1, -p(8));
					for (let t = 0; t < e && s.length > 0; t++) c = s.pop();
				}
				break;
			case 35:
				c.transform = Uu(n, D + 8);
				break;
			case 36:
				{
					let e = Uu(n, D + 8), t = b(32);
					c.transform = t === 1 ? [
						1,
						0,
						0,
						1,
						0,
						0
					] : t === 2 ? Wu(e, c.transform) : t === 3 ? Wu(c.transform, e) : e;
				}
				break;
			case 37:
				{
					let e = b(8), t = Ku(e) ?? o.get(e);
					t?.kind === "pen" ? c.pen = t : t?.kind === "brush" ? c.brush = t : t?.kind === "font" && (c.font = t);
				}
				break;
			case 38:
				o.set(b(8), {
					kind: "pen",
					colorHex: Tu(b(24)),
					widthLu: p(16),
					style: Gu(b(12))
				});
				break;
			case 95:
				o.set(b(8), {
					kind: "pen",
					colorHex: Tu(b(40)),
					widthLu: p(32),
					style: b(36) === 1 ? "none" : Gu(b(28))
				});
				break;
			case 39:
				{
					let e = b(12);
					o.set(b(8), {
						kind: "brush",
						colorHex: Tu(b(16)),
						hollow: e === 1
					});
				}
				break;
			case 82:
				o.set(b(8), qu(n, e, D + 12));
				break;
			case 40:
				o.delete(b(8));
				break;
			case 18:
				c.bkOpaque = b(8) === 2;
				break;
			case 19:
				c.fillRule = b(8) === 2 ? "nonzero" : "evenodd";
				break;
			case 22:
				{
					let e = b(8);
					c.alignH = (e & 6) == 6 ? "center" : (e & 2) == 2 ? "right" : "left", c.alignBaseline = (e & 24) == 24;
				}
				break;
			case 24:
				c.textColorHex = Tu(b(8));
				break;
			case 25:
				c.bkColorHex = Tu(b(8));
				break;
			case 27:
				if (c.x = p(8), c.y = p(12), g) {
					let e = h(c.x, c.y);
					g.push({
						op: "move",
						x: e.x,
						y: e.y
					});
				}
				break;
			case 54:
				{
					let e = h(c.x, c.y);
					c.x = p(8), c.y = p(12);
					let t = h(c.x, c.y);
					g ? (v() || g.push({
						op: "move",
						x: e.x,
						y: e.y
					}), g.push({
						op: "line",
						x: t.x,
						y: t.y
					})) : w([{
						op: "move",
						x: e.x,
						y: e.y
					}, {
						op: "line",
						x: t.x,
						y: t.y
					}], !1, !0);
				}
				break;
			case 59:
				g = [];
				break;
			case 61:
				g && g.length > 0 && g.push({ op: "close" });
				break;
			case 60: break;
			case 62:
			case 63:
			case 64:
				w(_(), r !== 64, r !== 62), g = void 0;
				break;
			case 68:
				g = void 0;
				break;
			case 43:
				w(E(p(8), p(12), p(16), p(20)), !0, !0);
				break;
			case 42:
				w($u(h, p(8), p(12), p(16), p(20)), !0, !0);
				break;
			case 44:
				w(E(p(8), p(12), p(16), p(20)), !0, !0);
				break;
			case 47:
			case 46:
			case 45:
				w(Qu(h, p(8), p(12), p(16), p(20), p(24), p(28), p(32), p(36), r), r !== 45, !0);
				break;
			case 3:
			case 4:
			case 2:
			case 5:
			case 6:
			case 86:
			case 87:
			case 85:
			case 88:
			case 89:
				{
					let e = r >= 85, t = b(24), i = Yu(n, D + 28, t, e), a = r === 3 || r === 86, o = Xu(h, i, {
						closed: a,
						bezier: r === 2 || r === 5 || r === 85 || r === 88,
						...r === 5 || r === 6 || r === 88 || r === 89 ? {
							from: {
								x: c.x,
								y: c.y
							},
							joined: v()
						} : {}
					});
					i.length > 0 && (c.x = i[i.length - 1].x, c.y = i[i.length - 1].y), g ? g.push(...o) : w(o, a, !0);
				}
				break;
			case 90:
			case 91:
			case 7:
			case 8:
				{
					let e = r >= 90, t = b(24), i = b(28), a = [];
					for (let e = 0; e < t; e++) a.push(n.getUint32(D + 32 + e * 4, !0));
					let o = Yu(n, D + 32 + t * 4, i, e), s = r === 91 || r === 8, c = [], l = 0;
					for (let e of a) c.push(...Xu(h, o.slice(l, l + e), {
						closed: s,
						bezier: !1
					})), l += e;
					g ? g.push(...c) : w(c, s, !0);
				}
				break;
			case 83:
			case 84:
				{
					let n = p(36), i = p(40), a = b(44), o = b(48), s = r === 84, l = Ju(e, D + o, a, s);
					if (l.trim() !== "") {
						let e = h(n, i), r = c.font;
						y({
							kind: "text",
							text: t(l, r?.family),
							x: e.x,
							y: e.y,
							alignH: c.alignH,
							alignBaseline: c.alignBaseline,
							sizeLu: Math.abs(r?.heightLu ?? 12) * Math.abs(m()),
							colorHex: c.textColorHex,
							...r?.family ? { fontFamily: r.family } : {},
							...r?.bold ? { bold: !0 } : {},
							...r?.italic ? { italic: !0 } : {},
							...r?.escapement ? { escapement: r.escapement } : {}
						});
					}
				}
				break;
			case 76:
			case 77: {
				let e = b(88), t = b(40), n = p(24), i = p(28), a = p(32), o = p(36);
				if (e === 0) {
					let e = t === 66 ? "000000" : t === 16711778 ? "FFFFFF" : void 0;
					if (e === void 0 && t !== 15728673) break;
					let r = c.brush;
					e !== void 0 && (c.brush = {
						kind: "brush",
						colorHex: e,
						hollow: !1
					}), w(E(n, i, n + a, i + o), !0, !1), c.brush = r;
					break;
				}
				S({
					bmiAt: b(84),
					cbBmi: e,
					bitsAt: b(92),
					cbBits: b(96),
					dest: {
						x: n,
						y: i,
						w: a,
						h: o
					},
					src: {
						x: p(44),
						y: p(48),
						w: r === 77 ? p(100) : a,
						h: r === 77 ? p(104) : o
					},
					rop: t
				});
				break;
			}
			case 80:
				S({
					bmiAt: b(48),
					cbBmi: b(52),
					bitsAt: b(56),
					cbBits: b(60),
					dest: {
						x: p(24),
						y: p(28),
						w: p(40),
						h: p(44)
					},
					src: {
						x: p(32),
						y: p(36),
						w: p(40),
						h: p(44)
					},
					inBitmap: !0,
					rop: 13369376
				});
				break;
			case 81:
				S({
					bmiAt: b(48),
					cbBmi: b(52),
					bitsAt: b(56),
					cbBits: b(60),
					dest: {
						x: p(24),
						y: p(28),
						w: p(72),
						h: p(76)
					},
					src: {
						x: p(32),
						y: p(36),
						w: p(40),
						h: p(44)
					},
					inBitmap: !0,
					rop: b(68)
				});
				break;
			case 114:
				S({
					bmiAt: b(84),
					cbBmi: b(88),
					bitsAt: b(92),
					cbBits: b(96),
					dest: {
						x: p(24),
						y: p(28),
						w: p(32),
						h: p(36)
					},
					src: {
						x: p(44),
						y: p(48),
						w: p(100),
						h: p(104)
					},
					blend: {
						alpha: b(40) >>> 16 & 255,
						perPixel: b(40) >>> 24 == 1
					},
					rop: 13369376
				});
				break;
			default: {
				let e = Vu.get(r);
				e && a.add(e);
			}
		}
		D += i;
	}
	return {
		left: r.left,
		top: r.top,
		width: Math.max(1, r.right - r.left),
		height: Math.max(1, r.bottom - r.top),
		prims: i,
		skipped: [...a]
	};
}
function Uu(e, t) {
	return [
		e.getFloat32(t, !0),
		e.getFloat32(t + 4, !0),
		e.getFloat32(t + 8, !0),
		e.getFloat32(t + 12, !0),
		e.getFloat32(t + 16, !0),
		e.getFloat32(t + 20, !0)
	];
}
function Wu(e, t) {
	return [
		e[0] * t[0] + e[1] * t[2],
		e[0] * t[1] + e[1] * t[3],
		e[2] * t[0] + e[3] * t[2],
		e[2] * t[1] + e[3] * t[3],
		e[4] * t[0] + e[5] * t[2] + t[4],
		e[4] * t[1] + e[5] * t[3] + t[5]
	];
}
function Gu(e) {
	switch (e & 15) {
		case 1: return "dash";
		case 2: return "dot";
		case 3: return "dashdot";
		case 4: return "dashdotdot";
		case 5: return "none";
		default: return "solid";
	}
}
function Ku(e) {
	if (e & 2147483648) switch (e & 2147483647) {
		case 0: return {
			kind: "brush",
			colorHex: "FFFFFF",
			hollow: !1
		};
		case 1: return {
			kind: "brush",
			colorHex: "C0C0C0",
			hollow: !1
		};
		case 2: return {
			kind: "brush",
			colorHex: "808080",
			hollow: !1
		};
		case 3: return {
			kind: "brush",
			colorHex: "404040",
			hollow: !1
		};
		case 4: return {
			kind: "brush",
			colorHex: "000000",
			hollow: !1
		};
		case 5: return {
			kind: "brush",
			colorHex: "000000",
			hollow: !0
		};
		case 6: return {
			kind: "pen",
			colorHex: "FFFFFF",
			widthLu: 1,
			style: "solid"
		};
		case 7: return {
			kind: "pen",
			colorHex: "000000",
			widthLu: 1,
			style: "solid"
		};
		case 8: return {
			kind: "pen",
			colorHex: "000000",
			widthLu: 1,
			style: "none"
		};
		default: return;
	}
}
function qu(e, t, n) {
	let r = e.getInt32(n, !0), i = e.getInt32(n + 8, !0), a = e.getInt32(n + 16, !0), o = t[n + 20] !== 0, s = Ju(t, n + 28, 32, !0).replace(/\0.*$/u, "");
	return {
		kind: "font",
		heightLu: r,
		...s ? { family: s } : {},
		...a >= 600 ? { bold: !0 } : {},
		...o ? { italic: !0 } : {},
		...i ? { escapement: i } : {}
	};
}
function Ju(e, t, n, r) {
	let i = "";
	for (let a = 0; a < n; a++) {
		let n = t + (r ? a * 2 : a);
		if (n + +!!r >= e.length) break;
		let o = r ? e[n] | e[n + 1] << 8 : e[n];
		if (o === 0) break;
		i += String.fromCharCode(o);
	}
	return i;
}
function Yu(e, t, n, r) {
	let i = [], a = r ? 4 : 8;
	for (let o = 0; o < n; o++) {
		let n = t + o * a;
		if (n + a > e.byteLength) break;
		i.push(r ? {
			x: e.getInt16(n, !0),
			y: e.getInt16(n + 2, !0)
		} : {
			x: e.getInt32(n, !0),
			y: e.getInt32(n + 4, !0)
		});
	}
	return i;
}
function Xu(e, t, n) {
	let r = [];
	if (t.length === 0) return r;
	let i = 0;
	if (n.from) {
		if (n.joined !== !0) {
			let t = e(n.from.x, n.from.y);
			r.push({
				op: "move",
				x: t.x,
				y: t.y
			});
		}
	} else {
		let n = e(t[0].x, t[0].y);
		r.push({
			op: "move",
			x: n.x,
			y: n.y
		}), i = 1;
	}
	if (n.bezier) for (; i + 2 < t.length + 1 && i + 2 <= t.length; i += 3) {
		let n = e(t[i].x, t[i].y), a = e(t[i + 1].x, t[i + 1].y), o = e(t[i + 2].x, t[i + 2].y);
		r.push({
			op: "cubic",
			x1: n.x,
			y1: n.y,
			x2: a.x,
			y2: a.y,
			x: o.x,
			y: o.y
		});
	}
	else for (; i < t.length; i++) {
		let n = e(t[i].x, t[i].y);
		r.push({
			op: "line",
			x: n.x,
			y: n.y
		});
	}
	return n.closed && r.push({ op: "close" }), r;
}
var Zu = .5522847498307936;
function Qu(e, t, n, r, i, a, o, s, c, l) {
	let u = (t + r) / 2, d = (n + i) / 2, f = (r - t) / 2, p = (i - n) / 2;
	if (!(f > 0) || !(p > 0)) return [];
	let m = (e, t) => Math.atan2((t - d) / p, (e - u) / f), h = m(a, o), g = m(s, c) - h;
	g >= 0 && (g -= 2 * Math.PI);
	let _ = (t) => e(u + f * Math.cos(t), d + p * Math.sin(t)), v = [], y = _(h);
	if (l === 47) {
		let t = e(u, d);
		v.push({
			op: "move",
			x: t.x,
			y: t.y
		}, {
			op: "line",
			x: y.x,
			y: y.y
		});
	} else v.push({
		op: "move",
		x: y.x,
		y: y.y
	});
	let b = Math.max(1, Math.ceil(Math.abs(g) / (Math.PI / 2))), x = g / b, S = 4 / 3 * Math.tan(x / 4);
	for (let t = 0; t < b; t++) {
		let n = h + x * t, r = n + x, i = e(u + f * Math.cos(n) - S * f * Math.sin(n), d + p * Math.sin(n) + S * p * Math.cos(n)), a = e(u + f * Math.cos(r) + S * f * Math.sin(r), d + p * Math.sin(r) - S * p * Math.cos(r)), o = _(r);
		v.push({
			op: "cubic",
			x1: i.x,
			y1: i.y,
			x2: a.x,
			y2: a.y,
			x: o.x,
			y: o.y
		});
	}
	return l !== 45 && v.push({ op: "close" }), v;
}
function $u(e, t, n, r, i) {
	let a = (t + r) / 2, o = (n + i) / 2, s = (r - t) / 2, c = (i - n) / 2, l = Zu, u = (t, n) => e(t, n), d = u(a + s, o), f = [{
		op: "move",
		x: d.x,
		y: d.y
	}], p = (e, t, n, r, i, a) => {
		let o = u(e, t), s = u(n, r), c = u(i, a);
		f.push({
			op: "cubic",
			x1: o.x,
			y1: o.y,
			x2: s.x,
			y2: s.y,
			x: c.x,
			y: c.y
		});
	};
	return p(a + s, o + c * l, a + s * l, o + c, a, o + c), p(a - s * l, o + c, a - s, o + c * l, a - s, o), p(a - s, o - c * l, a - s * l, o - c, a, o - c), p(a + s * l, o - c, a + s, o - c * l, a + s, o), f.push({ op: "close" }), f;
}
// src/ream/core/metafile/wmf.ts
var ed = 2596720087;
function td(e) {
	if (e.length < 18) return !1;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength);
	if (t.getUint32(0, !0) === ed) return !0;
	let n = t.getUint16(0, !0), r = t.getUint16(2, !0);
	return (n === 1 || n === 2) && r === 9;
}
var nd = /* @__PURE__ */ new Map([
	[2338, "pie"],
	[2096, "chord"],
	[2071, "arc"],
	[1049, "flood fill"],
	[1352, "flood fill"],
	[247, "palette"],
	[1574, "escape"],
	[765, "region"],
	[552, "region fill"],
	[1065, "region frame"],
	[298, "region invert"],
	[299, "region paint"]
]);
function rd(e) {
	if (!td(e)) throw Error("WMF: not a Windows metafile");
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint32(0, !0) === ed, r = n ? {
		left: t.getInt16(6, !0),
		top: t.getInt16(8, !0),
		right: t.getInt16(10, !0),
		bottom: t.getInt16(12, !0)
	} : void 0, i = [], a = /* @__PURE__ */ new Set(), o = [], s = (e) => {
		let t = o.indexOf(void 0);
		t >= 0 ? o[t] = e : o.push(e);
	}, c = [], l = bu(), u = {
		x: 0,
		y: 0,
		cx: 0,
		cy: 0
	}, d, f = (e) => {
		if (Su(l, wu(e))) return;
		d ??= {
			x: u.x,
			y: u.y
		};
		let t = d.x - u.x, n = d.y - u.y;
		i.push(t === 0 && n === 0 ? e : ad(e, t, n));
	}, p = () => {
		if (l.pen.style === "none") return;
		let e = Math.max(1, l.pen.widthLu);
		return {
			colorHex: l.pen.colorHex,
			widthPt: e,
			...l.pen.style === "solid" ? {} : { dash: l.pen.style === "dot" ? [e, 2 * e] : [4 * e, 3 * e] }
		};
	}, m = (e, t, n) => {
		if (e.length === 0) return;
		let r = {
			segments: e,
			fillRule: l.fillRule
		}, i = n ? p() : void 0, a = t && !l.brush.hollow ? l.brush.colorHex : void 0;
		(a !== void 0 || i) && f({
			kind: "path",
			paths: [r],
			...a === void 0 ? {} : { fillColorHex: a },
			...i ? { stroke: i } : {}
		});
	}, h = (e, t, n, r) => new x().moveTo(e, t).lineTo(n, t).lineTo(n, r).lineTo(e, r).close().build().segments, g = Lu(f), _ = (t) => {
		let n = Ou(e, v + t.dibAt);
		if (!n) {
			a.add("bitmap");
			return;
		}
		let r = t.src, i = r.x !== 0 || r.y !== 0 || r.w !== n.width || r.h !== n.height ? Mu(n, r.x, n.bottomUp === !0 ? n.height - r.y - r.h : r.y, r.w, r.h) : n;
		g.blit(i, {
			x: Math.min(t.dest.x, t.dest.x + t.dest.w),
			y: Math.min(t.dest.y, t.dest.y + t.dest.h),
			width: Math.abs(t.dest.w),
			height: Math.abs(t.dest.h)
		}, t.rop);
	}, v = n ? 22 : 0;
	v += 18;
	let y = 0;
	for (; v + 6 <= e.length && y++ < 5e5;) {
		let n = t.getUint32(v, !0), r = t.getUint16(v + 4, !0);
		if (n < 3 || v + n * 2 > e.length) break;
		let i = (e) => t.getInt16(v + 6 + e * 2, !0), d = (e) => t.getUint16(v + 6 + e * 2, !0), p = (e) => t.getUint32(v + 6 + e * 2, !0);
		switch (r) {
			case 0:
				v = e.length;
				continue;
			case 523:
				u = {
					...u,
					x: i(1),
					y: i(0)
				};
				break;
			case 524:
				u = {
					...u,
					cx: i(1),
					cy: i(0)
				};
				break;
			case 1046:
				l = {
					...l,
					clip: Cu(l, {
						bottom: i(0),
						right: i(1),
						top: i(2),
						left: i(3)
					})
				};
				break;
			case 30:
				c.push(xu(l));
				break;
			case 295:
				{
					let e = Math.max(1, -i(0));
					for (let t = 0; t < e && c.length > 0; t++) l = c.pop();
				}
				break;
			case 301:
				{
					let e = o[d(0)];
					e?.kind === "pen" ? l.pen = e : e?.kind === "brush" ? l.brush = e : e?.kind === "font" && (l.font = e);
				}
				break;
			case 496:
				o[d(0)] = void 0;
				break;
			case 247:
			case 322:
			case 505:
			case 1791:
				s({ kind: "other" });
				break;
			case 762:
				s({
					kind: "pen",
					style: sd(d(0)),
					widthLu: i(1),
					colorHex: Tu(p(3))
				});
				break;
			case 764:
				s({
					kind: "brush",
					colorHex: Tu(p(1)),
					hollow: d(0) === 1
				});
				break;
			case 763:
				s(cd(t, e, v + 6));
				break;
			case 258:
				l.bkOpaque = d(0) === 2;
				break;
			case 262:
				l.fillRule = d(0) === 2 ? "nonzero" : "evenodd";
				break;
			case 302:
				{
					let e = d(0);
					l.alignH = (e & 6) == 6 ? "center" : (e & 2) == 2 ? "right" : "left", l.alignBaseline = (e & 24) == 24;
				}
				break;
			case 521:
				l.textColorHex = Tu(p(0));
				break;
			case 513:
				l.bkColorHex = Tu(p(0));
				break;
			case 532:
				l.x = i(1), l.y = i(0);
				break;
			case 531:
				{
					let e = i(1), t = i(0);
					m([{
						op: "move",
						x: l.x,
						y: l.y
					}, {
						op: "line",
						x: e,
						y: t
					}], !1, !0), l.x = e, l.y = t;
				}
				break;
			case 1051:
				m(h(i(3), i(2), i(1), i(0)), !0, !0);
				break;
			case 1048:
				m($u((e, t) => ({
					x: e,
					y: t
				}), i(3), i(2), i(1), i(0)), !0, !0);
				break;
			case 1564:
				m(h(i(5), i(4), i(3), i(2)), !0, !0);
				break;
			case 1565:
				{
					let e = p(0), t = i(2), n = i(3), r = i(4), a = i(5), o = e === 66 ? "000000" : e === 16711778 ? "FFFFFF" : void 0, s = l.brush;
					o !== void 0 && (l.brush = {
						kind: "brush",
						colorHex: o,
						hollow: !1
					}), m(h(a, r, a + n, r + t), !0, !1), l.brush = s;
				}
				break;
			case 2368:
			case 2881:
			case 3907:
				{
					let e = p(0), t = r === 2368 ? {
						dib: 22,
						srcH: 4,
						srcW: 5,
						ySrc: 2,
						xSrc: 3,
						h: 4,
						w: 5,
						y: 6,
						x: 7
					} : r === 2881 ? {
						dib: 26,
						srcH: 2,
						srcW: 3,
						ySrc: 4,
						xSrc: 5,
						h: 6,
						w: 7,
						y: 8,
						x: 9
					} : {
						dib: 28,
						srcH: 3,
						srcW: 4,
						ySrc: 5,
						xSrc: 6,
						h: 7,
						w: 8,
						y: 9,
						x: 10
					};
					if (t.dib + 12 > n * 2) {
						let n = e === 66 ? "000000" : e === 16711778 ? "FFFFFF" : void 0, a = l.brush;
						n !== void 0 && (l.brush = {
							kind: "brush",
							colorHex: n,
							hollow: !1
						});
						let o = +(r === 2368), [s, c, u, d] = [
							i(t.h + o),
							i(t.w + o),
							i(t.y + o),
							i(t.x + o)
						];
						m(h(d, u, d + c, u + s), !0, !1), l.brush = a;
						break;
					}
					_({
						dibAt: t.dib,
						dest: {
							x: i(t.x),
							y: i(t.y),
							w: i(t.w),
							h: i(t.h)
						},
						src: {
							x: i(t.xSrc),
							y: i(t.ySrc),
							w: i(t.srcW),
							h: i(t.srcH)
						},
						rop: e
					});
				}
				break;
			case 804:
			case 805:
				{
					let e = d(0), n = ud(t, v + 8, e), i = r === 804;
					m(dd(n, i), i, !0);
				}
				break;
			case 1336:
				{
					let e = d(0), n = [];
					for (let r = 0; r < e; r++) n.push(t.getUint16(v + 8 + r * 2, !0));
					let r = v + 8 + e * 2, i = [];
					for (let e of n) i.push(...dd(ud(t, r, e), !0)), r += e * 4;
					m(i, !0, !0);
				}
				break;
			case 1313:
				{
					let t = d(0), n = ld(e, v + 8, t, !1), r = t + 1 >> 1;
					id(f, l, n, i(1 + r + 1), i(1 + r));
				}
				break;
			case 2610:
				{
					let t = i(0), n = i(1), r = d(2), a = !!(d(3) & 6), o = ld(e, v + 6 + (4 + (a ? 4 : 0)) * 2, r, !1);
					id(f, l, o, n, t);
				}
				break;
			default: {
				let e = nd.get(r);
				e && a.add(e);
			}
		}
		v += n * 2;
	}
	let b = r ?? {
		left: u.x,
		top: u.y,
		right: u.x + (u.cx || 1e3),
		bottom: u.y + (u.cy || 1e3)
	}, S = u.cy < 0 ? i.map((e) => od(e, b.top + b.bottom)) : i;
	return {
		left: Math.min(b.left, b.right),
		top: Math.min(b.top, b.bottom),
		width: Math.max(1, Math.abs(b.right - b.left)),
		height: Math.max(1, Math.abs(b.bottom - b.top)),
		prims: S,
		skipped: [...a]
	};
}
function id(e, n, r, i, a) {
	if (r.trim() === "") return;
	let o = Math.abs(n.font?.heightLu ?? 12), s = fd(r, n, i, a, o);
	if (s) for (let t of s) e(t);
	else e({
		kind: "text",
		text: t(r, n.font?.family),
		x: i,
		y: a,
		alignH: n.alignH,
		alignBaseline: n.alignBaseline,
		sizeLu: o,
		colorHex: n.textColorHex,
		...n.font?.family ? { fontFamily: n.font.family } : {},
		...n.font?.bold ? { bold: !0 } : {},
		...n.font?.italic ? { italic: !0 } : {},
		...n.font?.escapement ? { escapement: n.font.escapement } : {}
	});
}
function ad(e, t, n) {
	return e.kind === "text" || e.kind === "image" ? {
		...e,
		x: e.x + t,
		y: e.y + n
	} : {
		...e,
		paths: e.paths.map((e) => ({
			...e,
			segments: e.segments.map((e) => "x" in e ? {
				...e,
				x: e.x + t,
				y: e.y + n,
				..."x1" in e ? {
					x1: e.x1 + t,
					y1: e.y1 + n
				} : {},
				..."x2" in e ? {
					x2: e.x2 + t,
					y2: e.y2 + n
				} : {}
			} : e)
		}))
	};
}
function od(e, t) {
	let n = (e) => t - e;
	return e.kind === "text" ? {
		...e,
		y: n(e.y)
	} : e.kind === "image" ? {
		...e,
		y: n(e.y + e.height)
	} : {
		...e,
		paths: e.paths.map((e) => ({
			...e,
			segments: e.segments.map((e) => "x" in e ? {
				...e,
				y: n(e.y),
				..."y1" in e ? { y1: n(e.y1) } : {},
				..."y2" in e ? { y2: n(e.y2) } : {}
			} : e)
		}))
	};
}
function sd(e) {
	switch (e & 15) {
		case 1: return "dash";
		case 2: return "dot";
		case 3: return "dashdot";
		case 4: return "dashdotdot";
		case 5: return "none";
		default: return "solid";
	}
}
function cd(e, t, n) {
	let r = e.getInt16(n, !0), i = e.getInt16(n + 4, !0), a = e.getInt16(n + 8, !0), o = t[n + 10] !== 0, s = ld(t, n + 18, 32, !1).replace(/\0.*$/u, "");
	return {
		kind: "font",
		heightLu: r,
		...s ? { family: s } : {},
		...a >= 600 ? { bold: !0 } : {},
		...o ? { italic: !0 } : {},
		...i ? { escapement: i } : {}
	};
}
function ld(e, t, n, r) {
	let i = "";
	for (let a = 0; a < n; a++) {
		let n = t + (r ? a * 2 : a);
		if (n >= e.length) break;
		let o = r ? e[n] | (e[n + 1] ?? 0) << 8 : e[n];
		if (o === 0) break;
		i += String.fromCharCode(o);
	}
	return i;
}
function ud(e, t, n) {
	let r = [];
	for (let i = 0; i < n; i++) {
		let n = t + i * 4;
		if (n + 4 > e.byteLength) break;
		r.push({
			x: e.getInt16(n, !0),
			y: e.getInt16(n + 2, !0)
		});
	}
	return r;
}
function dd(e, t) {
	if (e.length === 0) return [];
	let n = [{
		op: "move",
		x: e[0].x,
		y: e[0].y
	}];
	for (let t = 1; t < e.length; t++) n.push({
		op: "line",
		x: e[t].x,
		y: e[t].y
	});
	return t && n.push({ op: "close" }), n;
}
function fd(e, t, n, r, i) {
	let a = xe(e, t.font?.family);
	if (!a) return;
	let o = i * a.length, s = t.alignH === "center" ? n - o / 2 : t.alignH === "right" ? n - o : n, c = t.alignBaseline ? r - i * .8 : r;
	return a.map((e, n) => ({
		kind: "path",
		paths: [y(e, s + n * i, c, i)],
		fillColorHex: t.textColorHex
	}));
}
// src/ream/core/metafile/svg.ts
var pd = [
	1,
	0,
	0,
	1,
	0,
	0
], md = new ct({
	ignoreAttributes: !1,
	attributeNamePrefix: "",
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	htmlEntities: !0,
	maxNestedTags: 1e3
}), hd = new TextDecoder("utf-8");
function gd(e) {
	if (e.length < 5) return !1;
	let t = hd.decode(e.subarray(0, Math.min(e.length, 4096)));
	return t.charCodeAt(0) === 65279 && (t = t.slice(1)), t = t.replace(/^(\s+|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>)*/i, ""), /^<(\w+:)?svg[\s>/]/.test(t);
}
function _d(e) {
	for (let t of Object.keys(e)) if (t !== ":@" && t !== "#text") return t;
}
function vd(e) {
	let t = e.indexOf(":");
	return t < 0 ? e : e.slice(t + 1);
}
function yd(e) {
	let t = _d(e), n = t ? e[t] : void 0;
	return Array.isArray(n) ? n : [];
}
function bd(e) {
	let t = e[":@"], n = {};
	if (!t || typeof t != "object") return n;
	for (let [e, r] of Object.entries(t)) typeof r == "string" && (n[e.startsWith("xlink:") ? e.slice(6) : e] = r);
	return n;
}
function xd(e) {
	let t = e["#text"];
	return typeof t == "string" ? t : typeof t == "number" ? String(t) : "";
}
var Sd = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g;
function Cd(e) {
	return e ? (e.match(Sd) ?? []).map(Number) : [];
}
var wd = {
	px: 1,
	pt: 4 / 3,
	pc: 16,
	mm: 96 / 25.4,
	cm: 96 / 2.54,
	in: 96
};
function Td(e, t, n = 16, r = 0) {
	if (e === void 0) return r;
	let i = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*([a-z%]*)\s*$/i.exec(e);
	if (!i) return r;
	let a = Number(i[1]), o = (i[2] ?? "").toLowerCase();
	return o === "%" ? a / 100 * t : o === "em" ? a * n : o === "ex" ? a * n * .5 : a * (wd[o] ?? 1);
}
function Ed(e, t) {
	return [
		e[0] * t[0] + e[2] * t[1],
		e[1] * t[0] + e[3] * t[1],
		e[0] * t[2] + e[2] * t[3],
		e[1] * t[2] + e[3] * t[3],
		e[0] * t[4] + e[2] * t[5] + e[4],
		e[1] * t[4] + e[3] * t[5] + e[5]
	];
}
function Dd(e) {
	let t = pd;
	if (!e) return t;
	let n = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
	for (let r = n.exec(e); r; r = n.exec(e)) {
		let e = Cd(r[2]), n = pd;
		switch (r[1]) {
			case "matrix":
				e.length >= 6 && (n = [
					e[0],
					e[1],
					e[2],
					e[3],
					e[4],
					e[5]
				]);
				break;
			case "translate":
				n = [
					1,
					0,
					0,
					1,
					e[0] ?? 0,
					e[1] ?? 0
				];
				break;
			case "scale":
				n = [
					e[0] ?? 1,
					0,
					0,
					e[1] ?? e[0] ?? 1,
					0,
					0
				];
				break;
			case "rotate": {
				let t = (e[0] ?? 0) * Math.PI / 180, r = [
					Math.cos(t),
					Math.sin(t),
					-Math.sin(t),
					Math.cos(t),
					0,
					0
				], i = e[1] ?? 0, a = e[2] ?? 0;
				n = Ed(Ed([
					1,
					0,
					0,
					1,
					i,
					a
				], r), [
					1,
					0,
					0,
					1,
					-i,
					-a
				]);
				break;
			}
			case "skewX":
				n = [
					1,
					0,
					Math.tan((e[0] ?? 0) * Math.PI / 180),
					1,
					0,
					0
				];
				break;
			case "skewY": n = [
				1,
				Math.tan((e[0] ?? 0) * Math.PI / 180),
				0,
				1,
				0,
				0
			];
		}
		t = Ed(t, n);
	}
	return t;
}
function Od(e, t, n) {
	return [e[0] * t + e[2] * n + e[4], e[1] * t + e[3] * n + e[5]];
}
function kd(e) {
	return Math.sqrt(Math.abs(e[0] * e[3] - e[1] * e[2])) || 1;
}
var Ad = {
	black: "000000",
	white: "FFFFFF",
	red: "FF0000",
	green: "008000",
	blue: "0000FF",
	yellow: "FFFF00",
	gray: "808080",
	grey: "808080",
	silver: "C0C0C0",
	maroon: "800000",
	purple: "800080",
	fuchsia: "FF00FF",
	magenta: "FF00FF",
	lime: "00FF00",
	olive: "808000",
	navy: "000080",
	teal: "008080",
	aqua: "00FFFF",
	cyan: "00FFFF",
	orange: "FFA500",
	darkgray: "A9A9A9",
	darkgrey: "A9A9A9",
	lightgray: "D3D3D3",
	lightgrey: "D3D3D3",
	dimgray: "696969",
	dimgrey: "696969",
	gainsboro: "DCDCDC",
	whitesmoke: "F5F5F5",
	steelblue: "4682B4",
	darkblue: "00008B",
	darkred: "8B0000",
	darkgreen: "006400",
	brown: "A52A2A",
	pink: "FFC0CB",
	gold: "FFD700",
	indigo: "4B0082",
	violet: "EE82EE",
	tomato: "FF6347",
	coral: "FF7F50",
	salmon: "FA8072",
	tan: "D2B48C",
	beige: "F5F5DC",
	ivory: "FFFFF0",
	khaki: "F0E68C",
	crimson: "DC143C",
	firebrick: "B22222",
	orangered: "FF4500",
	skyblue: "87CEEB",
	lightblue: "ADD8E6",
	slategray: "708090",
	slategrey: "708090",
	darkorange: "FF8C00",
	seagreen: "2E8B57",
	forestgreen: "228B22",
	royalblue: "4169E1"
}, jd = (e) => Math.max(0, Math.min(255, Math.round(e))).toString(16).padStart(2, "0");
function Md(e) {
	let t = e.trim();
	return t.endsWith("%") ? Number.parseFloat(t) / 100 * 255 : Number.parseFloat(t);
}
function Nd(e, t) {
	let n = e.trim().toLowerCase();
	if (n === "none" || n === "transparent") return null;
	if (n === "currentcolor") return t;
	if (n.startsWith("#")) {
		let e = n.slice(1);
		return /^[0-9a-f]{3,4}$/.test(e) ? {
			hex: (e[0] + e[0] + e[1] + e[1] + e[2] + e[2]).toUpperCase(),
			alpha: e.length === 4 ? Number.parseInt(e[3] + e[3], 16) / 255 : 1
		} : /^[0-9a-f]{6}([0-9a-f]{2})?$/.test(e) ? {
			hex: e.slice(0, 6).toUpperCase(),
			alpha: e.length === 8 ? Number.parseInt(e.slice(6), 16) / 255 : 1
		} : void 0;
	}
	let r = /^rgba?\(([^)]*)\)$/.exec(n);
	if (r) {
		let e = r[1].split(/[\s,/]+/).filter(Boolean);
		if (e.length < 3) return;
		let t = e[3] === void 0 ? 1 : e[3].endsWith("%") ? Number.parseFloat(e[3]) / 100 : Number(e[3]);
		return {
			hex: (jd(Md(e[0])) + jd(Md(e[1])) + jd(Md(e[2]))).toUpperCase(),
			alpha: Number.isFinite(t) ? t : 1
		};
	}
	let i = Ad[n];
	return i ? {
		hex: i,
		alpha: 1
	} : void 0;
}
function Pd(e, t) {
	if (t >= 1) return e;
	let n = (n) => jd(Number.parseInt(e.slice(n, n + 2), 16) * t + 255 * (1 - t));
	return (n(0) + n(2) + n(4)).toUpperCase();
}
var Fd = {
	fill: "black",
	stroke: "none",
	color: "black",
	strokeWidth: "1",
	fillOpacity: 1,
	strokeOpacity: 1,
	opacity: 1,
	fillRule: "nonzero",
	dash: "none",
	cap: "butt",
	join: "miter",
	fontSize: 16,
	fontFamily: "",
	fontWeight: "normal",
	fontStyle: "normal",
	anchor: "start",
	baseline: "auto",
	visible: !0
};
function Id(e) {
	let t = { ...e };
	for (let n of (e.style ?? "").split(";")) {
		let e = n.indexOf(":");
		if (e < 0) continue;
		let r = n.slice(0, e).trim().toLowerCase(), i = n.slice(e + 1).replace(/!important/i, "").trim();
		r && i && (t[r] = i);
	}
	return t;
}
function Ld(e, t) {
	if (e === void 0) return t;
	let n = e.trim().endsWith("%") ? Number.parseFloat(e) / 100 : Number.parseFloat(e);
	return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : t;
}
function Rd(e, t) {
	let n = t["font-size"] === void 0 ? e.fontSize : Td(t["font-size"], e.fontSize, e.fontSize, e.fontSize), r = t["font-weight"];
	return {
		fill: t.fill ?? e.fill,
		stroke: t.stroke ?? e.stroke,
		color: t.color ?? e.color,
		strokeWidth: t["stroke-width"] ?? e.strokeWidth,
		fillOpacity: Ld(t["fill-opacity"], e.fillOpacity),
		strokeOpacity: Ld(t["stroke-opacity"], e.strokeOpacity),
		opacity: e.opacity * Ld(t.opacity, 1),
		fillRule: t["fill-rule"] === "evenodd" ? "evenodd" : t["fill-rule"] === "nonzero" ? "nonzero" : e.fillRule,
		dash: t["stroke-dasharray"] ?? e.dash,
		cap: t["stroke-linecap"] ?? e.cap,
		join: t["stroke-linejoin"] ?? e.join,
		fontSize: n,
		fontFamily: t["font-family"] ?? e.fontFamily,
		fontWeight: r === "bolder" ? "bold" : r === "lighter" ? "normal" : r ?? e.fontWeight,
		fontStyle: t["font-style"] ?? e.fontStyle,
		anchor: t["text-anchor"] ?? e.anchor,
		baseline: t["dominant-baseline"] ?? t["alignment-baseline"] ?? e.baseline,
		visible: t.visibility === "hidden" || t.visibility === "collapse" ? !1 : t.visibility === "visible" || e.visible
	};
}
function zd(e) {
	let t = e.match(/[MmLlHhVvCcSsQqTtAaZz]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) ?? [], n = [], r = null, i = 0, a = 0, o = 0, s = 0, c = null, l = null, u = "", d = 0, f = () => Number(t[d++]), p = () => d < t.length && !/^[A-Za-z]$/.test(t[d]), m = () => (r || (r = [{
		op: "move",
		x: i,
		y: a
	}], n.push(r)), r), h = () => {
		let e = t[d];
		return e === "0" || e === "1" ? (d++, Number(e)) : (t[d] = e.slice(1), Number(e[0]));
	};
	for (; d < t.length;) {
		if (/^[A-Za-z]$/.test(t[d])) u = t[d++];
		else if (!u) break;
		let e = u === u.toLowerCase(), g = e ? i : 0, _ = e ? a : 0;
		switch (u.toUpperCase()) {
			case "M":
				i = g + f(), a = _ + f(), o = i, s = a, r = [{
					op: "move",
					x: i,
					y: a
				}], n.push(r), u = e ? "l" : "L", c = l = null;
				continue;
			case "L":
				i = g + f(), a = _ + f(), m().push({
					op: "line",
					x: i,
					y: a
				}), c = l = null;
				break;
			case "H":
				i = g + f(), m().push({
					op: "line",
					x: i,
					y: a
				}), c = l = null;
				break;
			case "V":
				a = _ + f(), m().push({
					op: "line",
					x: i,
					y: a
				}), c = l = null;
				break;
			case "C":
			case "S": {
				let e, t;
				u.toUpperCase() === "C" ? (e = g + f(), t = _ + f()) : (e = c ? 2 * i - c[0] : i, t = c ? 2 * a - c[1] : a);
				let n = g + f(), r = _ + f();
				i = g + f(), a = _ + f(), m().push({
					op: "cubic",
					x1: e,
					y1: t,
					x2: n,
					y2: r,
					x: i,
					y: a
				}), c = [n, r], l = null;
				break;
			}
			case "Q":
			case "T": {
				let e, t;
				u.toUpperCase() === "Q" ? (e = g + f(), t = _ + f()) : (e = l ? 2 * i - l[0] : i, t = l ? 2 * a - l[1] : a);
				let n = g + f(), r = _ + f();
				m().push({
					op: "cubic",
					x1: i + 2 / 3 * (e - i),
					y1: a + 2 / 3 * (t - a),
					x2: n + 2 / 3 * (e - n),
					y2: r + 2 / 3 * (t - r),
					x: n,
					y: r
				}), i = n, a = r, l = [e, t], c = null;
				break;
			}
			case "A": {
				let e = Math.abs(f()), t = Math.abs(f()), n = f(), r = h(), o = h(), s = g + f(), u = _ + f();
				m().push(...Bd(i, a, e, t, n, r === 1, o === 1, s, u)), i = s, a = u, c = l = null;
				break;
			}
			case "Z":
				r && r.push({ op: "close" }), i = o, a = s, r = null, c = l = null;
				continue;
			default:
				d++;
				continue;
		}
		p();
	}
	return n.filter((e) => e.length > 1);
}
function Bd(e, t, n, r, i, a, s, c, l) {
	if (e === c && t === l) return [];
	if (n === 0 || r === 0) return [{
		op: "line",
		x: c,
		y: l
	}];
	let u = i * Math.PI / 180, d = Math.cos(u), f = Math.sin(u), p = (e - c) / 2, m = (t - l) / 2, h = d * p + f * m, g = -f * p + d * m, _ = n, v = r, y = h * h / (_ * _) + g * g / (v * v);
	y > 1 && (_ *= Math.sqrt(y), v *= Math.sqrt(y));
	let b = _ * _ * v * v - _ * _ * g * g - v * v * h * h, x = _ * _ * g * g + v * v * h * h, S = (a === s ? -1 : 1) * Math.sqrt(Math.max(0, b / x)), C = S * _ * g / v, w = -S * v * h / _, T = d * C - f * w + (e + c) / 2, E = f * C + d * w + (t + l) / 2, D = (e, t, n, r) => Math.atan2(e * r - t * n, e * n + t * r), ee = D(1, 0, (h - C) / _, (g - w) / v), O = D((h - C) / _, (g - w) / v, (-h - C) / _, (-g - w) / v);
	return !s && O > 0 && (O -= 2 * Math.PI), s && O < 0 && (O += 2 * Math.PI), o(0, 0, _, v, ee, O).map((e) => {
		if (e.op !== "cubic") return e;
		let t = (e, t) => [T + d * e - f * t, E + f * e + d * t], [n, r] = t(e.x1, e.y1), [i, a] = t(e.x2, e.y2), [o, s] = t(e.x, e.y);
		return {
			op: "cubic",
			x1: n,
			y1: r,
			x2: i,
			y2: a,
			x: o,
			y: s
		};
	});
}
var Vd = .5522847498307936;
function Hd(e, t, n, r) {
	let i = n * Vd, a = r * Vd;
	return [
		{
			op: "move",
			x: e + n,
			y: t
		},
		{
			op: "cubic",
			x1: e + n,
			y1: t + a,
			x2: e + i,
			y2: t + r,
			x: e,
			y: t + r
		},
		{
			op: "cubic",
			x1: e - i,
			y1: t + r,
			x2: e - n,
			y2: t + a,
			x: e - n,
			y: t
		},
		{
			op: "cubic",
			x1: e - n,
			y1: t - a,
			x2: e - i,
			y2: t - r,
			x: e,
			y: t - r
		},
		{
			op: "cubic",
			x1: e + i,
			y1: t - r,
			x2: e + n,
			y2: t - a,
			x: e + n,
			y: t
		},
		{ op: "close" }
	];
}
function Ud(e, t, n, r, i, a) {
	let o = Math.min(i, n / 2), s = Math.min(a, r / 2);
	if (!(o > 0) || !(s > 0)) return [
		{
			op: "move",
			x: e,
			y: t
		},
		{
			op: "line",
			x: e + n,
			y: t
		},
		{
			op: "line",
			x: e + n,
			y: t + r
		},
		{
			op: "line",
			x: e,
			y: t + r
		},
		{ op: "close" }
	];
	let c = o * .44771525016920644, l = s * .44771525016920644, u = e + n, d = t + r;
	return [
		{
			op: "move",
			x: e + o,
			y: t
		},
		{
			op: "line",
			x: u - o,
			y: t
		},
		{
			op: "cubic",
			x1: u - c,
			y1: t,
			x2: u,
			y2: t + l,
			x: u,
			y: t + s
		},
		{
			op: "line",
			x: u,
			y: d - s
		},
		{
			op: "cubic",
			x1: u,
			y1: d - l,
			x2: u - c,
			y2: d,
			x: u - o,
			y: d
		},
		{
			op: "line",
			x: e + o,
			y: d
		},
		{
			op: "cubic",
			x1: e + c,
			y1: d,
			x2: e,
			y2: d - l,
			x: e,
			y: d - s
		},
		{
			op: "line",
			x: e,
			y: t + s
		},
		{
			op: "cubic",
			x1: e,
			y1: t + l,
			x2: e + c,
			y2: t,
			x: e + o,
			y: t
		},
		{ op: "close" }
	];
}
function Wd(e, t) {
	return e.map((e) => {
		if (e.op === "close") return e;
		if (e.op === "cubic") {
			let [n, r] = Od(t, e.x1, e.y1), [i, a] = Od(t, e.x2, e.y2), [o, s] = Od(t, e.x, e.y);
			return {
				op: "cubic",
				x1: n,
				y1: r,
				x2: i,
				y2: a,
				x: o,
				y: s
			};
		}
		let [n, r] = Od(t, e.x, e.y);
		return {
			op: e.op,
			x: n,
			y: r
		};
	});
}
function Gd(e, t, n, r) {
	let [i, a, o, s] = e;
	if (!(o > 0) || !(s > 0)) return pd;
	let c = t / o, l = n / s, u = (r ?? "xMidYMid meet").trim().split(/\s+/), d = u[0] ?? "xMidYMid", f = -i * c, p = -a * l;
	if (d !== "none") {
		let e = u[1] === "slice" ? Math.max(c, l) : Math.min(c, l);
		c = l = e;
		let r = t - o * e, m = n - s * e, h = d.includes("xMid") ? .5 : +!!d.includes("xMax"), g = d.includes("YMid") ? .5 : +!!d.includes("YMax");
		f = -i * e + r * h, p = -a * e + m * g;
	}
	return [
		c,
		0,
		0,
		l,
		f,
		p
	];
}
function Kd(e, t, n, r) {
	let i = Nd(t.color, {
		hex: "000000",
		alpha: 1
	}) ?? null, a, o = /^url\(\s*['"]?#([^'")\s]+)['"]?\s*\)\s*(.*)$/i.exec(e.trim());
	if (o ? (a = r.paintServers.get(o[1]), a ? r.skipped.add("gradient or pattern (painted in one colour)") : a = o[2] ? Nd(o[2], i) : null) : a = Nd(e, i), !a) return;
	let s = a.alpha * n;
	if (!(s <= .002)) return Pd(a.hex, s);
}
function qd(e, t, n, r) {
	if (!e || e === "none") return;
	let i = e.split(/[\s,]+/).filter(Boolean).map((e) => Td(e, Math.hypot(t.width, t.height) / Math.SQRT2, n) * r);
	if (!(!i.length || i.some((e) => !(e >= 0)) || i.every((e) => e === 0))) return i.length % 2 == 1 ? [...i, ...i] : i;
}
function Jd(e, t, n, r, i, a = !0) {
	if (!t.visible || e.length === 0) return;
	let o = a ? Kd(t.fill, t, t.fillOpacity * t.opacity, i) : void 0, s = Kd(t.stroke, t, t.strokeOpacity * t.opacity, i), c = kd(n), l = Td(t.strokeWidth, Math.hypot(r.width, r.height) / Math.SQRT2, t.fontSize, 1) * c, u = s !== void 0 && l > 0 ? {
		colorHex: s,
		widthPt: l,
		...t.cap === "round" || t.cap === "square" ? { cap: t.cap } : {},
		...t.join === "round" || t.join === "bevel" ? { join: t.join } : {},
		...(() => {
			let e = qd(t.dash, r, t.fontSize, c);
			return e ? { dash: e } : {};
		})()
	} : void 0;
	if (o === void 0 && u === void 0) return;
	let d = e.map((e) => ({
		segments: Wd(e, n),
		...t.fillRule === "evenodd" ? { fillRule: "evenodd" } : {}
	}));
	i.prims.push({
		kind: "path",
		paths: d,
		...o === void 0 ? {} : { fillColorHex: o },
		...u ? { stroke: u } : {}
	});
}
function Yd(e) {
	let t = Cd(e), n = [];
	for (let e = 0; e + 1 < t.length; e += 2) n.push([t[e], t[e + 1]]);
	return n;
}
function Xd(e, t, n) {
	if (e === void 0) return;
	let r = e.trim().split(/[\s,]+/)[0];
	return r === void 0 || r === "" ? void 0 : Td(r, t, n);
}
var Zd = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function Qd(e) {
	let t = e.replace(/[^A-Za-z0-9+/]/g, ""), n = new Uint8Array(Math.floor(t.length * 3 / 4)), r = 0, i = 0, a = 0;
	for (let e of t) i = i << 6 | Zd.indexOf(e), r += 6, r >= 8 && (r -= 8, n[a++] = i >> r & 255);
	return n.subarray(0, a);
}
function $d(e, t, n, r, i) {
	let a = [], o = 0, s = 0, c = (e, t) => {
		let n = Xd(e.x, r.width, t.fontSize), i = Xd(e.y, r.height, t.fontSize), a = Xd(e.dx, r.width, t.fontSize), c = Xd(e.dy, r.height, t.fontSize);
		return n !== void 0 && (o = n), i !== void 0 && (s = i), a !== void 0 && (o += a), c !== void 0 && (s += c), n !== void 0 || i !== void 0 || a !== void 0 || c !== void 0;
	}, l = (e, t, n) => {
		let r = bd(e), i = Rd(t, Id(r));
		(c(r, i) || n || a.length === 0) && a.push({
			x: o,
			y: s,
			text: "",
			style: i
		});
		for (let t of yd(e)) {
			let e = _d(t);
			if (e === void 0) {
				let e = a[a.length - 1];
				e.text += xd(t).replace(/\s+/g, " ");
			} else vd(e) === "tspan" && l(t, i, !1);
		}
	};
	l(e, t, !0);
	let u = kd(n), d = Math.atan2(n[1], n[0]);
	for (let e of a) {
		let t = e.text.trim(), r = e.style;
		if (!t || !r.visible || r.fontSize <= 0) continue;
		let a = Kd(r.fill, r, r.fillOpacity * r.opacity, i);
		if (a === void 0) continue;
		let o = r.baseline, s = o === "middle" || o === "central" ? .35 * r.fontSize : o === "hanging" || o === "text-before-edge" || o === "text-top" ? .8 * r.fontSize : o === "text-after-edge" || o === "ideographic" || o === "text-bottom" ? -.2 * r.fontSize : 0, [c, l] = Od(n, e.x, e.y + s), f = Number.parseInt(r.fontWeight, 10), p = r.fontFamily.split(",")[0]?.trim().replace(/^['"]|['"]$/g, "");
		i.prims.push({
			kind: "text",
			text: t,
			x: c,
			y: l,
			alignH: r.anchor === "middle" ? "center" : r.anchor === "end" ? "right" : "left",
			alignBaseline: !0,
			sizeLu: r.fontSize * u,
			colorHex: a,
			...p ? { fontFamily: p } : {},
			...r.fontWeight === "bold" || f >= 600 ? { bold: !0 } : {},
			...r.fontStyle === "italic" || r.fontStyle === "oblique" ? { italic: !0 } : {},
			...Math.abs(d) > 1e-6 ? { escapement: Math.round(-d * 1800 / Math.PI) } : {}
		});
	}
}
var ef = /* @__PURE__ */ new Set([
	"title",
	"desc",
	"metadata",
	"defs",
	"style",
	"script",
	"symbol",
	"marker"
]);
function tf(e, t) {
	let n = _d(e);
	if (n === void 0) return;
	let r = vd(n);
	if (r === "linearGradient" || r === "radialGradient" || r === "pattern") {
		let n = bd(e).id, r = yd(e).find((e) => {
			let t = _d(e);
			return t !== void 0 && vd(t) === "stop";
		});
		if (n && r) {
			let e = Id(bd(r)), i = Nd(e["stop-color"] ?? "black", null);
			i && t.paintServers.set(n, {
				hex: i.hex,
				alpha: i.alpha * Ld(e["stop-opacity"], 1)
			});
		}
	}
	for (let n of yd(e)) tf(n, t);
}
function nf(e, t, n, r, i) {
	let a = _d(e);
	if (a === void 0) return;
	let o = vd(a);
	if (ef.has(o) || o === "linearGradient" || o === "radialGradient" || o === "pattern") return;
	let s = Id(bd(e));
	if (s.display === "none") return;
	let c = Rd(t, s), l = s.transform ? Ed(n, Dd(s.transform)) : n;
	s["clip-path"] && s["clip-path"] !== "none" && i.skipped.add("clip-path"), s.mask && s.mask !== "none" && i.skipped.add("mask"), s.filter && s.filter !== "none" && i.skipped.add("filter");
	let u = c.fontSize, d = (e, t) => Td(s[e], t, u);
	switch (o) {
		case "svg": {
			let t = s.width === void 0 ? r.width : d("width", r.width), n = s.height === void 0 ? r.height : d("height", r.height), a = Cd(s.viewBox ?? s.viewbox), o = Ed(l, [
				1,
				0,
				0,
				1,
				d("x", r.width),
				d("y", r.height)
			]), u = a.length === 4 ? Ed(o, Gd(a, t, n, s.preserveAspectRatio)) : o, f = a.length === 4 ? {
				width: a[2],
				height: a[3]
			} : {
				width: t,
				height: n
			};
			for (let t of yd(e)) nf(t, c, u, f, i);
			return;
		}
		case "g":
		case "a":
			for (let t of yd(e)) nf(t, c, l, r, i);
			return;
		case "switch": {
			let t = yd(e).find((e) => _d(e) !== void 0);
			t && nf(t, c, l, r, i);
			return;
		}
		case "path":
			s.d && Jd(zd(s.d), c, l, r, i);
			return;
		case "rect": {
			let e = d("width", r.width), t = d("height", r.height);
			if (!(e > 0) || !(t > 0)) return;
			let n = s.rx !== void 0 && s.rx !== "auto" ? s.rx : void 0, a = s.ry !== void 0 && s.ry !== "auto" ? s.ry : void 0, o = n === void 0 ? a === void 0 ? 0 : Td(a, r.height, u) : Td(n, r.width, u), f = a === void 0 ? o : Td(a, r.height, u);
			Jd([Ud(d("x", r.width), d("y", r.height), e, t, o, f)], c, l, r, i);
			return;
		}
		case "circle": {
			let e = Td(s.r, Math.hypot(r.width, r.height) / Math.SQRT2, u);
			e > 0 && Jd([Hd(d("cx", r.width), d("cy", r.height), e, e)], c, l, r, i);
			return;
		}
		case "ellipse": {
			let e = d("rx", r.width), t = d("ry", r.height);
			e > 0 && t > 0 && Jd([Hd(d("cx", r.width), d("cy", r.height), e, t)], c, l, r, i);
			return;
		}
		case "line":
			Jd([[{
				op: "move",
				x: d("x1", r.width),
				y: d("y1", r.height)
			}, {
				op: "line",
				x: d("x2", r.width),
				y: d("y2", r.height)
			}]], c, l, r, i, !1);
			return;
		case "polyline":
		case "polygon": {
			let e = Yd(s.points);
			if (e.length < 2) return;
			let t = e.map(([e, t], n) => ({
				op: n === 0 ? "move" : "line",
				x: e,
				y: t
			}));
			o === "polygon" && t.push({ op: "close" }), Jd([t], c, l, r, i);
			return;
		}
		case "text":
			$d(e, c, l, r, i);
			return;
		case "image": {
			let e = s.href ?? "", t = /^data:image\/png;base64,(.*)$/is.exec(e.trim()), n = d("width", r.width), a = d("height", r.height);
			if (!t || !(n > 0) || !(a > 0)) {
				i.skipped.add(t ? "image without a size" : "image that is not an embedded PNG");
				return;
			}
			(Math.abs(l[1]) > 1e-9 || Math.abs(l[2]) > 1e-9) && i.skipped.add("turned image (drawn upright)");
			let [o, c] = Od(l, d("x", r.width), d("y", r.height));
			i.prims.push({
				kind: "image",
				x: o,
				y: c,
				width: n * Math.abs(l[0]),
				height: a * Math.abs(l[3]),
				png: Qd(t[1])
			});
			return;
		}
		default: i.skipped.add(o);
	}
}
function rf(e) {
	let t = hd.decode(e);
	t.charCodeAt(0) === 65279 && (t = t.slice(1));
	let n = md.parse(t).find((e) => {
		let t = _d(e);
		return t !== void 0 && vd(t) === "svg";
	});
	if (!n) throw Error("not an SVG document");
	let r = Id(bd(n)), i = Cd(r.viewBox ?? r.viewbox), a = i.length === 4 && i[2] > 0 && i[3] > 0, o = a ? i[2] : Td(r.width, 300, 16, 300) || 300, s = a ? i[3] : Td(r.height, 150, 16, 150) || 150, c = {
		prims: [],
		skipped: /* @__PURE__ */ new Set(),
		paintServers: /* @__PURE__ */ new Map()
	};
	tf(n, c);
	let l = Rd(Fd, r), u = r.transform ? Dd(r.transform) : pd, d = {
		width: o,
		height: s
	};
	for (let e of yd(n)) nf(e, l, u, d, c);
	return {
		left: a ? i[0] : 0,
		top: a ? i[1] : 0,
		width: o,
		height: s,
		prims: c.prims,
		skipped: [...c.skipped]
	};
}
// src/ream/core/line-breaker/knuth-plass.ts
var af = -1e4, of = 1e4, sf = 10, cf = 100, lf = 100, uf = 4, df = 200, ff = 0, pf = 1, mf = 2, hf = 3;
function gf(e) {
	return e < -.5 ? ff : e <= .5 ? pf : e <= 1 ? mf : hf;
}
function _f(e, t) {
	if (e.length === 0) return {
		breaks: [],
		ratios: []
	};
	let n = (e) => typeof t == "number" ? t : e < t.length ? t[e] : t[t.length - 1], r = {
		itemIndex: -1,
		line: 0,
		fitness: pf,
		totalWidth: 0,
		totalStretch: 0,
		totalShrink: 0,
		totalDemerits: 0,
		previous: null
	}, i = [r], a = (t) => {
		let n = e[t];
		if (n.type === "penalty" && n.penalty < 1e4) return !0;
		if (n.type === "glue") {
			let n = e[t - 1];
			return !!n && n.type === "box";
		}
		return !1;
	}, o = Array(e.length + 1), s = Array(e.length + 1), c = Array(e.length + 1);
	o[0] = 0, s[0] = 0, c[0] = 0;
	for (let t = 0; t < e.length; t++) {
		let n = e[t], r = n.type === "penalty" ? 0 : n.width, i = n.type === "box" ? 0 : n.stretch ?? 0, a = n.type === "glue" ? n.shrink : 0;
		o[t + 1] = o[t] + r, s[t + 1] = s[t] + i, c[t + 1] = c[t] + a;
	}
	let l = (t, n) => {
		let r = t.itemIndex + 1, i = o[n] - o[r], a = s[n] - s[r], l = c[n] - c[r], u = e[n];
		return u.type === "penalty" && (i += u.width), {
			width: i,
			stretch: a,
			shrink: l
		};
	}, u = (e, t) => e.width < t ? e.stretch > 0 ? (t - e.width) / e.stretch : Infinity : e.width > t ? e.shrink > 0 ? (t - e.width) / e.shrink : -Infinity : 0, d = (e, t, n) => {
		let r = 100 * Math.abs(e) ** 3, i;
		return i = t >= 0 && t < 1e4 ? (sf + r + t) ** 2 : t > -1e4 && t < 0 ? (sf + r) ** 2 - t * t : (sf + r) ** 2, i;
	};
	for (let t = 0; t < e.length; t++) {
		if (!a(t)) continue;
		let f = e[t], p = f.type === "penalty" ? f.penalty : 0, m = [], h = /* @__PURE__ */ new Map();
		for (let r of i) {
			let i = n(r.line), a = u(l(r, t), i), g = p <= af;
			if (a < -1 && !g) continue;
			g || m.push(r);
			let _ = a < -1 ? -1 : g && a > uf ? uf : a, v = gf(_), y = d(_, p, null);
			if (Math.abs(v - r.fitness) > 1 && (y += cf), f.type === "penalty" && f.flagged) {
				let t = r.itemIndex >= 0 ? e[r.itemIndex] : null;
				t && t.type === "penalty" && t.flagged && (y += lf);
			}
			y += r.totalDemerits;
			let b = `${r.line + 1}:${v}`, x = h.get(b);
			(!x || y < x.totalDemerits) && h.set(b, {
				itemIndex: t,
				line: r.line + 1,
				fitness: v,
				totalWidth: o[t + 1],
				totalStretch: s[t + 1],
				totalShrink: c[t + 1],
				totalDemerits: y,
				previous: r
			});
		}
		i = m;
		for (let e of h.values()) i.push(e);
		i.length === 0 ? i = [{
			itemIndex: t,
			line: 1,
			fitness: pf,
			totalWidth: o[t + 1],
			totalStretch: s[t + 1],
			totalShrink: c[t + 1],
			totalDemerits: 0,
			previous: r
		}] : i.length > df && (i.sort((e, t) => e.totalDemerits - t.totalDemerits), i.length = df);
	}
	let f = null;
	for (let e of i) (!f || e.totalDemerits < f.totalDemerits) && (f = e);
	if (!f) return {
		breaks: [],
		ratios: []
	};
	let p = [], m = [], h = f;
	for (; h.previous;) {
		p.unshift(h.itemIndex);
		let e = h.previous, t = n(e.line), r = u(l(e, h.itemIndex), t);
		m.unshift(r < -1 ? -1 : r), h = e;
	}
	return {
		breaks: p,
		ratios: m
	};
}
// src/ream/core/line-breaker/greedy.ts
function vf(e, t) {
	if (e.length === 0) return [];
	let n = (e) => typeof t == "number" ? t : t[Math.min(e, t.length - 1)], r = Array(e.length + 1);
	r[0] = 0;
	for (let t = 0; t < e.length; t++) {
		let n = e[t];
		r[t + 1] = r[t] + (n.type === "penalty" ? 0 : n.width);
	}
	let i = (t, n) => {
		let i = r[n] - r[t], a = e[n];
		return a.type === "penalty" && (i += a.width), i;
	}, a = (t) => {
		let n = e[t];
		if (n.type === "penalty") return n.penalty < of;
		if (n.type === "glue") {
			let n = e[t - 1];
			return !!n && n.type === "box";
		}
		return !1;
	}, o = [], s = 0, c = 0, l = -1, u = 0;
	for (; u < e.length;) {
		if (!a(u)) {
			u++;
			continue;
		}
		let t = e[u], r = t.type === "penalty" && t.penalty <= -1e4, d = i(s, u) <= n(c);
		!d && l >= 0 ? (o.push(l), s = l + 1, c++, l = -1) : r ? (o.push(u), s = u + 1, c++, l = -1, u++) : (d ? l = u : (o.push(u), s = u + 1, c++, l = -1), u++);
	}
	return o;
}
// src/ream/core/line-breaker/cjk.ts
function yf(e) {
	return e >= 11904 && e <= 12031 || e >= 12288 && e <= 12351 || e >= 12352 && e <= 12543 || e >= 13312 && e <= 19903 || e >= 19968 && e <= 40959 || e >= 63744 && e <= 64255 || e >= 65280 && e <= 65519 || e >= 131072 && e <= 262143;
}
var bf = new Set([..."、。，．！？：；」』】）〕〉》｝〞〟｣‐・…‥ー〜々ゝゞ", ..."ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ"].map((e) => e.codePointAt(0))), xf = new Set([..."（｛「『【〔〈《〝｟"].map((e) => e.codePointAt(0)));
function Sf(e) {
	return bf.has(e);
}
function Cf(e) {
	return xf.has(e);
}
var wf = new Set([..."),.:;!?]}%"].map((e) => e.codePointAt(0))), Tf = new Set([..."([{"].map((e) => e.codePointAt(0)));
function Ef(e) {
	let t = !1;
	for (let n of e) if (yf(n.codePointAt(0))) {
		t = !0;
		break;
	}
	if (!t) return [e];
	let n = [], r = "";
	for (let t of e) yf(t.codePointAt(0)) ? (r &&= (n.push(r), ""), n.push(t)) : r += t;
	return r && n.push(r), n;
}
function Df(e, t) {
	return !(!yf(e) && !yf(t) || Cf(e) || Sf(t) || Tf.has(e) || wf.has(t));
}
// src/ream/core/numbering/state.ts
function Of(e, t) {
	let n = e.abstractNums.get(t.abstractNumId);
	if (!n || !t.levelOverrides || t.levelOverrides.size === 0) return n;
	let r = kf.get(t);
	if (r) return r;
	let i = new Map(n.levels);
	for (let [e, n] of t.levelOverrides) i.set(e, n);
	let a = {
		id: n.id,
		levels: i
	};
	return kf.set(t, a), a;
}
var kf = /* @__PURE__ */ new WeakMap(), Af = class {
	counters = /* @__PURE__ */ new Map();
	restarted = /* @__PURE__ */ new Set();
	resolveMarker(e, t) {
		let n = e.numInstances.get(t.numId);
		if (!n) return null;
		let r = Of(e, n);
		if (!r) return null;
		let i = r.levels.get(t.ilvl);
		if (!i) return null;
		let a = this.counters.get(n.abstractNumId);
		a || (a = Array(9).fill(void 0), this.counters.set(n.abstractNumId, a));
		for (let e = t.ilvl + 1; e < a.length; e++) a[e] = void 0;
		let o = (e, t) => n.startOverrides?.get(e) ?? t ?? 0, s = `${t.numId}:${String(t.ilvl)}`, c = n.startOverrides?.get(t.ilvl);
		if (c !== void 0 && !this.restarted.has(s)) this.restarted.add(s), a[t.ilvl] = c;
		else {
			let e = a[t.ilvl];
			a[t.ilvl] = e === void 0 ? o(t.ilvl, i.start) : e + 1;
		}
		return jf(r, i, a.map((e, t) => e ?? o(t, r.levels.get(t)?.start)));
	}
};
function jf(e, t, n) {
	return t.format === "bullet" ? Zf(t.lvlText) : t.lvlText.replace(/%(\d)/g, (r, i) => {
		let a = Number(i) - 1, o = e.levels.get(a), s = n[a] ?? 0;
		return Mf(t.isLegal === !0 && a !== t.ilvl ? "decimal" : o?.format ?? "decimal", s);
	});
}
function Mf(e, t) {
	if (t < 0) return "";
	switch (e) {
		case "decimal": return String(t);
		case "decimalZero": return t < 10 ? `0${String(t)}` : String(t);
		case "decimalFullWidth": return Kf(t, Gf);
		case "ordinal": return `${String(t)}${Jf(t)}`;
		case "lowerLetter": return t === 0 ? "" : Yf(t).toLowerCase();
		case "upperLetter": return t === 0 ? "" : Yf(t);
		case "lowerRoman": return t === 0 ? "" : Xf(t).toLowerCase();
		case "upperRoman": return t === 0 ? "" : Xf(t);
		case "ideographTraditional": return t === 0 ? "" : t <= Uf.length ? Uf[t - 1] : String(t);
		case "ideographZodiac": return t === 0 ? "" : t <= Wf.length ? Wf[t - 1] : String(t);
		case "ideographDigital":
		case "koreanDigital2": return Kf(t, zf);
		case "ideographLegalTraditional": return qf(t, Vf, Hf, !1);
		case "chineseCounting":
		case "chineseCountingThousand":
		case "japaneseCounting":
		case "koreanCounting":
		case "taiwaneseCounting":
		case "taiwaneseCountingThousand": return qf(t, zf, Bf, !0);
		case "hebrew1": return t === 0 ? "" : Lf(t);
		case "hebrew2": return t === 0 ? "" : If[(t - 1) % If.length];
		case "decimalEnclosedCircle": return t >= 1 && t <= 20 ? String.fromCodePoint(9311 + t) : String(t);
		case "chicago": return t < 1 ? "" : Rf[(t - 1) % Rf.length].repeat(Math.floor((t - 1) / Rf.length) + 1);
		default: return "";
	}
}
var Nf = [
	"",
	"א",
	"ב",
	"ג",
	"ד",
	"ה",
	"ו",
	"ז",
	"ח",
	"ט"
], Pf = [
	"",
	"י",
	"כ",
	"ל",
	"מ",
	"נ",
	"ס",
	"ע",
	"פ",
	"צ"
], Ff = [
	"",
	"ק",
	"ר",
	"ש",
	"ת"
], If = [
	"א",
	"ב",
	"ג",
	"ד",
	"ה",
	"ו",
	"ז",
	"ח",
	"ט",
	"י",
	"כ",
	"ל",
	"מ",
	"נ",
	"ס",
	"ע",
	"פ",
	"צ",
	"ק",
	"ר",
	"ש",
	"ת"
];
function Lf(e) {
	let t = e, n = "";
	for (; t >= 400;) n += "ת", t -= 400;
	return n += Ff[Math.floor(t / 100)] ?? "", t %= 100, t === 15 || t === 16 ? n += t === 15 ? "טו" : "טז" : (n += Pf[Math.floor(t / 10)] ?? "", n += Nf[t % 10] ?? ""), n;
}
var Rf = [
	"*",
	"†",
	"‡",
	"§"
], zf = [
	"零",
	"一",
	"二",
	"三",
	"四",
	"五",
	"六",
	"七",
	"八",
	"九"
], Bf = [
	"",
	"十",
	"百",
	"千"
], Vf = [
	"零",
	"壹",
	"貳",
	"參",
	"肆",
	"伍",
	"陸",
	"柒",
	"捌",
	"玖"
], Hf = [
	"",
	"拾",
	"佰",
	"仟"
], Uf = [
	"甲",
	"乙",
	"丙",
	"丁",
	"戊",
	"己",
	"庚",
	"辛",
	"壬",
	"癸"
], Wf = [
	"子",
	"丑",
	"寅",
	"卯",
	"辰",
	"巳",
	"午",
	"未",
	"申",
	"酉",
	"戌",
	"亥"
], Gf = [
	"０",
	"１",
	"２",
	"３",
	"４",
	"５",
	"６",
	"７",
	"８",
	"９"
];
function Kf(e, t) {
	return String(e).split("").map((e) => t[Number(e)] ?? e).join("");
}
function qf(e, t, n, r) {
	if (e >= 10 ** n.length) return String(e);
	let i = String(e).split("").map(Number), a = "";
	return i.forEach((e, o) => {
		let s = i.length - 1 - o;
		if (e === 0) {
			a.length > 0 && !a.endsWith(t[0]) && i.slice(o).some((e) => e > 0) && (a += t[0]);
			return;
		}
		let c = r && e === 1 && s === 1 && o === 0 ? "" : t[e];
		a += c + n[s];
	}), a;
}
function Jf(e) {
	let t = e % 100;
	if (t >= 11 && t <= 13) return "th";
	switch (e % 10) {
		case 1: return "st";
		case 2: return "nd";
		case 3: return "rd";
		default: return "th";
	}
}
function Yf(e) {
	let t = "", n = e;
	for (; n > 0;) n--, t = String.fromCharCode(65 + n % 26) + t, n = Math.floor(n / 26);
	return t;
}
function Xf(e) {
	let t = [
		[1e3, "M"],
		[900, "CM"],
		[500, "D"],
		[400, "CD"],
		[100, "C"],
		[90, "XC"],
		[50, "L"],
		[40, "XL"],
		[10, "X"],
		[9, "IX"],
		[5, "V"],
		[4, "IV"],
		[1, "I"]
	], n = "", r = e;
	for (let [e, i] of t) for (; r >= e;) n += i, r -= e;
	return n;
}
function Zf(e) {
	if (e.length === 0) return "•";
	let t = e.codePointAt(0);
	return t >= 57344 && t <= 63743 ? "•" : e;
}
// src/ream/core/numbering/apply.ts
var Qf = 11, $f = "­";
function ep(e, t, n) {
	if (!t || t.abstractNums.size === 0) return e.map((e) => e);
	let i = new Af(), a = (e) => e.properties.numbering ?? (n ? r(e.properties, n).numbering : void 0), o = (e) => {
		if (e.properties.sectionBreak === !0 && e.runs.every((e) => e.text === "")) return e;
		let n = a(e);
		if (!n) return e;
		let r = i.resolveMarker(t, n);
		if (r === null) return e;
		let o = t.numInstances.get(n.numId), s = (o ? Of(t, o) : void 0)?.levels.get(n.ilvl), c = s?.picBullet, l = s?.runProperties.fontSizePt ?? e.properties.runProperties?.fontSizePt ?? Qf, u = c ? Math.min(1, l / Math.max(1, c.heightPt)) : 1, d = s?.suffix ?? "tab", f = c ? [{
			text: "",
			properties: {},
			listMarker: !0,
			inlineImage: {
				resource: c.resource,
				width: B(c.widthPt * u),
				height: B(c.heightPt * u)
			}
		}, ...d === "tab" ? [{
			text: "	",
			properties: {},
			listMarker: !0
		}] : []] : [{
			text: `${r.replaceAll($f, "-")}${d === "tab" ? "	" : ""}`,
			properties: v(e.properties.runProperties ?? {}, s?.runProperties ?? {}),
			listMarker: !0
		}];
		d === "space" && f.push({
			text: " ",
			properties: f[0].properties,
			listMarker: !0,
			listMarkerSpace: !0
		});
		let p = tp(e.properties, s?.paragraphProperties);
		return {
			...e,
			properties: p,
			runs: [...f, ...e.runs]
		};
	}, s = (e) => e.kind === "paragraph" ? {
		kind: "paragraph",
		paragraph: o(e.paragraph)
	} : e.kind === "image" || e.kind === "shape" || e.kind === "chart" ? e : {
		kind: "table",
		table: {
			...e.table,
			rows: e.table.rows.map((e) => ({
				...e,
				cells: e.cells.map((e) => ({
					...e,
					content: e.content.map(s)
				}))
			}))
		}
	};
	return e.map(s);
}
function tp(e, t) {
	if (!t) return e;
	let n = { ...e };
	return n.indentLeft === void 0 && t.indentLeft !== void 0 && (n.indentLeft = t.indentLeft), n.indentRight === void 0 && t.indentRight !== void 0 && (n.indentRight = t.indentRight), n.indentFirstLine === void 0 && t.indentFirstLine !== void 0 && (n.indentFirstLine = t.indentFirstLine), n;
}
function np(e, t, n) {
	if (!e || e.size === 0) return /* @__PURE__ */ new Map();
	if (!t || t.abstractNums.size === 0) return e;
	let r = /* @__PURE__ */ new Map();
	for (let [i, a] of e) r.set(i, ep(a, t, n));
	return r;
}
// src/ream/layout/math-layout.ts
var rp = .72, ip = .2, ap = .26, op = .045, sp = .15, cp = .12, lp = .7;
function up(e) {
	return {
		bold: e === "bold" || e === "boldItalic",
		italic: e === "italic" || e === "boldItalic"
	};
}
var dp = (e, t) => t ? e ? "boldItalic" : "bold" : e ? "italic" : "regular";
function fp(e) {
	return /[A-Za-z]/.test(e) || e >= "α" && e <= "ω" || e >= "Α" && e <= "Ω";
}
function pp(e, t) {
	let n = t.bold ?? !1;
	return dp(t.nor ? !1 : t.italic ?? fp(e), n);
}
function mp(e, t, n) {
	switch (e.type) {
		case "run": return yp(e, t, n);
		case "row": return bp(e, t, n);
		case "fraction": return xp(e, t, n);
		case "script": return Sp(e, t, n);
		case "radical": return Cp(e, t, n);
		case "nary": return Op(e, t, n);
		case "func": return kp(e, t, n);
		case "limit": return Ap(e, t, n);
		case "delimiter": return Mp(e, t, n);
		case "matrix": return Np(e, t, n);
		case "eqArr": return Pp(e, t, n);
		case "accent": return Fp(e, t, n);
		case "bar": return Lp(e, t, n);
		case "groupChr": return Rp(e, t, n);
		default: return hp();
	}
}
var hp = () => ({
	width: 0,
	ascent: 0,
	descent: 0,
	items: []
}), gp = /* @__PURE__ */ new Set([
	"+",
	"−",
	"-",
	"±",
	"∓",
	"×",
	"÷",
	"⋅",
	"∗",
	"⊕",
	"⊗",
	"∘"
]), _p = /* @__PURE__ */ new Set([
	"=",
	"≠",
	"<",
	">",
	"≤",
	"≥",
	"≈",
	"≡",
	"≅",
	"∝",
	"→",
	"←",
	"↔",
	"∈",
	"∉",
	"⊂",
	"⊃",
	"⊆",
	"⊇",
	"≪",
	"≫"
]);
function vp(e, t, n) {
	return (gp.has(e) || _p.has(e)) && t > 0 && t < n - 1;
}
function yp(e, t, n) {
	let r = t.sizePt, i = [...e.text];
	if (i.length === 0) return hp();
	let a = .2 * r, o = [], s = 0, c = 0;
	for (; c < i.length;) {
		let t = pp(i[c], e);
		if (vp(i[c], c, i.length)) {
			s += a, o.push({
				kind: "glyph",
				x: s,
				y: 0,
				text: i[c],
				variant: t,
				sizePt: r
			}), s += n(i[c], r, t) + a, c++;
			continue;
		}
		let l = "", u = c;
		for (; u < i.length && pp(i[u], e) === t && !vp(i[u], u, i.length);) l += i[u], u++;
		o.push({
			kind: "glyph",
			x: s,
			y: 0,
			text: l,
			variant: t,
			sizePt: r
		}), s += n(l, r, t), c = u;
	}
	return {
		width: s,
		ascent: r * rp,
		descent: r * ip,
		items: o
	};
}
function bp(e, t, n) {
	let r = 0, i = 0, a = 0, o = [];
	for (let s of e.children) {
		let e = mp(s, t, n);
		for (let t of zp(e.items, r, 0)) o.push(t);
		r += e.width, i = Math.max(i, e.ascent), a = Math.max(a, e.descent);
	}
	return {
		width: r,
		ascent: i,
		descent: a,
		items: o
	};
}
function xp(e, t, n) {
	let r = t.sizePt, i = mp(e.num, t, n), a = mp(e.den, t, n), o = cp * r, s = Math.max(i.width, a.width) + 2 * o, c = Math.max(op * r, .5), l = ap * r, u = sp * r, d = [], f = l + c / 2 + u + i.descent, p = (s - i.width) / 2;
	for (let e of zp(i.items, p, f)) d.push(e);
	let m = l - c / 2 - u - a.ascent, h = (s - a.width) / 2;
	for (let e of zp(a.items, h, m)) d.push(e);
	return e.barless || d.push({
		kind: "rule",
		x: o * .5,
		y: l - c / 2,
		w: s - o,
		h: c
	}), {
		width: s,
		ascent: f + i.ascent,
		descent: -(m - a.descent),
		items: d
	};
}
function Sp(e, t, n) {
	let r = t.sizePt, i = r * lp, a = mp(e.base, t, n), o = e.sup ? mp(e.sup, { sizePt: i }, n) : void 0, s = e.sub ? mp(e.sub, { sizePt: i }, n) : void 0, c = .05 * r, l = Math.max(o?.width ?? 0, s?.width ?? 0), u = e.pre ? l + c : 0, d = e.pre ? 0 : a.width + c, f = [...zp(a.items, u, 0)], p = a.ascent, m = a.descent;
	if (o) {
		let e = Math.max(a.ascent - .25 * i, .45 * r);
		for (let t of zp(o.items, d, e)) f.push(t);
		p = Math.max(p, e + o.ascent);
	}
	if (s) {
		let e = Math.max(a.descent + .2 * i, .18 * r);
		for (let t of zp(s.items, d, -e)) f.push(t);
		m = Math.max(m, e + s.descent);
	}
	return {
		width: a.width + c + l,
		ascent: p,
		descent: m,
		items: f
	};
}
function Cp(e, t, n) {
	let r = t.sizePt, i = mp(e.radicand, t, n), a = Math.max(.05 * r, .6), o = .12 * r, s = i.ascent, c = i.descent, l = s + c, u = s + o, d = Math.max(.5 * r, l * .45), f = -c - a * .5, p = .12 * r, m = [], h = 0;
	if (e.degree) {
		let t = mp(e.degree, { sizePt: r * .5 }, n);
		h = t.width;
		for (let e of zp(t.items, 0, u * .35)) m.push(e);
	}
	let g = h, _ = [
		{
			op: "move",
			x: g,
			y: u - l * .5
		},
		{
			op: "line",
			x: g + d * .45,
			y: f
		},
		{
			op: "line",
			x: g + d * .85,
			y: u
		},
		{
			op: "line",
			x: g + d + i.width + p,
			y: u
		}
	];
	m.push({
		kind: "path",
		segments: _,
		strokeWidthPt: Math.max(a, .8)
	});
	for (let e of zp(i.items, g + d, 0)) m.push(e);
	return {
		width: h + d + i.width + p,
		ascent: u + a,
		descent: c + a,
		items: m
	};
}
var wp = .28, Tp = /* @__PURE__ */ new Set([
	"∑",
	"∏",
	"∐",
	"⋃",
	"⋂",
	"⋁",
	"⋀",
	"⨀",
	"⨁",
	"⨂"
]);
function Ep(e, t, n) {
	let r = wp * t;
	if (e === "∑") {
		let e = t * .75, n = r + e, i = r - e, a = t * .85, o = [
			{
				op: "move",
				x: a,
				y: n
			},
			{
				op: "line",
				x: 0,
				y: n
			},
			{
				op: "line",
				x: a * .52,
				y: r
			},
			{
				op: "line",
				x: 0,
				y: i
			},
			{
				op: "line",
				x: a,
				y: i
			}
		];
		return Dp(a + t * .08, n, i, o, Math.max(t * .075, 1));
	}
	if (e === "∏") {
		let e = t * .75, n = r + e, i = r - e, a = t * .9, o = [
			{
				op: "move",
				x: 0,
				y: n
			},
			{
				op: "line",
				x: a,
				y: n
			},
			{
				op: "move",
				x: a * .22,
				y: n
			},
			{
				op: "line",
				x: a * .22,
				y: i
			},
			{
				op: "move",
				x: a * .78,
				y: n
			},
			{
				op: "line",
				x: a * .78,
				y: i
			}
		];
		return Dp(a + t * .08, n, i, o, Math.max(t * .08, 1));
	}
	if (e === "∫" || e === "∮") {
		let e = t * .95, n = r + e, i = r - e, a = t * .5, o = [
			{
				op: "move",
				x: a * .72,
				y: n
			},
			{
				op: "cubic",
				x1: a * .2,
				y1: n,
				x2: a * .78,
				y2: r,
				x: a * .42,
				y: r
			},
			{
				op: "cubic",
				x1: a * .06,
				y1: r,
				x2: a * .64,
				y2: i,
				x: a * .12,
				y: i
			}
		];
		return Dp(a + t * .06, n, i, o, Math.max(t * .06, .9));
	}
	let i = t * 1.4;
	return {
		width: n(e, i, "regular"),
		ascent: i * rp,
		descent: i * ip,
		items: [{
			kind: "glyph",
			x: 0,
			y: 0,
			text: e,
			variant: "regular",
			sizePt: i
		}]
	};
}
function Dp(e, t, n, r, i) {
	return {
		width: e,
		ascent: t,
		descent: -n,
		items: [{
			kind: "path",
			segments: r,
			strokeWidthPt: i
		}]
	};
}
function Op(e, t, n) {
	let r = t.sizePt, i = Ep(e.op, r, n), a = r * lp, o = e.sub ? mp(e.sub, { sizePt: a }, n) : void 0, s = e.sup ? mp(e.sup, { sizePt: a }, n) : void 0, c = mp(e.body, t, n), l = e.limLoc === "undOvr" || e.limLoc === void 0 && Tp.has(e.op), u = [], d = i.ascent, f = i.descent, p;
	if (l) {
		let e = Math.max(i.width, o?.width ?? 0, s?.width ?? 0);
		for (let t of zp(i.items, (e - i.width) / 2, 0)) u.push(t);
		let t = .06 * r;
		if (s) {
			let n = i.ascent + t + s.descent;
			for (let t of zp(s.items, (e - s.width) / 2, n)) u.push(t);
			d = Math.max(d, n + s.ascent);
		}
		if (o) {
			let n = -(i.descent + t + o.ascent);
			for (let t of zp(o.items, (e - o.width) / 2, n)) u.push(t);
			f = Math.max(f, -(n - o.descent));
		}
		p = e;
	} else {
		for (let e of i.items) u.push(e);
		let e = i.width + .02 * r, t = 0;
		if (s) {
			let n = i.ascent - .4 * a;
			for (let t of zp(s.items, e, n)) u.push(t);
			d = Math.max(d, n + s.ascent), t = Math.max(t, s.width);
		}
		if (o) {
			let n = -i.descent + .2 * a - o.ascent;
			for (let t of zp(o.items, e, n)) u.push(t);
			f = Math.max(f, -(n - o.descent)), t = Math.max(t, o.width);
		}
		p = i.width + .02 * r + t;
	}
	let m = p + .12 * r;
	for (let e of zp(c.items, m, 0)) u.push(e);
	return {
		width: m + c.width,
		ascent: Math.max(d, c.ascent),
		descent: Math.max(f, c.descent),
		items: u
	};
}
function kp(e, t, n) {
	let r = mp(e.name, t, n), i = mp(e.body, t, n), a = .16 * t.sizePt, o = [...r.items, ...zp(i.items, r.width + a, 0)];
	return {
		width: r.width + a + i.width,
		ascent: Math.max(r.ascent, i.ascent),
		descent: Math.max(r.descent, i.descent),
		items: o
	};
}
function Ap(e, t, n) {
	let r = t.sizePt, i = mp(e.base, t, n), a = mp(e.lim, { sizePt: r * lp }, n), o = Math.max(i.width, a.width), s = [...zp(i.items, (o - i.width) / 2, 0)], c = .08 * r, l = i.ascent, u = i.descent;
	if (e.pos === "low") {
		let e = -(i.descent + c + a.ascent);
		for (let t of zp(a.items, (o - a.width) / 2, e)) s.push(t);
		u = -(e - a.descent);
	} else {
		let e = i.ascent + c + a.descent;
		for (let t of zp(a.items, (o - a.width) / 2, e)) s.push(t);
		l = e + a.ascent;
	}
	return {
		width: o,
		ascent: l,
		descent: u,
		items: s
	};
}
function jp(e, t, n, r) {
	if (e === "") return {
		width: 0,
		items: []
	};
	let i = .1 * r, a = t + i, o = -n - i, s = (a + o) / 2, c = Math.max(.06 * r, .8), l = "([{⟨〈⌊⌈".includes(e), u = (e, t) => ({
		width: t,
		items: [{
			kind: "path",
			segments: e,
			strokeWidthPt: c
		}]
	});
	if (e === "(" || e === ")") {
		let e = .32 * r, t = e * .85, n = l ? e : 0, i = l ? -1 : 1;
		return u([{
			op: "move",
			x: n,
			y: a
		}, {
			op: "cubic",
			x1: n + i * t,
			y1: s + .45 * (a - s),
			x2: n + i * t,
			y2: s - .45 * (a - s),
			x: n,
			y: o
		}], e);
	}
	if (e === "[" || e === "]") {
		let e = .26 * r, t = l ? 0 : e, n = l ? e : 0;
		return u([
			{
				op: "move",
				x: n,
				y: a
			},
			{
				op: "line",
				x: t,
				y: a
			},
			{
				op: "line",
				x: t,
				y: o
			},
			{
				op: "line",
				x: n,
				y: o
			}
		], e);
	}
	if (e === "{" || e === "}") {
		let e = .4 * r, t = l ? 1 : -1, n = l ? e : 0, i = n - t * e;
		return u([
			{
				op: "move",
				x: n,
				y: a
			},
			{
				op: "cubic",
				x1: n - t * e * .5,
				y1: a,
				x2: n - t * e * .5,
				y2: s + .25 * (a - s),
				x: i,
				y: s
			},
			{
				op: "cubic",
				x1: n - t * e * .5,
				y1: s - .25 * (a - s),
				x2: n - t * e * .5,
				y2: o,
				x: n,
				y: o
			}
		], e);
	}
	if (e === "⟨" || e === "⟩" || e === "〈" || e === "〉") {
		let e = .3 * r, t = l ? 0 : e, n = l ? e : 0;
		return u([
			{
				op: "move",
				x: n,
				y: a
			},
			{
				op: "line",
				x: t,
				y: s
			},
			{
				op: "line",
				x: n,
				y: o
			}
		], e);
	}
	if (e === "‖") {
		let e = .3 * r;
		return u([
			{
				op: "move",
				x: e * .3,
				y: a
			},
			{
				op: "line",
				x: e * .3,
				y: o
			},
			{
				op: "move",
				x: e * .7,
				y: a
			},
			{
				op: "line",
				x: e * .7,
				y: o
			}
		], e);
	}
	let d = .18 * r;
	return u([{
		op: "move",
		x: d / 2,
		y: a
	}, {
		op: "line",
		x: d / 2,
		y: o
	}], d);
}
function Mp(e, t, n) {
	let r = t.sizePt, i = [], a = 0, o = 0, s = 0;
	e.children.forEach((r, c) => {
		if (c > 0 && e.sepChr) {
			let r = mp({
				type: "run",
				text: e.sepChr,
				nor: !0
			}, t, n);
			for (let e of zp(r.items, a, 0)) i.push(e);
			a += r.width, o = Math.max(o, r.ascent), s = Math.max(s, r.descent);
		}
		let l = mp(r, t, n);
		for (let e of zp(l.items, a, 0)) i.push(e);
		a += l.width, o = Math.max(o, l.ascent), s = Math.max(s, l.descent);
	}), o = Math.max(o, r * .6), s = Math.max(s, r * .2);
	let c = jp(e.begChr, o, s, r), l = jp(e.endChr, o, s, r), u = [...c.items];
	for (let e of zp(i, c.width, 0)) u.push(e);
	for (let e of zp(l.items, c.width + a, 0)) u.push(e);
	let d = .1 * r;
	return {
		width: c.width + a + l.width,
		ascent: o + d,
		descent: s + d,
		items: u
	};
}
function Np(e, t, n) {
	let r = t.sizePt, i = e.rows.map((e) => e.map((e) => mp(e, t, n))), a = Math.max(0, ...i.map((e) => e.length)), o = Array(a).fill(0), s = [], c = [];
	i.forEach((e, t) => {
		let n = 0, r = 0;
		e.forEach((e, t) => {
			o[t] = Math.max(o[t], e.width), n = Math.max(n, e.ascent), r = Math.max(r, e.descent);
		}), s[t] = n, c[t] = r;
	});
	let l = .7 * r, u = .35 * r, d = o.reduce((e, t) => e + t, 0) + l * Math.max(0, a - 1), f = s.map((e, t) => e + c[t]), p = f.reduce((e, t) => e + t, 0) + u * Math.max(0, i.length - 1), m = ap * r, h = [], g = p / 2 + m;
	return i.forEach((e, t) => {
		let n = g - s[t], r = 0;
		e.forEach((e, t) => {
			let i = r + (o[t] - e.width) / 2;
			for (let t of zp(e.items, i, n)) h.push(t);
			r += o[t] + l;
		}), g -= f[t] + u;
	}), {
		width: d,
		ascent: p / 2 + m,
		descent: p / 2 - m,
		items: h
	};
}
function Pp(e, t, n) {
	let r = t.sizePt, i = e.rows.map((e) => mp(e, t, n)), a = Math.max(0, ...i.map((e) => e.width)), o = .5 * r, s = i.map((e) => e.ascent + e.descent), c = s.reduce((e, t) => e + t, 0) + o * Math.max(0, i.length - 1), l = ap * r, u = [], d = c / 2 + l;
	return i.forEach((e, t) => {
		let n = d - e.ascent;
		for (let t of zp(e.items, 0, n)) u.push(t);
		d -= s[t] + o;
	}), {
		width: a,
		ascent: c / 2 + l,
		descent: c / 2 - l,
		items: u
	};
}
function Fp(e, t, n) {
	let r = mp(e.base, t, n), i = t.sizePt, a = r.ascent + .04 * i, o = r.width / 2, s = [...r.items], c = Ip(e.char, o, a, r.width, i, s);
	return {
		width: r.width,
		ascent: a + c,
		descent: r.descent,
		items: s
	};
}
function Ip(e, t, n, r, i, a) {
	let o = Math.min(r * .85, .7 * i), s = Math.max(.05 * i, .7), c = e.codePointAt(0) ?? 0;
	if (e === "^" || e === "ˆ" || c === 770) {
		let e = .18 * i;
		return a.push({
			kind: "path",
			segments: [
				{
					op: "move",
					x: t - o / 2,
					y: n
				},
				{
					op: "line",
					x: t,
					y: n + e
				},
				{
					op: "line",
					x: t + o / 2,
					y: n
				}
			],
			strokeWidthPt: s
		}), e;
	}
	if (e === "~" || e === "˜" || c === 771) {
		let e = .12 * i;
		return a.push({
			kind: "path",
			segments: [
				{
					op: "move",
					x: t - o / 2,
					y: n
				},
				{
					op: "cubic",
					x1: t - o * .25,
					y1: n + e,
					x2: t - o * .1,
					y2: n - e * .4,
					x: t,
					y: n + e * .3
				},
				{
					op: "cubic",
					x1: t + o * .1,
					y1: n + e,
					x2: t + o * .25,
					y2: n - e * .4,
					x: t + o / 2,
					y: n
				}
			],
			strokeWidthPt: s
		}), e;
	}
	if (e === "→" || c === 8407) {
		let e = n + .06 * i, r = .06 * i;
		return a.push({
			kind: "path",
			segments: [
				{
					op: "move",
					x: t - o / 2,
					y: e
				},
				{
					op: "line",
					x: t + o / 2,
					y: e
				},
				{
					op: "move",
					x: t + o / 2 - r,
					y: e + r
				},
				{
					op: "line",
					x: t + o / 2,
					y: e
				},
				{
					op: "line",
					x: t + o / 2 - r,
					y: e - r
				}
			],
			strokeWidthPt: s
		}), .14 * i;
	}
	if (e === "." || c === 775) {
		let e = Math.max(.07 * i, 1);
		return a.push({
			kind: "rule",
			x: t - e / 2,
			y: n,
			w: e,
			h: e
		}), .1 * i + e;
	}
	if (c === 776) {
		let e = Math.max(.07 * i, 1), r = .12 * i;
		return a.push({
			kind: "rule",
			x: t - r - e / 2,
			y: n,
			w: e,
			h: e
		}), a.push({
			kind: "rule",
			x: t + r - e / 2,
			y: n,
			w: e,
			h: e
		}), .1 * i + e;
	}
	return a.push({
		kind: "rule",
		x: t - o / 2,
		y: n,
		w: o,
		h: s
	}), .08 * i;
}
function Lp(e, t, n) {
	let r = mp(e.base, t, n), i = t.sizePt, a = Math.max(.05 * i, .6), o = .08 * i, s = [...r.items];
	if (e.pos === "top") {
		let e = r.ascent + o;
		return s.push({
			kind: "rule",
			x: 0,
			y: e,
			w: r.width,
			h: a
		}), {
			width: r.width,
			ascent: e + a,
			descent: r.descent,
			items: s
		};
	}
	let c = -r.descent - o - a;
	return s.push({
		kind: "rule",
		x: 0,
		y: c,
		w: r.width,
		h: a
	}), {
		width: r.width,
		ascent: r.ascent,
		descent: -c,
		items: s
	};
}
function Rp(e, t, n) {
	let r = mp(e.base, t, n), i = t.sizePt, a = .06 * i, o = .18 * i, s = Math.max(.05 * i, .7), c = r.width, l = [...r.items], u = (e, t) => [
		{
			op: "move",
			x: 0,
			y: e
		},
		{
			op: "cubic",
			x1: c * .1,
			y1: e,
			x2: c * .4,
			y2: e,
			x: c / 2 - .02 * i,
			y: e + t * o
		},
		{
			op: "move",
			x: c,
			y: e
		},
		{
			op: "cubic",
			x1: c * .9,
			y1: e,
			x2: c * .6,
			y2: e,
			x: c / 2 + .02 * i,
			y: e + t * o
		}
	];
	if (e.pos === "top") {
		let e = r.ascent + a + o;
		return l.push({
			kind: "path",
			segments: u(e, -1),
			strokeWidthPt: s
		}), {
			width: c,
			ascent: e,
			descent: r.descent,
			items: l
		};
	}
	let d = -r.descent - a - o;
	return l.push({
		kind: "path",
		segments: u(d, 1),
		strokeWidthPt: s
	}), {
		width: c,
		ascent: r.ascent,
		descent: -d,
		items: l
	};
}
function zp(e, t, n) {
	return e.map((e) => e.kind === "glyph" || e.kind === "rule" ? {
		...e,
		x: e.x + t,
		y: e.y + n
	} : {
		...e,
		segments: e.segments.map((e) => Bp(e, t, n))
	});
}
function Bp(e, t, n) {
	switch (e.op) {
		case "move":
		case "line": return {
			...e,
			x: e.x + t,
			y: e.y + n
		};
		case "cubic": return {
			...e,
			x1: e.x1 + t,
			y1: e.y1 + n,
			x2: e.x2 + t,
			y2: e.y2 + n,
			x: e.x + t,
			y: e.y + n
		};
		case "close": return e;
	}
}
function Vp(e) {
	let t = [], n = (e) => {
		switch (e.type) {
			case "run": {
				let n = [...e.text], r = 0;
				for (; r < n.length;) {
					let i = pp(n[r], e), a = "", o = r;
					for (; o < n.length && pp(n[o], e) === i;) a += n[o], o++;
					t.push({
						variant: i,
						text: a
					}), r = o;
				}
				break;
			}
			case "row":
				e.children.forEach(n);
				break;
			case "fraction":
				n(e.num), n(e.den);
				break;
			case "script":
				n(e.base), e.sub && n(e.sub), e.sup && n(e.sup);
				break;
			case "radical":
				n(e.radicand), e.degree && n(e.degree);
				break;
			case "nary":
				t.push({
					variant: "regular",
					text: e.op
				}), n(e.body), e.sub && n(e.sub), e.sup && n(e.sup);
				break;
			case "func":
				n(e.name), n(e.body);
				break;
			case "limit":
				n(e.base), n(e.lim);
				break;
			case "delimiter":
				e.sepChr && t.push({
					variant: "regular",
					text: e.sepChr
				}), e.children.forEach(n);
				break;
			case "matrix":
				e.rows.forEach((e) => e.forEach(n));
				break;
			case "eqArr":
				e.rows.forEach(n);
				break;
			case "accent":
			case "bar":
			case "groupChr": n(e.base);
		}
	};
	return n(e), t;
}
// src/ream/pdf/struct-tree.ts
var Hp = class {
	id;
	type;
	children = [];
	mcrefs = [];
	objrs = [];
	parent = null;
	ref = null;
	alt = null;
	lang = null;
	scope = null;
	colSpan = null;
	rowSpan = null;
	constructor(e, t) {
		this.id = e, this.type = t;
	}
}, Up = class {
	nodes = [];
	root;
	constructor() {
		this.root = this.create("Document", null);
	}
	create(e, t) {
		let n = new Hp(this.nodes.length, e);
		return n.parent = t, t && t.children.push(n), this.nodes.push(n), n;
	}
	node(e) {
		let t = this.nodes[e];
		if (!t) throw Error(`Unknown struct node id ${e}`);
		return t;
	}
	addMcref(e, t, n) {
		this.node(e).mcrefs.push({
			pageIndex: t,
			mcid: n
		});
	}
	annotParents = [];
	addAnnotParent(e, t) {
		this.annotParents.push({
			key: e,
			nodeId: t
		});
	}
	emit(e, t) {
		let n = [], r = (e) => {
			n.push(e);
			for (let t of e.children) r(t);
		};
		r(this.root);
		let i = /* @__PURE__ */ new Map();
		for (let t of n) {
			let n = W({
				Type: G("StructElem"),
				S: G(t.type)
			});
			t.type === "Note" && n.set("ID", `note-${t.id}`), t.ref = e.add(n), i.set(t.id, n);
		}
		let a = W({ Type: G("StructTreeRoot") }), o = e.add(a);
		for (let e of n) {
			let n = i.get(e.id);
			n.set("P", e.parent ? e.parent.ref : o);
			let r = e.mcrefs.length > 0 ? e.mcrefs[0].pageIndex : e.objrs.length > 0 ? e.objrs[0].pageIndex : void 0;
			r !== void 0 && n.set("Pg", t[r]);
			let a = [];
			for (let t of e.children) a.push(t.ref);
			for (let n of e.mcrefs) a.push(W({
				Type: G("MCR"),
				Pg: t[n.pageIndex],
				MCID: n.mcid
			}));
			for (let n of e.objrs) a.push(W({
				Type: G("OBJR"),
				Pg: t[n.pageIndex],
				Obj: n.annotRef
			}));
			if (a.length === 1 ? n.set("K", a[0]) : a.length > 1 && n.set("K", a), e.alt !== null && n.set("Alt", ot(e.alt)), e.lang !== null && n.set("Lang", e.lang), e.scope !== null || e.colSpan !== null || e.rowSpan !== null) {
				let t = { O: G("Table") };
				e.scope !== null && (t.Scope = G(e.scope)), e.colSpan !== null && (t.ColSpan = e.colSpan), e.rowSpan !== null && (t.RowSpan = e.rowSpan), n.set("A", W(t));
			}
		}
		let s = /* @__PURE__ */ new Map();
		for (let e of n) for (let t of e.mcrefs) {
			let n = s.get(t.pageIndex);
			n || (n = [], s.set(t.pageIndex, n)), n[t.mcid] = e.ref;
		}
		let c = /* @__PURE__ */ new Map();
		for (let [e, t] of s) {
			let n = [];
			for (let e = 0; e < t.length; e++) n.push(t[e] ?? it);
			c.set(e, n);
		}
		for (let e of this.annotParents) c.set(e.key, this.node(e.nodeId).ref);
		let l = [...c.keys()].sort((e, t) => e - t), u = [];
		for (let e of l) u.push(e, c.get(e));
		let d = e.add(W({ Nums: u }));
		return a.set("K", this.root.ref), a.set("ParentTree", d), a.set("ParentTreeNextKey", l.length > 0 ? l[l.length - 1] + 1 : 0), o;
	}
}, Wp = 54e5;
function Gp(e, t) {
	let n = qp(e, t), r = e.window;
	return r ? {
		...n,
		window: Kp(r.x, r.y, r.width, r.height, t)
	} : n;
}
function Kp(e, t, n, r, i) {
	return {
		x: B(i - t - r),
		y: B(e),
		width: B(r),
		height: B(n)
	};
}
function qp(e, t) {
	let n = (e, n, r, i) => Kp(e, n, r, i, t);
	switch (e.type) {
		case "line": {
			let r = Jp((e.rotationDeg ?? 0) - 90), i = r > 180 ? r - 360 : r, { rotationDeg: a, clip: o, ...s } = e;
			return {
				...s,
				originX: B(t - e.baselineY),
				baselineY: B(e.originX),
				...i === 0 ? {} : { rotationDeg: i },
				...o ? { clip: n(o.x, o.y, o.width, o.height) } : {}
			};
		}
		case "image": {
			let n = e.x + e.width / 2, r = e.y + e.height / 2, i = Jp((e.rotationDeg ?? 0) + 90), { rotationDeg: a, clip: o, ...s } = e;
			return {
				...s,
				x: B(t - r - e.width / 2),
				y: B(n - e.height / 2),
				...i === 0 ? {} : { rotationDeg: i },
				...o ? { clip: {
					paths: o.paths,
					transform: Xp(o.transform, t)
				} } : {}
			};
		}
		case "shape": {
			let n = e.shape.shadow;
			return {
				...e,
				shape: {
					...e.shape,
					transform: Xp(e.shape.transform, t),
					...n ? { shadow: {
						...n,
						dxPt: -n.dyPt,
						dyPt: n.dxPt
					} } : {}
				}
			};
		}
		case "border": return {
			...e,
			...n(e.x, e.y, e.width, e.height),
			side: Yp[e.side]
		};
		case "fill": return {
			...e,
			...n(e.x, e.y, e.width, e.height)
		};
	}
}
function Jp(e) {
	let t = (e % 360 + 360) % 360;
	return Math.abs(t) < 1e-9 || Math.abs(t - 360) < 1e-9 ? 0 : t;
}
var Yp = {
	top: "right",
	right: "bottom",
	bottom: "left",
	left: "top"
};
function Xp(e, t) {
	return [
		-e[1],
		e[0],
		-e[3],
		e[2],
		t - e[5],
		e[4]
	];
}
function Zp(e, t) {
	if (e.kind === "image" && e.image.float !== void 0) {
		let { image: n } = e, r = n.float, i = $p(r, n.width, n.height, t);
		return {
			...e,
			image: {
				...n,
				float: i,
				rotation60k: Qp(n.rotation60k)
			}
		};
	}
	if (e.kind === "shape" && e.shape.float !== void 0) {
		let { shape: n } = e, r = n.float, i = $p(r, n.width, n.height, t);
		return {
			...e,
			shape: {
				...n,
				float: i,
				transform: {
					...n.transform,
					rotation60k: Qp(n.transform?.rotation60k)
				}
			}
		};
	}
	return e;
}
function Qp(e) {
	let t = 216e5;
	return (((e ?? 0) - Wp) % t + t) % t;
}
function $p(e, t, n, r) {
	let i = em(e.posH, t, r), a = tm(e.posV, n, r) + n / 2, o = r.width - (i + t / 2), { posH: s, posV: c, ...l } = e;
	return {
		...l,
		posH: {
			relativeFrom: "page",
			offsetPt: B(a - t / 2)
		},
		posV: {
			relativeFrom: "page",
			offsetPt: B(o - n / 2)
		}
	};
}
function em(e, t, n) {
	let r = n.width - n.marginRight, [i, a] = e?.relativeFrom === "page" ? [0, n.width] : e?.relativeFrom === "leftMargin" ? [0, n.marginLeft] : e?.relativeFrom === "rightMargin" ? [r, n.marginRight] : [n.marginLeft, r - n.marginLeft];
	return e?.align === "center" ? i + (a - t) / 2 : e?.align === "right" ? i + a - t : i + (e?.offsetPt ?? 0);
}
function tm(e, t, n) {
	let r = n.height - n.marginBottom, [i, a] = e?.relativeFrom === "page" ? [0, n.height] : e?.relativeFrom === "topMargin" ? [0, n.marginTop] : e?.relativeFrom === "bottomMargin" ? [r, n.marginBottom] : [n.marginTop, r - n.marginTop];
	return e?.align === "center" ? i + (a - t) / 2 : e?.align === "bottom" ? i + a - t : i + (e?.offsetPt ?? 0);
}
// src/ream/layout/undrawn.ts
var nm = 8;
function rm(e) {
	let t = /* @__PURE__ */ new Map(), n = 0, r = (e) => {
		for (let i of e.tokens) if (i.kind === "text") for (let e of i.text) {
			let r = e.codePointAt(0);
			am(r) || t.has(r) || i.font.parsed.glyphForCodepoint(r) === 0 && t.set(r, n);
		}
		else if (i.kind === "math") {
			for (let e of i.items) if (e.kind === "glyph") for (let r of e.text) {
				let i = r.codePointAt(0);
				am(i) || t.has(i) || e.font.parsed.glyphForCodepoint(i) === 0 && t.set(i, n);
			}
		} else for (let e of i.metafile?.texts ?? []) r(e.line);
	};
	for (let t of e) {
		n++;
		for (let e of t.commands) e.type === "line" && r(e.line);
	}
	return t;
}
function im(e) {
	let t = rm(e);
	if (t.size === 0) return;
	let n = [...t.keys()];
	return {
		severity: "dropped",
		feature: "text",
		detail: `no available font has a glyph for ${n.slice(0, nm).map((e) => `U+${e.toString(16).toUpperCase().padStart(4, "0")}`).join(", ")}${n.length > nm ? ` and ${n.length - nm} more` : ""}; they are drawn as empty boxes and are missing from the text layer`,
		where: `page ${t.get(n[0])}`
	};
}
function am(e) {
	return e < 32 || e >= 127 && e < 160;
}
// src/ream/layout/body-fields.ts
var om = "\0dk-page-field-", sm = (e) => e.field !== void 0;
function cm(e, t) {
	if (_m(e, (e) => e.runs.some(sm))) return !0;
	for (let e of t?.values() ?? []) if (_m(e, (e) => e.runs.some((e) => e.field === "PAGEREF"))) return !0;
	return !1;
}
function lm(e) {
	let t = 0;
	return {
		body: e.map((e) => {
			if (e.kind !== "paragraph" || !e.paragraph.runs.some((e) => e.field === "PAGE")) return e;
			let n = `${om}${String(t++)}`;
			return {
				kind: "paragraph",
				paragraph: {
					...e.paragraph,
					bookmarks: [...e.paragraph.bookmarks ?? [], n]
				}
			};
		}),
		marks: t
	};
}
function um(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let [r, i] of t) {
		let t = e[i.pageIdx];
		t && n.set(r, t.pageLabel ?? String(i.pageIdx + 1));
	}
	return {
		totalPages: e.length,
		bookmarkPages: n
	};
}
function dm(e, t) {
	return e.map((e) => hm(e, t, !0));
}
function fm(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let [r, i] of e) n.set(r, i.map((e) => hm(e, t, !1)));
	return n;
}
function pm(e, t) {
	let n = [], r = (e) => {
		for (let t of e) if (t.kind === "paragraph") for (let e of t.paragraph.runs) e.field !== void 0 && n.push(e.text);
		else if (t.kind === "table") for (let e of t.table.rows) for (let t of e.cells) r(t.content);
	};
	r(e);
	for (let e of t?.values() ?? []) r(e);
	return n.join("");
}
var mm = (e) => e.startsWith(om);
function hm(e, t, n) {
	if (e.kind === "paragraph") {
		let r = e.paragraph, i = n ? sm : (e) => e.field === "PAGEREF";
		return r.runs.some(i) ? {
			kind: "paragraph",
			paragraph: {
				...r,
				runs: r.runs.map((e) => i(e) ? {
					...e,
					text: gm(e, r, t, n)
				} : e)
			}
		} : e;
	}
	if (e.kind === "table") {
		let r = !1, i = e.table.rows.map((e) => {
			let i = !1, a = e.cells.map((e) => {
				let r = e.content.map((e) => hm(e, t, n));
				return r.every((t, n) => t === e.content[n]) ? e : (i = !0, {
					...e,
					content: r
				});
			});
			return i ? (r = !0, {
				...e,
				cells: a
			}) : e;
		});
		return r ? {
			kind: "table",
			table: {
				...e.table,
				rows: i
			}
		} : e;
	}
	return e;
}
function gm(e, t, n, r) {
	switch (e.field) {
		case "NUMPAGES": return r ? String(n.totalPages) : e.text;
		case "PAGEREF": return e.fieldTarget !== void 0 && n.bookmarkPages.get(e.fieldTarget) || e.text;
		case "PAGE": {
			if (!r) return e.text;
			let i = t.bookmarks?.find(mm);
			return i !== void 0 && n.bookmarkPages.get(i) || e.text;
		}
		default: return e.text;
	}
}
function _m(e, t) {
	for (let n of e) {
		if (n.kind === "paragraph" && t(n.paragraph)) return !0;
		if (n.kind === "table") {
			for (let e of n.table.rows) for (let n of e.cells) if (_m(n.content, t)) return !0;
		}
	}
	return !1;
}
// src/ream/layout/styled-layout.ts
function vm(e) {
	let t = Number(e.charAt(6)), n = e.charAt(7);
	return {
		part: t,
		level: n,
		tagged: n === "a",
		version: t === 1 ? "1.4" : "1.7"
	};
}
function ym(e) {
	let t = e.layoutProfile ?? "ream";
	return t === "ream" ? e.typesetBy === "word" ? "word" : "flat" : t;
}
var bm = {
	model: "flat",
	markLinePt: 0
}, xm = (() => {
	let e = [
		1854,
		67,
		434
	], t = [
		1825,
		87,
		443
	], n = [
		1705,
		0,
		615
	], r = [
		1923,
		0,
		577
	], i = [
		1877,
		0,
		445
	], a = [
		2019,
		0,
		443
	], o = [
		1980,
		0,
		432
	];
	return /* @__PURE__ */ new Map([
		["calibri", [
			1950,
			0,
			550
		]],
		["calibri light", [
			1950,
			0,
			550
		]],
		["carlito", [
			1950,
			0,
			550
		]],
		["cambria", [
			1946,
			0,
			455
		]],
		["arial", e],
		["helvetica", e],
		["liberation sans", e],
		["arimo", e],
		["arial narrow", [
			1916,
			0,
			434
		]],
		["arial black", [
			2254,
			0,
			634
		]],
		["times new roman", t],
		["times", t],
		["liberation serif", t],
		["tinos", t],
		["courier new", n],
		["courier", n],
		["liberation mono", n],
		["cousine", n],
		["aptos", r],
		["aptos narrow", r],
		["aptos light", r],
		["aptos semibold", r],
		["aptos extrabold", r],
		["aptos black", r],
		["georgia", [
			1878,
			0,
			449
		]],
		["verdana", [
			2059,
			0,
			430
		]],
		["tahoma", [
			2049,
			0,
			423
		]],
		["trebuchet ms", [
			1923,
			0,
			455
		]],
		["candara", [
			1484,
			452,
			564
		]],
		["consolas", [
			1521,
			350,
			527
		]],
		["constantia", [
			1538,
			452,
			510
		]],
		["corbel", [
			1523,
			425,
			525
		]],
		["century gothic", [
			2060,
			0,
			451
		]],
		["century", a],
		["century schoolbook", a],
		["garamond", [
			1765,
			0,
			539
		]],
		["book antiqua", [
			1891,
			0,
			578
		]],
		["palatino linotype", [
			2150,
			0,
			613
		]],
		["bookman old style", [
			1929,
			0,
			475
		]],
		["rockwell", [
			1937,
			0,
			468
		]],
		["franklin gothic book", i],
		["franklin gothic medium", i],
		["franklin gothic demi", i],
		["gill sans mt", [
			1903,
			0,
			472
		]],
		["tw cen mt", [
			1753,
			0,
			477
		]],
		["lucida sans unicode", [
			2246,
			0,
			901
		]],
		["lucida sans", o],
		["lucida bright", o],
		["lucida console", [
			1616,
			0,
			432
		]],
		["comic sans ms", [
			2257,
			0,
			597
		]],
		["impact", [
			2066,
			0,
			432
		]],
		["goudy old style", [
			1832,
			140,
			486
		]],
		["calisto mt", [
			1894,
			0,
			470
		]],
		["perpetua", [
			1679,
			0,
			668
		]],
		["symbol", [
			2059,
			0,
			450
		]],
		["wingdings", [
			1841,
			0,
			432
		]],
		["wingdings 2", [
			1727,
			0,
			432
		]],
		["wingdings 3", [
			1900,
			0,
			432
		]],
		["webdings", [
			1638,
			0,
			410
		]]
	]);
})(), Sm = .5, Cm = .3, wm = 1 / 20, Tm = 1 / 8, Em = 108, Dm = 4, Om = .75, km = 4, Am = 10, jm = 18, Mm = 36;
function Nm(e) {
	return e !== void 0 && e.wrap !== "topAndBottom";
}
function Pm(e, t, n) {
	let r = t.posH;
	if (!r) return e.columnLeft;
	let i = e.marginLeft + e.contentWidth, a = e.pageLeft + e.pageWidth, o = r.relativeFrom === "page" || r.relativeFrom === "leftMargin" ? e.pageLeft : r.relativeFrom === "column" ? e.columnLeft : r.relativeFrom === "rightMargin" ? i : e.marginLeft, s = r.relativeFrom === "page" ? e.pageWidth : r.relativeFrom === "column" ? e.columnWidth : r.relativeFrom === "leftMargin" ? e.marginLeft - e.pageLeft : r.relativeFrom === "rightMargin" ? a - i : e.contentWidth;
	return r.align === "center" ? o + (s - n) / 2 : r.align === "right" ? o + s - n : o + (r.offsetPt ?? 0);
}
function Fm(e, t, n = 0) {
	let r = t.posV;
	if (!r) return e.anchorY;
	if (r.align !== void 0) {
		let t = r.relativeFrom === "page", i = t ? e.pageTopYUp : e.marginTopYUp, a = t ? e.pageBottomYUp : e.marginBottomYUp;
		return r.align === "top" ? i : r.align === "bottom" ? a + n : a + (i - a + n) / 2;
	}
	return r.relativeFrom === "page" || r.relativeFrom === "topMargin" ? e.pageTopYUp - (r.offsetPt ?? 0) : r.relativeFrom === "bottomMargin" ? e.marginBottomYUp - (r.offsetPt ?? 0) : r.relativeFrom === "margin" ? e.marginTopYUp - (r.offsetPt ?? 0) : e.anchorY - (r.offsetPt ?? 0);
}
var Im = 144;
function Lm(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Set(), o = (e, t) => ({
		...e,
		text: String(t),
		properties: {
			...e.properties,
			verticalAlign: "superscript"
		}
	}), s = (e, n) => ({
		...e,
		text: `[${n}]`,
		...e.commentRef !== void 0 && t?.has(e.commentRef) ? { anchor: `comment-${n}` } : {},
		properties: {
			...e.properties,
			verticalAlign: "superscript"
		}
	}), c = (e) => e.runs.some((e) => e.footnoteRef !== void 0 || e.endnoteRef !== void 0 || e.commentRef !== void 0) ? {
		...e,
		runs: e.runs.map((e) => {
			if (e.footnoteRef !== void 0) {
				let t = n.get(e.footnoteRef);
				return t === void 0 && (t = n.size + 1, n.set(e.footnoteRef, t)), o(e, t);
			}
			if (e.endnoteRef !== void 0) {
				let t = r.get(e.endnoteRef);
				return t === void 0 && (t = r.size + 1, r.set(e.endnoteRef, t)), o(e, t);
			}
			if (e.commentRef !== void 0) {
				let t = i.get(e.commentRef);
				return t === void 0 && (t = i.size + 1, i.set(e.commentRef, t)), s(e, t);
			}
			return e;
		})
	} : e, l = (e, t) => {
		if (e.kind === "paragraph") {
			if (t) for (let t of e.paragraph.runs) t.footnoteRef !== void 0 && a.add(t.footnoteRef);
			return {
				kind: "paragraph",
				paragraph: c(e.paragraph)
			};
		}
		return e.kind === "table" ? {
			kind: "table",
			table: {
				...e.table,
				rows: e.table.rows.map((e) => ({
					...e,
					cells: e.cells.map((e) => ({
						...e,
						content: e.content.map((e) => l(e, !1))
					}))
				}))
			}
		} : e.kind === "shape" && e.shape.text ? {
			kind: "shape",
			shape: {
				...e.shape,
				text: {
					...e.shape.text,
					content: e.shape.text.content.map((e) => l(e, !1))
				}
			}
		} : e;
	}, u = (e) => e.some((e) => e.kind === "paragraph" ? e.paragraph.runs.some((e) => e.footnoteRef !== void 0 || e.endnoteRef !== void 0 || e.commentRef !== void 0) : e.kind === "table" ? e.table.rows.some((e) => e.cells.some((e) => u(e.content))) : e.kind === "shape" && e.shape.text ? u(e.shape.text.content) : !1);
	return u(e) ? {
		body: e.map((e) => l(e, !0)),
		footnotes: n,
		endnotes: r,
		comments: i,
		deferredFootnotes: [...n.keys()].filter((e) => !a.has(e))
	} : {
		body: e,
		footnotes: n,
		endnotes: r,
		comments: i,
		deferredFootnotes: []
	};
}
function Rm(e, t) {
	let n = e.some((e) => e.kind === "paragraph" && e.paragraph.runs.some((e) => e.noteNumber)), r = e.map((e) => e.kind !== "paragraph" || !e.paragraph.runs.some((e) => e.noteNumber) ? e : {
		kind: "paragraph",
		paragraph: {
			...e.paragraph,
			runs: e.paragraph.runs.map((e) => e.noteNumber ? {
				...e,
				text: String(t),
				properties: {
					...e.properties,
					verticalAlign: "superscript"
				}
			} : e)
		}
	});
	if (n || r.length === 0) return r;
	let i = r[0];
	return i.kind === "paragraph" ? [{
		kind: "paragraph",
		paragraph: {
			...i.paragraph,
			runs: [{
				text: `${t} `,
				properties: { verticalAlign: "superscript" }
			}, ...i.paragraph.runs]
		}
	}, ...r.slice(1)] : r;
}
function zm(e) {
	let t = [], n = (e) => {
		for (let r of e) if (r.kind === "paragraph") t.push(r.paragraph.runs.map((e) => e.text).join(""));
		else if (r.kind === "table") for (let e of r.table.rows) for (let t of e.cells) n(t.content);
	};
	return n(e), t.join("\n").trim();
}
function Bm(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let [r, i] of e) {
		let e = t.get(r);
		e && n.set(`comment-${i}`, {
			...e.author === void 0 ? {} : { author: e.author },
			contents: zm(e.content)
		});
	}
	return n;
}
function Vm(e, t, n) {
	let r = [e.author, e.date].filter((e) => e !== void 0 && e.length > 0).join(", "), i = n?.parentN === void 0 ? "" : ` (in reply to [${n.parentN}])`, a = n?.done ? " (resolved)" : "", o = {
		text: r ? `[${t}] ${r}${i}${a}: ` : `[${t}]${i}${a} `,
		properties: {}
	}, s = `comment-${t}`, c = n?.depth && n.depth > 0 ? { indentLeft: B(18 * n.depth) } : {}, l = e.content[0];
	return l && l.kind === "paragraph" ? [{
		kind: "paragraph",
		paragraph: {
			...l.paragraph,
			properties: {
				...l.paragraph.properties,
				...c
			},
			runs: [o, ...l.paragraph.runs],
			bookmarks: [s, ...l.paragraph.bookmarks ?? []]
		}
	}, ...e.content.slice(1)] : [{
		kind: "paragraph",
		paragraph: {
			properties: { ...c },
			runs: [o],
			bookmarks: [s]
		}
	}, ...e.content];
}
function Hm(e, t) {
	if (!cm(e, t.headersFooters)) return Um(e, t);
	let n = lm(e).body, r = n, i = t.headersFooters;
	for (let e = 1;; e++) {
		let a = [], o = Um(r, {
			...t,
			...i ? { headersFooters: i } : {},
			...t.losses ? { losses: a } : {}
		}), s = um(o.pages, o.pdf.bookmarks), c = dm(n, s), l = t.headersFooters ? fm(t.headersFooters, s) : void 0, u = pm(c, l) === pm(r, i);
		if (u || e >= 4) {
			t.losses?.push(...a), u || t.losses?.push({
				severity: "degraded",
				feature: L.text,
				detail: "page numbers in fields (a contents list, PAGEREF, PAGE or NUMPAGES) did not settle after 4 layouts: filling them in kept moving the text, so some may be a page out"
			});
			let e = new Map([...o.pdf.bookmarks].filter(([e]) => !mm(e)));
			return {
				...o,
				pdf: {
					...o.pdf,
					bookmarks: e
				}
			};
		}
		r = c, i = l;
	}
}
function Um(e, t) {
	let n = Gm(e, t), r = Lm(ep(e, t.numbering, t.styles), t.comments ? new Set(t.comments.keys()) : void 0), i = r.body, a = np(t.headersFooters, t.numbering, t.styles), o = t.pdfA ? vm(t.pdfA) : void 0, s = t.tagged === !0 || t.pdfUA === !0 || (o?.tagged ?? !1), c = s ? new Up() : void 0, l = cg(i, a, t), u = Kg(i, a, t, l), d = n.map((e) => Km(e, t, a, u, l)), f = 0, p = ch(i), m = i.map((e, n) => {
		for (; f < d.length - 1 && n >= d[f].endIndex;) f++;
		let r = d[f], i = r.sheet ? Zp(e, r.sheet) : e, a = r.columns ? r.columns[0].widthPt : r.contentWidth, o = {
			pageWidthPt: r.pageWidth,
			pageHeightPt: r.pageHeight,
			marginLeftPt: r.marginLeft,
			marginRightPt: r.pageWidth - r.marginLeft - r.contentWidth,
			marginTopPt: r.marginTop,
			marginBottomPt: r.marginBottom
		}, s = p.starts.get(n);
		return s ? uh(s, r.options ?? t, u, l, a) : p.continued.has(n) ? lh(t) : Sh(i, r.options ?? t, u, l, a, r.pageContentHeight, o, !0);
	});
	for (let e = 0; e < m.length; e++) {
		let t = m[e], n = m[e + 1];
		t?.kind === "paragraph" && n?.kind === "paragraph" && t.source?.properties.styleId === n.source?.properties.styleId && (t.resolved.contextualSpacing && (m[e] = {
			...t,
			spacingAfterPt: 0
		}), n.resolved.contextualSpacing && (m[e + 1] = {
			...n,
			spacingBeforePt: 0
		}));
	}
	mh(m);
	let h = /* @__PURE__ */ new Map(), g = t.footnotes && r.footnotes.size > 0 ? {
		numbers: r.footnotes,
		layout: (e, n) => {
			let i = h.get(e);
			if (i || (i = /* @__PURE__ */ new Map(), h.set(e, i)), i.has(n)) return i.get(n);
			let a = t.footnotes?.get(n), o = r.footnotes.get(n), s;
			if (a && o !== void 0 && !r.deferredFootnotes.includes(n)) {
				let n = Rm(a, o).map((n) => Sh(n, e.options ?? t, u, l, e.contentWidth, e.pageContentHeight)), r = new Qm($m(e.options ?? t));
				s = {
					blocks: n,
					heightPt: n.reduce((e, t) => {
						if (t.kind !== "paragraph") return e;
						let n = r.open(t.spacingBeforePt);
						return r.close(t.spacingAfterPt), e + n + t.heightPt + t.spacingAfterPt;
					}, 0)
				};
			}
			return i.set(n, s), s;
		}
	} : void 0, _ = d[d.length - 1];
	if (_) {
		let e = [];
		for (let n of r.deferredFootnotes) {
			let i = t.footnotes?.get(n), a = r.footnotes.get(n);
			i && a !== void 0 && e.push({
				content: i,
				n: a
			});
		}
		for (let [n, i] of r.endnotes) {
			let r = t.endnotes?.get(n);
			r && e.push({
				content: r,
				n: i
			});
		}
		e.length > 0 && m.push(Th({
			width: B(Im),
			height: B(Om),
			geometry: {
				kind: "preset",
				preset: "rect",
				adjust: /* @__PURE__ */ new Map()
			},
			fill: {
				kind: "solid",
				colorHex: "000000"
			},
			paragraphProperties: {
				spacingBefore: B(Am),
				spacingAfter: B(km)
			}
		}, t, u, l, _.contentWidth));
		for (let n of e.sort((e, t) => e.n - t.n)) for (let e of Rm(n.content, n.n)) m.push(Sh(e, _.options ?? t, u, l, _.contentWidth, _.pageContentHeight));
		let n = r.comments, i = (e) => {
			let r = 0, i = /* @__PURE__ */ new Set([e]), a = t.comments?.get(e)?.parentId;
			for (; a !== void 0 && n.has(a) && !i.has(a);) r++, i.add(a), a = t.comments?.get(a)?.parentId;
			return r;
		}, a = [...n].map(([e, n]) => ({
			id: e,
			comment: t.comments?.get(e),
			n
		})).filter((e) => e.comment !== void 0).sort((e, t) => e.n - t.n);
		for (let { id: e, comment: r, n: o } of a) {
			let a = r.parentId, s = a !== void 0 && n.has(a) ? n.get(a) : void 0;
			for (let n of Vm(r, o, {
				...s === void 0 ? {} : { parentN: s },
				depth: i(e),
				...r.done ? { done: !0 } : {}
			})) m.push(Sh(n, t, u, l, _.contentWidth, _.pageContentHeight));
		}
	}
	let v = /* @__PURE__ */ new Map(), y = t.commentAnnotations && t.comments ? Bm(r.comments, t.comments) : void 0, b = Tv(m, d, c, t.language ?? "en-US", g, v, (e, n, r) => Qg(e, t, u, l, n, r, !0), sg(t, l), $m(t), t.compatibilityMode);
	if (t.losses) {
		let e = im(b);
		e && t.losses.push(e);
	}
	return {
		pages: b,
		resources: t.resources ?? new oe(),
		fontResources: u,
		imageResources: l,
		pdf: {
			structBuilder: c,
			sectionCtxs: d,
			pdfaProfile: o,
			tagged: s,
			bookmarks: v,
			...y ? { commentNotes: y } : {}
		}
	};
}
function Wm(e, t) {
	let n = t?.pageSize === void 0 ? void 0 : t.pageSize.width, r = t?.pageSize === void 0 ? void 0 : t.pageSize.height, i = t?.margins?.left === void 0 ? void 0 : t.margins.left, a = t?.margins?.right === void 0 ? void 0 : t.margins.right, o = t?.margins?.top === void 0 ? void 0 : t.margins.top, s = t?.margins?.bottom === void 0 ? void 0 : t.margins.bottom, c = t?.margins?.gutter ?? 0, l = e.gutterAtTop === !0, u = t?.margins?.header ?? 720 * wm, d = t?.margins?.footer ?? 720 * wm;
	return {
		pageWidth: e.pageWidth ?? n ?? 595,
		pageHeight: e.pageHeight ?? r ?? 842,
		marginLeft: (e.marginLeft ?? i ?? 72) + (l ? 0 : c),
		marginRight: e.marginRight ?? a ?? 72,
		marginTop: (e.marginTop ?? o ?? 72) + (l ? c : 0),
		marginBottom: e.marginBottom ?? s ?? 72,
		headerOffsetPt: u,
		footerOffsetPt: d
	};
}
function Gm(e, t) {
	return t.sections && t.sections.length > 0 ? t.sections : t.section ? [{
		properties: t.section,
		endIndex: e.length
	}] : [{
		properties: {
			headers: [],
			footers: []
		},
		endIndex: e.length
	}];
}
function Km(e, t, n, r, i) {
	let a = Wm(t, e.properties), o = a.pageWidth - a.marginLeft - a.marginRight, s = e.properties.gridLinePitchPt === void 0 ? t : {
		...t,
		gridLinePitchPt: e.properties.gridLinePitchPt
	}, c = {
		pageWidthPt: a.pageWidth,
		pageHeightPt: a.pageHeight,
		marginLeftPt: a.marginLeft,
		marginRightPt: a.marginRight,
		marginTopPt: a.marginTop,
		marginBottomPt: a.marginBottom
	}, l = Xm(e.properties, n, s, r, i, o, a.marginLeft, a.pageHeight, a.headerOffsetPt, {
		top: a.marginTop,
		bottom: a.marginBottom
	}, c), u = nh(e.properties, n, s, r, i, o, a.marginLeft, a.pageHeight, a.footerOffsetPt, {
		top: a.marginTop,
		bottom: a.marginBottom
	}, c), d = qm(e.properties.columns, o), f = (e) => {
		let t = oh(l, e).heightPt ?? 0, n = oh(u, e).heightPt ?? 0;
		return {
			top: Math.max(a.marginTop, t > 0 ? a.headerOffsetPt + t : 0),
			bottom: Math.max(a.marginBottom, n > 0 ? a.footerOffsetPt + n : 0)
		};
	}, p = {
		default: f("default"),
		first: f("first"),
		even: f("even")
	}, m = p.default.top, h = p.default.bottom;
	if (e.properties.textDirection !== void 0) {
		let t = {
			width: a.pageWidth,
			height: a.pageHeight,
			marginLeft: a.marginLeft,
			marginRight: a.marginRight,
			marginTop: m,
			marginBottom: h
		}, n = t.height - t.marginTop - t.marginBottom, r = qm(e.properties.columns, n);
		return {
			endIndex: e.endIndex,
			properties: e.properties,
			pageWidth: t.height,
			pageHeight: t.width,
			marginLeft: t.marginTop,
			marginTop: t.marginRight,
			marginBottom: t.marginLeft,
			contentWidth: n,
			pageContentHeight: t.width - t.marginRight - t.marginLeft,
			...r ? { columns: r } : {},
			headerSet: l,
			footerSet: u,
			titlePg: e.properties.titlePg === !0,
			evenAndOddHeaders: e.properties.evenAndOddHeaders === !0,
			continuous: e.properties.sectionStart === "continuous",
			options: s,
			sheet: t
		};
	}
	return {
		endIndex: e.endIndex,
		properties: e.properties,
		pageWidth: a.pageWidth,
		pageHeight: a.pageHeight,
		marginLeft: a.marginLeft,
		marginTop: m,
		marginBottom: h,
		contentWidth: o,
		pageContentHeight: a.pageHeight - m - h,
		...d ? { columns: d } : {},
		headerSet: l,
		footerSet: u,
		bandMargins: p,
		titlePg: e.properties.titlePg === !0,
		evenAndOddHeaders: e.properties.evenAndOddHeaders === !0,
		continuous: e.properties.sectionStart === "continuous",
		options: s
	};
}
function qm(e, t) {
	if (!e || e.count <= 1) return;
	let n = [];
	if (e.explicit && e.explicit.length > 1) {
		let t = 0;
		for (let r of e.explicit) n.push({
			xOffsetPt: t,
			widthPt: r.widthPt
		}), t += r.widthPt + r.spacePt;
		return n;
	}
	let r = (t - e.spacePt * (e.count - 1)) / e.count;
	if (!(r <= 0)) {
		for (let t = 0; t < e.count; t++) n.push({
			xOffsetPt: t * (r + e.spacePt),
			widthPt: r
		});
		return n;
	}
}
function Jm(e, t) {
	if (e && e.length !== 0) return e.find((e) => e.type === t);
}
function Ym(e) {
	return e.map((e) => ({
		...e,
		artifact: "pagination"
	}));
}
function Xm(e, t, n, r, i, a, o, s, c, l, u) {
	let d = (d) => {
		let f = Jm(e.headers, d);
		if (!f) return { commands: [] };
		let p = t.get(f.relationshipId);
		if (!p) return { commands: [] };
		let m = 0, h = (e) => {
			let t = xh(e, n, r, a, i, u);
			return m = th(t, $m(n)), Ym(xg(t, o, s - c, s, a, void 0, l, $m(n)));
		};
		return rh(p) ? (h(ah(p, "1", 1)), {
			commands: [],
			heightPt: m,
			renderDynamic: (e, t) => h(ah(p, e, t))
		}) : {
			commands: h(p),
			heightPt: m
		};
	};
	return {
		default: d("default"),
		first: d("first"),
		even: d("even")
	};
}
function Zm(e, t, n) {
	return e <= 0 || t < 2 || n <= 0 || e > n * t ? 0 : Math.min(n, e / t);
}
var Qm = class {
	collapse;
	shared = 0;
	constructor(e) {
		this.collapse = e;
	}
	open(e) {
		let t = this.collapse ? Math.max(0, e - this.shared) : e;
		return this.shared = 0, t;
	}
	close(e) {
		this.shared = e;
	}
};
function $m(e) {
	return e.typesetBy === "word";
}
function eh(e) {
	return e.spacingAfterPt - (e.lineExtraPt ?? 0);
}
function th(e, t = !1) {
	let n = new Qm(t);
	return e.reduce((e, t) => {
		if (t.kind !== "paragraph" && Nm(t.float)) return e;
		if (!("spacingBeforePt" in t)) return n.close(0), e + t.heightPt;
		let r = n.open(t.spacingBeforePt);
		return n.close(eh(t)), e + r + t.heightPt + t.spacingAfterPt;
	}, 0);
}
function nh(e, t, n, r, i, a, o, s, c, l, u) {
	let d = (d) => {
		let f = Jm(e.footers, d);
		if (!f) return { commands: [] };
		let p = t.get(f.relationshipId);
		if (!p) return { commands: [] };
		let m = 0, h = (e) => {
			let t = xh(e, n, r, a, i, u), d = th(t, $m(n));
			return m = d, Ym(xg(t, o, c + d, s, a, void 0, l, $m(n)));
		};
		return rh(p) ? (h(ah(p, "1", 1)), {
			commands: [],
			heightPt: m,
			renderDynamic: (e, t) => h(ah(p, e, t))
		}) : {
			commands: h(p),
			heightPt: m
		};
	};
	return {
		default: d("default"),
		first: d("first"),
		even: d("even")
	};
}
function rh(e) {
	for (let t of e) if (t.kind === "paragraph" && t.paragraph.runs.some((e) => e.field !== void 0)) return !0;
	return !1;
}
function ih(e, t) {
	let n = t === void 0 ? "" : Mf(t, e);
	return n === "" ? String(e) : n;
}
function ah(e, t, n) {
	return e.map((e) => e.kind !== "paragraph" || !e.paragraph.runs.some((e) => e.field !== void 0) ? e : {
		kind: "paragraph",
		paragraph: {
			...e.paragraph,
			runs: e.paragraph.runs.map((e) => e.field === void 0 || e.field === "PAGEREF" ? e : {
				...e,
				text: e.field === "PAGE" ? t : String(n)
			})
		}
	});
}
function oh(e, t) {
	return t === "first" ? e.first : t === "even" && ((e) => e.commands.length > 0 || e.renderDynamic !== void 0)(e.even) ? e.even : e.default;
}
function sh(e, t, n, r) {
	return e === 0 && n ? "first" : r && (t + 1) % 2 == 0 ? "even" : "default";
}
function ch(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Set(), r = (e) => e.properties.frame ? JSON.stringify(e.properties.frame) : void 0, i = 0;
	for (; i < e.length;) {
		let a = e[i], o = a.kind === "paragraph" ? r(a.paragraph) : void 0;
		if (o === void 0) {
			i++;
			continue;
		}
		let s = [a.paragraph], c = i + 1;
		for (; c < e.length;) {
			let t = e[c];
			if (t.kind !== "paragraph" || r(t.paragraph) !== o) break;
			s.push(t.paragraph), n.add(c), c++;
		}
		t.set(i, s), i = c;
	}
	return {
		starts: t,
		continued: n
	};
}
function lh(e) {
	return {
		kind: "paragraph",
		resolved: r({}, e.styles),
		lines: [],
		heightPt: 0,
		spacingBeforePt: 0,
		spacingAfterPt: 0
	};
}
function uh(e, t, n, r, i) {
	let a = e[0].properties.frame, o = a.heightRule === "exact" && a.heightPt !== void 0, s = (o, s) => Th(ph(a, e, o, s), t, n, r, i), c = !o && a.heightPt !== void 0 && a.heightRule !== "auto" ? a.heightPt : 0, l = (e) => {
		let t = s(e, o);
		return t.kind === "shape" && c > t.heightPt ? s(e, !0) : t;
	};
	if (a.widthPt !== void 0) return l(a.widthPt);
	let u = l(i), d = u.kind === "shape" ? Math.max(1, ...u.textLines.map((e) => e.contentWidthPt)) : i;
	return l(Math.min(i, d));
}
var dh = 4;
function fh(e, t) {
	return {
		...e,
		content: e.content.map((e) => e.kind === "paragraph" ? {
			...e,
			paragraph: {
				...e.paragraph,
				runs: e.paragraph.runs.map((e) => ({
					...e,
					properties: {
						...e.properties,
						fontSizePt: B((e.properties.fontSizePt ?? 11) * t)
					}
				}))
			}
		} : e)
	};
}
function ph(e, t, n, r) {
	let i = t[0]?.properties, a = i?.borders?.top ?? i?.borders?.left, o = i?.textDirection === "btLr" ? "vert270" : i?.textDirection === "tbRl" ? "vert" : void 0, s = i?.shading !== void 0 || a !== void 0 && a.style !== "none";
	return {
		width: B(n),
		height: B(r ? e.heightPt ?? 0 : 0),
		geometry: s ? {
			kind: "preset",
			preset: "rect",
			adjust: /* @__PURE__ */ new Map()
		} : {
			kind: "custom",
			custom: {
				pathWidth: 0,
				pathHeight: 0,
				commands: []
			}
		},
		fill: i?.shading ? {
			kind: "solid",
			colorHex: i.shading.colorHex
		} : { kind: "none" },
		...a && a.style !== "none" ? { line: {
			fill: "solid",
			colorHex: a.colorHex ?? "000000",
			width: a.width ?? B(.75)
		} } : {},
		float: vh(e),
		paragraphProperties: {},
		text: {
			content: t.map((e) => ({
				kind: "paragraph",
				paragraph: e
			})),
			insetLeft: B(0),
			insetRight: B(0),
			insetTop: B(0),
			insetBottom: B(0),
			...o ? { vertical: o } : {},
			...r ? {} : { autoFit: !0 }
		}
	};
}
function mh(e) {
	let t = /* @__PURE__ */ new Map();
	e.forEach((e, n) => {
		if (e.kind !== "shape" || !e.textChain) return;
		let r = t.get(e.textChain.id) ?? [];
		r.push(n), t.set(e.textChain.id, r);
	});
	for (let n of t.values()) {
		if (n.length < 2) continue;
		n.sort((t, n) => (e[t].textChain?.seq ?? 0) - (e[n].textChain?.seq ?? 0));
		let t = [];
		n.forEach((r, i) => {
			let a = e[r], o = i === 0 ? hh(a) : t, s = i === n.length - 1, c = a.heightPt - a.insetTopPt - a.insetBottomPt, l = [], u = 0;
			for (let e of o) {
				let t = B_(e.line, e.line.resolved) + e.gapPt;
				if (!s && l.length > 0 && u + t > c) break;
				l.push(e), u += t;
			}
			t = o.slice(l.length), e[r] = gh(a, l);
		});
	}
}
function hh(e) {
	return e.textLines.map((t, n) => ({
		line: t,
		gapPt: e.textLineGaps?.get(n) ?? 0,
		...e.textCharts?.get(n) ? { chart: e.textCharts.get(n) } : {},
		...e.textShapes?.get(n) ? { shape: e.textShapes.get(n) } : {},
		...e.textTables?.get(n) ? { table: e.textTables.get(n) } : {}
	}));
}
function gh(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), o = 0;
	t.forEach((e, t) => {
		e.chart && n.set(t, e.chart), e.shape && r.set(t, e.shape), e.table && i.set(t, e.table), e.gapPt > 0 && a.set(t, e.gapPt), o += B_(e.line, e.line.resolved) + e.gapPt;
	});
	let { textCharts: s, textShapes: c, textTables: l, textLineGaps: u, ...d } = e;
	return {
		...d,
		textLines: t.map((e) => e.line),
		...n.size > 0 ? { textCharts: n } : {},
		...r.size > 0 ? { textShapes: r } : {},
		...i.size > 0 ? { textTables: i } : {},
		...a.size > 0 ? { textLineGaps: a } : {},
		textHeightPt: o
	};
}
function _h(e) {
	return e.yAlign !== void 0 || e.vAnchor !== void 0 && e.vAnchor !== "text";
}
function vh(e) {
	let t = e.wrap === "none" ? "none" : e.wrap === "notBeside" ? _h(e) ? "notBeside" : "topAndBottom" : "square", n = e.hAnchor === "page" ? "page" : e.hAnchor === "margin" ? "margin" : "column", r = e.vAnchor === "page" ? "page" : e.vAnchor === "margin" ? "margin" : "paragraph", i = e.xAlign === "left" || e.xAlign === "center" || e.xAlign === "right" ? e.xAlign : void 0, a = e.yAlign === "top" || e.yAlign === "center" || e.yAlign === "bottom" ? e.yAlign : void 0;
	return {
		wrap: t,
		posH: {
			relativeFrom: n,
			...i ? { align: i } : { offsetPt: e.xPt ?? B(0) }
		},
		posV: {
			relativeFrom: r,
			...a ? { align: a } : { offsetPt: e.yPt ?? B(0) }
		}
	};
}
function yh(e, t, n) {
	if (!e?.widthPct) return;
	let r = e.widthFrom;
	return (n === void 0 || r === void 0 || r === "margin" ? t : r === "page" ? n.pageWidthPt : r === "leftMargin" ? n.marginLeftPt : n.marginRightPt) * e.widthPct;
}
function bh(e, t, n) {
	if (!e?.heightPct) return;
	let r = e.heightFrom, i = n === void 0 || r === void 0 || r === "margin" ? t : r === "page" ? n.pageHeightPt : r === "topMargin" ? n.marginTopPt : n.marginBottomPt;
	return i === void 0 ? void 0 : i * e.heightPct;
}
function xh(e, t, n, r, i, a) {
	let o = ch(e);
	return e.map((e, s) => {
		let c = o.starts.get(s);
		return c ? uh(c, t, n, i, r) : o.continued.has(s) ? lh(t) : Sh(e, t, n, i, r, void 0, a);
	});
}
function Sh(e, t, n, r, i, a, o, s = !1) {
	if (e.kind === "paragraph") return Qg(e.paragraph, t, n, r, i, void 0, s);
	if (e.kind === "table") return Y_(e.table, t, n, r, i);
	if (e.kind === "image") {
		let s = e.image.resource ? r?.get(e.image.resource) : void 0, c = s?.metafile;
		return c ? Eh(e.image, c, s.metafileImages, t, n, i, a, o) : wh(e.image, r, i, a, o, t);
	}
	return e.kind === "chart" ? kh(e.chart, t, n, i, a, r) : Th(e.shape, t, n, r, i, a, o);
}
function Ch(e, t) {
	if (!t || e.spacingLine === void 0 || (e.spacingLineRule ?? "auto") !== "auto") return 0;
	let n = Math.round(e.spacingLine * 20) / 240;
	return n <= 1 ? 0 : ym(t) === "flat" ? (n - 1) * M({}, e, t.styles).fontSizePt * 1.2 : (n - 1) * Zg(e, t).markLinePt;
}
function wh(e, t, n, r, i, a) {
	let o = yh(e.relativeSize, n, i) ?? e.width, s = bh(e.relativeSize, r, i) ?? (e.relativeSize?.widthPct && e.width > 0 ? e.height * (o / e.width) : e.height);
	if (o > n && !e.float) {
		let e = n / o;
		o = n, s *= e;
	}
	let c, l = e.effectExtent;
	if (l) {
		let t = e.width > 0 ? o / e.width : 1, r = {
			dxPt: l.leftPt * t,
			dyTopPt: l.topPt * t,
			widthPt: o,
			heightPt: s
		}, i = o + (l.leftPt + l.rightPt) * t, a = s + (l.topPt + l.bottomPt) * t;
		if (i > n) {
			let e = n / i;
			i = n, a *= e, r = {
				dxPt: r.dxPt * e,
				dyTopPt: r.dyTopPt * e,
				widthPt: r.widthPt * e,
				heightPt: r.heightPt * e
			};
		}
		o = i, s = a, c = r;
	}
	let u = e.float ? 0 : Ch(e.paragraphProperties, a), d = e.resource ? t?.get(e.resource) : void 0, f = e.paragraphProperties.alignment ?? "left";
	return {
		kind: "image",
		widthPt: o,
		heightPt: s,
		resolvedAlignment: f,
		resourceName: d?.resourceName ?? "",
		...e.outline ? { outline: e.outline } : {},
		...e.wash ? { wash: e.wash } : {},
		...e.alpha !== void 0 && e.alpha < 1 ? { alpha: e.alpha } : {},
		...e.crop ? { crop: e.crop } : {},
		...e.rotation60k ? { rotationDeg: e.rotation60k / 6e4 } : {},
		...e.flipH ? { flipH: !0 } : {},
		...e.flipV ? { flipV: !0 } : {},
		...c ? { drawInset: c } : {},
		spacingBeforePt: e.paragraphProperties.spacingBefore ?? 0,
		spacingAfterPt: (e.paragraphProperties.spacingAfter ?? 0) + u,
		...u > 0 ? { lineExtraPt: u } : {},
		...e.altText ? { altText: e.altText } : {},
		...e.float ? { float: e.float } : {}
	};
}
function Th(e, t, n, a, o, s, c, l = 0) {
	let u = yh(e.relativeSize, o, c) ?? e.width, d = bh(e.relativeSize, s, c) ?? (e.relativeSize?.widthPct && e.width > 0 ? e.height * (u / e.width) : e.height);
	if (!e.float && u > o && u > 0) {
		let e = o / u;
		u = o, d *= e;
	}
	if (!e.float && s !== void 0 && d > s && d > 0) {
		let e = s / d;
		u *= e, d = s;
	}
	let f = e.fill.kind === "gradient" ? e.fill.gradient : void 0, p = e.fill.kind === "picture" && e.fill.imageResource !== void 0 ? a?.get(e.fill.imageResource) : void 0, m = p?.resourceName, h = e.fill.kind === "picture" && e.fill.tiled === !0 && p?.prepared ? e.fill.tileSizePt ?? {
		widthPt: p.prepared.widthPx * 72 / (p.prepared.dpiX ?? 96) * (e.fill.tileScale?.sx ?? 1),
		heightPt: p.prepared.heightPx * 72 / (p.prepared.dpiY ?? 96) * (e.fill.tileScale?.sy ?? 1)
	} : void 0, g = e.fill.kind === "solid" ? e.fill.colorHex : f ? i(f) : void 0, _ = Ve(e.line), v = e.transform, y = e.paragraphProperties, b = e.text, x = b?.insetLeft ?? 7.2, S = b?.insetRight ?? 7.2, C = b?.insetTop ?? 3.6, w = b?.insetBottom ?? 3.6, T = [], E = /* @__PURE__ */ new Map(), D = /* @__PURE__ */ new Map(), ee = /* @__PURE__ */ new Map(), O = /* @__PURE__ */ new Map(), k = 0, A = b?.vertical, j = b?.upright, te = b?.warp;
	if (b && b.content.length > 0) {
		let e = te || b.noWrap === !0 ? 2 ** 53 - 1 : A ? Math.max(1, d - C - w) : Math.max(1, u - x - S), i = new Qm($m(t));
		for (let o of b.content) {
			if (o.kind !== "paragraph" && i.close(0), o.kind === "image") {
				let n = o.image.resource ? a?.get(o.image.resource) : void 0, i = Math.min(1, e / Math.max(1, o.image.width)), s = {
					tokens: [{
						kind: "image",
						imageResourceName: n?.resourceName ?? "",
						widthPt: o.image.width * i,
						heightPt: o.image.height * i,
						isSpace: !1,
						bidiLevel: 0
					}],
					contentWidthPt: o.image.width * i,
					maxFontSizePt: o.image.height * i,
					availableWidthPt: e,
					firstLine: !0,
					resolved: r(o.image.paragraphProperties, t.styles),
					isLastInParagraph: !0
				};
				T.push(s), k += B_(s, s.resolved);
				continue;
			}
			if (o.kind === "chart") {
				let i = kh(o.chart, t, n, e, void 0, a), s = {
					tokens: [],
					contentWidthPt: i.widthPt,
					maxFontSizePt: i.heightPt,
					availableWidthPt: e,
					firstLine: !0,
					resolved: r(o.chart.paragraphProperties, t.styles),
					isLastInParagraph: !0
				};
				E.set(T.length, i), T.push(s), k += B_(s, s.resolved);
				continue;
			}
			if (o.kind === "shape") {
				let i = Th(o.shape, t, n, a, e), s = {
					tokens: [],
					contentWidthPt: i.widthPt,
					maxFontSizePt: i.heightPt,
					availableWidthPt: e,
					firstLine: !0,
					resolved: r(o.shape.paragraphProperties, t.styles),
					isLastInParagraph: !0
				};
				D.set(T.length, i), T.push(s), k += B_(s, s.resolved);
				continue;
			}
			if (o.kind === "table") {
				let i = Y_(o.table, t, n, a, e), s = {
					tokens: [],
					contentWidthPt: i.totalWidthPt,
					maxFontSizePt: i.heightPt,
					metricHeightPt: i.heightPt,
					availableWidthPt: e,
					firstLine: !0,
					resolved: r({}, t.styles),
					isLastInParagraph: !0
				};
				ee.set(T.length, i), T.push(s), k += B_(s, s.resolved);
				continue;
			}
			let s = Qg(o.paragraph, t, n, a, e), c = i.open(s.spacingBeforePt), l = T.length > 0 ? c : 0;
			if (l > 0) {
				let e = T.length - 1;
				O.set(e, (O.get(e) ?? 0) + l), k += l;
			}
			for (let e of s.lines) T.push(e), k += B_(e, s.resolved);
			if (s.spacingAfterPt > 0) {
				let e = T.length - 1;
				O.set(e, (O.get(e) ?? 0) + s.spacingAfterPt);
			}
			k += s.spacingAfterPt, i.close(s.spacingAfterPt);
		}
	}
	if (b?.autoFit && !A && T.length > 0 && (d = k + C + w), b?.shrinkToFit === !0 && b.fitToBox !== !0 && te === void 0 && T.length > 0 && l < dh) {
		let r = Math.max(1, u - x - S), i = Math.max(1, d - C - w), f = T.reduce((e, t) => Math.max(e, t.contentWidthPt), 0), p = Math.min(1, r / Math.max(1, f), i / Math.max(1, k));
		if (Number.isFinite(p) && p > .05 && p < .98) return Th({
			...e,
			text: fh(b, p)
		}, t, n, a, o, s, c, l + 1);
	}
	if (b?.fitToBox === !0 && T.length > 0 && l < dh) {
		let r = Math.max(1, u - x - S), i = Math.max(1, d - C - w), f = 0, p = 0, m = 0;
		for (let e of T) p += e.contentWidthPt, e.isLastInParagraph && (f = Math.max(f, p), p = 0, m++);
		f = Math.max(1, f, p);
		let h = k / Math.max(1, T.length), g = Math.max(1, h * Math.max(1, m || T.length)), _ = Math.min(r / f, i / g);
		if (Number.isFinite(_) && _ > .05 && _ < 20 && Math.abs(_ - 1) > .02) return Th({
			...e,
			text: fh(b, _)
		}, t, n, a, o, s, c, l + 1);
	}
	let M = te && T.length > 0 ? {
		above: G_(T[0]).above,
		below: G_(T[T.length - 1]).below
	} : void 0, N = Ue(e.geometry, u, d), P = ze(N, e.line, _?.widthPt ?? 0), ne = e.width > 0 ? u / e.width : 1, re = (e.children ?? []).map((e) => ({
		laid: Th({
			...e.shape,
			width: B(e.shape.width * ne),
			height: B(e.shape.height * ne)
		}, t, n, a, Infinity),
		xPt: e.xPt * ne,
		yPt: e.yPt * ne
	}));
	return {
		kind: "shape",
		widthPt: u,
		heightPt: d,
		...re.length > 0 ? { children: re } : {},
		paths: N,
		...P.length > 0 ? { markerPaths: P } : {},
		...m ? { fillImageResourceName: m } : {},
		...h ? { fillImageTile: h } : {},
		...h && e.fill.kind === "picture" && e.fill.tileFromCentre === !0 ? { fillImageTileFromCentre: !0 } : {},
		...m && e.fill.imageCrop ? { fillImageCrop: e.fill.imageCrop } : {},
		...m && e.fill.imageFillRect ? { fillImageRect: e.fill.imageFillRect } : {},
		...m && e.fill.duotone ? { fillImageDuotone: e.fill.duotone } : {},
		...g ? { fillColorHex: g } : {},
		...f ? { fillGradient: f } : {},
		...e.fill.alpha !== void 0 && e.fill.alpha < 1 ? { fillAlpha: e.fill.alpha } : {},
		..._ ? { stroke: _ } : {},
		...e.shadow ? { shadow: e.shadow } : {},
		rotation60k: v?.rotation60k ?? 0,
		flipH: v?.flipH ?? !1,
		flipV: v?.flipV ?? !1,
		resolvedAlignment: y.alignment ?? "left",
		spacingBeforePt: y.spacingBefore ?? 0,
		spacingAfterPt: y.spacingAfter ?? 0,
		textLines: T,
		...te && M ? { textWarp: {
			preset: te.preset,
			...te.adjust === void 0 ? {} : { adjust: te.adjust },
			inkAbovePt: M.above,
			inkBelowPt: M.below
		} } : {},
		...E.size > 0 ? { textCharts: E } : {},
		...D.size > 0 ? { textShapes: D } : {},
		...ee.size > 0 ? { textTables: ee } : {},
		...O.size > 0 ? { textLineGaps: O } : {},
		textHeightPt: k,
		...b?.chain ? { textChain: b.chain } : {},
		insetLeftPt: x,
		insetRightPt: S,
		insetTopPt: C,
		insetBottomPt: w,
		anchor: b?.anchor ?? "t",
		...j ? { upright: j } : {},
		...A ? { vertical: A } : {},
		...e.altText ? { altText: e.altText } : {},
		...e.float ? { float: e.float } : {}
	};
}
function Eh(e, t, n, r, i, a, o, s) {
	let c = wh(e, void 0, a, o, s), l = c.widthPt, u = c.heightPt, d = Dh(Oh(t, l, u, r, i, e.colorChange, n), (e.rotation60k ?? 0) / 6e4, l / 2, u / 2), f = e.paragraphProperties, p = e.float ? 0 : Ch(f, r);
	return {
		kind: "chart",
		widthPt: l,
		heightPt: u,
		layout: d,
		resolvedAlignment: f.alignment ?? "left",
		spacingBeforePt: f.spacingBefore ?? 0,
		spacingAfterPt: (f.spacingAfter ?? 0) + p,
		...p > 0 ? { lineExtraPt: p } : {},
		figureRole: "Image",
		...e.altText ? { altText: e.altText } : {},
		...e.float ? { float: e.float } : {}
	};
}
function Dh(e, t, n, r) {
	if (!t) return e;
	let i = -t * Math.PI / 180, a = Math.cos(i), o = Math.sin(i), s = (e, t) => ({
		x: n + (e - n) * a - (t - r) * o,
		y: r + (e - n) * o + (t - r) * a
	});
	return {
		shapes: e.shapes.map((e) => ({
			...e.seq === void 0 ? {} : { seq: e.seq },
			...e,
			paths: e.paths.map((e) => ({
				...e,
				segments: e.segments.map((e) => {
					if (e.op === "close") return e;
					if (e.op === "cubic") {
						let t = s(e.x1, e.y1), n = s(e.x2, e.y2), r = s(e.x, e.y);
						return {
							op: "cubic",
							x1: t.x,
							y1: t.y,
							x2: n.x,
							y2: n.y,
							x: r.x,
							y: r.y
						};
					}
					let t = s(e.x, e.y);
					return {
						op: e.op,
						x: t.x,
						y: t.y
					};
				})
			}))
		})),
		texts: e.texts.map((e) => {
			let n = s(e.x, e.y);
			return {
				...e,
				x: n.x,
				y: n.y,
				rotationDeg: (e.rotationDeg ?? 0) - t
			};
		}),
		...e.images ? { images: e.images.map((e) => {
			let n = s(e.x + e.width / 2, e.y + e.height / 2);
			return {
				...e,
				x: n.x - e.width / 2,
				y: n.y - e.height / 2,
				rotationDeg: (e.rotationDeg ?? 0) + t
			};
		}) } : {}
	};
}
function Oh(e, t, n, r, i, a, o) {
	let s = (e) => e === void 0 || a === void 0 || e.toUpperCase() !== a.fromHex.toUpperCase() ? e : a.transparent ? null : a.toHex, c = t / e.width, l = n / e.height, u = (t) => (t - e.left) * c, d = (t) => n - (t - e.top) * l, f = [], p = [], m = [], h = 0, g = 0;
	for (let t of e.prims) {
		if (t.kind === "image") {
			let e = o?.[g++] ?? "";
			if (e === "") {
				h++;
				continue;
			}
			m.push({
				seq: h++,
				resourceName: e,
				x: u(t.x),
				y: d(t.y + t.height),
				width: t.width * c,
				height: t.height * l
			});
			continue;
		}
		if (t.kind === "path") {
			let e = s(t.fillColorHex), n = s(t.stroke?.colorHex);
			if (e === null && (t.stroke === void 0 || n === null)) {
				h++;
				continue;
			}
			f.push({
				seq: h++,
				paths: t.paths.map((e) => ({
					...e,
					segments: e.segments.map((e) => e.op === "close" ? e : e.op === "cubic" ? {
						op: "cubic",
						x1: u(e.x1),
						y1: d(e.y1),
						x2: u(e.x2),
						y2: d(e.y2),
						x: u(e.x),
						y: d(e.y)
					} : {
						op: e.op,
						x: u(e.x),
						y: d(e.y)
					})
				})),
				...e == null ? {} : { fillColorHex: e },
				...t.stroke && n !== null ? { stroke: {
					...t.stroke,
					...n === void 0 ? {} : { colorHex: n },
					widthPt: Math.max(.25, t.stroke.widthPt * c),
					...t.stroke.dash ? { dash: t.stroke.dash.map((e) => e * c) } : {}
				} } : {}
			});
			continue;
		}
		let { variant: e } = r.registry.resolveByStyle(t.bold === !0, t.italic === !0), n = i.get(e);
		if (!n) continue;
		let a = Math.max(1, t.sizeLu * l), _ = s(t.colorHex);
		if (_ === null) {
			h++;
			continue;
		}
		let v = og(t.text, { font: n }, a, _ ?? t.colorHex), y = t.alignH === "center" ? -v.contentWidthPt / 2 : t.alignH === "right" ? -v.contentWidthPt : 0, b = d(t.y) - (t.alignBaseline ? 0 : a * .8), x = (t.escapement ?? 0) / 10 * (Math.PI / 180);
		p.push({
			seq: h++,
			line: v,
			x: u(t.x) + y * Math.cos(x),
			y: b + y * Math.sin(x),
			...t.escapement ? { rotationDeg: t.escapement / 10 } : {}
		});
	}
	return {
		shapes: f,
		texts: p,
		...m.length > 0 ? { images: m } : {}
	};
}
function kh(e, t, n, r, i, a) {
	let o = e.width, s = e.height;
	if (o > r && o > 0 && !Nm(e.float)) {
		let e = r / o;
		o = r, s *= e;
	}
	if (i !== void 0 && s > i && s > 0) {
		let e = i / s;
		o *= e, s = i;
	}
	let c = t.charts?.get(e.chartRelId), { variant: l } = t.registry.resolveByStyle(!1, !1), u = c ? Ah(t, n, n.get(l)) : void 0, d = c && u ? Mh(c, o, s, u) : {
		shapes: [],
		texts: []
	}, f = e.paragraphProperties, p = e.altText ?? c?.title, m = c?.frameFillImage ? a?.get(c.frameFillImage.resource) : void 0, h = c?.frameFillImage?.tiled === !0 && m?.prepared ? {
		widthPt: m.prepared.widthPx * 72 / 96,
		heightPt: m.prepared.heightPx * 72 / 96
	} : void 0;
	return {
		kind: "chart",
		widthPt: o,
		heightPt: s,
		layout: d,
		...m ? { background: {
			resourceName: m.resourceName,
			...h ? { tile: h } : {}
		} } : {},
		resolvedAlignment: f.alignment ?? "left",
		spacingBeforePt: f.spacingBefore ?? 0,
		spacingAfterPt: f.spacingAfter ?? 0,
		...p ? { altText: p } : {},
		...e.float ? { float: e.float } : {}
	};
}
function Ah(e, t, n) {
	let r = n ?? t.values().next().value;
	if (r) return (n) => {
		if (!n || n.family === void 0 && !n.bold && !n.italic) return { font: r };
		let { fontKey: i, synthetic: a } = Cg(e, n.family, n.bold === !0, n.italic === !0), o = t.get(i);
		return o ? {
			font: o,
			...a ? { synthetic: a } : {}
		} : { font: r };
	};
}
function jh(e) {
	if (!e.text) return [void 0];
	let t = /* @__PURE__ */ new Map(), n = !1;
	for (let r of Object.values(e.text)) {
		if (!r) continue;
		if (r.family === void 0 && !r.bold && !r.italic) {
			n = !0;
			continue;
		}
		let e = {
			...r.family === void 0 ? {} : { family: r.family },
			...r.bold ? { bold: !0 } : {},
			...r.italic ? { italic: !0 } : {}
		};
		t.set(`${e.family ?? ""}|${e.bold === !0}|${e.italic === !0}`, e);
	}
	return n ? [void 0, ...t.values()] : [...t.values()];
}
function Mh(e, t, n, r) {
	let i = Zc(e, t, n, (e, t, n) => {
		let i = r(n);
		return i.font.measure.textWidthPt(e, t) * (i.synthetic?.widthScale ?? 1);
	});
	if (!i) return {
		shapes: [{
			paths: [A(t, n)],
			stroke: {
				colorHex: "D9D9D9",
				widthPt: 1
			}
		}],
		texts: []
	};
	let a = [];
	i.background && a.push(tg(i.background)), i.plotBackground && a.push(tg(i.plotBackground));
	for (let e of i.walls ?? []) a.push(rg(e));
	for (let e of i.gridlines ?? []) a.push(ng(e));
	for (let e of i.polygons ?? []) a.push(rg(e));
	for (let e of i.rects) a.push(tg(e));
	for (let e of i.polylines) a.push(ng(e));
	for (let e of i.wedges) a.push(ig(e));
	return {
		shapes: a,
		texts: i.labels.map((e) => ag(e, r(e)))
	};
}
function Nh(e, t, n, r) {
	return new x().moveTo(e, t).lineTo(e + n, t).lineTo(e + n, t + r).lineTo(e, t + r).close().build();
}
var Ph = 9, Fh = 1.5, Ih = 12, Lh = "BFBFBF", Rh = 4.5, zh = "FF0000", Bh = "7030A0", Vh = 11, Hh = "F0F0F0", Uh = "B0B0B0", Wh = "595959";
function Gh(e) {
	return [{
		paths: [Nh(0, 0, e, e)],
		fillColorHex: Hh,
		stroke: {
			colorHex: Uh,
			widthPt: .5
		}
	}, {
		paths: [Qh([e / 2, e * .34], [e * .26, e * .64], [e * .74, e * .64])],
		fillColorHex: Wh
	}];
}
function Kh(e, t) {
	let n = e.colorHex;
	switch (e.shape) {
		case "bars": return Jh(t, n, e.fill);
		case "pie": return Yh(t, n, e.fill);
		case "check": return [{
			paths: [Xh(t)],
			stroke: {
				colorHex: n,
				widthPt: t * .16
			}
		}];
		case "cross": return [{
			paths: Zh(t),
			stroke: {
				colorHex: n,
				widthPt: t * .16
			}
		}];
		case "exclamation": return [{
			paths: [Nh(t * .41, t * .34, t * .18, t * .56), Nh(t * .41, t * .1, t * .18, t * .16)],
			fillColorHex: n
		}];
		default: return [{
			paths: [qh(e.shape, t)],
			fillColorHex: n
		}];
	}
}
function qh(e, t) {
	switch (e) {
		case "square": return Nh(t * .12, t * .12, t * .76, t * .76);
		case "diamond": return new x().moveTo(t / 2, t * .92).lineTo(t * .92, t / 2).lineTo(t / 2, t * .08).lineTo(t * .08, t / 2).close().build();
		case "triangleUp": return Qh([t / 2, t * .9], [t * .1, t * .12], [t * .9, t * .12]);
		case "triangleDown": return Qh([t / 2, t * .1], [t * .1, t * .88], [t * .9, t * .88]);
		case "triangleRight": return Qh([t * .9, t / 2], [t * .12, t * .1], [t * .12, t * .9]);
		case "circle": return $h(t / 2, t / 2, t * .42);
	}
}
function Jh(e, t, n) {
	let r = Math.max(1, n?.levels ?? 4), i = n?.filled ?? 0, a = e * .12, o = (e - a * (r - 1)) / r, s = [];
	for (let n = 0; n < r; n++) {
		let c = e * (.32 + .68 * (n + 1) / r);
		s.push({
			paths: [Nh(n * (o + a), 0, o, c)],
			fillColorHex: n < i ? t : Lh
		});
	}
	return s;
}
function Yh(e, t, n) {
	let r = e / 2, i = e / 2, a = e * .46, c = Math.max(1, n?.levels ?? 4), l = Math.max(0, Math.min(c, n?.filled ?? 0)), u = [{
		paths: [$h(r, i, a)],
		fillColorHex: Lh
	}];
	if (l >= c) u.push({
		paths: [$h(r, i, a)],
		fillColorHex: t
	});
	else if (l > 0) {
		let e = Math.PI / 2, n = -(l / c) * 2 * Math.PI, [d, f] = s(r, i, a, a, e);
		u.push({
			paths: [new x().moveTo(r, i).lineTo(d, f).append(o(r, i, a, a, e, n)).close().build()],
			fillColorHex: t
		});
	}
	return u;
}
function Xh(e) {
	return new x().moveTo(e * .16, e * .5).lineTo(e * .4, e * .26).lineTo(e * .84, e * .78).build();
}
function Zh(e) {
	return [new x().moveTo(e * .24, e * .24).lineTo(e * .76, e * .76).build(), new x().moveTo(e * .24, e * .76).lineTo(e * .76, e * .24).build()];
}
function Qh(e, t, n) {
	return new x().moveTo(e[0], e[1]).lineTo(t[0], t[1]).lineTo(n[0], n[1]).close().build();
}
function $h(e, t, n) {
	let r = .5522847498307936 * n;
	return new x().moveTo(e + n, t).cubicTo(e + n, t + r, e + r, t + n, e, t + n).cubicTo(e - r, t + n, e - n, t + r, e - n, t).cubicTo(e - n, t - r, e - r, t - n, e, t - n).cubicTo(e + r, t - n, e + n, t - r, e + n, t).close().build();
}
function eg(e) {
	if (!e.strokeHex) return {};
	let t = Ve({
		colorHex: e.strokeHex,
		width: B(e.strokeWidthPt ?? 1),
		...e.strokeDash ? { dash: e.strokeDash } : {}
	});
	return t ? { stroke: t } : {};
}
function tg(e) {
	return {
		paths: [Nh(e.x, e.y, e.w, e.h)],
		...e.fillHex ? { fillColorHex: e.fillHex } : {},
		...eg(e)
	};
}
function ng(e) {
	let t = new x();
	return e.points.forEach(([e, n], r) => r === 0 ? t.moveTo(e, n) : t.lineTo(e, n)), {
		paths: [t.build()],
		stroke: {
			colorHex: e.strokeHex,
			widthPt: e.widthPt
		}
	};
}
function rg(e) {
	let t = new x();
	return e.points.forEach(([e, n], r) => r === 0 ? t.moveTo(e, n) : t.lineTo(e, n)), t.close(), {
		paths: [t.build()],
		...e.fillHex ? { fillColorHex: e.fillHex } : {},
		...e.strokeHex ? { stroke: {
			colorHex: e.strokeHex,
			widthPt: e.widthPt ?? 1
		} } : {}
	};
}
function ig(e) {
	let t = s(e.cx, e.cy, e.r, e.r, e.startRad);
	return {
		paths: [new x().moveTo(e.cx, e.cy).lineTo(t[0], t[1]).append(o(e.cx, e.cy, e.r, e.r, e.startRad, e.sweepRad)).close().build()],
		fillColorHex: e.fillHex,
		...e.strokeHex ? { stroke: {
			colorHex: e.strokeHex,
			widthPt: 1
		} } : {}
	};
}
function ag(e, t) {
	let n = og(e.text, t, e.sizePt, e.colorHex), r = n.contentWidthPt, i = e.align === "center" ? -r / 2 : e.align === "right" ? -r : 0;
	return e.rotationDeg ? {
		line: n,
		x: e.x,
		y: e.y + i,
		rotationDeg: e.rotationDeg
	} : {
		line: n,
		x: e.x + i,
		y: e.y
	};
}
function og(e, t, n, r) {
	let { font: i, synthetic: a } = t, o = i.measure.textWidthPt(e, n) * (a?.widthScale ?? 1);
	return {
		tokens: [{
			kind: "text",
			text: e,
			isSpace: !1,
			resolvedRun: {
				...te,
				colorHex: r,
				fontSizePt: D(Math.round(n * 2))
			},
			font: i,
			fontSizePt: n,
			widthPt: o,
			bidiLevel: 0,
			...a ? { synthetic: a } : {}
		}],
		contentWidthPt: o,
		maxFontSizePt: n,
		availableWidthPt: o,
		firstLine: !0,
		resolved: f,
		isLastInParagraph: !0
	};
}
function sg(e, t) {
	let n = e.pageBackgroundFill?.imageResource, r = n === void 0 ? void 0 : t.get(n);
	if (r?.resourceName && r.prepared) return {
		name: r.resourceName,
		widthPt: r.prepared.widthPx * 72 / 96,
		heightPt: r.prepared.heightPx * 72 / 96
	};
}
function cg(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	if (!n.resources || n.resources.size === 0) return r;
	let i = /* @__PURE__ */ new Set(), a = (e) => {
		for (let t of e) if (t.kind === "image") t.image.resource && i.add(t.image.resource);
		else if (t.kind === "paragraph") for (let e of t.paragraph.runs) e.inlineImage?.resource && i.add(e.inlineImage.resource);
		else if (t.kind === "table") {
			for (let e of t.table.rows) for (let t of e.cells) a(t.content);
			a(t.table.overlay?.drawings ?? []);
		} else if (t.kind === "shape") {
			let e = (t) => {
				t.fill.imageResource && i.add(t.fill.imageResource), t.text && a(t.text.content);
				for (let n of t.children ?? []) e(n.shape);
			};
			e(t.shape);
		}
	};
	a(e);
	for (let e of n.charts?.values() ?? []) e.frameFillImage && i.add(e.frameFillImage.resource);
	n.pageBackgroundFill?.imageResource !== void 0 && i.add(n.pageBackgroundFill.imageResource);
	for (let e of t.values()) a(e);
	for (let e of n.footnotes?.values() ?? []) a(e);
	for (let e of n.endnotes?.values() ?? []) a(e);
	for (let e of n.comments?.values() ?? []) a(e.content);
	let o = n.pdfA ? vm(n.pdfA).part === 1 : !1, s = n.compact === !0, c = 0;
	for (let e of i) {
		let t = n.resources.get(e);
		if (!t) continue;
		if (Bu(t) || td(t) || gd(t)) {
			try {
				let n = Bu(t) ? Hu(t) : td(t) ? rd(t) : rf(t), i = [];
				for (let t of n.prims) {
					if (t.kind !== "image") continue;
					let n;
					try {
						n = u(t.png, {
							flattenAlpha: o,
							keepPalette: s
						});
					} catch {
						i.push("");
						continue;
					}
					c++;
					let a = `Im${c}`;
					i.push(a), r.set(`${e}#${String(i.length)}`, {
						resourceName: a,
						prepared: n
					});
				}
				r.set(e, {
					resourceName: "",
					metafile: n,
					...i.length > 0 ? { metafileImages: i } : {}
				});
			} catch {}
			continue;
		}
		let i;
		try {
			i = u(t, {
				flattenAlpha: o,
				keepPalette: s
			});
		} catch {
			continue;
		}
		c++, r.set(e, {
			resourceName: `Im${c}`,
			prepared: i
		});
	}
	return r;
}
function lg(e, t, n, r, i) {
	let a = i === void 0 ? {} : { structId: i }, o = e.layout.shapes.some((e) => e.seq !== void 0) || (e.layout.images?.length ?? 0) > 0, s = o ? { pictureId: ug++ } : {}, c = [];
	if (e.background) {
		let i = {
			x: t,
			y: r - (n + e.heightPt),
			width: e.widthPt,
			height: e.heightPt
		}, o = e.background.tile, l = {
			paths: [A(e.widthPt, e.heightPt)],
			transform: T([
				1,
				0,
				0,
				1,
				t,
				n
			], r)
		}, u = o ? xv.tileItems(e.background.resourceName, o, i) : [{
			type: "image",
			x: B(i.x),
			y: B(i.y),
			width: B(i.width),
			height: B(i.height),
			imageResourceName: e.background.resourceName
		}];
		for (let e of u) e.type === "image" && c.push({
			...e,
			clip: l,
			...a,
			...s
		});
	}
	let l = e.layout.shapes.map((e) => ({
		type: "shape",
		shape: {
			paths: e.paths,
			...e.fillColorHex ? { fillColorHex: e.fillColorHex } : {},
			...e.stroke ? { stroke: e.stroke } : {},
			transform: T([
				1,
				0,
				0,
				1,
				t,
				n
			], r)
		},
		...a,
		...s,
		seq: e.seq ?? 0
	})), u = e.layout.texts.map((e) => ({
		type: "line",
		line: e.line,
		originX: B(t + e.x),
		baselineY: B(r - (n + e.y)),
		...e.rotationDeg ? { rotationDeg: e.rotationDeg } : {},
		...a,
		...s,
		seq: e.seq ?? 2 ** 53 - 1
	})), d = (e.layout.images ?? []).map((e) => ({
		type: "image",
		x: B(t + e.x),
		y: B(r - (n + e.y + e.height)),
		width: B(e.width),
		height: B(e.height),
		imageResourceName: e.resourceName,
		...e.rotationDeg ? { rotationDeg: e.rotationDeg } : {},
		...a,
		...s,
		seq: e.seq ?? 0
	})), f = [
		...l,
		...u,
		...d
	];
	return o && f.sort((e, t) => e.seq - t.seq), [...c, ...f.map(({ seq: e, ...t }) => t)];
}
var ug = 1;
function dg(e, t, n, r, i, a) {
	if (e.textLines.length === 0) return;
	let o = e.upright === !0 || e.flipH || e.flipV ? 0 : -(e.rotation60k || 0) / 6e4, s = t + e.widthPt / 2, c = n + e.heightPt / 2;
	if (e.vertical) {
		let l = e.vertical === "vert270", u = Math.max(1, e.heightPt - e.insetTopPt - e.insetBottomPt), d = e.anchor === "b" ? e.widthPt - e.insetRightPt - e.textHeightPt : e.anchor === "ctr" ? (e.widthPt - e.textHeightPt) / 2 : e.insetLeftPt;
		for (let f of e.textLines) {
			let p = B_(f, f.resolved), m = W_(f.resolved.alignment, f.contentWidthPt, u), h = U_(f, f.resolved), g = l ? d + p - h : d + h, _ = fg(l ? t + g : t + e.widthPt - g, l ? n + e.insetBottomPt + m : n + e.heightPt - e.insetTopPt - m, s, c, o);
			r.push({
				type: "line",
				line: f,
				originX: B(_.x),
				baselineY: B(i - _.y),
				rotationDeg: (l ? 90 : -90) + o,
				...a === void 0 ? {} : { structId: a }
			}), d += p;
		}
		return;
	}
	if (e.textWarp) {
		pg(e, e.textWarp, t, n, r, i, a);
		return;
	}
	let l = n + e.heightPt, u = Math.max(1, e.widthPt - e.insetLeftPt - e.insetRightPt), d;
	d = e.anchor === "b" ? n + e.insetBottomPt + e.textHeightPt : e.anchor === "ctr" ? n + (e.heightPt + e.textHeightPt) / 2 : l - e.insetTopPt, e.textLines.forEach((n, l) => {
		d -= B_(n, n.resolved);
		let f = W_(n.resolved.alignment, n.contentWidthPt, u), p = e.textCharts?.get(l);
		if (p) {
			r.push(...lg(p, t + e.insetLeftPt + f, d, i, a));
			return;
		}
		let m = e.textShapes?.get(l);
		if (m) {
			_g(m, t + e.insetLeftPt + f, d, r, i, a);
			return;
		}
		let h = e.textTables?.get(l);
		if (h) {
			let n = d + h.heightPt;
			for (let a of h.rows) Av(r, a, t + e.insetLeftPt + f + h.xOffsetPt, n, i, h.colCount), n -= a.heightPt;
			return;
		}
		let g = n.resolved.indentLeft + (n.firstLine ? n.resolved.indentFirstLine : 0), _ = fg(t + e.insetLeftPt + g + f, d + U_(n, n.resolved), s, c, o);
		r.push({
			type: "line",
			line: n,
			originX: B(_.x),
			baselineY: B(i - _.y),
			...o === 0 ? {} : { rotationDeg: o },
			...a === void 0 ? {} : { structId: a }
		}), d -= e.textLineGaps?.get(l) ?? 0;
	});
}
function fg(e, t, n, r, i) {
	if (i === 0) return {
		x: e,
		y: t
	};
	let a = i * Math.PI / 180, o = Math.cos(a), s = Math.sin(a), c = e - n, l = t - r;
	return {
		x: n + c * o - l * s,
		y: r + c * s + l * o
	};
}
function pg(e, t, n, r, i, a, o) {
	let s = n + e.insetLeftPt, c = a - (r + e.heightPt) + e.insetTopPt, l = Math.max(1, e.widthPt - e.insetLeftPt - e.insetRightPt), u = Math.max(1, e.heightPt - e.insetTopPt - e.insetBottomPt), d = Math.max(1, ...e.textLines.map((e) => e.contentWidthPt)), f = [], p = 0;
	e.textLines.forEach((t, n) => {
		let r = B_(t, t.resolved);
		f.push(p + r - U_(t, t.resolved)), p += r + (e.textLineGaps?.get(n) ?? 0);
	});
	let m = f[0] ?? 0, h = f[f.length - 1] ?? 0, g = c, _ = Math.max(1, h - m + t.inkAbovePt + t.inkBelowPt), v = g + t.inkAbovePt - m;
	e.textLines.forEach((n, r) => {
		e.textCharts?.has(r) !== !0 && e.textShapes?.has(r) !== !0 && e.textTables?.has(r) !== !0 && i.push({
			type: "line",
			line: n,
			originX: B(s + W_(n.resolved.alignment, n.contentWidthPt, d)),
			baselineY: B(f[r] + v),
			warp: {
				preset: t.preset,
				...t.adjust === void 0 ? {} : { adjust: t.adjust },
				boxX: B(s),
				boxY: B(c),
				boxWidth: B(l),
				boxHeight: B(u),
				srcX: B(s),
				srcWidth: B(d),
				srcTop: B(g),
				srcHeight: B(_)
			},
			...o === void 0 ? {} : { structId: o }
		});
	});
}
function mg(e) {
	return {
		sink: (t, n) => xv.zSink(t ? e.floatsBehind : e.floatsFront, n),
		frame: e.floatFrame(),
		exclude: (t, n, r, i, a) => {
			e.excludeFloat(t, n, r, i, a);
		},
		pageHeight: e.ctx.pageHeight
	};
}
function hg(e, t, n) {
	let r = e.block.float;
	if (!r) return;
	let i = Pm(n, r, e.block.widthPt), a = Fm(n, r, e.block.heightPt);
	gg(e.block, i, a, t.sink(r.behind === !0, r.zOrder), t.pageHeight, void 0), r.wrap !== "none" && t.exclude(r, i, a, e.block.widthPt, e.block.heightPt);
}
function gg(e, t, n, r, i, a) {
	if (e.kind === "shape") {
		_g(e, t, n - e.heightPt, r, i, a);
		return;
	}
	if (e.kind === "chart") {
		r.push(...lg(e, t, n - e.heightPt, i, a));
		return;
	}
	let o = e.drawInset;
	r.push({
		type: "image",
		x: B(t + (o?.dxPt ?? 0)),
		y: B(i - (n - (o?.dyTopPt ?? 0))),
		width: B(o?.widthPt ?? e.widthPt),
		height: B(o?.heightPt ?? e.heightPt),
		imageResourceName: e.resourceName,
		...e.crop ? { crop: e.crop } : {},
		...e.wash ? { wash: e.wash } : {},
		...e.alpha === void 0 ? {} : { alpha: e.alpha },
		...e.rotationDeg ? { rotationDeg: e.rotationDeg } : {},
		...e.flipH ? { flipH: !0 } : {},
		...e.flipV ? { flipV: !0 } : {},
		...a === void 0 ? {} : { structId: a }
	}), e.outline && r.push(...vg(e.outline, t + (o?.dxPt ?? 0), i - (n - (o?.dyTopPt ?? 0)), o?.widthPt ?? e.widthPt, o?.heightPt ?? e.heightPt, a));
}
function _g(e, t, n, r, i, a) {
	let o = e.fillImageResourceName === void 0 ? void 0 : e.shadow, s = o !== void 0, c = s ? { pictureId: ug++ } : {};
	if (o && r.push({
		type: "shape",
		shape: {
			paths: e.paths,
			shadow: o,
			transform: T(fe(t, n, e.widthPt, e.heightPt, e.rotation60k, e.flipH, e.flipV), i)
		},
		...c,
		...a === void 0 ? {} : { structId: a }
	}), e.fillImageResourceName) {
		let o = {
			paths: e.paths,
			transform: T(fe(t, n, e.widthPt, e.heightPt, e.rotation60k, e.flipH, e.flipV), i)
		}, s = a === void 0 ? {} : { structId: a }, l = e.fillImageTile;
		if (l) for (let a of xv.tileItems(e.fillImageResourceName, l, {
			x: t,
			y: i - (n + e.heightPt),
			width: e.widthPt,
			height: e.heightPt
		}, e.fillImageTileFromCentre === !0)) a.type === "image" && r.push({
			...a,
			clip: o,
			...s,
			...c,
			...e.fillAlpha === void 0 ? {} : { alpha: e.fillAlpha }
		});
		else {
			let a = e.fillImageRect, l = t + (a ? a.left * e.widthPt : 0), u = e.widthPt * (a ? 1 - a.left - a.right : 1), d = e.heightPt * (a ? 1 - a.top - a.bottom : 1), f = i - (n + e.heightPt) + (a ? a.top * e.heightPt : 0);
			r.push({
				type: "image",
				x: B(l),
				y: B(f),
				width: B(u),
				height: B(d),
				imageResourceName: e.fillImageResourceName,
				...e.fillImageCrop ? { crop: e.fillImageCrop } : {},
				...e.fillAlpha === void 0 ? {} : { alpha: e.fillAlpha },
				...e.fillImageDuotone ? { duotone: e.fillImageDuotone } : {},
				clip: o,
				...s,
				...c
			});
		}
	}
	e.markerPaths && e.stroke && r.push({
		type: "shape",
		shape: {
			paths: e.markerPaths,
			fillColorHex: e.stroke.colorHex,
			transform: T(fe(t, n, e.widthPt, e.heightPt, e.rotation60k, e.flipH, e.flipV), i)
		},
		...a === void 0 ? {} : { structId: a }
	}), e.paths.some((e) => e.segments.length > 0) && r.push({
		type: "shape",
		shape: {
			paths: e.paths,
			...e.fillColorHex ? { fillColorHex: e.fillColorHex } : {},
			...e.fillGradient ? { fillGradient: e.fillGradient } : {},
			...e.fillAlpha === void 0 ? {} : { fillAlpha: e.fillAlpha },
			...e.stroke ? { stroke: e.stroke } : {},
			...e.shadow && !s ? { shadow: e.shadow } : {},
			transform: T(fe(t, n, e.widthPt, e.heightPt, e.rotation60k, e.flipH, e.flipV), i)
		},
		...c,
		...a === void 0 ? {} : { structId: a }
	});
	for (let o of e.children ?? []) _g(o.laid, t + o.xPt, n + e.heightPt - o.yPt - o.laid.heightPt, r, i, a);
	dg(e, t, n, r, i, a);
}
function vg(e, t, n, r, i, a) {
	return [
		"top",
		"bottom",
		"left",
		"right"
	].map((o) => ({
		type: "border",
		side: o,
		x: B(t),
		y: B(n),
		width: B(r),
		height: B(i),
		borderSizePt: e.widthPt,
		borderColorHex: e.colorHex,
		...a === void 0 ? {} : { structId: a }
	}));
}
function yg(e, t, n, r = 0) {
	if (!e) return;
	let i = e.posH?.align;
	if (i === "right") return n - t;
	if (i === "center") return (n - t) / 2;
	if (i === "left") return 0;
	let a = e.posH?.offsetPt ?? 0;
	return e.posH?.relativeFrom === "page" ? a - r : a;
}
function bg(e, t, n, r = 0, i) {
	let a = e.posV?.align;
	if (a !== void 0) {
		let t = e.posV?.relativeFrom === "page" || !i, o = t ? n : n - i.top, s = t ? 0 : i.bottom;
		return a === "top" ? o : a === "bottom" ? s + r : s + (o - s + r) / 2;
	}
	let o = e.posV?.offsetPt ?? 0;
	return e.posV?.relativeFrom === "page" ? n - o : t - o;
}
function xg(e, t, n, r, i, a, o, s = !1) {
	let c = [], l = n, u = new Qm(s), d = (e) => "float" in e && e.float?.behind === !0, f = e.some(d) ? [...e.filter(d), ...e.filter((e) => !d(e))] : e, p = [], m = (e) => {
		if (!d(e)) return c;
		let t = e.float?.zOrder;
		return { push: (...e) => p.push(...e.map((e) => ({
			...e,
			...t === void 0 ? {} : { z: t },
			behind: !0
		}))) };
	};
	for (let e of f) {
		if (e.kind === "table") {
			let n = Nm(e.float) ? yg(e.float, e.totalWidthPt, i, t) : void 0;
			if (n !== void 0 && e.float) {
				let i = bg(e.float, l, r, e.heightPt, o);
				for (let a of e.rows) Av(c, a, t + n, i, r, e.colCount), i -= a.heightPt;
				continue;
			}
			let a = t + e.xOffsetPt;
			for (let t of e.rows) Av(c, t, a, l, r, e.colCount), l -= t.heightPt;
			u.close(0);
			continue;
		}
		if (e.kind === "chart") {
			l -= u.open(e.spacingBeforePt) + e.heightPt;
			let n = W_(e.resolvedAlignment, e.widthPt, i);
			c.push(...lg(e, t + n, l, r, a)), l -= e.spacingAfterPt, u.close(eh(e));
			continue;
		}
		if (e.kind === "image") {
			let n = yg(e.float, e.widthPt, i, t);
			l -= n === void 0 ? u.open(e.spacingBeforePt) : e.spacingBeforePt;
			let s = n ?? W_(e.resolvedAlignment, e.widthPt, i), c = n === void 0 || !e.float ? l : bg(e.float, l, r, e.heightPt, o), d = m(e);
			d.push({
				type: "image",
				x: B(t + s),
				y: B(r - c),
				width: B(e.widthPt),
				height: B(e.heightPt),
				imageResourceName: e.resourceName,
				...e.crop ? { crop: e.crop } : {},
				...e.wash ? { wash: e.wash } : {},
				...e.alpha === void 0 ? {} : { alpha: e.alpha },
				...e.rotationDeg ? { rotationDeg: e.rotationDeg } : {},
				...e.flipH ? { flipH: !0 } : {},
				...e.flipV ? { flipV: !0 } : {}
			}), e.outline && d.push(...vg(e.outline, t + s, r - c, e.widthPt, e.heightPt, a)), n === void 0 && (l -= e.heightPt), l -= e.spacingAfterPt, n === void 0 && u.close(eh(e));
			continue;
		}
		if (e.kind === "shape") {
			let n = yg(e.float, e.widthPt, i, t);
			l -= n === void 0 ? u.open(e.spacingBeforePt) : e.spacingBeforePt;
			let s = n ?? W_(e.resolvedAlignment, e.widthPt, i), c = n === void 0 || !e.float ? l : bg(e.float, l, r, e.heightPt, o);
			_g(e, t + s, c - e.heightPt, m(e), r, a), n === void 0 && (l -= e.heightPt), l -= e.spacingAfterPt, n === void 0 && u.close(e.spacingAfterPt);
			continue;
		}
		l -= u.open(e.spacingBeforePt);
		let n = l;
		for (let n of e.lines) {
			let i = B_(n, e.resolved);
			l -= i;
			let o = e.resolved.indentLeft + (n.firstLine ? e.resolved.indentFirstLine : 0), s = W_(e.resolved.alignment, n.contentWidthPt, n.availableWidthPt);
			c.push({
				type: "line",
				line: n,
				originX: B(t + o + s),
				baselineY: B(r - (l + U_(n, e.resolved))),
				...a === void 0 ? {} : { structId: a }
			});
		}
		c.push(...Sg(e.resolved, t + e.resolved.indentLeft, t + i - e.resolved.indentRight, n, l, r)), l -= e.spacingAfterPt, u.close(e.spacingAfterPt);
	}
	return p.length > 0 ? [...xv.byZ(p), ...c] : c;
}
function Sg(e, t, n, r, i, a) {
	let o = [], s = Math.max(0, n - t);
	e.shading && o.push({
		type: "fill",
		x: B(t),
		y: B(a - r),
		width: B(s),
		height: B(Math.max(0, r - i)),
		fillColorHex: e.shading.colorHex
	});
	let c = e.borders;
	if (!c) return o;
	let l = (e) => e && e.style !== "none" ? e : void 0, u = (e) => e.width ?? Dm * Tm, d = l(c.top), f = l(c.bottom), p = l(c.left), m = l(c.right), h = t + Math.min(0, e.indentFirstLine), g = r + (d?.spacePt ?? 0), _ = i - (f?.spacePt ?? 0), v = p ? h - (p.spacePt ?? 0) - u(p) : h, y = m ? n + (m.spacePt ?? 0) + u(m) : n;
	for (let e of [
		"top",
		"bottom",
		"left",
		"right"
	]) {
		let t = l(c[e]);
		if (!t) continue;
		let r = u(t), i = e === "top" || e === "bottom", s = i ? v : e === "left" ? h - (t.spacePt ?? 0) - r / 2 : n + (t.spacePt ?? 0) + r / 2;
		o.push({
			type: "border",
			side: e,
			x: B(s),
			y: B(a - g),
			width: B(i ? Math.max(0, y - v) : 0),
			height: B(Math.max(0, g - _)),
			borderSizePt: r,
			borderColorHex: t.colorHex ?? "000000",
			...t.style === "single" ? {} : { borderStyle: t.style }
		});
	}
	return o;
}
function Cg(e, t, n, r) {
	if (t && e.embeddedFonts) {
		let i = t.trim().toLowerCase(), a = e.embeddedFonts.get(i);
		if (a) {
			let { variant: e, parsed: t } = a.resolveByStyle(n, r);
			return {
				fontKey: `embed:${i}:${e}`,
				parsed: t,
				...Og(e, n, r)
			};
		}
	}
	let i = e.registriesByFamily;
	if (i && i.size > 0) {
		let e = rs(t), a = e.key, o = i.get(a);
		o ||= (a = i.keys().next().value, i.get(a));
		let s = n || e.bold === !0, c = r || e.italic === !0, { variant: l, parsed: u } = o.resolveByStyle(s, c);
		return {
			fontKey: `${a}:${l}`,
			parsed: u,
			...Og(l, s, c, e.widthScale)
		};
	}
	let { variant: a, parsed: o } = e.registry.resolveByStyle(n, r);
	return {
		fontKey: a,
		parsed: o,
		...Og(a, n, r, rs(t).widthScale)
	};
}
function wg(e, t, n, r, i) {
	let a = e.registriesByFamily;
	if (!a || a.size === 0) return;
	let o = i === void 0 ? void 0 : qo(i), s = o ? a.get(o.family) : void 0;
	if (o && s) {
		let { variant: e, parsed: i } = s.resolveByStyle(n, r), a = Jo(o, t, e);
		if (a !== void 0 && i.glyphForCodepoint(t) !== 0) return {
			fontKey: `${o.family}:${e}`,
			parsed: i,
			widthScale: a
		};
	}
	let c = ps(t, a.has("jp") ? "jp" : a.has("kr") ? "kr" : "sc"), l = c ? [c] : [];
	for (let e of a.keys()) e !== c && l.push(e);
	for (let e of l) {
		let i = a.get(e);
		if (!i) continue;
		let { variant: o, parsed: s } = i.resolveByStyle(n, r);
		if (s.glyphForCodepoint(t) !== 0) return {
			fontKey: `${e}:${o}`,
			parsed: s
		};
	}
}
function Tg(e, t) {
	return !Pt(t) && !ji(t) ? t : Eg(e, t).join("");
}
function Eg(e, t) {
	let n = [...t].map((e) => e.codePointAt(0)), r = n.map((e) => String.fromCodePoint(e));
	for (let t = 0; t < n.length; t++) {
		let i = t + 1;
		for (; i < n.length && Mi(n[i]);) i++;
		if (i > t + 1 && Dg(n[t])) {
			let a = String.fromCodePoint(...n.slice(t, i)), o = a.normalize("NFC"), s = [...o].every((t) => e(t.codePointAt(0)).parsed.glyphForCodepoint(t.codePointAt(0)) !== 0);
			if (o !== a && s) {
				r[t] = o;
				for (let e = t + 1; e < i; e++) r[e] = "";
			}
			t = i - 1;
			continue;
		}
		let a = Nt(n[t]);
		a !== void 0 && e(n[t]).parsed.glyphForCodepoint(n[t]) === 0 && (r[t] = a);
	}
	return r;
}
function Dg(e) {
	return e < 1328 || e >= 7680 && e <= 8191;
}
function Og(e, t, n, r) {
	let i = t && e !== "bold" && e !== "boldItalic", a = n && e !== "italic" && e !== "boldItalic";
	return !i && !a && r === void 0 ? {} : { synthetic: {
		...i ? { bold: !0 } : {},
		...a ? { italic: !0 } : {},
		...r === void 0 ? {} : { widthScale: r }
	} };
}
function kg(e, t) {
	let n = Ag(e, t.codePointAt(0) ?? 0);
	if (t === "" || !e.faceFor || e.faceFor.size === 0) return [{
		text: t,
		face: n
	}];
	let r = [], i = "", a = n;
	for (let n of t) {
		let t = Ag(e, n.codePointAt(0));
		i !== "" && t.font !== a.font && (r.push({
			text: i,
			face: a
		}), i = ""), a = t, i += n;
	}
	return i !== "" && r.push({
		text: i,
		face: a
	}), r;
}
function Ag(e, t) {
	return e.faceFor?.get(t) ?? {
		font: e.font,
		...e.synthetic ? { synthetic: e.synthetic } : {}
	};
}
var jg = /* @__PURE__ */ new Set([
	8204,
	8205,
	9676,
	160,
	2404,
	2405
]);
function Mg(e, t) {
	return e.embeddedFonts?.has(t.trim().toLowerCase()) === !0 || e.registriesByFamily?.has(rs(t).key) === !0;
}
function Ng(e, t, n) {
	let r;
	for (let i of [
		"hAnsi",
		"eastAsia",
		"cs"
	]) {
		let a = t.fontFamily[i];
		if (a === void 0 || !Mg(e, a)) continue;
		let o = Cg(e, a, t.bold, t.italic);
		o.fontKey !== n.fontKey && (r ??= /* @__PURE__ */ new Map()).set(i, o);
	}
	return r;
}
function Pg(e, t, n, r) {
	let i = wg(e, t, n.bold, n.italic, r);
	if (!i) return;
	let { widthScale: a, ...o } = i, s = o.fontKey.split(":")[1], c = s === "bold" || s === "boldItalic" || s === "italic" ? s : "regular";
	return {
		...o,
		...Og(c, n.bold, n.italic, a)
	};
}
function Fg(e, t, n, r) {
	let i = Ng(e, t, n), a = (r) => {
		let a = i?.get(hs(r, t.rtl)) ?? n;
		return a.parsed.glyphForCodepoint(r) === 0 ? a !== n && n.parsed.glyphForCodepoint(r) !== 0 ? n : Pg(e, r, t, a.fontKey.split(":")[0]) ?? a : a;
	}, o = Ig(a, r), s = o ? (e) => o.get(e) ?? a(e) : a, c = Lg(a, r);
	return c ? (e) => jg.has(e) && c.parsed.glyphForCodepoint(e) !== 0 ? c : s(e) : s;
}
function Ig(e, t) {
	if (!ji(t)) return;
	let n, r;
	for (let i of t) {
		let t = i.codePointAt(0);
		Mi(t) ? r && n?.has(t) !== !0 && e(t).fontKey !== r.fontKey && r.parsed.glyphForCodepoint(t) !== 0 && (n ??= /* @__PURE__ */ new Map()).set(t, r) : r = e(t);
	}
	return n;
}
function Lg(e, t) {
	for (let n of t) {
		let t = n.codePointAt(0);
		if (!(t < 2304 || t > 3455 || t === 2404 || t === 2405)) return e(t);
	}
}
function Rg(e, t) {
	let n = [], r, i = "";
	for (let a of t) {
		let t = e(a.codePointAt(0));
		r && t.fontKey !== r.fontKey && (n.push({
			...r,
			text: i
		}), i = ""), r = t, i += a;
	}
	return r && n.push({
		...r,
		text: i
	}), n;
}
function zg(e, t, n, r) {
	let i;
	for (let a of r) {
		let r = a.codePointAt(0);
		if (i?.has(r) === !0) continue;
		let o = n(r);
		if (o.fontKey === t.fontKey) continue;
		let s = e.get(o.fontKey);
		s && (i ??= /* @__PURE__ */ new Map()).set(r, {
			font: s,
			...o.synthetic ? { synthetic: o.synthetic } : {}
		});
	}
	return i;
}
function Bg(e) {
	return e.kernAsAsked !== !0 && e.layoutProfile !== "word";
}
function Vg(e, t) {
	let n = t.kerningMinPt;
	return n === void 0 || e.kernAsAsked !== !0 ? Bg(e) : n > 0 && t.fontSizePt >= n;
}
var Hg = /* @__PURE__ */ new WeakMap();
function Ug(e, t, n) {
	if (t === Bg(n)) return e;
	let r = Hg.get(e);
	r || Hg.set(e, r = {});
	let i = t ? "kerned" : "plain";
	return r[i] ??= {
		...e,
		measure: Gi(e.parsed, t)
	};
}
function Wg(e, t, n) {
	if (!e || t === Bg(n)) return e;
	let r = /* @__PURE__ */ new Map();
	for (let [i, a] of e) r.set(i, {
		...a,
		font: Ug(a.font, t, n)
	});
	return r;
}
function Gg(e, t) {
	return e.get(t) ?? e.values().next().value;
}
function Kg(e, t, n, i) {
	let a = /* @__PURE__ */ new Map(), o = [...new Set([n.section, ...(n.sections ?? []).map((e) => e.properties)].flatMap((e) => e?.pageNumberFormat === void 0 ? [] : [e.pageNumberFormat]))].map((e) => Array.from({ length: 200 }, (t, n) => Mf(e, n + 1)).join("")).join(""), s = (e, t) => {
		let i = M(e.properties, t.properties, n.styles), o = Cg(n, i.fontFamily.ascii, i.bold, i.italic), { fontKey: s, parsed: c } = o, l = a.get(s);
		l || (l = {
			parsed: c,
			gids: /* @__PURE__ */ new Set()
		}, a.set(s, l));
		let u = Fg(n, i, o, e.text), d = Tg(u, e.text);
		for (let t of Rg(u, d)) {
			let n = a.get(t.fontKey);
			n || (n = {
				parsed: t.parsed,
				gids: /* @__PURE__ */ new Set()
			}, a.set(t.fontKey, n));
			let r = e.listMarker === !0 ? g_(t.text, t.parsed) : t.text, i = Ri(t.parsed, r);
			for (let e of i.gids) n.gids.add(e);
			for (let [e, t] of i.glyphText ?? []) n.glyphText ??= /* @__PURE__ */ new Map(), n.glyphText.has(e) || n.glyphText.set(e, t);
			i.glyphText || qg(n, t.parsed, r);
		}
		if (e.text.includes("	")) for (let e of r(t.properties, n.styles).tabs) {
			let t = e.leader === void 0 ? void 0 : k_.get(e.leader);
			t !== void 0 && l.gids.add(c.glyphForCodepoint(t.codePointAt(0)));
		}
	}, c = (e) => {
		for (let t of Vp(e)) {
			let { bold: e, italic: r } = up(t.variant), { variant: i, parsed: o } = n.registry.resolveByStyle(e, r), s = a.get(i);
			s || (s = {
				parsed: o,
				gids: /* @__PURE__ */ new Set()
			}, a.set(i, s));
			for (let e of t.text) s.gids.add(o.glyphForCodepoint(e.codePointAt(0)));
		}
	}, l = (e) => {
		let t = e ? i.get(e)?.metafile : void 0;
		for (let e of t?.prims ?? []) {
			if (e.kind !== "text") continue;
			let t = n.registry.resolveByStyle(e.bold === !0, e.italic === !0), r = a.get(t.variant);
			r || (r = {
				parsed: t.parsed,
				gids: /* @__PURE__ */ new Set()
			}, a.set(t.variant, r));
			for (let n of e.text) r.gids.add(t.parsed.glyphForCodepoint(n.codePointAt(0)));
		}
	}, u = (e) => {
		for (let t of e) if (t.kind === "paragraph") {
			for (let e of t.paragraph.runs) l(e.inlineImage?.resource);
			for (let e of n_(t.paragraph, n)) e.math ? c(e.math) : (!e.inlineImage || e.text) && (e.field === void 0 ? e.footnoteRef !== void 0 || e.endnoteRef !== void 0 || e.noteNumber ? s({
				text: `${e.text}0123456789 `,
				properties: e.properties
			}, t.paragraph) : s(e, t.paragraph) : s({
				text: `${e.text}0123456789${o}`,
				properties: e.properties
			}, t.paragraph));
		} else if (t.kind === "table") {
			for (let e of t.table.rows) for (let t of e.cells) {
				if (t.properties.hashOnOverflow === !0) {
					for (let e of t.content) if (e.kind === "paragraph") for (let t of e.paragraph.runs) s({
						text: "#",
						properties: t.properties
					}, e.paragraph);
				}
				u(t.content);
			}
			u(t.table.overlay?.drawings ?? []);
		} else if (t.kind === "shape") {
			let e = (t) => {
				t.text && u(t.text.content);
				for (let n of t.children ?? []) e(n.shape);
			};
			e(t.shape);
		} else if (t.kind === "image") l(t.image.resource);
		else {
			let e = n.charts?.get(t.chart.chartRelId);
			if (e) {
				let t = jh(e).map((e) => {
					let t = e === void 0 ? (() => {
						let e = n.registry.resolveByStyle(!1, !1);
						return {
							fontKey: e.variant,
							parsed: e.parsed
						};
					})() : Cg(n, e.family, e.bold === !0, e.italic === !0), r = a.get(t.fontKey);
					return r || (r = {
						parsed: t.parsed,
						gids: /* @__PURE__ */ new Set()
					}, a.set(t.fontKey, r)), r;
				}), r = (e) => {
					for (let n of t) for (let t of e) n.gids.add(n.parsed.glyphForCodepoint(t.codePointAt(0)));
				};
				e.title && r(e.title);
				for (let t of e.categories) r(t);
				e.series.forEach((e, t) => r(Dc(e, t))), e.catAxisTitle && r(e.catAxisTitle), e.valAxisTitle && r(e.valAxisTitle);
				for (let t of e.series) for (let e of t.pointLabels ?? []) r(e.text);
				r("0123456789.,-+E%() "), e.numberFormat && r(e.numberFormat);
			}
		}
	};
	u(e), (n.sections ?? []).some((e) => e.properties.lineNumbering) && u([{
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: "0123456789",
				properties: {}
			}]
		}
	}]);
	for (let e of t.values()) u(e);
	for (let e of n.footnotes?.values() ?? []) u(e);
	for (let e of n.endnotes?.values() ?? []) u(e);
	for (let e of n.comments?.values() ?? []) u(e.content), u(Vm(e, 1, {
		parentN: 1,
		depth: 1,
		done: !0
	})), u([{
		kind: "paragraph",
		paragraph: {
			properties: {},
			runs: [{
				text: "0123456789",
				properties: {}
			}]
		}
	}]);
	if (a.size === 0) {
		let e = n.registry.resolveByStyle(!1, !1);
		a.set(e.variant, {
			parsed: e.parsed,
			gids: /* @__PURE__ */ new Set()
		});
	}
	let d = /* @__PURE__ */ new Map(), f = 0;
	for (let [e, t] of a) {
		f++;
		let r = `F${f}`;
		d.set(e, {
			resourceName: r,
			parsed: t.parsed,
			measure: Gi(t.parsed, Bg(n)),
			gids: t.gids,
			...t.glyphText ? { glyphText: t.glyphText } : {},
			...t.drawnAs ? { glyphChars: Jg(t.drawnAs) } : {}
		});
	}
	return d;
}
function qg(e, t, n) {
	for (let r of n) {
		let n = r.codePointAt(0);
		if (n < 128 || n === 8209) continue;
		let i = t.glyphForCodepoint(n);
		if (i === 0 || Vi(t, i) === void 0) continue;
		e.drawnAs ??= /* @__PURE__ */ new Map();
		let a = e.drawnAs.get(i);
		a || e.drawnAs.set(i, a = /* @__PURE__ */ new Map()), a.set(n, (a.get(n) ?? 0) + 1);
	}
}
function Jg(e) {
	let t = /* @__PURE__ */ new Map();
	for (let [n, r] of e) {
		let e = -1, i = 0;
		for (let [t, n] of r) n > i && (e = t, i = n);
		t.set(n, e);
	}
	return t;
}
function Yg(e, t, n, r) {
	let i = M(e.properties.runProperties ?? {}, e.properties, t.styles).fontSizePt, a = ym(t), o = a === "flat" ? void 0 : Xg(e.properties, t, a);
	return {
		tokens: [],
		contentWidthPt: 0,
		maxFontSizePt: i,
		availableWidthPt: r,
		firstLine: !0,
		resolved: n,
		isLastInParagraph: !0,
		...o && o.ascentPt + o.descentPt > 0 ? {
			metricHeightPt: o.ascentPt + o.descentPt + o.lineGapPt,
			metricDescentPt: o.descentPt,
			metricTextHeightPt: o.ascentPt + o.descentPt + o.lineGapPt
		} : {}
	};
}
function Xg(e, t, n) {
	let r = M(e.runProperties ?? {}, e, t.styles), i = r.fontFamily.ascii, { parsed: a } = Cg(t, i, r.bold, r.italic);
	return z_(a, r.fontSizePt, n, i);
}
function Zg(e, t) {
	let n = ym(t);
	if (n === "flat") return bm;
	let r = Xg(e, t, n);
	return {
		model: n,
		markLinePt: r.ascentPt + r.descentPt + r.lineGapPt
	};
}
function Qg(e, t, n, i, a, o, s = !1) {
	let c = r(e.properties, t.styles), l = t.gridLinePitchPt !== void 0 && c.snapToGrid !== !1 ? {
		...c,
		gridLinePitchPt: t.gridLinePitchPt
	} : c;
	if (e.properties.sectionBreak === !0 && e.runs.length === 0) return {
		kind: "paragraph",
		resolved: l,
		lines: [],
		heightPt: 0,
		spacingBeforePt: 0,
		spacingAfterPt: 0
	};
	let u = y_(e, l), d = (e) => e === "left" ? "right" : e === "right" ? "left" : e, f = l.bidi === !0 ? {
		...l,
		alignment: d(l.alignment),
		indentLeft: l.indentRight,
		indentRight: l.indentLeft
	} : u === "rtl" && l.alignment === "left" ? {
		...l,
		alignment: "right"
	} : l, p = u_(e, t, n, i, a, u), m = s ? p : p.filter((e) => !(e.kind === "text" && e.pageBreak)), h = b_(f, a, !0), g = b_(f, a, !1), _ = Zg(e.properties, t), v = (e, n, r) => L_(e, n, g, f, t.hyphenator, t.layoutProfile ?? "ream", _, t.doNotExpandShiftReturn === !0, r), y = d_(m), b = /* @__PURE__ */ new Set(), x = /* @__PURE__ */ new Set(), S;
	if (y.parts.length === 1) S = v(y.parts[0].tokens, h, o);
	else {
		S = [];
		for (let [n, r] of y.parts.entries()) {
			let i = n === 0 ? h : g, a = v(r.tokens, i, o?.slice(S.length));
			a.length === 0 && (r.opens === "page" || r.endsPage) && a.push(Yg(e, t, f, Math.max(i, 0))), n > 0 && a.length > 0 && (r.opens === "page" ? x : b).add(S.length), S.push(...n === 0 ? a : a.map((e) => ({
				...e,
				firstLine: !1
			})));
		}
	}
	let C = S.length > 0 ? S : [Yg(e, t, f, Math.max(h, 0))], w = 0;
	for (let e of C) w += B_(e, f);
	let T = e.properties.numbering;
	return {
		kind: "paragraph",
		resolved: f,
		lines: C,
		heightPt: w,
		spacingBeforePt: f.spacingBefore,
		spacingAfterPt: f.spacingAfter,
		...T ? { list: {
			numId: T.numId,
			level: T.ilvl
		} } : {},
		...y.pageBreakBefore ? { pageBreakBefore: !0 } : {},
		...y.pageBreakAfter ? { pageBreakAfter: !0 } : {},
		...b.size > 0 ? { columnBreakLines: b } : {},
		...x.size > 0 ? { pageBreakLines: x } : {},
		...e.bookmarks && e.bookmarks.length > 0 ? { bookmarks: e.bookmarks } : {},
		source: e
	};
}
var $g = .66, e_ = {
	superscript: 1 / 3,
	subscript: -1 / 6
};
function t_(e, t) {
	return e.map((e) => e.kind === "glyph" ? {
		kind: "glyph",
		x: e.x,
		y: e.y,
		text: e.text,
		font: t(e.variant),
		sizePt: e.sizePt
	} : e.kind === "rule" ? {
		kind: "rule",
		x: e.x,
		y: e.y,
		w: e.w,
		h: e.h
	} : {
		kind: "path",
		segments: e.segments,
		...e.strokeWidthPt === void 0 ? {} : { strokeWidthPt: e.strokeWidthPt },
		...e.fill ? { fill: !0 } : {}
	});
}
function n_(e, t) {
	let n = !1, r = [];
	for (let i of e.runs) {
		let a = i.text.includes(S_) ? (n = !0, {
			...i,
			text: i.text.replaceAll(S_, "")
		}) : i, o = a.text.length > 0 ? M(a.properties, e.properties, t.styles) : void 0;
		if (!o || !o.caps && !o.smallCaps) {
			r.push(a);
			continue;
		}
		if (n = !0, o.caps) {
			r.push({
				...a,
				text: a.text.toUpperCase()
			});
			continue;
		}
		let s = 0, c = (e) => {
			let t = a.text[e];
			return t.toLowerCase() === t && t.toUpperCase() !== t;
		};
		for (let e = 1; e <= a.text.length; e++) {
			if (e < a.text.length && c(e) === c(s)) continue;
			let t = a.text.slice(s, e).toUpperCase();
			r.push(c(s) ? {
				...a,
				text: t,
				properties: {
					...a.properties,
					fontSizePt: B(o.fontSizePt * .8)
				}
			} : {
				...a,
				text: t
			}), s = e;
		}
	}
	return o_(n ? r : e.runs);
}
function r_(e) {
	return e.text.length > 0 && e.inlineImage === void 0 && e.math === void 0 && e.field === void 0 && e.footnoteRef === void 0 && e.endnoteRef === void 0 && e.noteNumber !== !0 && e.listMarker !== !0;
}
var i_ = 32;
function a_(e) {
	return e.charProperties ?? [...e.text].map(() => e.properties);
}
function o_(e) {
	if (!e.some((e) => wr(e.text))) return e;
	let t = [...e], n = -1;
	for (let e = 0; e < t.length; e++) {
		let r = t[e];
		if (!r_(r)) {
			(r.text.length > 0 || r.inlineImage !== void 0 || r.math !== void 0) && (n = -1);
			continue;
		}
		let i = n >= 0 ? t[n] : void 0;
		if (i && wr(i.text + r.text)) {
			let a = [...i.text].slice(-32), o = [...r.text].slice(0, i_), s = Gr([...a, ...o].join("")), c = 0;
			for (; c < o.length && !s[a.length + c];) c++;
			if (c > 0) {
				let a = o.slice(0, c).join(""), s = a_(r);
				t[n] = {
					...i,
					text: i.text + a,
					charProperties: [...a_(i), ...s.slice(0, c)]
				}, t[e] = {
					...r,
					text: r.text.slice(a.length),
					...r.charProperties ? { charProperties: s.slice(c) } : {}
				};
			}
		}
		t[e].text.length > 0 && (n = e);
	}
	return t;
}
function s_(e, t, n, r, i, a) {
	let o = i.charProperties;
	if (!o) return;
	let s = a === i.text ? void 0 : Eg(n, i.text), c = /* @__PURE__ */ new Map([[i.properties, r.colorHex]]), l = [], u = [...i.text].length;
	for (let n = 0; n < u; n++) {
		let r = o[n] ?? i.properties, a = c.get(r);
		a === void 0 && (a = M(r, t.properties, e.styles).colorHex, c.set(r, a));
		let u = s ? [...s[n]].length : 1;
		for (let e = 0; e < u; e++) l.push(a);
	}
	return l.some((e) => e !== r.colorHex) ? l : void 0;
}
function c_(e, t, n, r) {
	if (!e) return {};
	let i = e.slice(n, r);
	return i.some((e) => e !== t) ? { charColorsHex: i } : {};
}
function l_(e, t, n, r) {
	let { charColorsHex: i, ...a } = e;
	return i ? {
		...a,
		text: t,
		widthPt: r,
		...c_(i, e.resolvedRun.colorHex, n, n + [...t].length)
	} : {
		...e,
		text: t,
		widthPt: r
	};
}
function u_(e, t, n, r, i, a) {
	let o = n_(e, t).map((a) => {
		if (a.inlineImage) {
			let o = a.inlineImage.effectExtent, s = (o?.leftPt ?? 0) + (o?.rightPt ?? 0), c = (o?.topPt ?? 0) + (o?.bottomPt ?? 0), l = a.inlineImage.width + s, u = Math.min(l, i), d = l > 0 ? u / l : 1, f = (a.inlineImage.height + c) * d, p = o ? {
				dxPt: o.leftPt * d,
				dyPt: o.bottomPt * d,
				widthPt: a.inlineImage.width * d,
				heightPt: a.inlineImage.height * d
			} : void 0, m = a.inlineImage.resource ? r?.get(a.inlineImage.resource) : void 0, h = M(a.properties, e.properties, t.styles), { fontKey: g } = Cg(t, h.fontFamily.ascii, h.bold, h.italic);
			return {
				run: a,
				resolvedRun: h,
				font: Gg(n, g),
				fontSizePt: h.fontSizePt,
				isImage: !0,
				imageWidthPt: u,
				imageHeightPt: f,
				imageResourceName: m?.resourceName ?? "",
				...m?.metafile ? { imageMetafile: Oh(m.metafile, p?.widthPt ?? u, p?.heightPt ?? f, t, n, void 0, m.metafileImages) } : {},
				...a.inlineImage.outline ? { imageOutline: a.inlineImage.outline } : {},
				...a.inlineImage.shadow ? { imageShadow: a.inlineImage.shadow } : {},
				...a.inlineImage.wash ? { imageWash: a.inlineImage.wash } : {},
				...a.inlineImage.crop ? { imageCrop: a.inlineImage.crop } : {},
				...a.inlineImage.rotation60k ? { imageRotationDeg: a.inlineImage.rotation60k / 6e4 } : {},
				...a.inlineImage.flipH ? { imageFlipH: !0 } : {},
				...a.inlineImage.flipV ? { imageFlipV: !0 } : {},
				...p ? { imageDrawBox: p } : {}
			};
		}
		if (a.math) {
			let r = M(a.properties, e.properties, t.styles), i = r.fontSizePt, o = (e) => {
				let { bold: r, italic: i } = up(e), a = t.registry.resolveByStyle(r, i);
				return n.get(a.variant) ?? n.get(t.registry.resolveByStyle(!1, !1).variant);
			}, s = mp(a.math, { sizePt: i }, (e, t, n) => o(n).measure.textWidthPt(e, t)), { variant: c } = t.registry.resolveByStyle(r.bold, r.italic);
			return {
				run: a,
				resolvedRun: r,
				font: Gg(n, c),
				fontSizePt: i,
				isImage: !1,
				imageWidthPt: 0,
				imageHeightPt: 0,
				imageResourceName: "",
				math: {
					items: t_(s.items, o),
					widthPt: s.width,
					ascentPt: s.ascent,
					descentPt: s.descent
				}
			};
		}
		let o = M(a.properties, e.properties, t.styles), s = Cg(t, o.fontFamily.ascii, o.bold, o.italic), { fontKey: c, synthetic: l } = s, u = e_[o.verticalAlign] ?? 0, d = Vg(t, o), f = Ug(Gg(n, c), d, t), p = Fg(t, o, s, a.text), m = (() => {
			let e = Tg(p, a.text);
			return e === a.text ? a : {
				...a,
				text: e
			};
		})(), h = Wg(zg(n, s, p, m.text), d, t), g = s_(t, e, p, o, a, m.text);
		return {
			run: m,
			resolvedRun: o,
			font: f,
			...h ? { faceFor: h } : {},
			...g ? { charColorsHex: g } : {},
			...l ? { synthetic: l } : {},
			fontSizePt: u === 0 ? o.fontSizePt : o.fontSizePt * $g,
			...u === 0 ? {} : { risePt: o.fontSizePt * u },
			isImage: !1,
			imageWidthPt: 0,
			imageHeightPt: 0,
			imageResourceName: ""
		};
	}), s = o.some((e) => e.resolvedRun.rtl), c = o.some((e) => !e.isImage && ne(e.run.text));
	return a === "rtl" || s || c ? v_(o, ft(o.map((e) => ({
		text: e.run.text,
		...e.isImage || e.math !== void 0 ? { object: !0 } : {},
		...e.resolvedRun.rtl ? { rtl: !0 } : {}
	})), a)) : f_(o);
}
function d_(e) {
	let t = (e) => e.kind === "text" && e.pageBreak === !0, n = e.length > 0 && t(e[0]) && e.some((e) => !t(e)), r = e.length > 0 && t(e[e.length - 1]), i = [{
		tokens: [],
		endsPage: !1
	}], a = r ? e.length - 1 : e.length;
	for (let r of e.slice(+!!n, a)) t(r) ? (i[i.length - 1].endsPage = !0, i.push({
		tokens: [],
		opens: "page",
		endsPage: !1
	})) : r.kind === "text" && r.columnBreak ? i.push({
		tokens: [],
		opens: "column",
		endsPage: !1
	}) : i[i.length - 1].tokens.push(r);
	return r && (i[i.length - 1].endsPage = !0), {
		parts: i.filter((e, t) => t === 0 || e.tokens.length > 0 || e.opens === "page" || e.endsPage),
		pageBreakBefore: n,
		pageBreakAfter: r
	};
}
function f_(e) {
	let t = [];
	for (let n of e) {
		if (n.isImage) {
			t.push({
				kind: "image",
				imageResourceName: n.imageResourceName,
				widthPt: n.imageWidthPt,
				heightPt: n.imageHeightPt,
				...n.imageOutline ? { outline: n.imageOutline } : {},
				...n.imageShadow ? { shadow: n.imageShadow } : {},
				...n.imageWash ? { wash: n.imageWash } : {},
				...n.imageMetafile ? { metafile: n.imageMetafile } : {},
				...n.imageCrop ? { crop: n.imageCrop } : {},
				...n.imageRotationDeg ? { rotationDeg: n.imageRotationDeg } : {},
				...n.imageFlipH ? { flipH: !0 } : {},
				...n.imageFlipV ? { flipV: !0 } : {},
				...n.imageDrawBox ? { drawBox: n.imageDrawBox } : {},
				isSpace: !1,
				bidiLevel: 0
			});
			continue;
		}
		if (n.math) {
			t.push({
				kind: "math",
				items: n.math.items,
				widthPt: n.math.widthPt,
				ascentPt: n.math.ascentPt,
				descentPt: n.math.descentPt,
				isSpace: !1,
				bidiLevel: 0
			});
			continue;
		}
		if (n.run.listMarkerSpace === !0) {
			t.push(h_(n, 0));
			continue;
		}
		let e = (n.run.commentRangeRefs?.length ?? 0) > 0, r = 0;
		for (let i of C_(n.run.text)) for (let a of kg(n, i.text)) {
			let o = n.run.listMarker === !0 ? g_(a.text, a.face.font.parsed) : a.text, s = r;
			n.charColorsHex && (r += i.tab ? 1 : [...a.text].length), t.push({
				kind: "text",
				text: o,
				isSpace: i.isSpace,
				...c_(n.charColorsHex, n.resolvedRun.colorHex, s, r),
				...i.tab ? { tab: !0 } : {},
				...n.run.href === void 0 ? {} : { href: n.run.href },
				...n.run.footnoteRef === void 0 ? {} : { footnoteRef: n.run.footnoteRef },
				...n.run.anchor === void 0 ? {} : { anchor: n.run.anchor },
				...n.run.listMarker ? { listMarker: !0 } : {},
				...n.run.columnBreak ? { columnBreak: !0 } : {},
				...e ? { highlight: !0 } : {},
				resolvedRun: n.resolvedRun,
				font: a.face.font,
				...a.face.synthetic ? { synthetic: a.face.synthetic } : {},
				fontSizePt: n.fontSizePt,
				...n.risePt === void 0 ? {} : { risePt: n.risePt },
				widthPt: __(n, o, a.face),
				bidiLevel: 0
			});
		}
		n.run.pageBreak && t.push(p_(n));
	}
	return t;
}
function p_(e) {
	return {
		kind: "text",
		text: "",
		isSpace: !1,
		pageBreak: !0,
		resolvedRun: e.resolvedRun,
		font: e.font,
		fontSizePt: e.fontSizePt,
		widthPt: 0,
		bidiLevel: 0
	};
}
var m_ = 569 / 2048;
function h_(e, t) {
	return {
		kind: "text",
		text: "",
		isSpace: !1,
		listMarker: !0,
		listMarkerSpace: !0,
		resolvedRun: e.resolvedRun,
		font: e.font,
		fontSizePt: e.fontSizePt,
		widthPt: m_ * e.fontSizePt,
		bidiLevel: t
	};
}
function g_(e, t) {
	let n = "";
	for (let r of e) {
		let e = r.codePointAt(0) ?? 0, i = e > 127 && t.glyphForCodepoint(e) === 0;
		n += i && t.glyphForCodepoint(8226) !== 0 ? "•" : r;
	}
	return n;
}
function __(e, t, n) {
	let r = n ?? {
		font: e.font,
		...e.synthetic ? { synthetic: e.synthetic } : {}
	}, i = r.font.measure.textWidthPt(t, e.fontSizePt) * (r.synthetic?.widthScale ?? 1) * (e.resolvedRun.widthScale ?? 1), a = e.resolvedRun.letterSpacingPt;
	return a === void 0 || a === 0 ? i : i + a * r.font.measure.spacingSlots(t);
}
function v_(e, t) {
	let n = [], r = 0;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		if (a.isImage) {
			n.push({
				kind: "image",
				imageResourceName: a.imageResourceName,
				widthPt: a.imageWidthPt,
				heightPt: a.imageHeightPt,
				...a.imageOutline ? { outline: a.imageOutline } : {},
				...a.imageShadow ? { shadow: a.imageShadow } : {},
				...a.imageWash ? { wash: a.imageWash } : {},
				...a.imageMetafile ? { metafile: a.imageMetafile } : {},
				...a.imageCrop ? { crop: a.imageCrop } : {},
				...a.imageRotationDeg ? { rotationDeg: a.imageRotationDeg } : {},
				...a.imageFlipH ? { flipH: !0 } : {},
				...a.imageFlipV ? { flipV: !0 } : {},
				...a.imageDrawBox ? { drawBox: a.imageDrawBox } : {},
				isSpace: !1,
				bidiLevel: t[r] ?? 0
			}), r++;
			continue;
		}
		if (a.math) {
			n.push({
				kind: "math",
				items: a.math.items,
				widthPt: a.math.widthPt,
				ascentPt: a.math.ascentPt,
				descentPt: a.math.descentPt,
				isSpace: !1,
				bidiLevel: t[r] ?? 0
			}), r++;
			continue;
		}
		if (a.run.listMarkerSpace === !0) {
			n.push(h_(a, t[r] ?? 0)), r += [...a.run.text].length;
			continue;
		}
		let o = [...a.run.text], s = 0, c = !1, l = -1, u = { font: a.font }, d = (e) => {
			if (e <= s) return;
			let t = o.slice(s, e).join(""), r = a.run.listMarker === !0 ? g_(t, u.font.parsed) : t;
			n.push({
				kind: "text",
				text: r,
				isSpace: c,
				...c_(a.charColorsHex, a.resolvedRun.colorHex, s, e),
				...a.run.href === void 0 ? {} : { href: a.run.href },
				...a.run.footnoteRef === void 0 ? {} : { footnoteRef: a.run.footnoteRef },
				...a.run.anchor === void 0 ? {} : { anchor: a.run.anchor },
				...a.run.listMarker ? { listMarker: !0 } : {},
				...a.run.columnBreak ? { columnBreak: !0 } : {},
				...(a.run.commentRangeRefs?.length ?? 0) > 0 ? { highlight: !0 } : {},
				resolvedRun: a.resolvedRun,
				font: u.font,
				...u.synthetic ? { synthetic: u.synthetic } : {},
				fontSizePt: a.fontSizePt,
				...a.risePt === void 0 ? {} : { risePt: a.risePt },
				widthPt: __(a, r, u),
				bidiLevel: l
			});
		};
		for (let e = 0; e < o.length; e++) {
			let n = o[e], i = /\s/.test(n), f = t[r] ?? 0, p = Ag(a, n.codePointAt(0));
			e === 0 ? (c = i, l = f, u = p) : (i !== c || f !== l || p.font !== u.font) && (d(e), s = e, c = i, l = f, u = p), r++;
		}
		d(o.length), a.run.pageBreak && n.push(p_(a));
	}
	return n;
}
function y_(e, t) {
	if (t.bidi) return "rtl";
	let n = "";
	for (let t of e.runs) if (t.listMarker !== !0 && (t.inlineImage || (n += t.text), n.length > 64)) break;
	return ne(n) && p(n, "auto").paragraphLevel === 1 ? "rtl" : "ltr";
}
function b_(e, t, n) {
	let r = e.indentLeft, i = e.indentRight, a = n ? e.indentFirstLine : 0;
	return Math.max(1, t - r - i - a);
}
var x_ = /* @__PURE__ */ new Set([
	45,
	8208,
	8211,
	8212
]), S_ = "­";
function C_(e) {
	let t = [];
	if (e.length === 0) return t;
	let n = /(\t)|(\s+)|(\S+)/g, r;
	for (; (r = n.exec(e)) !== null;) if (r[1] !== void 0) t.push({
		text: "",
		isSpace: !0,
		tab: !0
	});
	else if (r[2] !== void 0) t.push({
		text: r[2],
		isSpace: !0
	});
	else if (r[3] !== void 0) for (let e of Ef(r[3])) t.push({
		text: e,
		isSpace: !1
	});
	return t;
}
var w_ = 50, T_ = .1;
function E_(e) {
	let t = [...e];
	return t.length > 0 ? t[t.length - 1].codePointAt(0) : 0;
}
function D_(e, t, n, r = !0) {
	let i = [], a = null, o = !1;
	for (let s of e) {
		let e = s.isSpace ? s.text.match(/\r\n|[\r\n]/gu)?.length ?? 0 : 0;
		if (e > 0) {
			for (let t = 0; t < e; t++) i.push({
				item: {
					type: "glue",
					width: 0,
					stretch: 1e6,
					shrink: 0
				},
				token: null
			}), i.push({
				item: {
					type: "penalty",
					width: 0,
					penalty: af,
					flagged: !1
				},
				token: null,
				softBreak: !0
			});
			a = null;
			continue;
		}
		if (s.isSpace || s.kind === "image" || s.kind === "math") {
			s.kind === "image" && (o || a !== null) && i.push({
				item: {
					type: "penalty",
					width: 0,
					penalty: 0,
					flagged: !1
				},
				token: null
			}), o = s.kind === "image", i.push({
				item: s.isSpace ? {
					type: "glue",
					width: s.widthPt,
					stretch: s.widthPt * .6,
					shrink: r ? s.widthPt * Cm : 0
				} : {
					type: "box",
					width: s.widthPt
				},
				token: s
			}), a = null;
			continue;
		}
		let c = s.text.codePointAt(0) ?? 0;
		(o || a !== null && Df(a, c)) && i.push({
			item: {
				type: "penalty",
				width: 0,
				penalty: 0,
				flagged: !1,
				...o ? {} : { stretch: s.fontSizePt * T_ }
			},
			token: null
		}), o = !1, a = E_(s.text);
		let l = t ? t.hyphenate(s.text) : [];
		if (l.length === 0) {
			let e = n !== void 0 && n > 0, t = (e && s.widthPt > n ? M_(s) : void 0) ?? (e && s.widthPt > n * 1.1 ? N_(s, n) : void 0);
			if (t) {
				t.forEach((e, t) => {
					t > 0 && i.push({
						item: {
							type: "penalty",
							width: 0,
							penalty: 0,
							flagged: !1
						},
						token: null
					}), i.push({
						item: {
							type: "box",
							width: e.widthPt
						},
						token: e
					});
				});
				continue;
			}
			i.push({
				item: {
					type: "box",
					width: s.widthPt
				},
				token: s
			});
			continue;
		}
		let u = s.font.measure.textWidthPt("-", s.fontSizePt), d = 0;
		for (let e = 0; e <= l.length; e++) {
			let t = e < l.length ? l[e] : s.text.length, n = s.text.substring(d, t), r = s.font.measure.textWidthPt(n, s.fontSizePt), a = {
				kind: "text",
				text: n,
				isSpace: !1,
				resolvedRun: s.resolvedRun,
				font: s.font,
				fontSizePt: s.fontSizePt,
				widthPt: r,
				bidiLevel: s.bidiLevel,
				...s.charColorsHex ? c_(s.charColorsHex, s.resolvedRun.colorHex, [...s.text.slice(0, d)].length, [...s.text.slice(0, t)].length) : {}
			};
			i.push({
				item: {
					type: "box",
					width: r
				},
				token: a
			}), e < l.length && i.push({
				item: {
					type: "penalty",
					width: u,
					penalty: w_,
					flagged: !0
				},
				token: null,
				hyphenWidthPt: u
			}), d = t;
		}
	}
	return i.push({
		item: {
			type: "glue",
			width: 0,
			stretch: 1e6,
			shrink: 0
		},
		token: null
	}), i.push({
		item: {
			type: "penalty",
			width: 0,
			penalty: af,
			flagged: !1
		},
		token: null
	}), i;
}
var O_ = 36, k_ = /* @__PURE__ */ new Map([
	["dot", "."],
	["hyphen", "-"],
	["underscore", "_"],
	["middleDot", "·"]
]);
function A_(e, t, n, r) {
	let i = t.tabs, a = t.indentLeft + (n ? t.indentFirstLine : 0);
	for (let o = 0; o < e.length; o++) {
		let s = e[o];
		if (!s) continue;
		if (s.kind !== "text" || s.tab !== !0) {
			a += s.widthPt;
			continue;
		}
		let c = 0, l = 0, u = !1;
		for (let t = o + 1; t < e.length; t++) {
			let n = e[t];
			if (n.kind === "text" && n.tab === !0) break;
			if (!u && n.kind === "text") {
				let e = n.text.indexOf(".");
				e >= 0 && (l = c + n.font.measure.textWidthPt(n.text.slice(0, e), n.fontSizePt), u = !0);
			}
			c += n.widthPt;
		}
		let d = (e) => e.relativeTo === "center" ? r / 2 : e.relativeTo === "right" ? r : e.positionPt, f = i.find((e) => d(e) > a + .01), p = n && t.indentFirstLine < 0 && t.indentLeft > a + .01 ? t.indentLeft : void 0, m = f ? d(f) : void 0, h = m !== void 0 && (p === void 0 || m <= p) ? m : p ?? (Math.floor(a / O_) + 1) * O_, g = f?.alignment ?? "left";
		if (c === 0 && g !== "left") {
			let t = e[o + 1];
			if (t?.kind === "text" && t.tab === !0) {
				e[o] = {
					...s,
					widthPt: 0,
					text: ""
				};
				continue;
			}
		}
		let _ = h;
		g === "right" ? _ = h - c : g === "center" ? _ = h - c / 2 : g === "decimal" && (_ = h - (u ? l : c));
		let v = Math.max(0, _ - a), y = f?.leader === void 0 ? void 0 : k_.get(f.leader), b = y === void 0 ? "" : j_(s, y, v);
		e[o] = {
			...s,
			widthPt: v,
			text: b
		}, a += v;
	}
}
function j_(e, t, n) {
	let r = e.font.measure.textWidthPt(t, e.fontSizePt);
	return r > 0 ? t.repeat(Math.max(0, Math.floor(n / r))) : "";
}
function M_(e) {
	if (e.kind !== "text") return;
	let t = [], n = 0;
	for (let r = 0; r < e.text.length; r++) x_.has(e.text.codePointAt(r) ?? 0) && r !== n && r !== e.text.length - 1 && (t.push(e.text.slice(n, r + 1)), n = r + 1);
	if (t.length === 0) return;
	t.push(e.text.slice(n));
	let r = 0;
	return t.map((t) => {
		let n = l_(e, t, r, e.font.measure.textWidthPt(t, e.fontSizePt));
		return e.charColorsHex && (r += [...t].length), n;
	});
}
function N_(e, t) {
	if (e.kind !== "text") return;
	let n = [...e.text];
	if (e.font.measure.textWidthPt(n.slice(0, P_).join(""), e.fontSizePt) > t) return;
	let r = [], i = 0;
	for (; i < n.length;) {
		let a = i + 1, o = n[i], s = e.font.measure.textWidthPt(o, e.fontSizePt);
		if (s > t && i === 0 && n.length === 1) return;
		for (; a < n.length;) {
			let r = o + n[a], i = e.font.measure.textWidthPt(r, e.fontSizePt);
			if (i > t) break;
			o = r, s = i, a++;
		}
		r.push(l_(e, o, i, s)), i = a;
	}
	return r.length > 1 ? r : void 0;
}
var P_ = 6;
function F_(e, t, n, r, i, a, o, s = !1) {
	let c = t, l = n;
	for (; c < l && (e[c].token === null || !i && e[c].token?.isSpace === !0);) c++;
	let u = (e) => e != null && e.kind === "text" && (e.resolvedRun.underline !== "none" || e.resolvedRun.strike);
	for (; l > c && (e[l - 1].token === null || e[l - 1].token?.isSpace === !0 && !u(e[l - 1].token));) l--;
	if (c >= l && !s) return null;
	let d = [];
	for (let t = c; t < l; t++) {
		let n = e[t].token;
		n && d.push(n);
	}
	A_(d, a, i, r);
	let f = e[n]?.hyphenWidthPt;
	if (f !== void 0) {
		let e = d.length - 1, t = d[e];
		t && t.kind === "text" && (d[e] = {
			...t,
			text: t.text + "-",
			widthPt: t.widthPt + f
		});
	}
	let p = (e) => e.kind === "text" ? e.fontSizePt : e.kind === "image" ? e.heightPt : 0, m = 0, h = 0, g = 0, _ = 0, v = o.model !== "flat", y = 0, b = 0, x = 0, S = 0, C = 0, w = d.some((e) => !e.isSpace);
	for (let e of d) {
		if (m += e.widthPt, w && e.isSpace) continue;
		let t = p(e);
		if (t > h && (h = t), e.kind === "math") g = Math.max(g, e.ascentPt), _ = Math.max(_, e.descentPt);
		else if (v && e.kind === "text") {
			let t = z_(e.font.parsed, e.fontSizePt, o.model, R_(e)), n = t.ascentPt + t.lineGapPt;
			e.listMarker === !0 ? (x = Math.max(x, n), S = Math.max(S, t.descentPt)) : (y = Math.max(y, n), b = Math.max(b, t.descentPt));
		} else v && e.kind === "image" && (C = Math.max(C, e.heightPt));
	}
	let T = y + b > 0, E = Math.max(y, x), D = T ? b : S, ee = v && E + D + C > 0, O = E + D > 0 ? E + D : o.markLinePt;
	return {
		tokens: d,
		contentWidthPt: m,
		maxFontSizePt: h,
		availableWidthPt: r,
		firstLine: i,
		resolved: a,
		isLastInParagraph: !1,
		mathAscentPt: g,
		mathDescentPt: _,
		...ee ? {
			metricHeightPt: Math.max(E, C) + D,
			metricDescentPt: D,
			metricTextHeightPt: O
		} : {}
	};
}
function I_(e, t, n) {
	let r = e[0];
	if (r?.kind !== "text" || r.tab !== !0) return e;
	let i = e.map((e) => ({ ...e }));
	A_(i, t, !0, n);
	let a = e.slice();
	for (let e = 0; e < a.length; e++) {
		let t = a[e];
		if (t.kind !== "text" || t.tab !== !0) break;
		a[e] = {
			...t,
			widthPt: i[e].widthPt
		};
	}
	return a;
}
function L_(e, t, n, r, i, a, o, s, c) {
	if (e.length === 0) return [];
	let l = c ?? [t, n], u = I_(e, r, l[0] ?? t), d = r.alignment === "both" || r.alignment === "distribute", f = D_(u, i, Math.max(0, ...l), d), p = f.map((e) => e.item), m = a === "ream" ? _f(p, l).breaks : vf(p, l), h = (e) => {
		let t = [], n = 0, i = !0, a = 0;
		for (let [c, u] of e.entries()) {
			let d = a < l.length ? l[a] : l[l.length - 1], p = F_(f, n, u, d, i, r, o, c < e.length - 1);
			p && t.push(s && f[u]?.softBreak ? {
				...p,
				noJustify: !0
			} : p), n = u + 1, i = !1, a++;
		}
		return t;
	}, g = h(m), _ = (e) => Math.max(0, ...e.map((e) => e.contentWidthPt - e.availableWidthPt));
	if (a === "ream" && g.length === 1 && _(g) > .01) {
		let e = h(vf(p, l));
		e.length > 1 && _(e) < _(g) - .01 && (g = e);
	}
	return g.length > 0 && (g[g.length - 1].isLastInParagraph = !0), g;
}
function R_(e) {
	let t = e.resolvedRun.fontFamily;
	if (e.resolvedRun.rtl) return t.cs;
	let n = !1;
	for (let r of e.text) {
		let e = hs(r.codePointAt(0) ?? 0);
		if (e === "cs" || e === "eastAsia") return t[e];
		e === "hAnsi" && (n = !0);
	}
	return n ? t.hAnsi ?? t.ascii : t.ascii;
}
function z_(e, t, n, r) {
	let i = n === "word" && r !== void 0 ? xm.get(r.trim().toLowerCase()) : void 0;
	if (i) {
		let e = t / 2048;
		return {
			ascentPt: i[0] * e,
			lineGapPt: i[1] * e,
			descentPt: i[2] * e
		};
	}
	let a = t / e.unitsPerEm, o = e.vmetrics, s = o.useTypoMetrics ? o.typoAscent : e.ascender, c = o.useTypoMetrics ? o.typoDescent : e.descender, l = o.useTypoMetrics ? o.typoLineGap : e.lineGap;
	return {
		ascentPt: s * a,
		descentPt: -c * a,
		lineGapPt: l * a
	};
}
function B_(e, t) {
	let n = V_(e, t), r = t.gridLinePitchPt;
	return r !== void 0 && r > 0 ? Math.ceil(n / r - 1e-6) * r : n;
}
function V_(e, t) {
	let n = e.maxFontSizePt || 12, r = e.metricHeightPt ?? n * 1.2, i = (e.mathAscentPt ?? 0) + (e.mathDescentPt ?? 0), a = i > 0 ? i * 1.05 : 0;
	if (t.spacingLineRule === "exact" && t.spacingLine >= 0) return Math.max(t.spacingLine, a);
	if (t.spacingLineRule === "atLeast" && t.spacingLine > 0) return Math.max(r, t.spacingLine, a);
	let o = Math.round(t.spacingLine * 20), s = o > 0 ? o / 240 : 1, c = e.metricTextHeightPt === void 0 ? r * s : r + (s - 1) * e.metricTextHeightPt;
	return Math.max(c, a);
}
function H_(e) {
	let t = e.maxFontSizePt || 12, n = e.metricDescentPt ?? t * .2;
	return Math.max(n, e.mathDescentPt ?? 0);
}
function U_(e, t) {
	let n = H_(e), r = V_(e, t), i = V_(e, {
		...t,
		spacingLineRule: "auto",
		spacingLine: B(0)
	});
	return n + (t.spacingLineRule === "auto" ? Math.max(0, r - i) : 0) + (B_(e, t) - r) / 2;
}
function W_(e, t, n) {
	return e === "right" ? Math.max(0, n - t) : e === "center" ? Math.max(0, (n - t) / 2) : 0;
}
function G_(e) {
	let t = 0, n = 0;
	for (let r of e.tokens) {
		if (r.kind !== "text" || r.isSpace) continue;
		let e = r.font.measure.textInkPt(r.text, r.fontSizePt), i = r.risePt ?? 0;
		t = Math.max(t, e.above + i), n = Math.max(n, e.below - i);
	}
	return {
		above: t,
		below: n
	};
}
function K_(e, t) {
	let n = e.rows.map((e) => {
		let t = [], n = e.properties.gridBefore ?? 0;
		for (let r of e.cells) t.push(n), n += Math.max(1, r.properties.colSpan ?? 1);
		return t;
	}), r = !1, i = e.rows.map((i, a) => {
		let o = i.cells.map((i, o) => {
			let s = t[a]?.[o] ?? "standalone";
			if (s !== "middle" && s !== "end" || i.properties.shading?.colorHex) return i;
			let c = n[a]?.[o];
			if (c === void 0) return i;
			for (let o = a - 1; o >= 0; o--) {
				let a = n[o]?.indexOf(c) ?? -1;
				if (a < 0) break;
				let s = e.rows[o]?.cells[a], l = t[o]?.[a] ?? "standalone";
				if (!s) break;
				if (l === "start") {
					let e = s.properties.shading;
					if (!e?.colorHex) break;
					return r = !0, {
						...i,
						properties: {
							...i.properties,
							shading: e
						}
					};
				}
				if (l !== "middle") break;
			}
			return i;
		});
		return {
			...i,
			cells: o
		};
	});
	return r ? {
		...e,
		rows: i
	} : e;
}
function q_(e, t) {
	let n = e.cells[0];
	if (!n) return !1;
	let i = n.content.filter((e) => e.kind === "paragraph");
	return i.length > 0 && i.every((e) => r(e.paragraph.properties, t.styles).keepNext);
}
function J_(e, t, n) {
	let r = 0;
	for (let i = t; i < e.length && (r += Math.min(e[i].heightPt, n), e[i].keepNext); i++);
	return r;
}
function Y_(e, t, n, r, i) {
	let a = ev(e, t, n, i), o = e.rows.map((e) => e.cells.map((e) => e.properties.merge ?? "standalone"));
	e = K_(e, o);
	let s = [], c = a.length, l = [];
	for (let i = 0; i < e.rows.length; i++) {
		let u = lv(e.rows[i], i, e.rows.length, c, e.properties, a, t, n, r, o[i] ?? [], l), d = [], f = e.rows[i].properties.gridBefore ?? 0;
		for (let t of e.rows[i].cells) {
			let e = Math.max(1, t.properties.colSpan ?? 1);
			for (let n = 0; n < e; n++) d[f + n] = t.properties.borders;
			f += e;
		}
		l = d;
		let p = e.rows[i].properties, m = i < e.rows.length - 1 && q_(e.rows[i], t);
		s.push(p.isHeader || p.pageBreakBefore || p.sheetTopPt !== void 0 || m ? {
			...u,
			...p.isHeader ? { isHeader: !0 } : {},
			...p.pageBreakBefore ? { breakBefore: !0 } : {},
			...p.sheetTopPt === void 0 ? {} : { sheetTopPt: p.sheetTopPt },
			...m ? { keepNext: !0 } : {}
		} : u);
	}
	Z_(s);
	let u = s.reduce((e, t) => e + t.heightPt, 0), d = a.reduce((e, t) => e + t, 0), f = (e.properties.indentPt ?? 0) + $_(e.properties.alignment, i, d) - Q_(e, s, t), p = e.overlay ? X_(e.overlay, t, n, r, i) : void 0;
	return {
		kind: "table",
		...e.properties.float ? { float: e.properties.float } : {},
		rows: s,
		heightPt: u,
		totalWidthPt: d,
		colCount: c,
		xOffsetPt: f,
		...p ? { overlay: p } : {}
	};
}
function X_(e, t, n, r, i) {
	let a = [];
	for (let o of e.drawings) {
		if (o.kind !== "image" && o.kind !== "shape" && o.kind !== "chart") continue;
		let e = Sh(o, t, n, r, i);
		(e.kind === "image" || e.kind === "shape" || e.kind === "chart") && a.push({
			block: e,
			xPt: e.float?.posH?.offsetPt ?? 0,
			yPt: e.float?.posV?.offsetPt ?? 0
		});
	}
	if (a.length !== 0) return {
		sheetLeftPt: e.sheetLeftPt,
		widthPt: e.widthPt,
		leftPt: e.leftPt,
		mirrored: e.mirrored === !0,
		drawings: a
	};
}
function Z_(e) {
	for (let t = 0; t < e.length; t++) for (let n of e[t].cells) {
		if (n.mergeRole !== "start") continue;
		let r = t;
		for (let i = t + 1; i < e.length; i++) {
			let t = e[i].cells.find((e) => e.colStart === n.colStart);
			if (!t || t.mergeRole !== "middle" && t.mergeRole !== "end" || (r = i, t.mergeRole === "end")) break;
		}
		let i = 0;
		for (let n = t; n <= r; n++) i += e[n].heightPt;
		let a = n.totalHeightPt - i;
		a > .01 && (e[r] = {
			...e[r],
			heightPt: e[r].heightPt + a
		});
	}
}
function Q_(e, t, n) {
	if (n.typesetBy !== "word" || (n.compatibilityMode ?? 0) >= 15 || (e.properties.alignment ?? "left") !== "left" || e.properties.float) return 0;
	let r = t[0];
	return !r || r.columnXOffsets[0] !== 0 ? 0 : r.cells[0]?.padLeftPt ?? 0;
}
function $_(e, t, n) {
	let r = t - n;
	return r <= 0 || !e || e === "left" ? 0 : e === "center" ? r / 2 : r;
}
function ev(e, t, n, r) {
	let i = e.grid.length;
	for (let t of e.rows) {
		let e = t.properties.gridBefore ?? 0;
		for (let n of t.cells) e += Math.max(1, n.properties.colSpan ?? 1);
		e > i && (i = e);
	}
	if (i === 0) return [];
	let a = nv(e).length < i, o = !a && e.properties.layout !== "fixed" && tv(e, r), s = rv(e, i, r, a || o);
	if (s && o) {
		let t = s.reduce((e, t) => e + t, 0), n = av(e, r);
		if (t > 0) return s.map((e) => e * n / t);
	}
	if (s) return s;
	if (nv(e).some((e) => e > 0)) return iv(e, r, i);
	let c = Array(i).fill(0);
	for (let r of e.rows) {
		let a = r.properties.gridBefore ?? 0;
		for (let o = 0; o < r.cells.length; o++) {
			let s = r.cells[o], l = Math.max(1, s.properties.colSpan ?? 1), u = s.properties.margins?.left ?? e.properties.defaultCellMargins?.left ?? Em * wm, d = s.properties.margins?.right ?? e.properties.defaultCellMargins?.right ?? Em * wm, f = 0;
			for (let e of s.content) {
				if (e.kind !== "paragraph") continue;
				let r = sv(e.paragraph, t, n);
				r > f && (f = r);
			}
			let p = (f + u + d) / l;
			for (let e = 0; e < l && a + e < i; e++) p > c[a + e] && (c[a + e] = p);
			a += l;
		}
	}
	let l = c.reduce((e, t) => e + t, 0), u = ov(e, r);
	if (l === 0) return iv(e, r, i);
	if (u !== void 0 && u > 0) {
		let e = u / l;
		return c.map((t) => t * e);
	}
	if (l > r) {
		let e = r / l;
		return c.map((t) => t * e);
	}
	return c;
}
function tv(e, t) {
	let n = ov(e, t);
	if (n === void 0 || n <= 0) return !1;
	let r = nv(e).reduce((e, t) => e + t, 0) * wm;
	return r > 0 && r < n / 2;
}
function nv(e) {
	return e.grid.map((e) => Math.round(e * 20));
}
function rv(e, t, n, r = !1) {
	if (e.properties.layout !== "fixed" && !r) return;
	let i = av(e, n), a = (e) => {
		let t = e.properties;
		if (t.widthFraction !== void 0) return t.widthFraction * i;
		if (t.width !== void 0 && t.widthType !== "auto" && t.widthType !== "nil") return t.width;
	}, o = Array(t).fill(0), s = [], c = !1, l = 0;
	for (let t of e.rows) {
		if (t.cells.length < 2) continue;
		let e = t.properties.gridBefore ?? 0;
		for (let n of t.cells) e += Math.max(1, n.properties.colSpan ?? 1);
		e > l && (l = e);
	}
	let u = l > 0 && l < t ? l : t;
	for (let t of e.rows) {
		let e = t.properties.gridBefore ?? 0;
		for (let n of t.cells) {
			let t = Math.max(1, n.properties.colSpan ?? 1), r = a(n);
			r !== void 0 && r > 0 && (c = !0, t === 1 ? r > o[e] && (o[e] = r) : s.push({
				start: e,
				span: t,
				widthPt: r
			})), e += t;
		}
	}
	if (!c) return;
	for (let e of s) {
		let t = Math.min(e.start + e.span, u), n = 0, r = [];
		for (let i = e.start; i < t; i++) n += o[i], o[i] === 0 && r.push(i);
		let i = e.widthPt - n;
		if (!(i <= 0)) {
			if (r.length > 0) {
				let e = i / r.length;
				for (let t of r) o[t] = e;
			} else if (n > 0) for (let r = e.start; r < t; r++) o[r] = o[r] * (e.widthPt / n);
		}
	}
	let d = nv(e), f = [], p = 0;
	for (let e = 0; e < u; e++) o[e] > 0 ? p += o[e] : f.push(e);
	if (f.length > 0) {
		let e = Math.max(0, i - p), t = f.reduce((e, t) => e + (d[t] ?? 0), 0);
		for (let n of f) o[n] = t > 0 ? (d[n] ?? 0) / t * e : e / f.length;
	}
	let m = o.reduce((e, t) => e + t, 0);
	if (m <= 0) return;
	let h = m > i ? i / m : 1;
	return o.map((e) => e * h);
}
function iv(e, t, n) {
	let r = nv(e), i = r.reduce((e, t) => e + t, 0);
	if (i > 0) {
		let n = av(e, t);
		return r.map((e) => e / i * n);
	}
	let a = t / n;
	return Array(n).fill(a);
}
function av(e, t) {
	let n = ov(e, t);
	if (n !== void 0 && n > 0) return n;
	let r = nv(e).reduce((e, t) => e + t, 0);
	return r > 0 ? r * wm : t;
}
function ov(e, t) {
	let n = e.properties.widthPt, r = e.properties.widthType;
	if (n !== void 0 && n > 0 && r === "dxa") return n;
	let i = e.properties.widthFraction;
	if (i !== void 0 && r === "pct") return i * t;
}
function sv(e, t, n) {
	let r = 0;
	for (let i of e.runs) {
		let a = M(i.properties, e.properties, t.styles), o = Cg(t, a.fontFamily.ascii, a.bold, a.italic);
		for (let e of Rg(Fg(t, a, o, i.text), i.text)) r += Ug(Gg(n, e.fontKey), Vg(t, a), t).measure.textWidthPt(e.text, a.fontSizePt) * (e.synthetic?.widthScale ?? 1) * (a.widthScale ?? 1);
	}
	return r;
}
function cv(e, t, n) {
	let r = e[t];
	if (n <= 1) return r;
	let i = r?.bottom;
	for (let r = 1; r < n; r++) {
		let n = e[t + r]?.bottom;
		hv(i, n) === n && (i = n);
	}
	return i === r?.bottom ? r : {
		...r,
		...i ? { bottom: i } : {}
	};
}
function lv(e, t, n, r, i, a, o, s, c, l, u) {
	let d = [], f = [], p = Math.min(Math.max(0, e.properties.gridBefore ?? 0), a.length), m = a.slice(0, p).reduce((e, t) => e + t, 0), h = p;
	for (let p = 0; p < e.cells.length; p++) {
		let g = e.cells[p], _ = Math.max(1, g.properties.colSpan ?? 1), v = 0;
		for (let e = 0; e < _ && h + e < a.length; e++) v += a[h + e];
		let y = Math.min(_, Math.max(1, g.properties.paintColumns ?? _)), b = g.properties.paintAtEnd === !0 ? _ - y : 0, x = 0, S = 0;
		for (let e = 0; e < b + y && h + e < a.length; e++) e < b ? S += a[h + e] : x += a[h + e];
		f.push(m);
		let C = l[p] ?? "standalone", w = p > 0 ? e.cells[p - 1].properties.borders : void 0, T = pv(g, i, v, o, s, c, t, h, _, n, r, C, w, cv(u, h, _));
		d.push(x < v ? {
			...T,
			paintWidthPt: x,
			...S > 0 ? { paintOffsetPt: S } : {}
		} : T), m += v, h += _;
	}
	let g = o.typesetBy === "word" ? uv(d, t === n - 1) : void 0, _ = g && (g.topPt > 0 || g.bottomPt > 0) ? g : void 0;
	_ && d.splice(0, d.length, ..._.cells);
	let v = _ ? { borderBands: {
		topPt: _.topPt,
		bottomPt: _.bottomPt
	} } : {}, y = 0;
	for (let e of d) e.mergeRole !== "start" && e.totalHeightPt > y && (y = e.totalHeightPt);
	return e.properties.height && e.properties.heightRule === "exact" ? (y = e.properties.height, {
		heightPt: y,
		cells: d.map((e) => dv(e, y)),
		columnXOffsets: f,
		rowIdx: t,
		rowCount: n,
		...e.properties.cantSplit ? { cantSplit: !0 } : {},
		...v
	}) : (e.properties.height && e.properties.heightRule === "atLeast" && (y = Math.max(y, e.properties.height)), {
		heightPt: y,
		cells: d,
		columnXOffsets: f,
		rowIdx: t,
		rowCount: n,
		...e.properties.cantSplit ? { cantSplit: !0 } : {},
		...v
	});
}
function uv(e, t) {
	let n = 0, r = 0;
	for (let i of e) n = Math.max(n, mv(i.borders.top)), t && (r = Math.max(r, mv(i.borders.bottom)));
	return {
		cells: e.map((e) => ({
			...e,
			padTopPt: e.padTopPt + n,
			padBottomPt: e.padBottomPt + r,
			totalHeightPt: e.totalHeightPt + n + r
		})),
		topPt: n,
		bottomPt: r
	};
}
function dv(e, t) {
	let n = t - e.padTopPt - e.padBottomPt;
	if (e.lines.length <= 1 || e.contentHeightPt <= n) return e;
	let r = [], i = 0;
	for (let t of e.lines) {
		let e = B_(t, t.resolved), a = t.metricDescentPt ?? t.maxFontSizePt * .2;
		if (r.length > 0 && i + e - a > n) break;
		r.push(t), i += e;
	}
	return {
		...e,
		lines: r,
		contentHeightPt: i,
		...i > n ? { clipped: !0 } : {}
	};
}
function fv(e) {
	return {
		text: "",
		properties: {},
		inlineImage: {
			...e.resource ? { resource: e.resource } : {},
			...e.outline ? { outline: e.outline } : {},
			...e.wash ? { wash: e.wash } : {},
			width: e.width,
			height: e.height,
			...e.crop ? { crop: e.crop } : {},
			...e.rotation60k ? { rotation60k: e.rotation60k } : {},
			...e.flipH ? { flipH: !0 } : {},
			...e.flipV ? { flipV: !0 } : {},
			...e.effectExtent ? { effectExtent: e.effectExtent } : {}
		}
	};
}
function pv(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
	let m = e.properties.margins, h = t.defaultCellMargins, g = m?.top ?? h?.top ?? 0, _ = m?.bottom ?? h?.bottom ?? 0, v = m?.left ?? h?.left ?? Em * wm, y = m?.right ?? h?.right ?? Em * wm, b = v + (e.properties.icon ? Ih : 0), x = y, S = d === "middle" || d === "end" ? void 0 : e.properties.textDirection, C = Math.max(1, n - b - x), w = S ? Pv : C, T = [], E = [], D = [], ee = [], O = /* @__PURE__ */ new Map(), k = 0, A = !1, j = 0, te = $m(r), M = (e) => {
		let t = te ? Math.max(j, e) : j + e;
		j = 0, t <= 0 || (O.set(T.length, (O.get(T.length) ?? 0) + t), k += t);
	};
	if (d !== "middle" && d !== "end") {
		for (let t of e.content) if (t.kind === "paragraph") {
			let o = e.properties.noWrap === !0, s = Qg(t.paragraph, r, i, a, o ? Pv : w), c = n - b;
			o && (s.lines[0]?.contentWidthPt ?? 0) > c && (A = !0);
			let l = o ? Fv(s.lines, c, e.properties.hashOnOverflow === !0) : s.lines, u = e.properties.hideMark === !0 && t.paragraph.runs.every((e) => e.text === "");
			u || M(s.spacingBeforePt);
			for (let e of l) T.push(e), u || (k += B_(e, s.resolved));
			u || (j = s.spacingAfterPt);
		} else if (t.kind === "table") {
			let e = Y_(t.table, r, i, a, C);
			E.push({
				block: e,
				afterLine: T.length
			}), k += e.heightPt;
		} else if (t.kind === "image" && !Nm(t.image.float)) {
			let e = Qg({
				properties: t.image.paragraphProperties,
				runs: [fv(t.image)]
			}, r, i, a, C);
			M(e.spacingBeforePt);
			for (let t of e.lines) T.push(t), k += B_(t, e.resolved);
			j = e.spacingAfterPt;
		} else if (t.kind === "shape" && !Nm(t.shape.float)) {
			let e = Th(t.shape, r, i, a, C);
			M(e.spacingBeforePt), D.push({
				block: e,
				afterLine: T.length
			}), k += e.heightPt, j = e.spacingAfterPt;
		} else t.kind === "image" && Nm(t.image.float) ? ee.push({
			block: wh(t.image, a, C),
			afterLine: T.length
		}) : t.kind === "shape" && Nm(t.shape.float) && ee.push({
			block: Th(t.shape, r, i, a, C),
			afterLine: T.length
		});
		k += j;
	}
	let N = s + c - 1, P = gv(e.properties.borders, t.borders, o, s, N, l, u, d, f, p), ne = t.gridlines, re = ne && !e.properties.shading?.colorHex ? {
		...P.top || d === "middle" || d === "end" ? {} : { top: ne },
		...P.left ? {} : { left: ne },
		...P.bottom || o !== l - 1 || d === "start" || d === "middle" ? {} : { bottom: ne },
		...P.right || N !== u - 1 ? {} : { right: ne }
	} : void 0, ie = S ? T.reduce((e, t) => Math.max(e, t.contentWidthPt), 0) : 0, ae = S ? ie : k, oe = d === "middle" || d === "end" ? 0 : g + ae + _;
	return {
		widthPt: n,
		padTopPt: g,
		padRightPt: x,
		padBottomPt: _,
		padLeftPt: b,
		borders: re ? {
			...re,
			...P
		} : P,
		...e.properties.shading?.colorHex ? { shadingColorHex: e.properties.shading.colorHex } : {},
		...e.properties.dataBar ? { dataBar: e.properties.dataBar } : {},
		...e.properties.icon ? { icon: e.properties.icon } : {},
		...e.properties.sparkline ? { sparkline: e.properties.sparkline } : {},
		...e.properties.noteFlag ? { noteFlag: e.properties.noteFlag } : {},
		lines: T,
		...O.size > 0 ? { lineGaps: O } : {},
		...E.length > 0 ? { nestedTables: E } : {},
		...D.length > 0 ? { shapes: D } : {},
		...ee.length > 0 ? { floats: ee } : {},
		contentHeightPt: ae,
		totalHeightPt: oe,
		...S ? { textDirection: S } : {},
		...e.properties.verticalAlign ? { verticalAlign: e.properties.verticalAlign } : {},
		colStart: s,
		colSpan: c,
		mergeRole: d,
		...A ? { clipped: !0 } : {}
	};
}
function mv(e) {
	return !e || e.style === "none" ? 0 : e.width ?? .5;
}
function hv(e, t) {
	return fu({
		border: e,
		fromCell: !0
	}, {
		border: t,
		fromCell: !0
	});
}
function gv(e, t, n, r, i, a, o, s, c, l) {
	let u = n === 0, d = n === a - 1, f = r === 0, p = i === o - 1, m = {}, h = e?.top ?? (u ? t?.top : t?.insideH), g = e?.bottom ?? (d ? t?.bottom : t?.insideH), _ = e?.left ?? (f ? t?.left : t?.insideV), v = e?.right ?? (p ? t?.right : t?.insideV), y = (e, t) => e === void 0 ? {
		border: t,
		fromCell: !1
	} : {
		border: e,
		fromCell: !0
	}, b = u ? h : fu(y(e?.top, t?.insideH), y(l?.bottom, t?.insideH)), x = f ? _ : fu(y(e?.left, t?.insideV), y(c?.right, t?.insideV)), S = g, C = v, w = s === "middle" || s === "end", T = s === "start" || s === "middle";
	return b && !w && (m.top = b), S && !T && (m.bottom = S), x && (m.left = x), C && (m.right = C), m;
}
function _v(e) {
	let t = il(e);
	return t === void 0 ? "P" : `H${String(t)}`;
}
function vv(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) for (let e of n.tokens) {
		if (e.kind !== "text") continue;
		let n = e.resolvedRun.lang;
		n && t.set(n, (t.get(n) ?? 0) + e.text.length);
	}
	let n, r = 0;
	for (let [e, i] of t) i > r && (n = e, r = i);
	return n;
}
function yv(e, t, n) {
	let r = e.create("Figure", e.root);
	return r.alt = t && t.trim().length > 0 ? t : n, r.id;
}
function bv(e, t, n, r) {
	let i = n.level;
	for (; t.length > 0;) {
		let e = t[t.length - 1];
		if (e.level > i || e.level === i && e.numId !== n.numId) t.pop();
		else break;
	}
	let a = t[t.length - 1];
	if (!a || a.level < i) {
		let r = a?.lbody ?? e.root, o = e.create("L", r);
		a = {
			level: i,
			numId: n.numId,
			listNode: o,
			lbody: null
		}, t.push(a);
	}
	let o = e.create("LI", a.listNode), s = r ? e.create("Lbl", o).id : void 0, c = e.create("LBody", o);
	return a.lbody = c, {
		pId: e.create("P", c).id,
		...s === void 0 ? {} : { lblId: s }
	};
}
var xv = class e {
	sectionCtxs;
	builder;
	notes;
	bookmarkPositions;
	backgroundImage;
	constructor(e, t, n, r, i) {
		this.sectionCtxs = e, this.builder = t, this.notes = n, this.bookmarkPositions = r, this.backgroundImage = i, this.ctx = e[0], this.pageStartCtx = this.ctx, this.pageNumber = this.ctx.properties.pageNumberStart ?? 1, this.cursorY = this.pageTopY(), this.colStartY = this.cursorY, this.bandTopY = this.cursorY;
	}
	pages = [];
	ctx;
	secIdx = 0;
	pageInSection = 0;
	globalPageIdx = 0;
	pageNumber = 1;
	current = [];
	pendingPageBreak = !1;
	cursorY;
	collapseSpacing = !1;
	spacingMark = void 0;
	sectionStart = !0;
	keepsBeforeAtOwnBreak = !1;
	openBefore(e, t = !1, n = !1) {
		let r = this.spacingMark;
		return this.spacingMark = void 0, this.collapseSpacing ? this.colHasContent() ? !r || r.page !== this.current || r.y !== this.cursorY ? e : Math.max(0, e - r.shared) : t || n && this.keepsBeforeAtOwnBreak ? e : 0 : e;
	}
	closeAfter(e) {
		this.spacingMark = {
			y: this.cursorY,
			page: this.current,
			shared: e
		};
	}
	colIdx = 0;
	colStartLen = 0;
	colStartY;
	bandTopY;
	colLeft = () => this.ctx.marginLeft + (this.ctx.columns?.[this.colIdx]?.xOffsetPt ?? 0);
	colWidth = () => this.ctx.columns?.[this.colIdx]?.widthPt ?? this.ctx.contentWidth;
	builtWidth = () => this.ctx.columns?.[0]?.widthPt ?? this.ctx.contentWidth;
	colHasContent = () => this.current.length > this.colStartLen || this.cursorY < this.colStartY;
	pageHasContent = () => this.current.length > 0 || this.floatsBehind.length > 0 || this.floatsFront.length > 0;
	pageMargins = () => this.ctx.bandMargins?.[sh(this.pageInSection, this.globalPageIdx, this.ctx.titlePg, this.ctx.evenAndOddHeaders)] ?? {
		top: this.ctx.marginTop,
		bottom: this.ctx.marginBottom
	};
	pageTopY = () => this.ctx.pageHeight - this.pageMargins().top;
	advanceColumn = () => {
		if (this.ctx.columns && this.colIdx + 1 < this.ctx.columns.length) {
			this.colIdx++, this.colStartLen = this.current.length, this.cursorY = this.bandTopY, this.colStartY = this.cursorY;
			let e = this.colIdx + 1 >= this.ctx.columns.length;
			this.balanceBottomY = this.balanceHeightPt > 0 && !e ? this.cursorY - this.balanceHeightPt : void 0;
		} else this.flushPage();
	};
	lineNumber = 0;
	emitLineNumber = (e, t) => {
		let n = this.ctx.properties.lineNumbering;
		if (!n) return;
		this.lineNumber++;
		let r = n.start + this.lineNumber - 1;
		if ((r - n.start + 1) % n.countBy !== 0) return;
		let i = t.tokens.find((e) => e.kind === "text");
		if (!i) return;
		let a = String(r), o = i.fontSizePt, s = i.font.measure.textWidthPt(a, o), c = {
			kind: "text",
			text: a,
			isSpace: !1,
			resolvedRun: i.resolvedRun,
			font: i.font,
			fontSizePt: o,
			widthPt: s,
			bidiLevel: 0
		}, l = {
			...t,
			tokens: [c],
			contentWidthPt: s
		};
		this.current.push({
			type: "line",
			line: l,
			originX: B(this.colLeft() - (n.distancePt ?? jm) - s),
			baselineY: B(e)
		});
	};
	restartPageNumbers = (e) => {
		let t = e.properties.pageNumberStart;
		t !== void 0 && (this.pageNumber = t), (e.properties.lineNumbering?.restart ?? "newPage") !== "continuous" && (this.lineNumber = 0);
	};
	startBandSection = (e, t) => {
		this.secIdx++, this.ctx = e, this.restartPageNumbers(e), this.colIdx = 0, this.colStartLen = this.current.length, this.cursorY = Math.min(this.cursorY, e.pageHeight - e.marginTop), this.bandTopY = this.cursorY, this.colStartY = this.cursorY, this.beginBalancedBand(t);
	};
	beginBalancedBand = (e) => {
		let t = this.ctx.columns?.length ?? 1, n = this.cursorY - (this.pageMargins().bottom + this.noteReserve), r = t > 1 ? Zm(e, t, n) : 0;
		this.balanceHeightPt = r, this.balanceBottomY = r > 0 ? this.cursorY - r : void 0;
	};
	static zSink = (e, t) => t === void 0 ? e : { push: (...n) => e.push(...n.map((e) => ({
		...e,
		z: t
	}))) };
	static byZ = (e) => e.every((e) => e.z === void 0) ? [...e] : [...e].sort((e, t) => (e.z ?? 0) - (t.z ?? 0));
	floatsBehind = [];
	floatsFront = [];
	inFront(e) {
		return this.ctx.options?.floatsOverText === !0 ? e.map((e) => ({
			...e,
			over: !0
		})) : e;
	}
	exclusions = [];
	excludeFloat = (e, t, n, r, i) => {
		let a = e.wrapDist, o = e.wrap === "notBeside";
		this.exclusions.push({
			x0: o ? this.colLeft() : t - (a?.leftPt ?? 0),
			x1: o ? this.colLeft() + this.colWidth() : t + r + (a?.rightPt ?? 0),
			topYUp: n + (a?.topPt ?? 0),
			bottomYUp: n - i - (a?.bottomPt ?? 0),
			...e.wrapSide === "bothSides" ? { wrapBothSides: !0 } : {}
		});
	};
	floatFrame = () => ({
		pageLeft: 0,
		pageWidth: this.ctx.pageWidth,
		pageTopYUp: this.ctx.pageHeight,
		pageBottomYUp: 0,
		marginLeft: this.ctx.marginLeft,
		contentWidth: this.ctx.contentWidth,
		marginTopYUp: this.ctx.pageHeight - this.ctx.marginTop,
		marginBottomYUp: this.ctx.marginBottom,
		columnLeft: this.colLeft(),
		columnWidth: this.colWidth(),
		anchorY: this.cursorY
	});
	floatX = (e, t) => Pm(this.floatFrame(), e, t);
	floatTopYUp = (e, t = 0) => Fm(this.floatFrame(), e, t);
	listStack = [];
	pageNotes = [];
	noteReserve = 0;
	placedNotes = /* @__PURE__ */ new Set();
	bottomLimit = () => Math.max(this.pageMargins().bottom + this.noteReserve, this.balanceBottomY ?? -Infinity);
	balanceBottomY;
	balanceHeightPt = 0;
	exclusionAt = (e, t) => {
		let n = this.colLeft(), r = n + this.colWidth();
		for (let i of this.exclusions) if (!(e - t >= i.topYUp || e <= i.bottomYUp) && !(i.x1 <= n || i.x0 >= r)) return i;
	};
	lineGeometryAt = (e, t) => {
		let n = this.colWidth(), r = this.exclusionAt(e, t);
		if (!r) return {
			width: n,
			xOffset: 0
		};
		let i = this.colLeft(), a = r.x0 - i, o = i + n - r.x1;
		return Math.max(a, o) < Mm ? {
			width: n,
			xOffset: 0,
			blockedUntilYUp: r.bottomYUp
		} : a >= Mm && o >= Mm && r.wrapBothSides ? {
			width: a,
			xOffset: 0,
			pair: {
				width: o,
				xOffset: n - o
			}
		} : o >= a ? {
			width: o,
			xOffset: n - o
		} : {
			width: a,
			xOffset: 0
		};
	};
	lineWidthsFor = (e, t) => {
		if (this.exclusions.length === 0 || e.lines.length === 0) return;
		let n = B_(e.lines[0], e.resolved);
		if (n <= 0) return;
		let r = e.resolved, i = this.colWidth(), a = (e, t, n) => Math.max(1, (t > 0 ? e - r.indentRight : Math.min(e, i - r.indentRight)) - r.indentLeft - (n ? r.indentFirstLine : 0)), o = [], s = !1, c = t;
		for (let e = 0; e < 200; e++) {
			let e = this.lineGeometryAt(c, n);
			if (e.blockedUntilYUp !== void 0) {
				if (o.push(a(i, 0, o.length === 0)), c = e.blockedUntilYUp - n, c < this.bottomLimit()) break;
			} else {
				if (o.push(a(e.width, e.xOffset, o.length === 0)), e.pair && o.push(a(e.pair.width, e.pair.xOffset, !1)), e.width < this.colWidth()) s = !0;
				else if (s) break;
				if (c -= n, c < this.bottomLimit()) break;
			}
		}
		return s ? o : void 0;
	};
	lineFootnotes = (e) => {
		if (!this.notes) return [];
		let t = [];
		for (let n of e.tokens) {
			if (n.kind !== "text" || n.footnoteRef === void 0) continue;
			let e = n.footnoteRef;
			if (this.placedNotes.has(e) || t.some((t) => t.id === e)) continue;
			let r = this.notes.layout(this.ctx, e), i = this.notes.numbers.get(e);
			r && i !== void 0 && t.push({
				id: e,
				n: i,
				blocks: r.blocks,
				heightPt: r.heightPt
			});
		}
		return t;
	};
	firstLineOverflowing = (e, t) => {
		let n = this.cursorY, r = 0, i = this.pageNotes.length > 0, a = /* @__PURE__ */ new Set();
		for (let o = t; o < e.lines.length; o++) {
			if (o > t && (e.columnBreakLines?.has(o) || e.pageBreakLines?.has(o))) return o;
			let s = e.lines[o], c = B_(s, e.resolved), l = this.lineFootnotes(s).filter((e) => !a.has(e.id)), u = l.reduce((e, t) => e + t.heightPt, 0) + (!i && l.length > 0 ? Am : 0);
			if (n - c < this.bottomLimit() + r + u) return o;
			n -= c, r += u, l.length > 0 && (i = !0);
			for (let e of l) a.add(e.id);
		}
		return e.lines.length;
	};
	renderNotesBand = () => {
		if (this.pageNotes.length === 0) return [];
		let e = [], t = this.pageMargins().bottom + this.noteReserve;
		e.push({
			type: "fill",
			x: B(this.ctx.marginLeft),
			y: B(this.ctx.pageHeight - (t - km)),
			width: B(Im),
			height: B(Om),
			fillColorHex: "000000"
		});
		let n = t - Am;
		for (let t of this.pageNotes.sort((e, t) => e.n - t.n)) {
			let r;
			if (this.builder) {
				let e = this.builder.create("Note", this.builder.root);
				r = this.builder.create("P", e).id;
			}
			e.push(...xg(t.blocks, this.ctx.marginLeft, n, this.ctx.pageHeight, this.ctx.contentWidth, r, void 0, this.collapseSpacing)), n -= t.heightPt;
		}
		return e;
	};
	dynBands = [];
	flushPage = (t = !1) => {
		if (!this.pageHasContent() && this.cursorY >= this.colStartY && !t) return;
		let n = sh(this.pageInSection, this.globalPageIdx, this.ctx.titlePg, this.ctx.evenAndOddHeaders), r = oh(this.ctx.headerSet, n), i = oh(this.ctx.footerSet, n), a = ih(this.pageNumber, this.ctx.properties.pageNumberFormat);
		r.renderDynamic && this.dynBands.push({
			pageIdx: this.pages.length,
			pageText: a,
			position: "header",
			render: r.renderDynamic
		}), i.renderDynamic && this.dynBands.push({
			pageIdx: this.pages.length,
			pageText: a,
			position: "footer",
			render: i.renderDynamic
		});
		let o = this.ctx.sheet, s = (e) => o ? e.map((e) => Gp(e, o.width)) : e;
		this.alignPageVertically(), this.pages.push({
			commands: [
				...s(this.pageBackgroundItems()),
				...s(this.pageBorderItems()),
				...s(this.columnSeparatorItems()),
				...r.commands,
				...s(e.byZ(this.floatsBehind).map((e) => ({
					...e,
					behind: !0
				}))),
				...s(this.current),
				...s(this.inFront(e.byZ(this.floatsFront))),
				...s(this.renderNotesBand()),
				...i.commands
			],
			width: B(o?.width ?? this.ctx.pageWidth),
			height: B(o?.height ?? this.ctx.pageHeight),
			pageLabel: a
		}), this.current = [], this.floatsBehind = [], this.floatsFront = [], this.exclusions = [], this.pageNotes = [], this.noteReserve = 0, this.colIdx = 0, this.colStartLen = 0, this.pageInSection++, this.globalPageIdx++, this.pageNumber++, (this.ctx.properties.lineNumbering?.restart ?? "newPage") === "newPage" && (this.lineNumber = 0), this.cursorY = this.pageTopY(), this.colStartY = this.cursorY, this.bandTopY = this.cursorY, this.balanceBottomY = void 0, this.balanceHeightPt = 0, this.pageStartCtx = this.ctx;
	};
	columnSeparatorItems = () => {
		let e = this.pageStartCtx, t = e.columns;
		if (!t || t.length < 2 || e.properties.columns?.separator !== !0) return [];
		let n = e.marginTop;
		for (let e of this.current) {
			let t = e.type === "line" ? e.baselineY : e.type === "shape" ? 0 : e.y + e.height;
			t > n && (n = t);
		}
		let r = Math.min(n, e.pageHeight - e.marginBottom) - e.marginTop;
		if (r <= 0) return [];
		let i = [];
		for (let n = 1; n < t.length; n++) {
			let a = t[n - 1], o = t[n], s = e.marginLeft + (a.xOffsetPt + a.widthPt + o.xOffsetPt) / 2;
			i.push({
				type: "border",
				side: "left",
				x: B(s),
				y: B(e.marginTop),
				width: B(0),
				height: B(r),
				borderSizePt: Sm,
				borderColorHex: "000000"
			});
		}
		return i;
	};
	pageStartCtx;
	alignPageVertically() {
		let e = this.ctx.properties.verticalAlign;
		if (e !== "center" && e !== "bottom" || this.pageStartCtx !== this.ctx || this.ctx.columns || this.ctx.sheet || this.current.length === 0) return;
		let t = this.cursorY - this.bottomLimit();
		if (t <= 0) return;
		let n = e === "center" ? t / 2 : t;
		if (this.current = this.current.map((e) => Ev(e, n)), this.bookmarkPositions) {
			let e = this.pages.length;
			for (let [t, r] of this.bookmarkPositions) r.pageIdx === e && this.bookmarkPositions.set(t, {
				...r,
				yTopPt: r.yTopPt - n
			});
		}
	}
	static tileItems = (e, t, n, r = !1) => {
		let i = Math.max(1, t.widthPt), a = Math.max(1, t.heightPt), o = (e, t, n) => {
			if (!r) return e;
			let i = e + t / 2 - n / 2;
			for (; i > e;) i -= n;
			return i;
		}, s = o(n.x, n.width, i), c = o(n.y, n.height, a), l = Math.min(200, Math.max(1, Math.ceil((n.x + n.width - s) / i))), u = Math.min(200, Math.max(1, Math.ceil((n.y + n.height - c) / a))), d = [];
		for (let t = 0; t < u; t++) for (let n = 0; n < l; n++) d.push({
			type: "image",
			x: B(s + n * i),
			y: B(c + t * a),
			width: B(i),
			height: B(a),
			imageResourceName: e
		});
		return d;
	};
	pageBackgroundItems = () => {
		let t = this.ctx.options, n = this.ctx.pageWidth, r = this.ctx.pageHeight, a = t?.pageBackgroundFill;
		if (a?.kind === "picture" && this.backgroundImage !== void 0) {
			let t = this.backgroundImage;
			return a.tiled ? e.tileItems(t.name, t, {
				x: 0,
				y: 0,
				width: n,
				height: r
			}) : [{
				type: "image",
				x: B(0),
				y: B(0),
				width: B(n),
				height: B(r),
				imageResourceName: t.name
			}];
		}
		return a?.kind === "gradient" && a.gradient ? [{
			type: "shape",
			shape: {
				paths: [Nh(0, 0, n, r)],
				fillColorHex: i(a.gradient),
				fillGradient: a.gradient,
				transform: T([
					1,
					0,
					0,
					1,
					0,
					0
				], r)
			}
		}] : t?.pageBackgroundColorHex === void 0 ? [] : [{
			type: "fill",
			x: B(0),
			y: B(0),
			width: B(n),
			height: B(r),
			fillColorHex: t.pageBackgroundColorHex
		}];
	};
	pageBorderItems = () => {
		let e = this.ctx.properties.pageBorders;
		if (!e) return [];
		let t = this.ctx.pageHeight, n = this.ctx.pageWidth, r = [];
		for (let i of [
			"top",
			"bottom",
			"left",
			"right"
		]) {
			let a = e.borders[i];
			if (!a || a.style === "none") continue;
			let o = a.spacePt ?? 0, s = e.offsetFrom === "page" ? o : this.ctx.marginLeft - o, c = e.offsetFrom === "page" ? n - o : n - this.ctx.marginLeft + o, l = e.offsetFrom === "page" ? o : this.ctx.marginTop - o, u = e.offsetFrom === "page" ? t - o : t - this.ctx.marginBottom + o;
			r.push({
				type: "border",
				side: i,
				x: B(Math.max(0, s)),
				y: B(Math.max(0, l)),
				width: B(Math.max(0, c - s)),
				height: B(Math.max(0, u - l)),
				borderSizePt: a.width ?? Dm * Tm,
				borderColorHex: a.colorHex ?? "000000",
				...a.style === "single" ? {} : { borderStyle: a.style }
			});
		}
		return r;
	};
	dropPage = () => {
		this.current = [], this.floatsBehind = [], this.floatsFront = [], this.exclusions = [], this.pageNotes = [], this.noteReserve = 0, this.colIdx = 0, this.colStartLen = 0, this.cursorY = this.pageTopY(), this.colStartY = this.cursorY, this.bandTopY = this.cursorY, this.balanceBottomY = void 0, this.balanceHeightPt = 0;
	};
}, Sv = class {
	overlay;
	tableX;
	builder;
	runs = [];
	figures = /* @__PURE__ */ new Map();
	constructor(e, t, n) {
		this.overlay = e, this.tableX = t, this.builder = n;
	}
	lay(e, t, n) {
		if (e === void 0) return;
		let r = this.runs[this.runs.length - 1];
		r && Math.abs(r.bottomYUp - t) < .01 && Math.abs(r.sheetBottom - e) < .5 ? (r.sheetBottom = e + n, r.bottomYUp = t - n) : this.runs.push({
			sheetTop: e,
			sheetBottom: e + n,
			topYUp: t,
			bottomYUp: t - n
		});
	}
	show(e) {
		let t = this.overlay, n = e.ctx.pageHeight;
		for (let r of this.runs) {
			let i = {
				x: B(this.tableX + t.leftPt),
				y: B(n - r.topYUp),
				width: B(t.widthPt),
				height: B(r.topYUp - r.bottomYUp)
			};
			t.drawings.forEach((a, o) => {
				let { block: s } = a;
				if (a.yPt > r.sheetBottom || a.yPt + s.heightPt < r.sheetTop) return;
				let c = a.xPt - t.sheetLeftPt;
				if (c > t.widthPt || c + s.widthPt < 0) return;
				let l = this.tableX + t.leftPt + (t.mirrored ? t.widthPt - c - s.widthPt : c), u = [];
				gg(s, l, r.topYUp - (a.yPt - r.sheetTop), u, n, void 0);
				let d = u.filter((e) => {
					let t = gu(e);
					return t.x1 >= i.x && t.x0 <= i.x + i.width && t.y1 >= i.y && t.y0 <= i.y + i.height;
				});
				if (d.length === 0) return;
				let f = this.figure(o, s);
				Cv(xv.zSink(e.floatsFront, s.float?.zOrder), i).push(...f === void 0 ? d : d.map((e) => ({
					...e,
					structId: f
				})));
			});
		}
		this.runs = [];
	}
	figure(e, t) {
		if (!this.builder) return;
		let n = this.figures.get(e);
		if (n === void 0) {
			let r = t.kind === "chart" ? t.figureRole ?? "Chart" : t.kind === "image" ? "Image" : "Shape";
			n = yv(this.builder, t.altText, r), this.figures.set(e, n);
		}
		return n;
	}
}, Cv = (e, t) => ({ push: (...n) => e.push(...n.map((e) => ({
	...e,
	window: t
}))) });
function wv(e, t, n, r = !1, i = Infinity) {
	let a = e[t];
	if (a?.kind !== "paragraph") return;
	let o = e[t - 1], s = o?.kind === "paragraph" && o.resolved.keepNext && !o.pageBreakAfter && !a.resolved.pageBreakBefore && !a.pageBreakBefore, c = a.resolved.keepNext && !s;
	if (!c && !a.resolved.keepLines) return;
	let l = a.heightPt, u = a;
	for (let a = t + 1; c && u.resolved.keepNext && !u.pageBreakAfter; a++) {
		let t = a < n ? e[a] : void 0;
		if (t?.kind === "paragraph") {
			if (t.resolved.pageBreakBefore || t.pageBreakBefore) break;
			if (l += r ? Math.max(u.spacingAfterPt, t.spacingBeforePt) : u.spacingAfterPt + t.spacingBeforePt, t.resolved.keepNext) {
				l += t.heightPt, u = t;
				continue;
			}
			let e = t.lines.length, n = t.resolved.keepLines ? e : t.resolved.widowControl ? e <= 3 ? e : 2 : 1;
			for (let e of t.lines.slice(0, n)) l += B_(e, t.resolved);
		} else if (t?.kind === "table" && !t.float) {
			let e = t.rows[0]?.heightPt ?? 0, n = t.rows.length > 0 ? J_(t.rows, 0, i) : 0;
			l += u.spacingAfterPt + (l + u.spacingAfterPt + n <= i ? n : e);
		} else t?.kind === "image" && !t.float && (l += u.spacingAfterPt + t.heightPt);
		break;
	}
	return l;
}
function Tv(e, t, n, r = "en-US", i, a, o, s, c = !1, l) {
	if (t.length === 0) return [];
	let u = new xv(t, n, i, a, s);
	u.collapseSpacing = c, u.keepsBeforeAtOwnBreak = (l ?? 0) < 15;
	let d = (n) => {
		let r = u.ctx, i = t[u.secIdx + 1];
		if ((r.columns?.length ?? 1) < 2 || !i?.continuous || i.pageWidth !== r.pageWidth || i.pageHeight !== r.pageHeight || i.sheet === void 0 != (r.sheet === void 0)) return;
		let a = Math.min(r.endIndex, e.length);
		u.beginBalancedBand(th(e.slice(n, a), c));
	};
	d(0);
	let f;
	for (let i = 0; i < e.length; i++) {
		for (; u.secIdx < t.length - 1 && i >= u.ctx.endIndex;) {
			let n = t[u.secIdx + 1];
			if (n.continuous && n.pageWidth === u.ctx.pageWidth && n.pageHeight === u.ctx.pageHeight && n.sheet === void 0 == (u.ctx.sheet === void 0)) {
				let t = Math.min(n.endIndex, e.length);
				u.startBandSection(n, th(e.slice(i, t), c));
				continue;
			}
			u.pageHasContent() || u.pageInSection === 0 ? u.flushPage(!0) : u.dropPage();
			let r = t[u.secIdx + 1]?.properties, a = r?.sectionStart;
			(a === "oddPage" || a === "evenPage") && (r?.pageNumberStart ?? u.pageNumber) % 2 == 1 != (a === "oddPage") && (u.cursorY = u.pageTopY(), u.flushPage(!0)), u.secIdx++, u.ctx = t[u.secIdx], u.restartPageNumbers(u.ctx), u.pageInSection = 0, u.cursorY = u.pageTopY(), u.sectionStart = !0, d(i);
		}
		let a = e[i], s = u.sectionStart, l = "float" in a && Nm(a.float);
		if (l || (u.sectionStart = !1), u.pendingPageBreak && (u.pendingPageBreak = !1, u.flushPage(!0)), c && l && u.pageHasContent() && f === void 0) {
			let t = i + 1;
			for (; t < e.length;) {
				let n = e[t];
				if (!("float" in n && Nm(n.float))) break;
				t++;
			}
			let n = e[t];
			n?.kind === "paragraph" && n.resolved.pageBreakBefore && (u.flushPage(), f = t);
		}
		if (n && !(a.kind === "paragraph" && a.list) && (u.listStack.length = 0), a.kind === "paragraph") {
			let t = f === i;
			f = void 0;
			let l = a.resolved.pageBreakBefore && (t || u.pageHasContent());
			!t && (a.resolved.pageBreakBefore || a.pageBreakBefore) && u.pageHasContent() && u.flushPage();
			let d = u.colHasContent(), p = s && u.pages.length === 0 && u.secIdx === 0, m = u.collapseSpacing && p && a.resolved.spacingBeforeAuto !== void 0 ? 0 : a.spacingBeforePt;
			u.cursorY -= u.openBefore(m, s, l);
			let h = wv(e, i, u.ctx.endIndex, c, u.ctx.pageContentHeight);
			h !== void 0 && d && u.exclusions.length === 0 && h > u.cursorY - u.bottomLimit() && u.advanceColumn();
			let g = a, _ = u.colWidth();
			if (o && g.source && Math.abs(_ - u.builtWidth()) > .5 && (g = o(g.source, _)), o && g.source && u.exclusions.length > 0) {
				let e = u.lineWidthsFor(g, u.cursorY);
				e && (g = o(g.source, _, e));
			}
			let v = u.cursorY, y = u.pages.length, b = (e) => {
				let t = g.lines.length;
				if (!g.resolved.widowControl || t < 2 || u.exclusions.length > 0) return;
				let n = u.firstLineOverflowing(g, e);
				if (!(n >= t) && !(g.columnBreakLines?.has(n) || g.pageBreakLines?.has(n))) return t - n === 1 && n--, e === 0 && n === 1 && (n = 0), n <= e ? u.colHasContent() ? e : e + 1 : n;
			}, x = (e) => {
				u.advanceColumn(), e === 0 && (v = u.cursorY, y = u.pages.length);
			}, S = b(0), C, w, T = g.lines[0], E = n !== void 0 && g.list !== void 0 && T !== void 0 && g.resolved.alignment === "left" && g.resolved.bidi !== !0 && !T.tokens.some((e) => e.bidiLevel % 2 == 1) && T.tokens.some((e) => e.kind === "text" && e.listMarker) && T.tokens.some((e) => !(e.kind === "text" && e.listMarker));
			if (n) {
				if (g.list) {
					let e = bv(n, u.listStack, g.list, E);
					C = e.pId, w = e.lblId;
				} else C = n.create(_v(g.resolved), n.root).id;
				let e = vv(g.lines);
				e && e !== r && (n.node(C).lang = e);
			}
			let D = !0, ee;
			for (let [e, t] of g.lines.entries()) {
				g.pageBreakLines?.has(e) && u.pageHasContent() && (u.flushPage(), S = b(e)), g.columnBreakLines?.has(e) && u.colHasContent() && (x(e), S = b(e)), e === S && u.colHasContent() && (x(e), S = b(e));
				let n = B_(t, g.resolved), r = u.lineFootnotes(t), i = (e) => e.reduce((e, t) => e + t.heightPt, 0) + (u.pageNotes.length === 0 && e.length > 0 ? Am : 0);
				if (u.cursorY - n < u.bottomLimit() + i(r) && u.colHasContent() && (x(e), r = u.lineFootnotes(t), S = b(e)), ee === void 0 && u.exclusions.length > 0 && u.colHasContent()) {
					let a = u.cursorY;
					for (let e = 0; e < 8; e++) {
						let e = u.lineGeometryAt(a, n).blockedUntilYUp;
						if (e === void 0 || e >= a) break;
						a = e;
					}
					a < u.cursorY && a - n < u.bottomLimit() + i(r) && (x(e), r = u.lineFootnotes(t), S = b(e));
				}
				if (r.length > 0) {
					u.noteReserve += i(r);
					for (let e of r) u.placedNotes.add(e.id), u.pageNotes.push({
						n: e.n,
						blocks: e.blocks,
						heightPt: e.heightPt
					});
				}
				if (D && (D = !1, g.bookmarks && u.bookmarkPositions)) for (let e of g.bookmarks) u.bookmarkPositions.has(e) || u.bookmarkPositions.set(e, {
					pageIdx: u.pages.length,
					yTopPt: u.cursorY
				});
				let a = ee;
				if (ee = void 0, a === void 0) {
					for (let e = 0; e < 8 && u.exclusions.length > 0; e++) {
						let e = u.lineGeometryAt(u.cursorY, n).blockedUntilYUp;
						if (e === void 0 || e >= u.cursorY) break;
						u.cursorY = e;
					}
					u.cursorY -= n;
				}
				let o = g.resolved.indentLeft + (t.firstLine ? g.resolved.indentFirstLine : 0), s = W_(g.resolved.alignment, t.contentWidthPt, t.availableWidthPt), c = B(u.ctx.pageHeight - (u.cursorY + U_(t, g.resolved))), l = u.exclusions.length > 0 ? u.lineGeometryAt(u.cursorY + n, n) : void 0, d = a ?? l?.xOffset ?? 0;
				a === void 0 && l?.pair && Math.abs(t.availableWidthPt - l.width) < 1 && (ee = l.pair.xOffset);
				let f = u.colLeft() + o + s + d;
				if (w !== void 0 && t === T) {
					let e = 0, n = 0;
					for (; e < t.tokens.length;) {
						let r = t.tokens[e];
						if (r.kind !== "text" || !r.listMarker) break;
						n += r.widthPt, e++;
					}
					u.current.push({
						type: "line",
						line: {
							...t,
							tokens: t.tokens.slice(0, e),
							isLastInParagraph: !1
						},
						originX: B(f),
						baselineY: c,
						structId: w
					}), u.current.push({
						type: "line",
						line: {
							...t,
							tokens: t.tokens.slice(e)
						},
						originX: B(f + n),
						baselineY: c,
						...C === void 0 ? {} : { structId: C }
					});
				} else u.current.push({
					type: "line",
					line: t,
					originX: B(f),
					baselineY: c,
					...C === void 0 ? {} : { structId: C }
				});
				u.emitLineNumber(c, t);
			}
			u.pages.length === y && u.current.push(...Sg(g.resolved, u.colLeft() + g.resolved.indentLeft, u.colLeft() + u.colWidth() - g.resolved.indentRight, v, u.cursorY, u.ctx.pageHeight)), u.cursorY -= g.spacingAfterPt, u.closeAfter(g.spacingAfterPt), g.pageBreakAfter && (u.pendingPageBreak = !0);
		} else if (a.kind === "image") {
			let e = n ? yv(n, a.altText, "Image") : void 0, t = (t, n, r) => {
				let i = a.drawInset;
				r.push({
					type: "image",
					x: B(t + (i?.dxPt ?? 0)),
					y: B(u.ctx.pageHeight - (n - (i?.dyTopPt ?? 0))),
					width: B(i?.widthPt ?? a.widthPt),
					height: B(i?.heightPt ?? a.heightPt),
					imageResourceName: a.resourceName,
					...a.crop ? { crop: a.crop } : {},
					...a.wash ? { wash: a.wash } : {},
					...a.alpha === void 0 ? {} : { alpha: a.alpha },
					...a.rotationDeg ? { rotationDeg: a.rotationDeg } : {},
					...a.flipH ? { flipH: !0 } : {},
					...a.flipV ? { flipV: !0 } : {},
					...a.flipH ? { flipH: !0 } : {},
					...a.flipV ? { flipV: !0 } : {},
					...e === void 0 ? {} : { structId: e }
				}), a.outline && r.push(...vg(a.outline, t + (i?.dxPt ?? 0), u.ctx.pageHeight - (n - (i?.dyTopPt ?? 0)), i?.widthPt ?? a.widthPt, i?.heightPt ?? a.heightPt, e));
			};
			if (Nm(a.float)) {
				let e = u.floatX(a.float, a.widthPt), n = u.floatTopYUp(a.float, a.heightPt);
				t(e, n, xv.zSink(a.float.behind ? u.floatsBehind : u.floatsFront, a.float.zOrder)), a.float.wrap !== "none" && u.excludeFloat(a.float, e, n, a.widthPt, a.heightPt);
			} else {
				u.cursorY -= u.openBefore(a.spacingBeforePt, s), u.cursorY - a.heightPt < u.bottomLimit() && u.colHasContent() && u.advanceColumn(), u.cursorY -= a.heightPt;
				let e = W_(a.resolvedAlignment, a.widthPt, u.colWidth());
				t(u.colLeft() + e, u.cursorY + a.heightPt, u.current), u.cursorY -= a.spacingAfterPt, u.closeAfter(eh(a));
			}
		} else if (a.kind === "shape") {
			let e = n ? yv(n, a.altText, "Shape") : void 0, t = (t, n, r) => _g(a, t, n, r, u.ctx.pageHeight, e);
			if (Nm(a.float)) {
				let e = u.floatX(a.float, a.widthPt), n = u.floatTopYUp(a.float, a.heightPt);
				a.float.posV?.align === "bottom" && a.float.posV.relativeFrom !== "paragraph" && a.float.wrap !== "none" && n > u.cursorY && u.colHasContent() && (u.advanceColumn(), n = u.floatTopYUp(a.float, a.heightPt)), t(e, n - a.heightPt, xv.zSink(a.float.behind ? u.floatsBehind : u.floatsFront, a.float.zOrder)), a.float.wrap !== "none" && u.excludeFloat(a.float, e, n, a.widthPt, a.heightPt);
			} else {
				u.cursorY -= u.openBefore(a.spacingBeforePt, s), u.cursorY - a.heightPt < u.bottomLimit() && u.colHasContent() && u.advanceColumn(), u.cursorY -= a.heightPt;
				let e = W_(a.resolvedAlignment, a.widthPt, u.colWidth());
				t(u.colLeft() + e, u.cursorY, u.current), u.cursorY -= a.spacingAfterPt, u.closeAfter(a.spacingAfterPt);
			}
		} else if (a.kind === "chart") {
			let e = n ? yv(n, a.altText, a.figureRole ?? "Chart") : void 0, t = (t, n, r) => {
				r.push(...lg(a, t, n, u.ctx.pageHeight, e));
			};
			if (Nm(a.float)) {
				let e = u.floatX(a.float, a.widthPt), n = u.floatTopYUp(a.float, a.heightPt);
				t(e, n - a.heightPt, xv.zSink(a.float.behind ? u.floatsBehind : u.floatsFront, a.float.zOrder)), a.float.wrap !== "none" && u.excludeFloat(a.float, e, n, a.widthPt, a.heightPt);
			} else {
				u.cursorY -= u.openBefore(a.spacingBeforePt, s), u.cursorY - a.heightPt < u.bottomLimit() && u.colHasContent() && u.advanceColumn(), u.cursorY -= a.heightPt;
				let e = W_(a.resolvedAlignment, a.widthPt, u.colWidth());
				t(u.colLeft() + e, u.cursorY, u.current), u.cursorY -= a.spacingAfterPt, u.closeAfter(eh(a));
			}
		} else {
			let e = a.rows.reduce((e, t) => Math.max(e, t.cells.reduce((e, t) => Math.max(e, t.colStart + t.colSpan), 0)), 0), t = Nm(a.float) ? u.floatTopYUp(a.float, a.heightPt) : 0;
			if (Nm(a.float) && t - a.heightPt >= u.ctx.marginBottom) {
				let n = u.floatX(a.float, a.totalWidthPt), r = t, i = xv.zSink(a.float.behind ? u.floatsBehind : u.floatsFront, a.float.zOrder), o = r;
				for (let t of a.rows) Av(i, t, n, o, u.ctx.pageHeight, e, void 0, void 0, mg(u)), o -= t.heightPt;
				a.float.wrap !== "none" && u.excludeFloat(a.float, n, r, a.totalWidthPt, a.heightPt);
				continue;
			}
			let r = [];
			for (let e of a.rows) if (e.isHeader) r.push(e);
			else break;
			let i = r.reduce((e, t) => e + t.heightPt, 0), o = n ? n.create("Table", n.root) : void 0, s = u.colLeft() + a.xOffsetPt, c = a.overlay ? new Sv(a.overlay, s, n) : void 0;
			for (let t = 0; t < a.rows.length; t++) {
				let l = a.rows[t], d = t < r.length, f;
				if (n && o) {
					let e = n, r = e.create("TR", o);
					f = l.cells.map((n) => {
						if (n.mergeRole === "middle" || n.mergeRole === "end") return;
						let i = e.create(l.isHeader ? "TH" : "TD", r);
						l.isHeader && (i.scope = "Column"), n.colSpan > 1 && (i.colSpan = n.colSpan);
						let o = kv(a.rows, t, n.colStart);
						return o > 1 && (i.rowSpan = o), e.create("P", i).id;
					});
				}
				let p = u.cursorY - u.bottomLimit(), m = u.ctx.pageContentHeight, h = !l.cantSplit && l.heightPt > p && u.colHasContent() && p > 0 ? jv(l, p, m) : l.heightPt > m ? jv(l, m) : [l], g = 0;
				for (let n = 0; n < h.length; n++) {
					let o = h[n], p = n === 0 && l.breakBefore && (t === 0 || !d) && u.pageHasContent(), m = u.cursorY - o.heightPt < u.bottomLimit() && u.colHasContent(), _ = n === 0 && l.keepNext && h.length === 1 ? J_(a.rows, t, u.ctx.pageContentHeight) : 0, v = _ > 0 && u.cursorY - _ < u.bottomLimit() && u.colHasContent() && _ + (d ? 0 : i) <= u.ctx.pageContentHeight;
					if ((p || m || v) && (c?.show(u), p ? u.flushPage() : u.advanceColumn(), !d && r.length > 0 && u.cursorY - i - o.heightPt >= u.bottomLimit())) for (let t of r) Av(u.current, t, s, u.cursorY, u.ctx.pageHeight, e, void 0), c?.lay(t.sheetTopPt, u.cursorY, t.heightPt), u.cursorY -= t.heightPt;
					let y = h.length === 1 && l.cells.some((e) => e.mergeRole === "start") ? l.cells.map((e) => e.mergeRole === "start" ? Ov(a.rows, t, e.colStart, u.cursorY - u.bottomLimit()) : void 0) : void 0;
					if (Av(u.current, o, s, u.cursorY, u.ctx.pageHeight, e, f, y, mg(u)), c?.lay(l.sheetTopPt === void 0 ? void 0 : l.sheetTopPt + g, u.cursorY, o.heightPt), g += o.heightPt, u.cursorY -= o.heightPt, n === h.length - 1 && t < a.rows.length - 1) {
						let e = a.rows[t + 1], n = Math.min(e.heightPt, u.ctx.pageContentHeight), c = e.breakBefore && t + 1 >= r.length && u.current.length > 0, l = u.cursorY - n < u.bottomLimit() && u.colHasContent(), d = e.keepNext ? J_(a.rows, t + 1, u.ctx.pageContentHeight) : 0, f = d > 0 && u.cursorY - d < u.bottomLimit() && u.colHasContent() && d + (t + 1 < r.length ? 0 : i) <= u.ctx.pageContentHeight;
						(c || l || f) && Rv(u.current, o, s, u.cursorY, u.ctx.pageHeight);
					}
				}
			}
			c?.show(u);
		}
	}
	u.flushPage(), u.pages.length === 0 && u.flushPage(!0);
	for (let e of u.dynBands) {
		let t = e.render(e.pageText, u.pages.length), n = u.pages[e.pageIdx];
		e.position === "header" ? n.commands.unshift(...t) : n.commands.push(...t);
	}
	for (let e of u.pages) Dv(e.commands);
	return u.pages;
}
function Ev(e, t) {
	let n = e.window ? { window: {
		...e.window,
		y: B(e.window.y + t)
	} } : {};
	switch (e.type) {
		case "line": return {
			...e,
			...n,
			baselineY: B(e.baselineY + t),
			...e.clip ? { clip: {
				...e.clip,
				y: B(e.clip.y + t)
			} } : {},
			...e.warp ? { warp: {
				...e.warp,
				boxY: B(e.warp.boxY + t),
				srcTop: B(e.warp.srcTop + t)
			} } : {}
		};
		case "image": {
			let r = e.clip;
			return {
				...e,
				...n,
				y: B(e.y + t),
				...r ? { clip: {
					paths: r.paths,
					transform: [
						r.transform[0],
						r.transform[1],
						r.transform[2],
						r.transform[3],
						r.transform[4],
						r.transform[5] + t
					]
				} } : {}
			};
		}
		case "shape": {
			let r = e.shape.transform;
			return {
				...e,
				...n,
				shape: {
					...e.shape,
					transform: [
						r[0],
						r[1],
						r[2],
						r[3],
						r[4],
						r[5] + t
					]
				}
			};
		}
		case "border":
		case "fill": return {
			...e,
			...n,
			y: B(e.y + t)
		};
	}
}
function Dv(e) {
	let t = (e, t) => Math.abs(e.x - t.x) < .01 && Math.abs(e.width - t.width) < .01 && e.fillColorHex === t.fillColorHex && Math.min(e.y + e.height, t.y + t.height) >= Math.max(e.y, t.y) - .01, n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set();
	for (let i of e) {
		if (i.type !== "fill") continue;
		let e = i, a = `${e.x.toFixed(2)}|${e.width.toFixed(2)}|${e.fillColorHex}`, o = n.get(a);
		if (o && t(o, e)) {
			let t = Math.max(o.y + o.height, e.y + e.height), n = Math.min(o.y, e.y);
			o.y = B(n), o.height = B(t - n), r.add(i);
		} else n.set(a, e);
	}
	if (r.size === 0) return;
	let i = e.filter((e) => !r.has(e));
	e.length = 0, e.push(...i);
}
function Ov(e, t, n, r) {
	let i = e[t].heightPt;
	for (let a = t + 1; a < e.length; a++) {
		let t = e[a].cells.find((e) => e.colStart === n && (e.mergeRole === "middle" || e.mergeRole === "end"));
		if (!t || i + e[a].heightPt > r || (i += e[a].heightPt, t.mergeRole === "end")) break;
	}
	return i;
}
function kv(e, t, n) {
	let r = 1;
	for (let i = t + 1; i < e.length; i++) {
		let t = e[i].cells.find((e) => e.colStart === n && (e.mergeRole === "middle" || e.mergeRole === "end"));
		if (!t || (r++, t.mergeRole === "end")) break;
	}
	return r;
}
function Av(e, t, n, r, i, a, o, s, c) {
	let l = r, u = r - t.heightPt;
	{
		let r = 0;
		for (; r < t.cells.length;) {
			let a = t.cells[r];
			if (!a.shadingColorHex) {
				r++;
				continue;
			}
			let o = a.paintWidthPt ?? a.widthPt, s = r + 1;
			for (; s < t.cells.length && a.paintWidthPt === void 0;) {
				let e = t.cells[s];
				if (e.mergeRole === "middle" || e.mergeRole === "end" || e.shadingColorHex !== a.shadingColorHex) break;
				o += e.paintWidthPt ?? e.widthPt, s++;
			}
			e.push({
				type: "fill",
				x: B(n + (t.columnXOffsets[r] ?? 0) + (a.paintOffsetPt ?? 0)),
				y: B(i - u - t.heightPt - Mv),
				width: B(o),
				height: B(t.heightPt + Mv),
				fillColorHex: a.shadingColorHex
			}), r = s;
		}
	}
	for (let r = 0; r < t.cells.length; r++) {
		let d = t.cells[r], f = n + (t.columnXOffsets[r] ?? 0), p = o?.[r];
		if (d.dataBar && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = Math.max(0, Math.min(1, d.dataBar.startFraction ?? 0)), a = Math.max(0, d.widthPt - 2 * Fh), o = a * Math.max(0, Math.min(1, d.dataBar.fraction));
			if (o > 0) {
				let c = f + Fh + a * n, l = Math.max(t.heightPt, s?.[r] ?? t.heightPt), p = Math.max(0, l - 2 * Fh), m = u + t.heightPt - l + Fh;
				e.push({
					type: "shape",
					shape: {
						paths: [Nh(0, 0, o, p)],
						fillColorHex: d.dataBar.colorHex,
						...d.dataBar.solid ? {} : { fillGradient: {
							kind: "linear",
							angle: d.dataBar.negative ? 180 : 0,
							stops: [{
								offset: 0,
								colorHex: d.dataBar.colorHex
							}, {
								offset: 1,
								colorHex: "FFFFFF"
							}]
						} },
						transform: T([
							1,
							0,
							0,
							1,
							c,
							m
						], i)
					}
				});
			}
		}
		if (d.icon && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = Math.min(Ph, Math.max(0, t.heightPt - 1));
			if (n > 0) {
				let r = f + (Ih - n) / 2, a = u + (t.heightPt - n) / 2, o = T([
					1,
					0,
					0,
					1,
					r,
					a
				], i);
				for (let t of Kh(d.icon, n)) e.push({
					type: "shape",
					shape: {
						paths: t.paths,
						...t.fillColorHex ? { fillColorHex: t.fillColorHex } : {},
						...t.stroke ? { stroke: t.stroke } : {},
						transform: o
					}
				});
			}
		}
		if (d.dropdown && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = Math.min(Vh, Math.max(0, t.heightPt - 2));
			if (n > 1) {
				let r = f + d.widthPt - n - 1.5, a = u + (t.heightPt - n) / 2, o = T([
					1,
					0,
					0,
					1,
					r,
					a
				], i);
				for (let t of Gh(n)) e.push({
					type: "shape",
					shape: {
						paths: t.paths,
						...t.fillColorHex ? { fillColorHex: t.fillColorHex } : {},
						...t.stroke ? { stroke: t.stroke } : {},
						transform: o
					}
				});
			}
		}
		if (d.noteFlag && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = d.paintOffsetPt ?? 0, r = n + (d.paintWidthPt ?? d.widthPt), a = Math.min(Rh, t.heightPt, r - n), o = t.heightPt, s = d.noteFlag.atLeft ? new x().moveTo(n, o).lineTo(n + a, o).lineTo(n, o - a) : new x().moveTo(r - a, o).lineTo(r, o).lineTo(r, o - a);
			e.push({
				type: "shape",
				shape: {
					paths: [s.close().build()],
					fillColorHex: d.noteFlag.kind === "thread" ? Bh : zh,
					transform: T([
						1,
						0,
						0,
						1,
						f,
						u
					], i)
				}
			});
		}
		if (d.sparkline && d.sparkline.values.length > 0 && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = 1.5, r = d.widthPt - 2 * n, a = t.heightPt - 2 * n;
			if (r > 0 && a > 0) {
				let t = ws(d.sparkline.kind, d.sparkline.values, r, a, d.sparkline.colorHex), o = T([
					1,
					0,
					0,
					1,
					f + n,
					u + n
				], i);
				for (let n of t) e.push({
					type: "shape",
					shape: {
						paths: n.paths,
						...n.fillColorHex ? { fillColorHex: n.fillColorHex } : {},
						...n.stroke ? { stroke: n.stroke } : {},
						transform: o
					}
				});
			}
		}
		Nv(e, d, f, u, t.heightPt, i, t.rowIdx, t.rowCount, a, t.borderBands);
		let m = d.borders.diagonalDown, h = d.borders.diagonalUp;
		if ((m || h) && d.mergeRole !== "middle" && d.mergeRole !== "end") {
			let n = T([
				1,
				0,
				0,
				1,
				f,
				u
			], i), r = d.widthPt, a = t.heightPt, o = (t, i, a) => {
				e.push({
					type: "shape",
					shape: {
						paths: [new x().moveTo(0, i).lineTo(r, a).build()],
						stroke: {
							colorHex: t.colorHex ?? "000000",
							widthPt: t.width ?? .75
						},
						transform: n
					}
				});
			};
			m && o(m, a, 0), h && o(h, 0, a);
		}
		if (d.mergeRole === "middle" || d.mergeRole === "end") continue;
		let g = s?.[r] ?? t.heightPt, _ = d.verticalAlign === void 0 ? 0 : g - d.padTopPt - d.contentHeightPt - d.padBottomPt, v = _ <= 0 ? 0 : d.verticalAlign === "bottom" ? _ : d.verticalAlign === "center" ? _ / 2 : 0, y = l - d.padTopPt - v, b = f + d.padLeftPt, S = (n) => {
			for (let t of d.nestedTables ?? []) if (t.afterLine === n) for (let n of t.block.rows) {
				let r = p === void 0 ? void 0 : n.cells.map(() => p);
				Av(e, n, b, y, i, t.block.colCount, r, void 0, c), y -= n.heightPt;
			}
			for (let t of d.shapes ?? []) {
				if (t.afterLine !== n) continue;
				let r = W_(t.block.resolvedAlignment, t.block.widthPt, d.widthPt - d.padLeftPt - d.padRightPt);
				y -= t.block.heightPt, _g(t.block, b + r, y, e, i, p);
			}
			for (let e of d.floats ?? []) {
				if (e.afterLine !== n || !c) continue;
				let i = d.widthPt - d.padLeftPt - d.padRightPt, a = l - d.padTopPt, o = l - (s?.[r] ?? t.heightPt) + d.padBottomPt, u = e.block.float?.inCell !== !1;
				hg(e, c, {
					...c.frame,
					...u ? {
						pageLeft: b,
						pageWidth: i,
						pageTopYUp: a,
						pageBottomYUp: o,
						marginLeft: b,
						contentWidth: i,
						marginTopYUp: a,
						marginBottomYUp: o
					} : {},
					columnLeft: b,
					columnWidth: i,
					anchorY: y
				});
			}
		};
		if (d.textDirection !== void 0) {
			let t = d.textDirection === "vert270", n = Math.max(1, g - d.padTopPt - d.padBottomPt), r = l - g, a = d.padLeftPt;
			for (let o of d.lines) {
				let s = B_(o, o.resolved), c = W_(o.resolved.alignment, o.contentWidthPt, n), u = U_(o, o.resolved), m = t ? a + s - u : a + u;
				e.push({
					type: "line",
					line: o,
					originX: B(t ? f + m : f + d.widthPt - m),
					baselineY: B(i - (t ? r + d.padBottomPt + c : l - d.padTopPt - c)),
					rotationDeg: t ? 90 : -90,
					...p === void 0 ? {} : { structId: p }
				}), a += s;
			}
			S(d.lines.length);
		} else {
			for (let [t, n] of d.lines.entries()) {
				S(t), y -= d.lineGaps?.get(t) ?? 0;
				let r = B_(n, n.resolved);
				y -= r;
				let a = (d.clipped === !0 ? Iv : W_)(n.resolved.alignment, n.contentWidthPt, d.widthPt - d.padLeftPt - d.padRightPt), o = n.resolved.indentLeft + (n.firstLine ? n.resolved.indentFirstLine : 0);
				e.push({
					type: "line",
					line: n,
					originX: B(f + d.padLeftPt + o + a),
					baselineY: B(i - (y + U_(n, n.resolved))),
					...d.clipped ? { clip: {
						x: B(f),
						y: B(i - l),
						width: B(d.widthPt),
						height: B(g)
					} } : {},
					...p === void 0 ? {} : { structId: p }
				});
			}
			S(d.lines.length);
		}
	}
}
function jv(e, t, n = t) {
	if (e.cells.some((e) => e.nestedTables && e.nestedTables.length > 0)) return [e];
	let r = e.cells.map((e) => ({
		remaining: e.lines.map((t, n) => ({
			line: t,
			gapPt: e.lineGaps?.get(n) ?? 0
		})),
		template: e
	})), i = () => r.some((e) => e.template.mergeRole === "middle" || e.template.mergeRole === "end" ? !1 : e.remaining.length > 0), a = [], o = !0, s = 1e3;
	for (; i() && s-- > 0;) {
		let s = [], c = 0;
		for (let e = 0; e < r.length; e++) {
			let i = r[e], a = i.template;
			if (a.mergeRole === "middle" || a.mergeRole === "end") {
				s.push(a);
				continue;
			}
			let l = o ? a.padTopPt : 0, u = Math.max(0, (o ? t : n) - l), d = [], f = 0;
			for (; i.remaining.length > 0;) {
				let e = i.remaining[0], t = B_(e.line, e.line.resolved) + e.gapPt;
				if (d.length > 0 && f + t > u) break;
				d.push(e), f += t, i.remaining.shift();
			}
			let p = l + f, m = /* @__PURE__ */ new Map();
			d.forEach((e, t) => {
				e.gapPt > 0 && m.set(t, e.gapPt);
			});
			let { lineGaps: h, shapes: g, floats: _, ...v } = a, y = {
				...v,
				...o && a.shapes ? { shapes: a.shapes } : {},
				...o && a.floats ? { floats: a.floats } : {},
				...m.size > 0 ? { lineGaps: m } : {},
				padTopPt: l,
				padBottomPt: 0,
				lines: d.map((e) => e.line),
				contentHeightPt: f,
				totalHeightPt: p
			};
			s.push(y), p > c && (c = p);
		}
		let l = !i();
		if (l) for (let e = 0; e < s.length; e++) {
			let t = r[e].template;
			if (t.mergeRole === "middle" || t.mergeRole === "end") continue;
			let n = s[e], i = n.padTopPt + n.contentHeightPt + t.padBottomPt;
			s[e] = {
				...n,
				padBottomPt: t.padBottomPt,
				totalHeightPt: i
			}, i > c && (c = i);
		}
		for (let e = 0; e < s.length; e++) {
			let t = s[e], n = t.borders, r = {
				...o && n.top ? { top: n.top } : {},
				...l && n.bottom ? { bottom: n.bottom } : {},
				...n.left ? { left: n.left } : {},
				...n.right ? { right: n.right } : {}
			};
			s[e] = {
				...t,
				borders: r
			};
		}
		a.push({
			heightPt: c,
			cells: s,
			columnXOffsets: e.columnXOffsets,
			rowIdx: e.rowIdx,
			rowCount: e.rowCount,
			...e.isHeader ? { isHeader: !0 } : {}
		}), o = !1;
	}
	return a.length > 0 ? a : [e];
}
var Mv = .07;
function Nv(e, t, n, r, i, a, o, s, c, l) {
	let u = (o, s) => {
		if (!s || s.style === "none") return;
		let c = s.width ?? Dm * Tm, u = o === "top" ? (l?.topPt ?? 0) / 2 : 0, d = o === "bottom" ? (l?.bottomPt ?? 0) / 2 : 0;
		e.push({
			type: "border",
			side: o,
			x: B(o === "left" ? n : n + (t.paintOffsetPt ?? 0)),
			y: B(a - r - i + u),
			width: B(t.paintWidthPt ?? t.widthPt),
			height: B(i - u - d),
			borderSizePt: c,
			borderColorHex: s.colorHex ?? "000000",
			...s.style === "single" ? {} : { borderStyle: s.style }
		});
	};
	u("top", t.borders.top), u("left", t.borders.left), o === s - 1 && u("bottom", t.borders.bottom), t.colStart + t.colSpan - 1 == c - 1 && u("right", t.borders.right);
}
var Pv = 1e6;
function Fv(e, t, n = !1) {
	let r = e[0];
	return r ? n && r.contentWidthPt > t ? [Lv(r, t)] : [r] : [];
}
function Iv(e, t, n) {
	return e === "right" ? n - t : e === "center" ? (n - t) / 2 : 0;
}
function Lv(e, t) {
	let n = e.tokens.find((e) => e.kind === "text");
	if (!n) return e;
	let r = n.font.measure.textWidthPt("#", n.fontSizePt), i = r > 0 ? Math.max(1, Math.floor(t / r)) : 1, a = "#".repeat(i), o = {
		...n,
		text: a,
		widthPt: n.font.measure.textWidthPt(a, n.fontSizePt)
	};
	return {
		...e,
		tokens: [o],
		contentWidthPt: o.widthPt
	};
}
function Rv(e, t, n, r, i) {
	for (let a = 0; a < t.cells.length; a++) {
		let o = t.cells[a], s = o.borders.bottom;
		s && s.style !== "none" && e.push({
			type: "border",
			side: "bottom",
			x: B(n + (t.columnXOffsets[a] ?? 0)),
			y: B(i - r - t.heightPt),
			width: B(o.widthPt),
			height: B(t.heightPt),
			borderSizePt: s.width ?? Dm * Tm,
			borderColorHex: s.colorHex ?? "000000",
			...s.style === "single" ? {} : { borderStyle: s.style }
		});
	}
}
// src/ream/pdf/encryption.ts
var zv = new TextEncoder(), Bv = globalThis.crypto.subtle;
function Vv(e) {
	let t = -4, n = (e) => t &= ~(1 << e - 1);
	return e?.printing === !1 && (n(3), n(12)), e?.modifying === !1 && n(4), e?.copying === !1 && n(5), e?.annotating === !1 && n(6), e?.fillingForms === !1 && n(9), e?.contentAccessibility === !1 && n(10), e?.documentAssembly === !1 && n(11), t | 0;
}
function Hv(e) {
	return zv.encode(e).slice(0, 127);
}
function Uv(...e) {
	let t = new Uint8Array(e.reduce((e, t) => e + t.length, 0)), n = 0;
	for (let r of e) t.set(r, n), n += r.length;
	return t;
}
async function Wv(e, t) {
	return new Uint8Array(await Bv.digest(e, t));
}
async function Gv(e, t, n) {
	let r = await Bv.importKey("raw", e, "AES-CBC", !1, ["encrypt"]);
	return new Uint8Array(await Bv.encrypt({
		name: "AES-CBC",
		iv: t
	}, r, n)).slice(0, n.length);
}
async function Kv(e, t, n) {
	let r = await Wv("SHA-256", Uv(e, t, n));
	for (let t = 0;; t++) {
		let i = Uv(e, r, n), a = new Uint8Array(i.length * 64);
		for (let e = 0; e < 64; e++) a.set(i, e * i.length);
		let o = await Gv(r.slice(0, 16), r.slice(16, 32), a), s = 0;
		for (let e = 0; e < 16; e++) s = (s + o[e]) % 3;
		if (r = (await Wv(s === 0 ? "SHA-256" : s === 1 ? "SHA-384" : "SHA-512", o)).slice(0, 64), t >= 63 && o[o.length - 1] <= t - 31) break;
	}
	return r.slice(0, 32);
}
async function qv(e) {
	let t = Hv(e.userPassword ?? ""), n = Hv(e.ownerPassword ?? e.userPassword ?? ""), r = /* @__PURE__ */ new Uint8Array(32);
	globalThis.crypto.getRandomValues(r);
	let i = /* @__PURE__ */ new Uint8Array(36);
	globalThis.crypto.getRandomValues(i);
	let a = i.slice(0, 8), o = i.slice(8, 16), s = i.slice(16, 24), c = i.slice(24, 32), l = Uv(await Kv(t, a, /* @__PURE__ */ new Uint8Array()), a, o), u = await Gv(await Kv(t, o, /* @__PURE__ */ new Uint8Array()), /* @__PURE__ */ new Uint8Array(16), r), d = Uv(await Kv(n, s, l), s, c), f = await Gv(await Kv(n, c, l), /* @__PURE__ */ new Uint8Array(16), r), p = Vv(e.permissions), m = /* @__PURE__ */ new Uint8Array(16);
	new DataView(m.buffer).setInt32(0, p, !0), m.set([
		255,
		255,
		255,
		255
	], 4), m.set([
		84,
		97,
		100,
		98
	], 8), m.set(i.slice(32, 36), 12);
	let h = await Gv(r, /* @__PURE__ */ new Uint8Array(16), m);
	return {
		fileKey: r,
		encryptDict: W({
			Filter: G("Standard"),
			V: 5,
			R: 6,
			Length: 256,
			CF: W({ StdCF: W({
				CFM: G("AESV3"),
				AuthEvent: G("DocOpen"),
				Length: 32
			}) }),
			StmF: G("StdCF"),
			StrF: G("StdCF"),
			U: new rt(l),
			UE: new rt(u),
			O: new rt(d),
			OE: new rt(f),
			P: p,
			Perms: new rt(h),
			EncryptMetadata: !0
		})
	};
}
async function Jv(e, t) {
	let n = /* @__PURE__ */ new Uint8Array(16);
	globalThis.crypto.getRandomValues(n);
	let r = await Bv.importKey("raw", e, "AES-CBC", !1, ["encrypt"]);
	return Uv(n, new Uint8Array(await Bv.encrypt({
		name: "AES-CBC",
		iv: n
	}, r, t)));
}
async function Yv(e, t) {
	if (typeof e == "string") return new rt(await Jv(t, zv.encode(e)));
	if (e instanceof rt) return new rt(await Jv(t, e.bytes));
	if (e instanceof at) {
		let n = await Jv(t, e.data), r = new Map(e.dict);
		return r.set("Length", n.length), new at(r, n);
	}
	if (Array.isArray(e)) {
		let n = [];
		for (let r of e) n.push(await Yv(r, t));
		return n;
	}
	if (e instanceof Map) {
		let n = /* @__PURE__ */ new Map();
		for (let [r, i] of e) n.set(r, await Yv(i, t));
		return n;
	}
	return e;
}
// src/ream/layout/line-paint.ts
var Xv = .2126, Zv = /* @__PURE__ */ new Map([
	["dashed", [8, 2.5]],
	["dashSmallGap", [3, 1]],
	["dotted", [.5, 1]],
	["dashDot", [
		8,
		2.5,
		2.5,
		2.5
	]],
	["dashDotDot", [
		8,
		2.5,
		2.5,
		2.5,
		2.5,
		2.5
	]]
]);
function Qv(e) {
	return Me(e.tokens.map((e) => e.bidiLevel));
}
function $v(e) {
	let t = e.resolved.alignment;
	if (t !== "both" && t !== "distribute") return 0;
	let n = e.noJustify === !0 || e.isLastInParagraph && t !== "distribute", r = e.tokens.length - 1;
	for (; r >= 0 && e.tokens[r].kind === "text" && e.tokens[r].isSpace;) r--;
	let i = 0, a = Infinity, o = 0;
	for (let t = 0; t <= r; t++) {
		let n = e.tokens[t];
		o += n.widthPt, n.isSpace && (i++, n.widthPt < a && (a = n.widthPt));
	}
	if (i === 0) return 0;
	let s = (e.availableWidthPt - o) / i;
	return s < 0 ? Math.max(s, -a * Cm) : n ? 0 : s;
}
function ey(e) {
	return $v(e) === 0 && e.tokens.every((e) => e.kind === "text" && e.tab !== !0 && e.listMarkerSpace !== !0 && e.bidiLevel % 2 == 0 && e.risePt === void 0 && e.synthetic?.italic !== !0 && e.highlight !== !0 && e.resolvedRun.shadingColorHex === void 0 && e.resolvedRun.underline === "none" && !e.resolvedRun.strike);
}
function ty(e) {
	if (!e) return;
	let t = 1 - e.gain;
	if (!(t > .004)) return;
	let n = .5 * (1 - e.gain) + e.black;
	return {
		alpha: Math.min(1, t),
		grey: Math.max(0, Math.min(1, n / t))
	};
}
// src/ream/pdf/vector-graphics.ts
function ny(e) {
	if (!(e.blurPt > 0)) return {
		count: 1,
		alpha: e.alpha
	};
	let t = Math.min(8, Math.max(2, Math.round(e.blurPt / 2)));
	return {
		count: t,
		alpha: 1 - (1 - e.alpha) ** (1 / t)
	};
}
function ry(e) {
	let t = Infinity, n = Infinity, r = -Infinity, i = -Infinity;
	for (let a of e.paths) for (let e of a.segments) e.op !== "close" && (t = Math.min(t, e.x), n = Math.min(n, e.y), r = Math.max(r, e.x), i = Math.max(i, e.y));
	return Number.isFinite(t) && r > t && i > n ? {
		minX: t,
		minY: n,
		maxX: r,
		maxY: i
	} : void 0;
}
function iy(e, t, n, r) {
	let i = [], [a, o, s, c, l, u] = e.transform, d = e.shadow;
	if (d) {
		let [t, r, f] = uy(d.colorHex), p = ry(e), m = Math.sqrt(Math.abs(a * c - o * s)) || 1, { count: h } = ny(d);
		for (let g = 0; g < h; g++) {
			if (i.push("q"), n !== void 0 && i.push(`/${n} gs`), i.push(`${J(a)} ${J(o)} ${J(s)} ${J(c)} ${J(l + d.dxPt)} ${J(u - d.dyPt)} cm`), h > 1 && p) {
				let e = d.blurPt / m, t = -e / 2 + (g + .5) * e / h, n = Math.max((p.maxX - p.minX) / 2, 1e-6), r = Math.max((p.maxY - p.minY) / 2, 1e-6), a = (p.minX + p.maxX) / 2, o = (p.minY + p.maxY) / 2, s = Math.max((n + t) / n, 0), c = Math.max((r + t) / r, 0);
				i.push(`${J(s)} 0 0 ${J(c)} ${J(a * (1 - s))} ${J(o * (1 - c))} cm`);
			}
			i.push(`${J(t)} ${J(r)} ${J(f)} rg`);
			let _ = !1;
			for (let t of e.paths) {
				t.fillRule === "evenodd" && (_ = !0);
				for (let e of t.segments) i.push(oy(e));
			}
			i.push(_ ? "f*" : "f"), i.push("Q");
		}
	}
	i.push("q"), r !== void 0 && i.push(`/${r} gs`), i.push(`${J(a)} ${J(o)} ${J(s)} ${J(c)} ${J(l)} ${J(u)} cm`);
	let f = e.stroke;
	if (f) {
		i.push(`${J(f.widthPt)} w`), f.cap !== void 0 && i.push(`${cy(f.cap)} J`), f.join !== void 0 && i.push(`${ly(f.join)} j`), f.dash && f.dash.length > 0 && i.push(`[${f.dash.map(J).join(" ")}] 0 d`);
		let [e, t, n] = uy(f.colorHex);
		i.push(`${J(e)} ${J(t)} ${J(n)} RG`);
	}
	let p = t !== void 0 && e.fillGradient !== void 0;
	if (p) i.push(`/Pattern cs /${t} scn`);
	else if (e.fillColorHex) {
		let [t, n, r] = uy(e.fillColorHex);
		i.push(`${J(t)} ${J(n)} ${J(r)} rg`);
	}
	let m = !1;
	for (let t of e.paths) {
		t.fillRule === "evenodd" && (m = !0);
		for (let e of t.segments) i.push(oy(e));
	}
	return i.push(sy(p || e.fillColorHex !== void 0, f !== void 0, m)), i.push("Q"), i;
}
function ay(e, t) {
	let [n, r, i, a, o, s] = t, c = n * a - r * i;
	if (c === 0) return [];
	let l = [`${J(n)} ${J(r)} ${J(i)} ${J(a)} ${J(o)} ${J(s)} cm`], u = !1;
	for (let t of e) {
		t.fillRule === "evenodd" && (u = !0);
		for (let e of t.segments) l.push(oy(e));
	}
	l.push(u ? "W* n" : "W n");
	let d = a / c, f = -r / c, p = -i / c, m = n / c;
	return l.push(`${J(d)} ${J(f)} ${J(p)} ${J(m)} ${J(-(o * d + s * p))} ${J(-(o * f + s * m))} cm`), l;
}
function oy(e) {
	switch (e.op) {
		case "move": return `${J(e.x)} ${J(e.y)} m`;
		case "line": return `${J(e.x)} ${J(e.y)} l`;
		case "cubic": return `${J(e.x1)} ${J(e.y1)} ${J(e.x2)} ${J(e.y2)} ${J(e.x)} ${J(e.y)} c`;
		case "close": return "h";
	}
}
function sy(e, t, n) {
	return e && t ? n ? "B*" : "B" : e ? n ? "f*" : "f" : t ? "S" : "n";
}
var cy = (e) => e === "round" ? 1 : e === "square" ? 2 : 0, ly = (e) => e === "round" ? 1 : e === "bevel" ? 2 : 0;
function J(e) {
	return Number.isFinite(e) ? Number.isInteger(e) ? String(e) : e.toFixed(6).replace(/0+$/, "").replace(/\.$/, "") : "0";
}
function uy(e) {
	return [
		parseInt(e.slice(0, 2), 16) / 255,
		parseInt(e.slice(2, 4), 16) / 255,
		parseInt(e.slice(4, 6), 16) / 255
	];
}
// src/ream/pdf/shading.ts
function dy(e) {
	let t = Infinity, n = Infinity, r = -Infinity, i = -Infinity, a = (e, a) => {
		t = Math.min(t, e), n = Math.min(n, a), r = Math.max(r, e), i = Math.max(i, a);
	};
	for (let t of e.paths) for (let e of t.segments) e.op === "move" || e.op === "line" ? a(e.x, e.y) : e.op === "cubic" && (a(e.x1, e.y1), a(e.x2, e.y2), a(e.x, e.y));
	return Number.isFinite(t) && r > t && i > n ? {
		minX: t,
		minY: n,
		maxX: r,
		maxY: i
	} : void 0;
}
function fy(e, t, n, r) {
	let i = t.kind === "radial" && t.sweep === "rect" ? hy(e, n, t.stops, t.center) : t.kind === "radial" ? my(n, e.add(Sy(t.stops)), t.center) : py(t.angle ?? 0, n, e.add(Sy(t.stops)));
	return e.add(W({
		Type: G("Pattern"),
		PatternType: 2,
		Shading: i,
		Matrix: [...r]
	}));
}
function py(e, t, n, r = "DeviceRGB") {
	let i = e * Math.PI / 180, a = Math.cos(i), o = -Math.sin(i), s = (t.minX + t.maxX) / 2, c = (t.minY + t.maxY) / 2, l = s * a + c * o, u = Infinity, d = -Infinity;
	for (let [e, n] of [
		[t.minX, t.minY],
		[t.maxX, t.minY],
		[t.minX, t.maxY],
		[t.maxX, t.maxY]
	]) {
		let t = e * a + n * o;
		u = Math.min(u, t), d = Math.max(d, t);
	}
	return W({
		ShadingType: 2,
		ColorSpace: G(r),
		Coords: [
			s + (u - l) * a,
			c + (u - l) * o,
			s + (d - l) * a,
			c + (d - l) * o
		],
		Function: U(n.id),
		Extend: [!0, !0]
	});
}
function my(e, t, n, r = "DeviceRGB") {
	let i = n ? e.minX + n.x * (e.maxX - e.minX) : (e.minX + e.maxX) / 2, a = n ? e.maxY - n.y * (e.maxY - e.minY) : (e.minY + e.maxY) / 2, o = Math.hypot(e.maxX - e.minX, e.maxY - e.minY) / 2;
	return W({
		ShadingType: 3,
		ColorSpace: G(r),
		Coords: [
			i,
			a,
			0,
			i,
			a,
			o
		],
		Function: U(t.id),
		Extend: [!0, !0]
	});
}
function hy(e, t, n, r) {
	let i = r ? t.minX + r.x * (t.maxX - t.minX) : (t.minX + t.maxX) / 2, a = r ? t.maxY - r.y * (t.maxY - t.minY) : (t.minY + t.maxY) / 2, o = Math.max((t.maxX - t.minX) / 2, 1e-6), s = Math.max((t.maxY - t.minY) / 2, 1e-6), c = [
		t.minX,
		t.maxX,
		t.minY,
		t.maxY
	], l = e.add(Ze({
		FunctionType: 4,
		Domain: c,
		Range: [
			0,
			1,
			0,
			1,
			0,
			1
		]
	}, new TextEncoder().encode(gy(i, a, 1 / o, 1 / s, n))));
	return W({
		ShadingType: 1,
		ColorSpace: G("DeviceRGB"),
		Domain: c,
		Function: U(l.id)
	});
}
function gy(e, t, n, r, i) {
	let a = Cy(i);
	return [
		"{",
		`${yy(t)} sub abs ${yy(r)} mul`,
		`exch ${yy(e)} sub abs ${yy(n)} mul`,
		"2 copy lt { exch } if pop",
		"dup 1 gt { pop 1 } if",
		_y(a, 0),
		"}"
	].join("\n");
}
function _y(e, t) {
	let n = t >= e.length - 2, r = e[t], i = e[t + 1], a = vy(r, i);
	return n ? a : `dup ${yy(i.offset)} le { ${a} } { ${_y(e, t + 1)} } ifelse`;
}
function vy(e, t) {
	let n = wy(e.colorHex), r = wy(t.colorHex), i = t.offset - e.offset;
	return i <= 1e-9 ? `pop ${r.map(yy).join(" ")}` : [
		`${yy(e.offset)} sub ${yy(1 / i)} mul`,
		"dup 0 lt { pop 0 } if dup 1 gt { pop 1 } if",
		"dup dup",
		`${yy(r[0] - n[0])} mul ${yy(n[0])} add`,
		"3 1 roll",
		`${yy(r[1] - n[1])} mul ${yy(n[1])} add`,
		"exch",
		`${yy(r[2] - n[2])} mul ${yy(n[2])} add`
	].join(" ");
}
function yy(e) {
	if (!Number.isFinite(e)) return "0";
	let t = e.toFixed(6).replace(/0+$/u, "").replace(/\.$/u, "");
	return t === "" || t === "-0" ? "0" : t;
}
function by(e, t, n, r) {
	if (!t.stops.some((e) => (e.alpha ?? 1) < 1) || t.kind === "radial" && t.sweep === "rect") return;
	let i = e.add(xy(t.stops)), a = t.kind === "radial" ? my(n, i, t.center, "DeviceGray") : py(t.angle ?? 0, n, i, "DeviceGray");
	return e.add(Ze({
		Type: G("XObject"),
		Subtype: G("Form"),
		BBox: [
			n.minX,
			n.minY,
			n.maxX,
			n.maxY
		],
		Matrix: [...r],
		Group: W({
			S: G("Transparency"),
			CS: G("DeviceGray")
		}),
		Resources: W({ Shading: W({ Sm: e.add(a) }) })
	}, new TextEncoder().encode("q /Sm sh Q")));
}
function xy(e) {
	let t = Cy(e);
	if (t.length <= 2) return W({
		FunctionType: 2,
		Domain: [0, 1],
		C0: [t[0].alpha],
		C1: [t[t.length - 1].alpha],
		N: 1
	});
	let n = [], r = [], i = [];
	for (let e = 0; e < t.length - 1; e++) n.push(W({
		FunctionType: 2,
		Domain: [0, 1],
		C0: [t[e].alpha],
		C1: [t[e + 1].alpha],
		N: 1
	})), e > 0 && r.push(t[e].offset), i.push(0, 1);
	return W({
		FunctionType: 3,
		Domain: [0, 1],
		Functions: n,
		Bounds: r,
		Encode: i
	});
}
function Sy(e) {
	let t = Cy(e);
	if (t.length <= 2) return W({
		FunctionType: 2,
		Domain: [0, 1],
		C0: wy(t[0].colorHex),
		C1: wy(t[t.length - 1].colorHex),
		N: 1
	});
	let n = [], r = [], i = [];
	for (let e = 0; e < t.length - 1; e++) n.push(W({
		FunctionType: 2,
		Domain: [0, 1],
		C0: wy(t[e].colorHex),
		C1: wy(t[e + 1].colorHex),
		N: 1
	})), e > 0 && r.push(t[e].offset), i.push(0, 1);
	return W({
		FunctionType: 3,
		Domain: [0, 1],
		Functions: n,
		Bounds: r,
		Encode: i
	});
}
function Cy(e) {
	let t = e.map((e) => ({
		offset: Math.max(0, Math.min(1, e.offset)),
		colorHex: e.colorHex,
		alpha: Math.max(0, Math.min(1, e.alpha ?? 1))
	})).sort((e, t) => e.offset - t.offset);
	if (t.length === 0) return [{
		offset: 0,
		colorHex: "000000",
		alpha: 1
	}];
	let n = t[0];
	n.offset > 0 && t.unshift({
		...n,
		offset: 0
	});
	let r = t[t.length - 1];
	return r.offset < 1 && t.push({
		...r,
		offset: 1
	}), t;
}
function wy(e) {
	let t = parseInt(e, 16);
	return Number.isNaN(t) ? [
		0,
		0,
		0
	] : [
		(t >> 16 & 255) / 255,
		(t >> 8 & 255) / 255,
		(t & 255) / 255
	];
}
// src/ream/pdf/cid-font.ts
var Ty = new TextEncoder();
function Ey(e, t, n = {}) {
	let r = 1e3 / t.unitsPerEm, i = (e) => Math.round(e * r);
	if (!t.tables.has("glyf") && t.tables.has("CFF ")) return My(e, t, n);
	let a = n.usedGids ? [...n.usedGids] : void 0, o = a ? [...Ct(t, a)].sort((e, t) => e - t) : void 0, s = a ? St(t, a) : t.raw, c = e.add(st({ Length1: s.byteLength }, s)), l = a !== void 0 && n.cidSet ? e.add(st({}, Dy(Ct(t, a)))) : void 0, u = a ? `${Oy(t.postScriptName, a)}+${t.postScriptName}` : t.postScriptName, d = e.add(W({
		Type: G("FontDescriptor"),
		FontName: G(u),
		Flags: t.flags,
		FontBBox: [
			i(t.fontBBox[0]),
			i(t.fontBBox[1]),
			i(t.fontBBox[2]),
			i(t.fontBBox[3])
		],
		ItalicAngle: t.italicAngle,
		Ascent: i(t.ascender),
		Descent: i(t.descender),
		CapHeight: i(t.capHeight),
		XHeight: i(t.xHeight),
		StemV: t.stemV,
		FontFile2: U(c.id),
		...l ? { CIDSet: U(l.id) } : {}
	})), f = ky(o ?? Array.from({ length: t.numGlyphs }, (e, t) => t)).map((e) => [e[0], e.map((e) => i(t.advanceWidths[e] ?? 0))]), p = e.add(W({
		Type: G("Font"),
		Subtype: G("CIDFontType2"),
		BaseFont: G(u),
		CIDSystemInfo: W({
			Registry: "Adobe",
			Ordering: "Identity",
			Supplement: 0
		}),
		FontDescriptor: U(d.id),
		DW: 1e3,
		W: f.flatMap(([e, t]) => [e, t]),
		CIDToGIDMap: G("Identity")
	})), m = e.add(st({}, jy(t, o, n.glyphText, n.glyphChars))), h = e.add(W({
		Type: G("Font"),
		Subtype: G("Type0"),
		BaseFont: G(u),
		Encoding: G("Identity-H"),
		DescendantFonts: [U(p.id)],
		ToUnicode: U(m.id)
	})), g = Gi(t);
	return {
		fontRef: h,
		parsed: t,
		pdfWidthForGid: g.pdfWidthForGid,
		textWidthPt: g.textWidthPt,
		encodeTextAsCidHex: g.encodeTextAsCidHex
	};
}
function Dy(e) {
	let t = 0;
	for (let n of e) n > t && (t = n);
	let n = new Uint8Array((t >> 3) + 1);
	for (let t of e) n[t >> 3] |= 128 >> (t & 7);
	return n;
}
function Oy(e, t) {
	let n = 2166136261, r = (e) => {
		n = (n ^ e & 255) >>> 0, n = Math.imul(n, 16777619) >>> 0;
	};
	for (let t = 0; t < e.length; t++) r(e.charCodeAt(t));
	for (let e of [...t].sort((e, t) => e - t)) r(e), r(e >> 8);
	let i = "";
	for (let e = 0; e < 6; e++) i += String.fromCharCode(65 + n % 26), n = Math.floor(n / 26) + 1;
	return i;
}
function ky(e) {
	let t = [];
	for (let n of e) {
		let e = t[t.length - 1];
		e && n === e[e.length - 1] + 1 ? e.push(n) : t.push([n]);
	}
	return t;
}
function Ay(e) {
	return e >= 57344 && e <= 63743 ? 2 : +(e >= 64256 && e <= 65023 || e >= 65136 && e <= 65279);
}
function jy(e, t, n, r) {
	let i = t ? new Set(t) : void 0, a = /* @__PURE__ */ new Map(), o = [];
	for (let t = 9; t <= 65535; t++) {
		if (t >= 55296 && t <= 57343) continue;
		let n = e.glyphForCodepoint(t);
		if (n === 0) continue;
		let r = a.get(n);
		r ? r.length === 1 && Ay(t) < Ay(r[0]) && a.set(n, [t]) : (a.set(n, [t]), o.push(n));
	}
	for (let [t, n] of r ?? []) a.get(t)?.length === 1 && e.glyphForCodepoint(n) === t && a.set(t, [n]);
	for (let [e, t] of a) {
		let n = t.length === 1 ? Ft(t[0]) : void 0;
		n !== void 0 && a.set(e, [...n].map((e) => e.codePointAt(0)));
	}
	let s = !0;
	for (; s;) {
		s = !1;
		for (let [t, n] of e.ligatures) {
			let e = a.get(n);
			if (e && !(e.length === 1 && Ay(e[0]) > 0)) continue;
			let r = [], i = !0;
			for (let n of t.split(",")) {
				let t = a.get(Number(n));
				if (!t || t === e) {
					i = !1;
					break;
				}
				r.push(...t);
			}
			i && r.length !== 0 && e?.join(",") !== r.join(",") && (a.set(n, r), e || o.push(n), s = !0);
		}
	}
	for (let [e, t] of n ?? []) a.has(e) || (a.set(e, [...t].map((e) => e.codePointAt(0))), o.push(e));
	let c = o.filter((e) => i === void 0 || i.has(e)).map((e) => [e, a.get(e)]).sort((e, t) => e[0] - t[0]), l = (e) => {
		let t = "";
		for (let n of e) if (n <= 65535) t += n.toString(16).padStart(4, "0").toUpperCase();
		else {
			let e = n - 65536;
			t += (55296 + (e >> 10)).toString(16).padStart(4, "0").toUpperCase(), t += (56320 + (e & 1023)).toString(16).padStart(4, "0").toUpperCase();
		}
		return t;
	}, u = [];
	u.push("/CIDInit /ProcSet findresource begin"), u.push("12 dict begin"), u.push("begincmap"), u.push("/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def"), u.push("/CMapName /Adobe-Identity-UCS def"), u.push("/CMapType 2 def"), u.push("1 begincodespacerange"), u.push("<0000> <FFFF>"), u.push("endcodespacerange");
	for (let e = 0; e < c.length; e += 100) {
		let t = c.slice(e, e + 100);
		u.push(`${t.length} beginbfchar`);
		for (let [e, n] of t) u.push(`<${e.toString(16).padStart(4, "0").toUpperCase()}> <${l(n)}>`);
		u.push("endbfchar");
	}
	return u.push("endcmap"), u.push("CMapName currentdict /CMap defineresource pop"), u.push("end"), u.push("end"), Ty.encode(u.join("\n"));
}
function My(e, t, n) {
	let r = 1e3 / t.unitsPerEm, i = (e) => Math.round(e * r), a = n.usedGids ? [.../* @__PURE__ */ new Set([0, ...n.usedGids])].sort((e, t) => e - t) : void 0, o = e.add(st({ Subtype: G("OpenType") }, t.raw)), s = Array.from({ length: t.numGlyphs }, (e, t) => t), c = n.cidSet ? e.add(st({}, Dy(new Set(s)))) : void 0, l = e.add(W({
		Type: G("FontDescriptor"),
		FontName: G(t.postScriptName),
		Flags: t.flags,
		FontBBox: [
			i(t.fontBBox[0]),
			i(t.fontBBox[1]),
			i(t.fontBBox[2]),
			i(t.fontBBox[3])
		],
		ItalicAngle: t.italicAngle,
		Ascent: i(t.ascender),
		Descent: i(t.descender),
		CapHeight: i(t.capHeight),
		XHeight: i(t.xHeight),
		StemV: t.stemV,
		FontFile3: U(o.id),
		...c ? { CIDSet: U(c.id) } : {}
	})), u = ky(a ?? s).map((e) => [e[0], e.map((e) => i(t.advanceWidths[e] ?? 0))]), d = e.add(W({
		Type: G("Font"),
		Subtype: G("CIDFontType0"),
		BaseFont: G(t.postScriptName),
		CIDSystemInfo: W({
			Registry: "Adobe",
			Ordering: "Identity",
			Supplement: 0
		}),
		FontDescriptor: U(l.id),
		DW: 1e3,
		W: u.flatMap(([e, t]) => [e, t])
	})), f = e.add(st({}, jy(t, a, n.glyphText, n.glyphChars))), p = e.add(W({
		Type: G("Font"),
		Subtype: G("Type0"),
		BaseFont: G(t.postScriptName),
		Encoding: G("Identity-H"),
		DescendantFonts: [U(d.id)],
		ToUnicode: U(f.id)
	})), m = Gi(t);
	return {
		fontRef: p,
		parsed: t,
		pdfWidthForGid: m.pdfWidthForGid,
		textWidthPt: m.textWidthPt,
		encodeTextAsCidHex: m.encodeTextAsCidHex
	};
}
// src/ream/pdf/embedded-file.ts
function Ny(e, t) {
	let n = e.add(Ze({
		Type: G("EmbeddedFile"),
		Subtype: G(t.mimeType),
		Params: W({ Size: t.bytes.byteLength })
	}, t.bytes)), r = {
		Type: G("Filespec"),
		F: t.name,
		UF: ot(t.name),
		EF: W({
			F: U(n.id),
			UF: U(n.id)
		}),
		AFRelationship: G(t.relationship ?? "Unspecified")
	};
	return t.description && (r.Desc = ot(t.description)), e.add(W(r));
}
// src/ream/pdf/icc-profile.ts
function Py(e) {
	return Math.round(e * 65536);
}
function Fy(e, t, n) {
	e.setUint32(t, n >>> 0, !1);
}
function Iy(e) {
	return (e.charCodeAt(0) << 24 | e.charCodeAt(1) << 16 | e.charCodeAt(2) << 8 | e.charCodeAt(3)) >>> 0;
}
var Ly = {
	x: .9642,
	y: 1,
	z: .8249
}, Ry = {
	x: .43607,
	y: .22249,
	z: .0139
}, zy = {
	x: .38515,
	y: .71687,
	z: .09708
}, By = {
	x: .14307,
	y: .06061,
	z: .7141
}, Vy = "sRGB-compatible", Hy = "Public Domain";
function Uy(e) {
	let t = e + "\0", n = new TextEncoder().encode(t), r = 12 + n.length + 4 + 4 + 2 + 1 + 67, i = new Uint8Array(qy(r)), a = new DataView(i.buffer);
	return Fy(a, 0, Iy("desc")), Fy(a, 4, 0), Fy(a, 8, n.length), i.set(n, 12), i;
}
function Wy(e) {
	let t = new TextEncoder().encode(e + "\0"), n = 8 + t.length, r = new Uint8Array(qy(n)), i = new DataView(r.buffer);
	return Fy(i, 0, Iy("text")), Fy(i, 4, 0), r.set(t, 8), r;
}
function Gy(e, t, n) {
	let r = /* @__PURE__ */ new Uint8Array(20), i = new DataView(r.buffer);
	return Fy(i, 0, Iy("XYZ ")), Fy(i, 4, 0), i.setInt32(8, Py(e), !1), i.setInt32(12, Py(t), !1), i.setInt32(16, Py(n), !1), r;
}
function Ky(e) {
	let t = new Uint8Array(qy(14)), n = new DataView(t.buffer);
	return Fy(n, 0, Iy("curv")), Fy(n, 4, 0), Fy(n, 8, 1), n.setUint16(12, Math.round(e * 256), !1), t;
}
function qy(e) {
	return e + 3 & -4;
}
function Jy() {
	let e = Uy(Vy), t = Gy(Ly.x, Ly.y, Ly.z), n = Gy(Ry.x, Ry.y, Ry.z), r = Gy(zy.x, zy.y, zy.z), i = Gy(By.x, By.y, By.z), a = Ky(2.2), o = Wy(Hy), s = [
		{
			sig: "desc",
			data: e
		},
		{
			sig: "wtpt",
			data: t
		},
		{
			sig: "rXYZ",
			data: n
		},
		{
			sig: "gXYZ",
			data: r
		},
		{
			sig: "bXYZ",
			data: i
		},
		{
			sig: "rTRC",
			data: a
		},
		{
			sig: "gTRC",
			data: a
		},
		{
			sig: "bTRC",
			data: a
		},
		{
			sig: "cprt",
			data: o
		}
	], c = s.length, l = qy(128 + (4 + c * 12)), u = /* @__PURE__ */ new Map(), d = [];
	for (let e of s) u.has(e.data) || (u.set(e.data, l), d.push({
		data: e.data,
		offset: l
	}), l += qy(e.data.length));
	let f = l, p = new Uint8Array(f), m = new DataView(p.buffer);
	Fy(m, 0, f), Fy(m, 4, 0), Fy(m, 8, 35651584), Fy(m, 12, Iy("mntr")), Fy(m, 16, Iy("RGB ")), Fy(m, 20, Iy("XYZ ")), m.setUint16(24, 2e3, !1), m.setUint16(26, 1, !1), m.setUint16(28, 1, !1), Fy(m, 36, Iy("acsp")), Fy(m, 64, 0), m.setInt32(68, Py(Ly.x), !1), m.setInt32(72, Py(Ly.y), !1), m.setInt32(76, Py(Ly.z), !1), Fy(m, 128, c);
	let h = 132;
	for (let e of s) {
		let t = u.get(e.data);
		Fy(m, h, Iy(e.sig)), Fy(m, h + 4, t), Fy(m, h + 8, e.data.length), h += 12;
	}
	for (let e of d) p.set(e.data, e.offset);
	return p;
}
// src/ream/pdf/image-xobject.ts
function Yy(e, t) {
	let n;
	t.smaskData && (n = e.add(Ze({
		Type: G("XObject"),
		Subtype: G("Image"),
		Width: t.widthPx,
		Height: t.heightPx,
		ColorSpace: G("DeviceGray"),
		BitsPerComponent: 8,
		Filter: G("FlateDecode")
	}, t.smaskData)));
	let r = {
		Type: G("XObject"),
		Subtype: G("Image"),
		Width: t.widthPx,
		Height: t.heightPx,
		...t.palette && t.colorSpace ? { ColorSpace: [
			G("Indexed"),
			G(t.colorSpace),
			t.palette.length / 3 - 1,
			new rt(t.palette)
		] } : t.colorSpace ? { ColorSpace: G(t.colorSpace) } : {},
		...t.bitsPerComponent === void 0 ? {} : { BitsPerComponent: t.bitsPerComponent },
		Filter: G(t.filter)
	};
	return n && (r.SMask = n), {
		ref: e.add(Ze(r, t.data)),
		widthPx: t.widthPx,
		heightPx: t.heightPx
	};
}
// src/ream/core/crypto/asn1.ts
var Xy = new TextEncoder();
function Zy(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function Qy(e) {
	if (e < 128) return new Uint8Array([e]);
	let t = [], n = e;
	for (; n > 0;) t.unshift(n & 255), n = Math.floor(n / 256);
	return new Uint8Array([128 | t.length, ...t]);
}
function $y(e, t) {
	let n = Qy(t.length), r = new Uint8Array(1 + n.length + t.length);
	return r[0] = e, r.set(n, 1), r.set(t, 1 + n.length), r;
}
var eb = (...e) => $y(48, Zy(e)), tb = (...e) => $y(49, Zy(e)), nb = (e) => $y(4, e), rb = () => $y(5, /* @__PURE__ */ new Uint8Array()), ib = (e, t) => $y(160 | e, t);
function ab(e) {
	let t = [e & 127], n = Math.floor(e / 128);
	for (; n > 0;) t.unshift(n & 127 | 128), n = Math.floor(n / 128);
	return t;
}
function ob(e) {
	let t = e.split(".").map((e) => Number(e)), n = [...ab(40 * t[0] + t[1])];
	for (let e = 2; e < t.length; e++) n.push(...ab(t[e]));
	return $y(6, new Uint8Array(n));
}
function sb(e) {
	let t;
	if (typeof e == "number") {
		t = [];
		let n = e;
		for (n === 0 && (t = [0]); n > 0;) t.unshift(n & 255), n = Math.floor(n / 256);
	} else for (t = [...e]; t.length > 1 && t[0] === 0 && !(t[1] & 128);) t.shift();
	return t.length === 0 && (t = [0]), t[0] & 128 && t.unshift(0), $y(2, new Uint8Array(t));
}
var cb = (e) => e.toString().padStart(2, "0");
function lb(e) {
	let t = e.getUTCFullYear(), n = cb(e.getUTCMonth() + 1) + cb(e.getUTCDate()) + cb(e.getUTCHours()) + cb(e.getUTCMinutes()) + cb(e.getUTCSeconds());
	return t >= 1950 && t < 2050 ? $y(23, Xy.encode(cb(t % 100) + n + "Z")) : $y(24, Xy.encode(String(t) + n + "Z"));
}
function ub(e, t) {
	let n = Math.min(e.length, t.length);
	for (let r = 0; r < n; r++) if (e[r] !== t[r]) return e[r] - t[r];
	return e.length - t.length;
}
function db(e) {
	return Zy([...e].sort(ub));
}
function fb(e, t) {
	let n = e[t], r = t + 1, i = e[r];
	if (r++, i & 128) {
		let t = i & 127;
		i = 0;
		for (let n = 0; n < t; n++) i = i * 256 + e[r], r++;
	}
	return {
		tag: n,
		contentStart: r,
		contentEnd: r + i,
		end: r + i
	};
}
function pb(e) {
	let t = fb(e, fb(e, 0).contentStart).contentStart, n = fb(e, t);
	n.tag === 160 && (t = n.end, n = fb(e, t));
	let r = e.slice(t, n.end);
	return t = n.end, n = fb(e, t), t = n.end, n = fb(e, t), {
		issuer: e.slice(t, n.end),
		serial: r
	};
}
// src/ream/core/crypto/cms.ts
var mb = {
	sha256: "2.16.840.1.101.3.4.2.1",
	rsaEncryption: "1.2.840.113549.1.1.1",
	ecdsaWithSHA256: "1.2.840.10045.4.3.2",
	idData: "1.2.840.113549.1.7.1",
	idSignedData: "1.2.840.113549.1.7.2",
	contentType: "1.2.840.113549.1.9.3",
	messageDigest: "1.2.840.113549.1.9.4",
	signingTime: "1.2.840.113549.1.9.5"
}, hb = () => eb(ob(mb.sha256)), gb = () => eb(ob(mb.rsaEncryption), rb()), _b = () => eb(ob(mb.ecdsaWithSHA256)), vb = (e, t) => eb(ob(e), tb(t));
async function yb(e) {
	let { issuer: t, serial: n } = pb(e.certificate), r = db([
		vb(mb.contentType, ob(mb.idData)),
		vb(mb.messageDigest, nb(e.messageDigest)),
		vb(mb.signingTime, lb(e.signingTime))
	]), i = $y(49, r), a = $y(160, r), o = await e.sign(i), s = e.signatureAlgorithm === "ecdsa" ? _b() : gb(), c = eb(sb(1), eb(t, n), hb(), a, s, nb(o)), l = $y(160, Zy([e.certificate, ...e.extraCertificates ?? []])), u = eb(sb(1), tb(hb()), eb(ob(mb.idData)), l, tb(c));
	return eb(ob(mb.idSignedData), ib(0, u));
}
// src/ream/pdf/signature.ts
var bb = "[0 0000000000 0000000000 0000000000]", xb = 8192;
function Sb(e) {
	return e.toString().padStart(2, "0");
}
function Cb(e) {
	return `D:${e.getUTCFullYear()}${Sb(e.getUTCMonth() + 1)}${Sb(e.getUTCDate())}${Sb(e.getUTCHours())}${Sb(e.getUTCMinutes())}${Sb(e.getUTCSeconds())}+00'00'`;
}
function wb(e, t, n) {
	let r = t.reserveBytes ?? xb, i = {
		Type: G("Sig"),
		Filter: G("Adobe.PPKLite"),
		SubFilter: G("adbe.pkcs7.detached"),
		ByteRange: new et(bb),
		Contents: new rt(new Uint8Array(r))
	};
	t.signingTime && (i.M = Cb(t.signingTime)), t.reason && (i.Reason = t.reason), t.location && (i.Location = t.location), t.name && (i.Name = t.name), t.contactInfo && (i.ContactInfo = t.contactInfo);
	let a = e.add(W(i)), o = e.add(W({
		FT: G("Sig"),
		Type: G("Annot"),
		Subtype: G("Widget"),
		T: t.fieldName ?? "Signature1",
		V: U(a.id),
		P: U(n.id),
		Rect: [
			0,
			0,
			0,
			0
		],
		F: 132
	}));
	return {
		fieldRef: o,
		acroForm: W({
			Fields: [U(o.id)],
			SigFlags: 3
		})
	};
}
function Tb(e, t, n = 0) {
	let r = t.length;
	outer: for (let i = n; i <= e.length - r; i++) {
		for (let n = 0; n < r; n++) if (e[i + n] !== t.charCodeAt(n)) continue outer;
		return i;
	}
	return -1;
}
function Eb(e, t, n) {
	for (let r = 0; r < n.length; r++) e[t + r] = n.charCodeAt(r);
}
function Db() {
	let e = globalThis.crypto;
	if (!e?.subtle) throw Error("Signing requires WebCrypto (globalThis.crypto.subtle)");
	return e.subtle;
}
function Ob(e) {
	return e.buffer instanceof ArrayBuffer ? e : new Uint8Array(e);
}
function kb(e) {
	let t = e.length >> 1;
	return eb(sb(e.slice(0, t)), sb(e.slice(t)));
}
var Ab = "0123456789ABCDEF";
function jb(e) {
	let t = "";
	for (let n of e) t += Ab[n >> 4] + Ab[n & 15];
	return t;
}
async function Mb(e, t) {
	let n = e.slice(), r = Tb(n, `/ByteRange ${bb}`);
	if (r < 0) throw Error("signPdf: no /ByteRange placeholder found");
	let i = Tb(n, "[", r), a = Tb(n, "]", i), o = Tb(n, "<", Tb(n, "/Contents", a)), s = Tb(n, ">", o);
	if (i < 0 || a < 0 || o < 0 || s < 0) throw Error("signPdf: malformed signature placeholder");
	let c = o + 1, l = s, u = n.length - s, d = `[0 ${c} ${l} ${u}]`, f = a - i + 1;
	if (d.length > f) throw Error("signPdf: /ByteRange placeholder too small");
	Eb(n, i, d.slice(0, -1) + " ".repeat(f - d.length) + "]");
	let p = new Uint8Array(c + u);
	p.set(n.subarray(0, 0 + c), 0), p.set(n.subarray(l, l + u), c);
	let m = Db(), h = new Uint8Array(await m.digest("SHA-256", Ob(p))), g = t.signingTime ?? /* @__PURE__ */ new Date(), _ = t.algorithm === "ecdsa", v = await yb({
		certificate: t.certificate,
		...t.extraCertificates ? { extraCertificates: t.extraCertificates } : {},
		messageDigest: h,
		signingTime: g,
		signatureAlgorithm: _ ? "ecdsa" : "rsa",
		sign: async (e) => _ ? kb(new Uint8Array(await m.sign({
			name: "ECDSA",
			hash: "SHA-256"
		}, t.privateKey, Ob(e)))) : new Uint8Array(await m.sign("RSASSA-PKCS1-v1_5", t.privateKey, Ob(e)))
	}), y = s - o - 1, b = jb(v);
	if (b.length > y) throw Error(`signPdf: signature (${b.length} hex) exceeds reserved /Contents (${y}); raise reserveBytes`);
	return Eb(n, o + 1, b + "0".repeat(y - b.length)), n;
}
// src/ream/pdf/xmp.ts
function Nb(e) {
	return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function Pb(e) {
	let t = (e, t = 2) => String(e).padStart(t, "0");
	return `${t(e.getUTCFullYear(), 4)}-${t(e.getUTCMonth() + 1)}-${t(e.getUTCDate())}T${t(e.getUTCHours())}:${t(e.getUTCMinutes())}:${t(e.getUTCSeconds())}Z`;
}
function Fb(e) {
	let t = [];
	e.pdfaPart && t.push("      <rdf:Description rdf:about=\"\" xmlns:pdfaid=\"http://www.aiim.org/pdfa/ns/id/\">", `        <pdfaid:part>${e.pdfaPart}</pdfaid:part>`, `        <pdfaid:conformance>${e.pdfaConformance ?? "B"}</pdfaid:conformance>`, "      </rdf:Description>"), e.pdfuaPart && (t.push("      <rdf:Description rdf:about=\"\" xmlns:pdfuaid=\"http://www.aiim.org/pdfua/ns/id/\">", `        <pdfuaid:part>${e.pdfuaPart}</pdfuaid:part>`, "      </rdf:Description>"), e.pdfaPart && t.push("      <rdf:Description rdf:about=\"\" xmlns:pdfaExtension=\"http://www.aiim.org/pdfa/ns/extension/\" xmlns:pdfaSchema=\"http://www.aiim.org/pdfa/ns/schema#\" xmlns:pdfaProperty=\"http://www.aiim.org/pdfa/ns/property#\">", "        <pdfaExtension:schemas>", "          <rdf:Bag>", "            <rdf:li rdf:parseType=\"Resource\">", "              <pdfaSchema:namespaceURI>http://www.aiim.org/pdfua/ns/id/</pdfaSchema:namespaceURI>", "              <pdfaSchema:prefix>pdfuaid</pdfaSchema:prefix>", "              <pdfaSchema:schema>PDF/UA identification schema</pdfaSchema:schema>", "              <pdfaSchema:property>", "                <rdf:Seq>", "                  <rdf:li rdf:parseType=\"Resource\">", "                    <pdfaProperty:category>internal</pdfaProperty:category>", "                    <pdfaProperty:description>PDF/UA version identifier</pdfaProperty:description>", "                    <pdfaProperty:name>part</pdfaProperty:name>", "                    <pdfaProperty:valueType>Integer</pdfaProperty:valueType>", "                  </rdf:li>", "                </rdf:Seq>", "              </pdfaSchema:property>", "            </rdf:li>", "          </rdf:Bag>", "        </pdfaExtension:schemas>", "      </rdf:Description>"));
	let n = [];
	e.title && n.push(`        <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${Nb(e.title)}</rdf:li></rdf:Alt></dc:title>`), e.author && n.push(`        <dc:creator><rdf:Seq><rdf:li>${Nb(e.author)}</rdf:li></rdf:Seq></dc:creator>`), e.subject && n.push(`        <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${Nb(e.subject)}</rdf:li></rdf:Alt></dc:description>`), n.length > 0 && t.push("      <rdf:Description rdf:about=\"\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\">", ...n, "      </rdf:Description>");
	let r = [];
	e.creator && r.push(`        <xmp:CreatorTool>${Nb(e.creator)}</xmp:CreatorTool>`), e.createDate && r.push(`        <xmp:CreateDate>${Pb(e.createDate)}</xmp:CreateDate>`), e.modifyDate && r.push(`        <xmp:ModifyDate>${Pb(e.modifyDate)}</xmp:ModifyDate>`), r.length > 0 && t.push("      <rdf:Description rdf:about=\"\" xmlns:xmp=\"http://ns.adobe.com/xap/1.0/\">", ...r, "      </rdf:Description>");
	let i = [];
	e.producer && i.push(`        <pdf:Producer>${Nb(e.producer)}</pdf:Producer>`), e.keywords && i.push(`        <pdf:Keywords>${Nb(e.keywords)}</pdf:Keywords>`), i.length > 0 && t.push("      <rdf:Description rdf:about=\"\" xmlns:pdf=\"http://ns.adobe.com/pdf/1.3/\">", ...i, "      </rdf:Description>");
	let a = [
		"<?xpacket begin=\"﻿\" id=\"W5M0MpCehiHzreSzNTczkc9d\"?>",
		"<x:xmpmeta xmlns:x=\"adobe:ns:meta/\">",
		"  <rdf:RDF xmlns:rdf=\"http://www.w3.org/1999/02/22-rdf-syntax-ns#\">",
		...t,
		"  </rdf:RDF>",
		"</x:xmpmeta>",
		"<?xpacket end=\"w\"?>"
	].join("\n");
	return new TextEncoder().encode(a);
}
// src/ream/pdf/styled-page-emitter.ts
var Ib = new TextEncoder();
function Lb(e, t) {
	let n = ty(e);
	if (!n) return [];
	let r = Y(n.grey), i = n.alpha < 1 ? t?.get(Math.round(n.alpha * 1e3) / 1e3) : void 0;
	return [
		...i === void 0 ? [] : [`/${i} gs`],
		`${r} ${r} ${r} rg`,
		"0 0 1 1 re",
		"f"
	];
}
function Rb(e, t, n) {
	let r = Bb(e, t, n);
	return n.build(r.catalogRef, r.infoRef, r.buildOptions);
}
async function zb(e, t, n, r) {
	let i = Bb(e, t, n), a = await qv(r);
	await n.encryptAll(a.fileKey);
	let o = n.add(a.encryptDict);
	return n.build(i.catalogRef, i.infoRef, {
		...i.buildOptions,
		id: !0,
		encrypt: o
	});
}
function Bb(e, t, n) {
	let { pages: r } = e, { structBuilder: i, sectionCtxs: a, pdfaProfile: o, tagged: s } = e.pdf, c = !o && !i ? e.pdf.commentNotes : void 0, l = t.pdfUA && !t.info?.title ? {
		...t.info,
		title: "Untitled document"
	} : t.info, u = qb(n, e, o), d = Kb(n, e), f = W({
		Type: G("Pages"),
		Count: 0,
		Kids: []
	}), p = n.add(f), m, h, g = 0, _ = Jb(e.fontResources, u), v = Xb(e.imageResources, d), y = /* @__PURE__ */ new Map();
	for (let [t, n] of e.imageResources) {
		let e = d.get(t);
		e && y.set(n.resourceName, e);
	}
	let b = /* @__PURE__ */ new Map(), x = /* @__PURE__ */ new Map(), S = {}, C = {};
	if (!o) for (let e of r) {
		let t = e.height, r = mu(e.commands), i = [...r.shapes, ...[
			...r.behind,
			...r.pictures.flat(),
			...r.ordered.flat()
		].filter((e) => e.type === "shape")];
		for (let e of i) {
			let r = e.shape.fillGradient;
			if (!r) continue;
			let i = dy(e.shape);
			if (!i) continue;
			let a = e.shape.transform, o = [
				a[0],
				-a[1],
				a[2],
				-a[3],
				a[4],
				t - a[5]
			], s = `Sh${b.size}`;
			S[s] = U(fy(n, r, i, o).id), b.set(e.shape, s);
			let c = by(n, r, i, o);
			if (c) {
				let t = `GSm${x.size}`;
				x.set(e.shape, t), C[t] = W({ SMask: W({
					S: G("Luminosity"),
					G: U(c.id),
					BC: [0]
				}) });
			}
		}
	}
	let w = /* @__PURE__ */ new Map(), T = (e, t) => {
		if (!e.duotone || e.imageResourceName === "" || o) return;
		let r = [
			e.imageResourceName,
			Math.round(e.x * 100),
			Math.round(e.y * 100),
			Math.round(e.width * 100),
			Math.round(e.height * 100)
		].join("|"), i = w.get(r);
		if (i !== void 0) return i;
		let a = y.get(e.imageResourceName);
		if (!a) return;
		let s = n.add(Ze({
			Type: G("XObject"),
			Subtype: G("Form"),
			BBox: [
				0,
				0,
				e.width,
				e.height
			],
			Matrix: [
				1,
				0,
				0,
				1,
				e.x,
				t - e.y - e.height
			],
			Group: W({
				S: G("Transparency"),
				CS: G("DeviceGray")
			}),
			Resources: W({ XObject: W({ [e.imageResourceName]: U(a.id) }) })
		}, Ib.encode(`q ${Y(e.width)} 0 0 ${Y(e.height)} 0 0 cm /${e.imageResourceName} Do Q`))), c = `GSd${w.size}`;
		return w.set(r, c), C[c] = W({ SMask: W({
			S: G("Luminosity"),
			G: U(s.id),
			BC: [0]
		}) }), c;
	}, E = /* @__PURE__ */ new Map(), D = (e) => {
		if (e === void 0 || e >= 1) return;
		let t = Math.round(e * 1e3) / 1e3;
		if (E.has(t)) return;
		let n = `GSa${E.size}`;
		E.set(t, n), C[n] = W({
			ca: t,
			CA: t
		});
	};
	for (let e of r) {
		let t = mu(e.commands);
		for (let e of t.shapes) {
			let t = e.shape.shadow;
			t && D(ny(t).alpha), D(e.shape.fillAlpha);
		}
		for (let n of t.images) D(ty(n.wash)?.alpha), D(n.alpha), T(n, e.height);
		for (let n of [
			...t.behind,
			...t.pictures.flat(),
			...t.ordered.flat()
		]) if (n.type === "image" && (D(ty(n.wash)?.alpha), D(n.alpha), T(n, e.height)), n.type === "shape") {
			let e = n.shape.shadow;
			e && D(ny(e).alpha), D(n.shape.fillAlpha);
		}
		for (let e of t.lines) for (let t of e.line.tokens) t.kind === "image" && t.shadow && D(ny(t.shadow).alpha), t.kind === "image" && D(ty(t.wash)?.alpha);
	}
	let ee = W({
		Font: _,
		...v ? { XObject: v } : {},
		...Object.keys(S).length > 0 ? { Pattern: W(S) } : {},
		...Object.keys(C).length > 0 ? { ExtGState: W(C) } : {}
	}), O, k;
	if (o) {
		let e = Jy();
		O = n.add(t.compact ? st({
			N: 3,
			Alternate: G("DeviceRGB")
		}, e) : Ze({
			N: 3,
			Alternate: G("DeviceRGB")
		}, e)), o.part >= 2 && (k = W({
			S: G("Transparency"),
			CS: [G("ICCBased"), U(O.id)]
		}));
	}
	let A = [], j = /* @__PURE__ */ new Set();
	if (r.forEach((e, a) => {
		let o;
		if (i) {
			let e = i;
			o = {
				next: 0,
				assigned: !1,
				record: (t, n) => e.addMcref(t, a, n),
				tagFor: (t) => e.node(t).type
			};
		}
		let { content: s, links: l } = $b(e, o, b, E, T, x), u = n.add(t.compact ? st({}, s) : Ze({}, s)), d = {
			Type: G("Page"),
			Parent: U(p.id),
			MediaBox: [
				0,
				0,
				e.width,
				e.height
			],
			Resources: ee,
			Contents: U(u.id)
		};
		if (l.length > 0) {
			let e = [];
			for (let t of l) {
				if (i && t.structId === void 0) continue;
				let o = {
					Type: G("Annot"),
					Subtype: G("Link"),
					Rect: [
						t.rect[0],
						t.rect[1],
						t.rect[2],
						t.rect[3]
					],
					Border: [
						0,
						0,
						0
					],
					F: 4,
					A: t.href === void 0 ? W({
						S: G("GoTo"),
						D: t.anchor ?? ""
					}) : W({
						S: G("URI"),
						URI: t.href
					}),
					Contents: t.text === "" ? t.href ?? t.anchor ?? "" : t.text
				};
				t.anchor !== void 0 && j.add(t.anchor), i && t.structId !== void 0 && (o.StructParent = r.length + g);
				let s = n.add(W(o));
				if (i && t.structId !== void 0) {
					let e = i.create("Link", i.node(t.structId));
					e.objrs.push({
						annotRef: s,
						pageIndex: a
					}), i.addAnnotParent(r.length + g, e.id), g++;
				}
				e.push(U(s.id));
				let l = t.anchor === void 0 ? void 0 : c?.get(t.anchor);
				if (l) {
					let r = n.add(W({
						Type: G("Annot"),
						Subtype: G("Text"),
						Name: G("Comment"),
						Rect: [
							t.rect[0],
							t.rect[1],
							t.rect[2],
							t.rect[3]
						],
						F: 28,
						Contents: l.contents,
						...l.author === void 0 ? {} : { T: l.author }
					}));
					e.push(U(r.id));
				}
			}
			e.length > 0 && (d.Annots = e, a === 0 && (h = e));
		}
		k && (d.Group = k), o?.assigned && (d.StructParents = a, d.Tabs = G("S"));
		let f = W(d);
		m === void 0 && (m = f), A.push(n.add(f));
	}), A.length === 0) {
		let e = a[0] ?? Gb(), t = n.add(Ze({}, /* @__PURE__ */ new Uint8Array())), r = W({
			Type: G("Page"),
			Parent: U(p.id),
			MediaBox: [
				0,
				0,
				e.pageWidth,
				e.pageHeight
			],
			Resources: ee,
			Contents: U(t.id),
			...k ? { Group: k } : {}
		});
		m = r, A.push(n.add(r));
	}
	f.set("Count", A.length), f.set("Kids", A);
	let te = {}, M = {
		Type: G("Catalog"),
		Pages: U(p.id)
	};
	if (o) {
		let e = n.add(W({
			Type: G("OutputIntent"),
			S: G("GTS_PDFA1"),
			OutputConditionIdentifier: "sRGB",
			Info: "sRGB IEC61966-2.1",
			DestOutputProfile: U(O.id)
		}));
		M.OutputIntents = [U(e.id)];
	}
	if (o || t.pdfUA) {
		let e = n.add(Ze({
			Type: G("Metadata"),
			Subtype: G("XML")
		}, Fb(Hb(l, o, t.pdfUA === !0))));
		M.Metadata = U(e.id);
	}
	if (s && i) {
		let e = i.emit(n, A);
		M.MarkInfo = W({ Marked: !0 }), M.StructTreeRoot = U(e.id), M.Lang = t.language ?? "en-US", l?.title && (M.ViewerPreferences = W({ DisplayDocTitle: !0 }));
	}
	if (t.attachments?.length && (!o || o.part === 3)) {
		let e = t.attachments.map((e) => ({
			file: e,
			ref: Ny(n, e)
		}));
		M.AF = e.map((e) => U(e.ref.id));
		let r = [...e].sort((e, t) => e.file.name < t.file.name ? -1 : +(e.file.name > t.file.name)), i = [];
		for (let e of r) i.push(e.file.name, U(e.ref.id));
		let a = n.add(W({ Names: i }));
		te.EmbeddedFiles = U(a.id);
	}
	let N = e.pdf.bookmarks, P = [...j].filter((e) => N.has(e)).sort((e, t) => e < t ? -1 : +(e > t));
	if (P.length > 0) {
		let e = [];
		for (let t of P) {
			let n = N.get(t), r = A[n.pageIdx];
			r && e.push(t, [
				U(r.id),
				G("FitH"),
				n.yTopPt
			]);
		}
		let t = n.add(W({ Names: e }));
		te.Dests = U(t.id);
	}
	if (Object.keys(te).length > 0 && (M.Names = W(te)), t.signaturePlaceholder && m) {
		let { fieldRef: e, acroForm: r } = wb(n, t.signaturePlaceholder, A[0]);
		h ? h.push(U(e.id)) : m.set("Annots", [U(e.id)]), M.AcroForm = r;
	}
	return {
		catalogRef: n.add(W(M)),
		infoRef: Ub(n, l),
		buildOptions: { ...o ? {
			version: o.version,
			id: !0
		} : {} }
	};
}
var Vb = "Ream";
function Hb(e, t, n = !1) {
	return {
		...t ? {
			pdfaPart: String(t.part),
			pdfaConformance: t.level.toUpperCase()
		} : {},
		...n ? { pdfuaPart: "1" } : {},
		producer: e?.producer ?? Vb,
		...e?.title ? { title: e.title } : {},
		...e?.author ? { author: e.author } : {},
		...e?.subject ? { subject: e.subject } : {},
		...e?.keywords ? { keywords: e.keywords } : {},
		...e?.creator ? { creator: e.creator } : {},
		...e?.creationDate ? { createDate: e.creationDate } : {},
		...e?.modificationDate ? { modifyDate: e.modificationDate } : {}
	};
}
function Ub(e, t) {
	let n = {
		...t,
		producer: t?.producer ?? Vb
	}, r = {};
	return n.title && (r.Title = ot(n.title)), n.author && (r.Author = ot(n.author)), n.subject && (r.Subject = ot(n.subject)), n.keywords && (r.Keywords = ot(n.keywords)), n.creator && (r.Creator = ot(n.creator)), r.Producer = ot(n.producer), n.creationDate && (r.CreationDate = Wb(n.creationDate)), n.modificationDate && (r.ModDate = Wb(n.modificationDate)), e.add(W(r));
}
function Wb(e) {
	let t = (e, t = 2) => String(e).padStart(t, "0");
	return `D:${t(e.getUTCFullYear(), 4)}${t(e.getUTCMonth() + 1)}${t(e.getUTCDate())}${t(e.getUTCHours())}${t(e.getUTCMinutes())}${t(e.getUTCSeconds())}Z`;
}
function Gb() {
	return {
		endIndex: 0,
		properties: {
			headers: [],
			footers: []
		},
		pageWidth: 595,
		pageHeight: 842,
		marginLeft: 72,
		marginTop: 72,
		marginBottom: 72,
		contentWidth: 451,
		pageContentHeight: 698,
		headerSet: {
			default: { commands: [] },
			first: { commands: [] },
			even: { commands: [] }
		},
		footerSet: {
			default: { commands: [] },
			first: { commands: [] },
			even: { commands: [] }
		},
		titlePg: !1,
		evenAndOddHeaders: !1,
		continuous: !1
	};
}
function Kb(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let [r, i] of t.imageResources) i.prepared && n.set(r, Yy(e, i.prepared).ref);
	return n;
}
function qb(e, t, n) {
	let r = n?.part === 1, i = /* @__PURE__ */ new Map();
	for (let [n, a] of t.fontResources) a.gids.size !== 0 && i.set(n, Ey(e, a.parsed, {
		usedGids: a.gids,
		cidSet: r,
		...a.glyphText ? { glyphText: a.glyphText } : {},
		...a.glyphChars ? { glyphChars: a.glyphChars } : {}
	}));
	return i;
}
function Jb(e, t) {
	let n = {};
	for (let [r, i] of e) {
		let e = t.get(r);
		e && (n[i.resourceName] = U(e.fontRef.id));
	}
	return W(n);
}
function Yb(e, t, n) {
	let r = tx(e.x, t, e.width, e.height, e.crop, e.rotationDeg, e.flipH, e.flipV);
	if (n === void 0 || !e.duotone) return [...r, `/${e.imageResourceName} Do`];
	let i = `${Y(e.x)} ${Y(t)} ${Y(e.width)} ${Y(e.height)} re`, [a, o, s] = rx(e.duotone.shadowHex), [c, l, u] = rx(e.duotone.highlightHex);
	return [
		`${Y(a)} ${Y(o)} ${Y(s)} rg`,
		i,
		"f",
		`/${n} gs`,
		`${Y(c)} ${Y(l)} ${Y(u)} rg`,
		i,
		"f"
	];
}
function Xb(e, t) {
	if (t.size === 0) return;
	let n = {};
	for (let [r, i] of e) {
		let e = t.get(r);
		e && (n[i.resourceName] = U(e.id));
	}
	return W(n);
}
function Zb(e, t, n, r) {
	if (!n) {
		for (let e of t) r(e);
		return;
	}
	let i = null, a = () => {
		i !== null && (e.push("EMC"), i = null);
	};
	for (let o of t) {
		let t = o.structId === void 0 ? o.artifact === "pagination" ? "p" : "a" : `f${o.structId}`;
		if (t !== i) {
			if (a(), o.structId !== void 0) {
				let t = n.next++;
				n.assigned = !0, n.record(o.structId, t), e.push(`/${n.tagFor(o.structId)} <</MCID ${t}>> BDC`);
			} else o.artifact === "pagination" ? e.push("/Artifact <</Type /Pagination>> BDC") : e.push("/Artifact BMC");
			i = t;
		}
		r(o);
	}
	a();
}
function Qb(e) {
	let t = e === void 0 ? void 0 : Zv.get(e);
	return t ? `[${t.map(Y).join(" ")}]` : "";
}
function $b(e, ...t) {
	let n = hu(e.commands);
	if (n.length === 1 && !n[0].window) return ex(e, ...t);
	let r = [], i = [];
	for (let a of n) {
		let n = ex({
			...e,
			commands: a.items
		}, ...t);
		i.push(...n.links);
		let o = a.window;
		if (!o) {
			r.push(n.content);
			continue;
		}
		if (n.content.length === 0) continue;
		let s = [
			o.x,
			e.height - o.y - o.height,
			o.width,
			o.height
		].map(Y);
		r.push(Ib.encode(`q ${s.join(" ")} re W n`), n.content, Ib.encode("Q"));
	}
	let a = new Uint8Array(r.reduce((e, t) => e + t.length, 0) + Math.max(0, r.length - 1)), o = 0;
	return r.forEach((e, t) => {
		t > 0 && (a[o++] = 10), a.set(e, o), o += e.length;
	}), {
		content: a,
		links: i
	};
}
function ex(e, t, n, r, i, a) {
	let o = e.commands, s = [];
	if (o.length === 0) return {
		content: /* @__PURE__ */ new Uint8Array(),
		links: s
	};
	let c = e.height, l = [], u = mu(o), f = u.lines, p = !1, m = "", h = 0, g = -1, _ = "", v = 0, y, b = !1, x = 100, S = (e) => {
		let t = Math.round((e.synthetic?.widthScale ?? 1) * (e.resolvedRun.widthScale ?? 1) * 1e3) / 10;
		return (e.resolvedRun.letterSpacingPt ?? 0) / (t > 0 ? t / 100 : 1);
	}, w = (e) => {
		let t = [], [n, r, i] = rx(e), a = `${Y(n)} ${Y(r)} ${Y(i)}`;
		return e !== _ && (t.push(`${a} rg`), _ = e), b && e !== y && (t.push(`${a} RG`), y = e), t.length > 0 ? t.join(" ") : void 0;
	}, T = (e, t, n = e.charColorsHex) => {
		let r = e.font.measure;
		if (!r.clustered(t)) return r.showText(t);
		let i = n ? r.glyphSources(t) : void 0;
		if (!n || !i) return r.showText(t, e.fontSizePt, S(e));
		let a = /* @__PURE__ */ new Map();
		return i.forEach((t, r) => {
			let i = w(n[t] ?? e.resolvedRun.colorHex);
			i !== void 0 && a.set(r, i);
		}), r.showText(t, e.fontSizePt, S(e), a);
	}, E = (e) => {
		let t = e.font.resourceName;
		(t !== m || e.fontSizePt !== g) && (l.push(`/${t} ${Y(e.fontSizePt)} Tf`), m = t, g = e.fontSizePt);
		let n = e.resolvedRun.textOutline, r = n === void 0 ? e.synthetic?.bold === !0 ? e.fontSizePt * .03 : 0 : n.widthPt;
		if (r !== v && (l.push(r > 0 ? `2 Tr ${Y(r)} w` : "0 Tr"), v = r), b = n === void 0 && r > 0, n !== void 0 && n.colorHex !== y) {
			let [e, t, r] = rx(n.colorHex);
			l.push(`${Y(e)} ${Y(t)} ${Y(r)} RG`), y = n.colorHex;
		}
		let i = (e.synthetic?.widthScale ?? 1) * (e.resolvedRun.widthScale ?? 1), a = Math.round(i * 1e3) / 10;
		a !== x && (l.push(`${Y(a)} Tz`), x = a);
		let o = e.font.measure.clustered(e.text) ? 0 : S(e);
		o !== h && (l.push(`${Y(o)} Tc`), h = o);
		let s = w(e.resolvedRun.colorHex);
		s !== void 0 && l.push(s);
	}, D = (e, t, n) => {
		let i = e.metafile;
		if (i) {
			p &&= (l.push("ET"), !1);
			let r = e.drawBox, a = t + (r?.dxPt ?? 0), o = n + (r?.dyPt ?? 0);
			for (let e of i.images ?? []) e.resourceName !== "" && (l.push("q"), l.push(...tx(a + e.x, o + e.y, e.width, e.height, void 0, e.rotationDeg)), l.push(`/${e.resourceName} Do`, "Q"));
			for (let e of i.shapes) for (let t of iy({
				...e,
				transform: [
					1,
					0,
					0,
					1,
					a,
					o
				]
			})) l.push(t);
			for (let e of i.texts) {
				let t = e.line.tokens.find((e) => e.kind === "text");
				if (!t) continue;
				let [n, r, i] = rx(t.resolvedRun.colorHex);
				l.push("BT"), l.push(`/${t.font.resourceName} ${Y(t.fontSizePt)} Tf`), l.push(`${Y(n)} ${Y(r)} ${Y(i)} rg`), l.push(`1 0 0 1 ${Y(a + e.x)} ${Y(o + e.y)} Tm`), l.push(t.font.measure.showText(t.text)), l.push("ET");
			}
			m = "", v = 0, y = void 0, y = void 0, x = NaN, g = -1, _ = "";
			return;
		}
		if (!e.imageResourceName) return;
		p &&= (l.push("ET"), !1);
		let a = e.shadow;
		if (a) {
			let i = e.drawBox, [o, s, c] = rx(a.colorHex), u = ny(a), d = u.alpha < 1 ? r?.get(Math.round(u.alpha * 1e3) / 1e3) : void 0, f = t + (i?.dxPt ?? 0) + a.dxPt, p = n + (i?.dyPt ?? 0) - a.dyPt, m = i?.widthPt ?? e.widthPt, h = i?.heightPt ?? e.heightPt;
			l.push("q"), d && l.push(`/${d} gs`), l.push(`${Y(o)} ${Y(s)} ${Y(c)} rg`);
			for (let e = 0; e < u.count; e++) {
				let t = u.count > 1 ? -a.blurPt / 2 + (e + .5) * a.blurPt / u.count : 0;
				l.push(`${Y(f - t)} ${Y(p - t)} ${Y(Math.max(m + 2 * t, 0))} ${Y(Math.max(h + 2 * t, 0))} re`), l.push("f");
			}
			l.push("Q");
		}
		l.push("q");
		let o = e.drawBox;
		l.push(...o ? tx(t + o.dxPt, n + o.dyPt, o.widthPt, o.heightPt, e.crop, e.rotationDeg, e.flipH, e.flipV) : tx(t, n, e.widthPt, e.heightPt, e.crop, e.rotationDeg, e.flipH, e.flipV)), l.push(`/${e.imageResourceName} Do`), l.push(...Lb(e.wash, r)), l.push("Q");
		let s = e.outline;
		if (s) {
			let [r, i, a] = rx(s.colorHex);
			l.push("q"), l.push(`${Y(s.widthPt)} w`), l.push(`${Y(r)} ${Y(i)} ${Y(a)} RG`), l.push(`${Y(t + (o?.dxPt ?? 0))} ${Y(n + (o?.dyPt ?? 0))} ${Y(o?.widthPt ?? e.widthPt)} ${Y(o?.heightPt ?? e.heightPt)} re`), l.push("S"), l.push("Q");
		}
		m = "", v = 0, y = void 0, x = NaN, g = -1, _ = "", h = NaN;
	}, ee = (e, t, n) => {
		for (let r of e.items) if (r.kind === "glyph") p ||= (l.push("BT"), !0), (r.font.resourceName !== m || r.sizePt !== g) && (l.push(`/${r.font.resourceName} ${Y(r.sizePt)} Tf`), m = r.font.resourceName, g = r.sizePt), _ !== "000000" && (l.push("0 0 0 rg"), _ = "000000"), l.push(`1 0 0 1 ${Y(t + r.x)} ${Y(n + r.y)} Tm`), l.push(r.font.measure.showText(r.text));
		else if (r.kind === "rule") p &&= (l.push("ET"), !1), l.push("q"), l.push("0 0 0 rg"), l.push(`${Y(t + r.x)} ${Y(n + r.y)} ${Y(r.w)} ${Y(r.h)} re`), l.push("f"), l.push("Q"), m = "", v = 0, y = void 0, y = void 0, x = NaN, g = -1, _ = "";
		else {
			p &&= (l.push("ET"), !1);
			let e = {
				paths: [{ segments: r.segments }],
				...r.fill ? { fillColorHex: "000000" } : {},
				...r.strokeWidthPt === void 0 ? {} : { stroke: {
					colorHex: "000000",
					widthPt: r.strokeWidthPt
				} },
				transform: [
					1,
					0,
					0,
					1,
					t,
					n
				]
			};
			for (let t of iy(e)) l.push(t);
			m = "", v = 0, y = void 0, y = void 0, x = NaN, g = -1, _ = "";
		}
	}, O = (e, t) => {
		let n = e.clip;
		n ? (p &&= (l.push("ET"), !1), l.push("q"), l.push(`${Y(n.x)} ${Y(c - n.y - n.height)} ${Y(n.width)} ${Y(n.height)} re W n`), m = "", v = 0, y = void 0, x = NaN, g = -1, _ = "", h = NaN, l.push("BT"), p = !0, t(e), p &&= (l.push("ET"), !1), l.push("Q"), m = "", v = 0, y = void 0, x = NaN, g = -1, _ = "", h = NaN) : t(e);
	}, k = (e) => {
		p &&= (l.push("ET"), !1);
		let t = (e.rotationDeg ?? 0) * Math.PI / 180, n = Math.cos(t), r = Math.sin(t), i = e.originX, a = c - e.baselineY;
		l.push("q"), l.push(`${Y(n)} ${Y(r)} ${Y(-r)} ${Y(n)} ${Y(i - i * n + a * r)} ${Y(a - i * r - a * n)} cm`), m = "", v = 0, y = void 0, x = NaN, g = -1, _ = "", h = NaN;
		let o = s.length, { rotationDeg: u, ...d } = e;
		l.push("BT"), p = !0, A(d), p &&= (l.push("ET"), !1), l.push("Q"), m = "", v = 0, y = void 0, x = NaN, g = -1, _ = "", h = NaN;
		for (let e = o; e < s.length; e++) {
			let t = s[e], [o, c, l, u] = t.rect, d = [
				[o, c],
				[l, c],
				[l, u],
				[o, u]
			].map(([e, t]) => [i + (e - i) * n - (t - a) * r, a + (e - i) * r + (t - a) * n]), f = d.map((e) => e[0]), p = d.map((e) => e[1]);
			s[e] = {
				...t,
				rect: [
					Math.min(...f),
					Math.min(...p),
					Math.max(...f),
					Math.max(...p)
				]
			};
		}
	}, A = (e) => {
		if (e.rotationDeg && e.warp === void 0 && !ey(e.line)) {
			k(e);
			return;
		}
		let t = e.line, n = e.originX, r = c - e.baselineY, i = e.rotationDeg ?? 0, a = t.maxFontSizePt || 12, o = Math.max(a, t.mathAscentPt ?? 0), u = Math.max(a * .2, t.mathDescentPt ?? 0), f, m, h = "", g = 0, _ = 0, v = () => {
			if (f === void 0 && m === void 0) return;
			let t = f === void 0 ? void 0 : nl(f), n = t === void 0 ? m === void 0 ? void 0 : { anchor: m } : { href: t };
			n && s.push({
				...n,
				text: h.trim(),
				rect: [
					g,
					r - u,
					_,
					r + o
				],
				...e.structId === void 0 ? {} : { structId: e.structId }
			}), f = void 0, m = void 0, h = "";
		}, y = (e, t, n, r, i) => {
			(e !== f || t !== m) && (v(), (e !== void 0 || t !== void 0) && (f = e, m = t, g = r)), (e !== void 0 || t !== void 0) && (_ = i, h += n);
		}, b = $v(t), x = t.tokens.some((e) => e.kind === "image"), S = t.tokens.some((e) => e.kind === "math"), O = t.tokens.some((e) => e.bidiLevel % 2 == 1), A = t.tokens.some((e) => e.kind === "text" && (e.tab === !0 || e.listMarkerSpace === !0)), j = (e) => e.kind === "text" && (e.resolvedRun.underline !== "none" || e.resolvedRun.strike), te = (e) => e.bidiLevel % 2 == 0 ? T(e, e.text) : T(e, d(e.text), e.charColorsHex?.slice().reverse()), M = (e) => {
			let t = e.map(() => ""), n = e.map(() => !1), r = (e) => e?.kind === "text" && !e.isSpace && e.tab !== !0 && e.font.measure.clustered(e.text);
			for (let i = 0; i < e.length; i++) {
				if (!r(e[i])) continue;
				let a = i, o = "";
				for (let t = e[a]; r(t); t = e[++a]) o += t.text;
				let s = "";
				for (let e of ot(o).bytes) s += e.toString(16).padStart(2, "0");
				t[i] = `/Span <</ActualText <${s.toUpperCase()}>>> BDC`, n[a - 1] = !0, i = a - 1;
			}
			return {
				open: t,
				close: n
			};
		};
		if (t.tokens.some((e) => e.kind === "text" && e.resolvedRun.shadingColorHex)) {
			p &&= (l.push("ET"), !1);
			let e = Math.max(a, t.mathAscentPt ?? 0), i = Math.max(a * .2, t.mathDescentPt ?? 0);
			l.push("q");
			let o = n, s = "";
			for (let n of t.tokens) {
				let t = n.widthPt + (n.kind === "text" && n.isSpace ? b : 0), a = n.kind === "text" ? n.resolvedRun.shadingColorHex : void 0;
				if (a !== void 0) {
					if (a !== s) {
						s !== "" && l.push("f");
						let [e, t, n] = rx(a);
						l.push(`${Y(e)} ${Y(t)} ${Y(n)} rg`), s = a;
					}
					l.push(`${Y(o)} ${Y(r - i)} ${Y(t)} ${Y(e + i)} re`);
				}
				o += t;
			}
			s !== "" && l.push("f"), l.push("Q");
		}
		if (t.tokens.some((e) => e.kind === "text" && e.highlight === !0)) {
			p &&= (l.push("ET"), !1);
			let e = Math.max(a, t.mathAscentPt ?? 0), i = Math.max(a * .2, t.mathDescentPt ?? 0), [o, s, c] = rx("fff3a3");
			l.push("q"), l.push(`${Y(o)} ${Y(s)} ${Y(c)} rg`);
			let u = n;
			for (let n of t.tokens) {
				let t = n.widthPt + (n.kind === "text" && n.isSpace ? b : 0);
				n.kind === "text" && n.highlight === !0 && l.push(`${Y(u)} ${Y(r - i)} ${Y(t)} ${Y(e + i)} re`), u += t;
			}
			l.push("f"), l.push("Q");
		}
		if (t.tokens.some(j)) {
			p &&= (l.push("ET"), !1), l.push("q");
			let e = n;
			for (let n of t.tokens) {
				let t = n.widthPt + (n.kind === "text" && n.isSpace ? b : 0);
				if (j(n)) {
					let i = Math.max(.4, n.fontSizePt * .06), a = (e) => {
						let [t, n, r] = rx(e);
						l.push(`${Y(t)} ${Y(n)} ${Y(r)} rg`);
					};
					if (a(n.resolvedRun.colorHex), n.resolvedRun.underline !== "none") {
						n.resolvedRun.underlineColorHex && a(n.resolvedRun.underlineColorHex);
						let o = n.resolvedRun.underline, s = o === "thick" || o === "dottedHeavy" || o === "dashHeavy" ? i * 2 : i, c = r - n.fontSizePt * .12 - s, u = o === "dotted" || o === "dottedHeavy" ? [s, s * 2] : o === "dash" || o === "dashHeavy" ? [s * 4, s * 3] : void 0;
						if (u) {
							l.push(`${Y(s)} w`), l.push(`[${u.map((e) => Y(e)).join(" ")}] 0 d`);
							let [r, i, a] = rx(n.resolvedRun.underlineColorHex ?? n.resolvedRun.colorHex);
							l.push(`${Y(r)} ${Y(i)} ${Y(a)} RG`), l.push(`${Y(e)} ${Y(c + s / 2)} m ${Y(e + t)} ${Y(c + s / 2)} l S`), l.push("[] 0 d");
						} else l.push(`${Y(e)} ${Y(c)} ${Y(t)} ${Y(s)} re f`), o === "double" && l.push(`${Y(e)} ${Y(c - s * 2)} ${Y(t)} ${Y(s)} re f`);
						n.resolvedRun.underlineColorHex && a(n.resolvedRun.colorHex);
					}
					if (n.resolvedRun.strike) {
						let a = r + n.fontSizePt * .26;
						l.push(`${Y(e)} ${Y(a)} ${Y(t)} ${Y(i)} re f`);
					}
				}
				e += t;
			}
			l.push("Q");
		}
		let N = t.tokens.some((e) => e.kind === "text" && e.risePt !== void 0), P = t.tokens.some((e) => e.kind === "text" && e.synthetic?.italic === !0), ne = e.warp;
		if (ne) {
			p ||= (l.push("BT"), !0);
			let r = (e) => `${Y(e[0])} ${Y(-e[1])} ${Y(e[2])} ${Y(-e[3])} ${Y(e[4])} ${Y(c - e[5])} Tm`, i = M(t.tokens), a = n;
			for (let n = 0; n < t.tokens.length; n++) {
				let o = t.tokens[n];
				if (o.kind !== "text" || o.isSpace) {
					a += o.widthPt;
					continue;
				}
				if (E(o), o.font.measure.clustered(o.text)) {
					i.open[n] && l.push(i.open[n] ?? "");
					let t = Ce(ne, o.font.measure.glyphRun(o.text), a, o.widthPt, o.fontSizePt / o.font.parsed.unitsPerEm, e.baselineY), s = o.charColorsHex, c = s ? o.font.measure.glyphSources(o.text) : void 0;
					for (let e of t) {
						let t = c ? w(s?.[c[e.index]] ?? o.resolvedRun.colorHex) : void 0;
						t !== void 0 && l.push(t), l.push(r(e.matrix)), l.push(`<${e.gid.toString(16).padStart(4, "0").toUpperCase()}> Tj`);
					}
					i.close[n] && l.push("EMC"), a += o.widthPt;
					continue;
				}
				let s = [...o.text], c = s.map((e) => o.font.measure.textWidthPt(e, o.fontSizePt)), u = c.reduce((e, t) => e + t, 0), d = u > 0 ? o.widthPt / u : 1;
				for (let t = 0; t < s.length; t++) {
					let n = c[t] * d, i = C(ne, a, n, e.baselineY);
					a += n, i && (l.push(r(i)), l.push(o.font.measure.showText(s[t])));
				}
			}
		} else if (i !== 0 && !x && !S) {
			p ||= (l.push("BT"), !0);
			let e = i * Math.PI / 180, a = Y(Math.cos(e)), o = Y(Math.sin(e));
			l.push(`${a} ${o} ${Y(-Math.sin(e))} ${a} ${Y(n)} ${Y(r)} Tm`);
			let s = M(t.tokens);
			t.tokens.forEach((e, t) => {
				e.kind === "text" && (E(e), s.open[t] && l.push(s.open[t] ?? ""), l.push(T(e, e.text)), s.close[t] && l.push("EMC"));
			});
		} else if (b !== 0 || x || S || O || N || P || A) {
			let e = O ? Qv(t) : t.tokens.map((e, t) => t), i = M(e.map((e) => t.tokens[e])), a = n;
			for (let n = 0; n < e.length; n++) {
				let o = t.tokens[e[n]];
				if (o.kind === "image") {
					v(), D(o, a, r), a += o.widthPt;
					continue;
				}
				if (o.kind === "math") {
					v(), ee(o, a, r), a += o.widthPt;
					continue;
				}
				p ||= (l.push("BT"), !0), E(o);
				let s = o.synthetic?.italic === !0 ? Xv : 0;
				l.push(`1 0 ${Y(s)} 1 ${Y(a)} ${Y(r + (o.risePt ?? 0))} Tm`), i.open[n] && l.push(i.open[n] ?? ""), l.push(te(o)), i.close[n] && l.push("EMC");
				let c = a;
				a += o.widthPt, o.isSpace && (a += b), y(o.href, o.anchor, o.text, c, a);
			}
			v();
		} else {
			p ||= (l.push("BT"), !0), l.push(`1 0 0 1 ${Y(n)} ${Y(r)} Tm`);
			let e = M(t.tokens), i = n;
			for (let n = 0; n < t.tokens.length; n++) {
				let r = t.tokens[n];
				r.kind === "text" && (E(r), e.open[n] && l.push(e.open[n] ?? ""), l.push(T(r, r.text)), e.close[n] && l.push("EMC"), y(r.href, r.anchor, r.text, i, i + r.widthPt), i += r.widthPt);
			}
			v();
		}
	}, j = () => {
		if (f.length !== 0) {
			if (t) for (let e of f) {
				p &&= (l.push("ET"), !1);
				let n = e.structId;
				if (n !== void 0) {
					let e = t.next++;
					t.assigned = !0, t.record(n, e), l.push(`/${t.tagFor(n)} <</MCID ${e}>> BDC`);
				} else e.artifact === "pagination" ? l.push("/Artifact <</Type /Pagination>> BDC") : l.push("/Artifact BMC");
				O(e, A), p &&= (l.push("ET"), !1), l.push("EMC");
			}
			else {
				l.push("BT"), p = !0;
				for (let e of f) O(e, A);
				p && l.push("ET");
			}
		}
	}, te = (e) => {
		if (e.type === "shape") {
			let t = e.shape.transform, i = e.shape.fillAlpha, o = e.shape.shadow ? ny(e.shape.shadow) : void 0;
			for (let s of iy({
				...e.shape,
				transform: [
					t[0],
					-t[1],
					t[2],
					-t[3],
					t[4],
					c - t[5]
				]
			}, n?.get(e.shape), o && o.alpha < 1 ? r?.get(Math.round(o.alpha * 1e3) / 1e3) : void 0, a?.get(e.shape) ?? (i !== void 0 && i < 1 ? r?.get(Math.round(i * 1e3) / 1e3) : void 0))) l.push(s);
		} else if (e.type === "image") {
			if (e.imageResourceName === "") return;
			if (l.push("q"), e.clip) {
				let t = e.clip.transform;
				l.push(...ay(e.clip.paths, [
					t[0],
					-t[1],
					t[2],
					-t[3],
					t[4],
					c - t[5]
				]));
			}
			let t = e.alpha !== void 0 && e.alpha < 1 ? r?.get(Math.round(e.alpha * 1e3) / 1e3) : void 0;
			t !== void 0 && l.push(`/${t} gs`), l.push(...Yb(e, c - e.y - e.height, i?.(e, c))), l.push(...Lb(e.wash, r)), l.push("Q");
		} else if (e.type === "fill") {
			let [t, n, r] = rx(e.fillColorHex);
			l.push(`${Y(t)} ${Y(n)} ${Y(r)} rg`, `${Y(e.x)} ${Y(c - e.y - e.height)} ${Y(e.width)} ${Y(e.height)} re`, "f");
		} else e.type === "line" && (O(e, A), p &&= (l.push("ET"), !1));
	};
	if (u.behind.length > 0) {
		t && l.push("/Artifact BMC");
		for (let e of u.behind) te(e);
		t && l.push("EMC");
	}
	let M = u.fills;
	if (M.length > 0) {
		t && l.push("/Artifact BMC"), l.push("q");
		let e = "";
		for (let t of M) {
			let n = t.fillColorHex;
			if (n !== e) {
				let [t, r, i] = rx(n);
				l.push(`${Y(t)} ${Y(r)} ${Y(i)} rg`), e = n;
			}
			l.push(`${Y(t.x)} ${Y(c - t.y - t.height)} ${Y(t.width)} ${Y(t.height)} re`), l.push("f");
		}
		l.push("Q"), t && l.push("EMC");
	}
	Zb(l, u.images.filter((e) => e.imageResourceName !== ""), t, (e) => {
		if (l.push("q"), e.clip) {
			let t = e.clip.transform;
			l.push(...ay(e.clip.paths, [
				t[0],
				-t[1],
				t[2],
				-t[3],
				t[4],
				c - t[5]
			]));
		}
		let t = e.alpha !== void 0 && e.alpha < 1 ? r?.get(Math.round(e.alpha * 1e3) / 1e3) : void 0;
		t !== void 0 && l.push(`/${t} gs`), l.push(...Yb(e, c - e.y - e.height, i?.(e, c))), l.push(...Lb(e.wash, r)), l.push("Q");
	});
	let N = u.borders;
	if (N.length > 0) {
		t && l.push("/Artifact BMC"), l.push("q"), l.push("2 J");
		let e = -1, n = "", r = "";
		for (let t of N) {
			let i = t.borderSizePt, a = t.borderColorHex, o = Qb(t.borderStyle);
			o !== r && (l.push(o === "" ? "[] 0 d 2 J" : `${o} 0 d 0 J`), r = o);
			let s = t.borderStyle === "double" ? Math.max(.25, i / 3) : i;
			if (s !== e && (l.push(`${Y(s)} w`), e = s), a !== n) {
				let [e, t, r] = rx(a);
				l.push(`${Y(e)} ${Y(t)} ${Y(r)} RG`), n = a;
			}
			let u = t.x, d = c - t.y - t.height, f = t.width, p = t.height, [m, h, g, _, v, y] = t.side === "top" ? [
				u,
				d + p,
				u + f,
				d + p,
				0,
				1
			] : t.side === "bottom" ? [
				u,
				d,
				u + f,
				d,
				0,
				1
			] : t.side === "left" ? [
				u,
				d,
				u,
				d + p,
				1,
				0
			] : [
				u + f,
				d,
				u + f,
				d + p,
				1,
				0
			], b = t.borderStyle === "double" ? [-i / 3, i / 3] : [0];
			for (let e of b) l.push(`${Y(m + v * e)} ${Y(h + y * e)} m`), l.push(`${Y(g + v * e)} ${Y(_ + y * e)} l`);
			l.push("S");
		}
		l.push("Q"), t && l.push("EMC");
	}
	let P = u.shapes;
	Zb(l, P, t, (e) => {
		let t = e.shape.transform, i = {
			...e.shape,
			transform: [
				t[0],
				-t[1],
				t[2],
				-t[3],
				t[4],
				c - t[5]
			]
		}, o = e.shape.shadow ? ny(e.shape.shadow) : void 0, s = o && o.alpha < 1 ? r?.get(Math.round(o.alpha * 1e3) / 1e3) : void 0, u = e.shape.fillAlpha, d = a?.get(e.shape) ?? (u !== void 0 && u < 1 ? r?.get(Math.round(u * 1e3) / 1e3) : void 0);
		for (let t of iy(i, n?.get(e.shape), s, d)) l.push(t);
	});
	for (let e of u.pictures) if (e.length !== 0) {
		t && l.push("/Artifact BMC");
		for (let t of e) te(t);
		t && l.push("EMC");
	}
	for (let e of u.ordered) for (let t of e) te(t);
	return j(), {
		content: Ib.encode(l.join("\n")),
		links: s
	};
}
function tx(e, t, n, r, i, a, o, s) {
	let c = (e, t, n, r) => `${Y(e)} 0 0 ${Y(t)} ${Y(n)} ${Y(r)} cm`, l = a ? [nx(e + n / 2, t + r / 2, -a)] : [];
	if (o === !0 || s === !0) {
		let i = o === !0 ? -1 : 1, a = s === !0 ? -1 : 1;
		l.push(`${Y(i)} 0 0 ${Y(a)} ${Y(i === -1 ? 2 * e + n : 0)} ${Y(a === -1 ? 2 * t + r : 0)} cm`);
	}
	if (!i) return [...l, c(n, r, e, t)];
	let u = {
		w: 1 - i.left - i.right,
		h: 1 - i.top - i.bottom
	}, d = {
		w: n / u.w,
		h: r / u.h
	};
	return [
		...l,
		`${Y(e)} ${Y(t)} ${Y(n)} ${Y(r)} re`,
		"W",
		"n",
		c(d.w, d.h, e - i.left * d.w, t - i.bottom * d.h)
	];
}
function nx(e, t, n) {
	let r = n * Math.PI / 180, i = Math.cos(r), a = Math.sin(r);
	return `${Y(i)} ${Y(a)} ${Y(-a)} ${Y(i)} ${Y(e - e * i + t * a)} ${Y(t - e * a - t * i)} cm`;
}
function rx(e) {
	return [
		parseInt(e.slice(0, 2), 16) / 255,
		parseInt(e.slice(2, 4), 16) / 255,
		parseInt(e.slice(4, 6), 16) / 255
	];
}
function Y(e) {
	return Number.isInteger(e) ? String(e) : e.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
// src/ream/pdf/serialize.ts
var ix = new TextEncoder(), ax = /[^!-~]|[#%()/<>[\]{}]/g, ox = (e) => e.replace(ax, (e) => `#${e.charCodeAt(0).toString(16).padStart(2, "0").toUpperCase()}`), sx = (e) => e.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"), cx = (e) => Number.isInteger(e) ? String(e) : e.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
function lx(e) {
	if (e === it) return "null";
	if (typeof e == "boolean") return e ? "true" : "false";
	if (typeof e == "number") {
		if (!Number.isFinite(e)) throw Error(`Non-finite number in PDF: ${e}`);
		return cx(e);
	}
	if (typeof e == "string") return `(${sx(e)})`;
	if (e instanceof rt) {
		let t = "";
		for (let n of e.bytes) t += n.toString(16).padStart(2, "0").toUpperCase();
		return `<${t}>`;
	}
	if (e instanceof et) return e.token;
	if (e instanceof tt) return `/${ox(e.value)}`;
	if (Array.isArray(e)) return `[${e.map(lx).join(" ")}]`;
	if (e instanceof Qe) return `${e.id} ${e.generation} R`;
	if (e instanceof Map) return ux(e);
	throw e instanceof at ? Error("PdfStream must be emitted as an indirect object, not inlined") : Error(`Unknown PDF value: ${String(e)}`);
}
function ux(e) {
	let t = [];
	for (let [n, r] of e) t.push(`/${ox(n)} ${lx(r)}`);
	return `<<${t.join(" ")}>>`;
}
function dx(e, t, n) {
	if (n instanceof at) return fx(e, t, n);
	let r = `${e} ${t} obj\n${lx(n)}\nendobj\n`;
	return ix.encode(r);
}
function fx(e, t, n) {
	let r = n.data.byteLength;
	n.dict.has("Length") || n.dict.set("Length", r);
	let i = ix.encode(`${e} ${t} obj\n${ux(n.dict)}\nstream\n`), a = ix.encode("\nendstream\nendobj\n"), o = new Uint8Array(i.length + n.data.length + a.length);
	return o.set(i, 0), o.set(n.data, i.length), o.set(a, i.length + n.data.length), o;
}
// src/ream/pdf/writer.ts
var px = new TextEncoder(), mx = new Uint8Array([
	37,
	226,
	227,
	207,
	211,
	10
]), hx = class {
	objects = [];
	add(e) {
		let t = this.objects.length + 1;
		return this.objects.push({
			id: t,
			value: e
		}), new Qe(t);
	}
	async encryptAll(e) {
		for (let t of this.objects) t.value = await Yv(t.value, e);
	}
	build(e, t, n = {}) {
		let r = [], i = Array(this.objects.length + 1).fill(0), a = 0, o = (e) => {
			r.push(e), a += e.length;
		};
		o(px.encode(`%PDF-${n.version ?? "1.7"}\n`)), o(mx);
		for (let e of this.objects) i[e.id] = a, o(dx(e.id, 0, e.value));
		let s = a, c = this.objects.length + 1, l = `xref\n0 ${c}\n0000000000 65535 f \n`;
		for (let e = 1; e < c; e++) {
			let t = i[e].toString().padStart(10, "0");
			l += `${t} 00000 n \n`;
		}
		o(px.encode(l));
		let u = t ? ` /Info ${t.id} ${t.generation} R` : "", d = n.encrypt ? ` /Encrypt ${n.encrypt.id} ${n.encrypt.generation} R` : "", f = "";
		if (n.id) {
			let e = gx(r);
			f = ` /ID [<${e}> <${e}>]`;
		}
		let p = `trailer\n<</Size ${c} /Root ${e.id} ${e.generation} R${u}${d}${f}>>\nstartxref\n${s}\n%%EOF\n`;
		o(px.encode(p));
		let m = new Uint8Array(a), h = 0;
		for (let e of r) m.set(e, h), h += e.length;
		return m;
	}
};
function gx(e) {
	let t = new Uint32Array([
		2166136261,
		16777619,
		2654435769,
		2246822507
	]);
	for (let n of e) for (let e = 0; e < n.length; e++) {
		let r = n[e];
		for (let e = 0; e < 4; e++) t[e] = (t[e] ^ r) >>> 0, t[e] = Math.imul(t[e], 16777619) >>> 0;
	}
	let n = "";
	for (let e = 0; e < 4; e++) n += t[e].toString(16).padStart(8, "0").toUpperCase();
	return n;
}
// src/ream/pdf-reader/cff-outline.ts
function _x(e) {
	let t;
	try {
		let n = Tx(e);
		if (!n) return;
		t = n;
	} catch {
		return;
	}
	let n = /* @__PURE__ */ new Map();
	return {
		count: t.charStrings.length,
		path: (e) => {
			let r = n.get(e);
			if (r !== void 0 || n.has(e)) return r;
			let i;
			try {
				i = Fx(t, e);
			} catch {
				i = void 0;
			}
			return n.set(e, i), i;
		}
	};
}
function vx(e) {
	try {
		return Tx(e)?.nameToGid;
	} catch {
		return;
	}
}
function yx(e) {
	try {
		return Tx(e)?.cidToGid;
	} catch {
		return;
	}
}
function bx(e) {
	try {
		let t = Tx(e), n = t?.nameToGid?.get("space");
		if (!t || n === void 0) return;
		let r = xx(t, n);
		return r === void 0 ? void 0 : r * t.scale * 1e3;
	} catch {
		return;
	}
}
function xx(e, t) {
	let n = e.charStrings[t];
	if (!n) return;
	let { defaultWidth: r, nominalWidth: i } = e.widthsOf(t), a = [];
	for (let e = 0; e < n.length;) {
		let t = n[e++];
		if (t === 28) a.push((n[e] << 24 | n[e + 1] << 16) >> 16), e += 2;
		else if (t >= 32 && t <= 246) a.push(t - 139);
		else if (t >= 247 && t <= 250) a.push((t - 247) * 256 + n[e++] + 108);
		else if (t >= 251 && t <= 254) a.push(-(t - 251) * 256 - n[e++] - 108);
		else if (t === 255) a.push((n[e] << 24 | n[e + 1] << 16 | n[e + 2] << 8 | n[e + 3]) / 65536), e += 4;
		else {
			let e = t === 21 ? 2 : t === 22 || t === 4 ? 1 : t === 14 ? a.length >= 4 ? 4 : 0 : -1;
			return t === 1 || t === 3 || t === 18 || t === 23 || t === 19 || t === 20 ? a.length % 2 == 1 ? i + a[0] : r : e < 0 ? void 0 : a.length > e ? i + a[0] : r;
		}
	}
}
function Sx(e) {
	try {
		let t = Ox(e, e[2] ?? 4), n = t ? Ox(e, t.end) : void 0, r = n ? Ox(e, n.end) : void 0, i = n?.items[0];
		if (!i || !r) return;
		let a = kx(i).get(1221)?.[0];
		if (a === void 0 || a < Dx.length) return;
		let o = r.items[a - Dx.length];
		return o ? Cx(new TextDecoder("latin1").decode(o)) : void 0;
	} catch {
		return;
	}
}
function Cx(e) {
	let t = /\/FSType\s+(\d+)\s+def/u.exec(e);
	return t ? Number(t[1]) : void 0;
}
function wx(e) {
	if (e.length < 12) return;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength);
	if (t.getUint32(0) !== 1330926671) return;
	let n = t.getUint16(4);
	for (let r = 0; r < n; r++) {
		let n = 12 + r * 16;
		if (n + 16 > e.length) break;
		if (String.fromCharCode(e[n], e[n + 1], e[n + 2], e[n + 3]) !== "CFF ") continue;
		let i = t.getUint32(n + 8), a = t.getUint32(n + 12);
		return i + a > e.length ? void 0 : e.subarray(i, i + a);
	}
}
function Tx(e) {
	if (e.length < 4) return;
	let t = Ox(e, e[2] ?? 4);
	if (!t) return;
	let n = Ox(e, t.end);
	if (!n || n.items.length === 0) return;
	let r = Ox(e, n.end);
	if (!r) return;
	let i = Ox(e, r.end);
	if (!i) return;
	let a = kx(n.items[0]), o = a.get(17)?.[0];
	if (o === void 0) return;
	let s = Ox(e, o);
	if (!s) return;
	let c = a.get(1207), l = c && c.length >= 4 ? c[0] ?? .001 : .001, u = (t) => {
		let n = {
			subrs: [],
			widths: {
				defaultWidth: 0,
				nominalWidth: 0
			}
		}, r = t.get(18);
		if (!r || r.length < 2) return n;
		let i = r[0], a = r[1];
		if (a < 0 || a + i > e.length) return n;
		let o = kx(e.subarray(a, a + i)), s = {
			defaultWidth: o.get(20)?.[0] ?? 0,
			nominalWidth: o.get(21)?.[0] ?? 0
		}, c = o.get(19)?.[0];
		return c === void 0 ? {
			subrs: [],
			widths: s
		} : {
			subrs: Ox(e, a + c)?.items ?? [],
			widths: s
		};
	}, d = a.has(1230), f, p;
	if (d) {
		let t = a.get(1236)?.[0], n = a.get(1237)?.[0], r = (t === void 0 ? [] : Ox(e, t)?.items ?? []).map((e) => u(kx(e))), i = n === void 0 ? void 0 : Ax(e, n, s.items.length), o = (e) => r[i ? i[e] ?? 0 : 0];
		f = (e) => o(e)?.subrs ?? [], p = (e) => o(e)?.widths ?? {
			defaultWidth: 0,
			nominalWidth: 0
		};
	} else {
		let e = u(a);
		f = () => e.subrs, p = () => e.widths;
	}
	let m = a.get(15)?.[0], h = m !== void 0 && m > 2 ? jx(e, m, s.items.length) : void 0, g = d ? h : void 0, _ = d ? void 0 : Ex(h, r.items, s.items.length);
	return {
		charStrings: s.items,
		globalSubrs: i.items,
		localSubrs: f,
		scale: l,
		...g ? { cidToGid: g } : {},
		..._ ? { nameToGid: _ } : {},
		widthsOf: p
	};
}
function Ex(e, t, n) {
	let r = (e) => {
		if (e < Dx.length) return Dx[e];
		let n = t[e - Dx.length];
		return n ? new TextDecoder("latin1").decode(n) : void 0;
	}, i = /* @__PURE__ */ new Map();
	if (e) for (let [t, n] of e) {
		let e = r(t);
		e !== void 0 && !i.has(e) && i.set(e, n);
	}
	else for (let e = 0; e < n && e < Dx.length; e++) {
		let t = Dx[e];
		t !== void 0 && !i.has(t) && i.set(t, e);
	}
	return i.size > 0 ? i : void 0;
}
var Dx = /* @__PURE__ */ ".notdef,space,exclam,quotedbl,numbersign,dollar,percent,ampersand,quoteright,parenleft,parenright,asterisk,plus,comma,hyphen,period,slash,zero,one,two,three,four,five,six,seven,eight,nine,colon,semicolon,less,equal,greater,question,at,A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z,bracketleft,backslash,bracketright,asciicircum,underscore,quoteleft,a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p,q,r,s,t,u,v,w,x,y,z,braceleft,bar,braceright,asciitilde,exclamdown,cent,sterling,fraction,yen,florin,section,currency,quotesingle,quotedblleft,guillemotleft,guilsinglleft,guilsinglright,fi,fl,endash,dagger,daggerdbl,periodcentered,paragraph,bullet,quotesinglbase,quotedblbase,quotedblright,guillemotright,ellipsis,perthousand,questiondown,grave,acute,circumflex,tilde,macron,breve,dotaccent,dieresis,ring,cedilla,hungarumlaut,ogonek,caron,emdash,AE,ordfeminine,Lslash,Oslash,OE,ordmasculine,ae,dotlessi,lslash,oslash,oe,germandbls,onesuperior,logicalnot,mu,trademark,Eth,onehalf,plusminus,Thorn,onequarter,divide,brokenbar,degree,thorn,threequarters,twosuperior,registered,minus,eth,multiply,threesuperior,copyright,Aacute,Acircumflex,Adieresis,Agrave,Aring,Atilde,Ccedilla,Eacute,Ecircumflex,Edieresis,Egrave,Iacute,Icircumflex,Idieresis,Igrave,Ntilde,Oacute,Ocircumflex,Odieresis,Ograve,Otilde,Scaron,Uacute,Ucircumflex,Udieresis,Ugrave,Yacute,Ydieresis,Zcaron,aacute,acircumflex,adieresis,agrave,aring,atilde,ccedilla,eacute,ecircumflex,edieresis,egrave,iacute,icircumflex,idieresis,igrave,ntilde,oacute,ocircumflex,odieresis,ograve,otilde,scaron,uacute,ucircumflex,udieresis,ugrave,yacute,ydieresis,zcaron,exclamsmall,Hungarumlautsmall,dollaroldstyle,dollarsuperior,ampersandsmall,Acutesmall,parenleftsuperior,parenrightsuperior,twodotenleader,onedotenleader,zerooldstyle,oneoldstyle,twooldstyle,threeoldstyle,fouroldstyle,fiveoldstyle,sixoldstyle,sevenoldstyle,eightoldstyle,nineoldstyle,commasuperior,threequartersemdash,periodsuperior,questionsmall,asuperior,bsuperior,centsuperior,dsuperior,esuperior,isuperior,lsuperior,msuperior,nsuperior,osuperior,rsuperior,ssuperior,tsuperior,ff,ffi,ffl,parenleftinferior,parenrightinferior,Circumflexsmall,hyphensuperior,Gravesmall,Asmall,Bsmall,Csmall,Dsmall,Esmall,Fsmall,Gsmall,Hsmall,Ismall,Jsmall,Ksmall,Lsmall,Msmall,Nsmall,Osmall,Psmall,Qsmall,Rsmall,Ssmall,Tsmall,Usmall,Vsmall,Wsmall,Xsmall,Ysmall,Zsmall,colonmonetary,onefitted,rupiah,Tildesmall,exclamdownsmall,centoldstyle,Lslashsmall,Scaronsmall,Zcaronsmall,Dieresissmall,Brevesmall,Caronsmall,Dotaccentsmall,Macronsmall,figuredash,hypheninferior,Ogoneksmall,Ringsmall,Cedillasmall,questiondownsmall,oneeighth,threeeighths,fiveeighths,seveneighths,onethird,twothirds,zerosuperior,foursuperior,fivesuperior,sixsuperior,sevensuperior,eightsuperior,ninesuperior,zeroinferior,oneinferior,twoinferior,threeinferior,fourinferior,fiveinferior,sixinferior,seveninferior,eightinferior,nineinferior,centinferior,dollarinferior,periodinferior,commainferior,Agravesmall,Aacutesmall,Acircumflexsmall,Atildesmall,Adieresissmall,Aringsmall,AEsmall,Ccedillasmall,Egravesmall,Eacutesmall,Ecircumflexsmall,Edieresissmall,Igravesmall,Iacutesmall,Icircumflexsmall,Idieresissmall,Ethsmall,Ntildesmall,Ogravesmall,Oacutesmall,Ocircumflexsmall,Otildesmall,Odieresissmall,OEsmall,Oslashsmall,Ugravesmall,Uacutesmall,Ucircumflexsmall,Udieresissmall,Yacutesmall,Thornsmall,Ydieresissmall,001.000,001.001,001.002,001.003,Black,Bold,Book,Light,Medium,Regular,Roman,Semibold".split(",");
function Ox(e, t) {
	if (t < 0 || t + 2 > e.length) return;
	let n = e[t] << 8 | e[t + 1];
	if (n === 0) return {
		items: [],
		end: t + 2
	};
	let r = e[t + 2] ?? 1;
	if (r < 1 || r > 4) return;
	let i = [], a = t + 3;
	for (let t = 0; t <= n; t++) {
		let t = 0;
		for (let n = 0; n < r; n++) t = t << 8 | (e[a++] ?? 0);
		i.push(t);
	}
	let o = a - 1, s = [];
	for (let t = 0; t < n; t++) {
		let n = o + (i[t] ?? 1), r = o + (i[t + 1] ?? 1);
		if (n < 0 || r > e.length || r < n) return;
		s.push(e.subarray(n, r));
	}
	return {
		items: s,
		end: o + (i[n] ?? 1)
	};
}
function kx(e) {
	let t = /* @__PURE__ */ new Map(), n = [];
	for (let r = 0; r < e.length;) {
		let i = e[r];
		if (i <= 21) {
			let a = i === 12 ? 1200 + (e[r + 1] ?? 0) : i;
			r += i === 12 ? 2 : 1, t.set(a, n), n = [];
		} else if (i === 28) n.push((e[r + 1] << 8 | e[r + 2]) << 16 >> 16), r += 3;
		else if (i === 29) n.push(e[r + 1] << 24 | e[r + 2] << 16 | e[r + 3] << 8 | e[r + 4]), r += 5;
		else if (i === 30) {
			let t = "";
			r++;
			let i = !1;
			for (; r < e.length && !i;) {
				let n = e[r++];
				for (let e of [n >> 4, n & 15]) if (e <= 9) t += String(e);
				else if (e === 10) t += ".";
				else if (e === 11) t += "E";
				else if (e === 12) t += "E-";
				else if (e === 14) t += "-";
				else if (e === 15) {
					i = !0;
					break;
				}
			}
			n.push(Number.parseFloat(t) || 0);
		} else i >= 32 && i <= 246 ? (n.push(i - 139), r++) : i >= 247 && i <= 250 ? (n.push((i - 247) * 256 + (e[r + 1] ?? 0) + 108), r += 2) : i >= 251 && i <= 254 ? (n.push(-(i - 251) * 256 - (e[r + 1] ?? 0) - 108), r += 2) : r++;
	}
	return t;
}
function Ax(e, t, n) {
	if (t < 0 || t >= e.length) return;
	let r = Array(n).fill(0), i = e[t];
	if (i === 0) {
		for (let i = 0; i < n; i++) r[i] = e[t + 1 + i] ?? 0;
		return r;
	}
	if (i !== 3) return;
	let a = e[t + 1] << 8 | e[t + 2], o = t + 3, s = e[o] << 8 | e[o + 1];
	o += 2;
	for (let t = 0; t < a; t++) {
		let t = e[o], i = e[o + 1] << 8 | e[o + 2];
		o += 3;
		for (let e = s; e < i && e < n; e++) r[e] = t;
		s = i;
	}
	return r;
}
function jx(e, t, n) {
	if (t < 0 || t >= e.length) return;
	let r = /* @__PURE__ */ new Map();
	r.set(0, 0);
	let i = e[t], a = t + 1;
	if (i === 0) {
		for (let t = 1; t < n && a + 1 < e.length; t++, a += 2) r.set(e[a] << 8 | e[a + 1], t);
		return r;
	}
	if (i !== 1 && i !== 2) return;
	let o = i === 2;
	for (let t = 1; t < n && a < e.length;) {
		let i = e[a] << 8 | e[a + 1], s = o ? e[a + 2] << 8 | e[a + 3] : e[a + 2];
		a += o ? 4 : 3;
		for (let e = 0; e <= s && t < n; e++) r.set(i + e, t++);
	}
	return r;
}
function Mx(e) {
	return e.length < 1240 ? 107 : e.length < 33900 ? 1131 : 32768;
}
var Nx = 10, Px = 65536;
function Fx(e, t, n = !1) {
	let r = e.charStrings[t];
	if (!r) return;
	let i, a = e.localSubrs(t), o = Mx(a), s = Mx(e.globalSubrs), c = [], l = [], u = [], d = 0, f = 0, p = 0, m = !1, h = !1, g = 0, _ = (e, t) => {
		m && c.push({ op: "close" }), c.push({
			op: "move",
			x: e,
			y: t
		}), m = !0;
	}, v = (e, t) => {
		c.push({
			op: "line",
			x: e,
			y: t
		});
	}, y = (e, t, n, r, i, a) => {
		c.push({
			op: "cubic",
			x1: e,
			y1: t,
			x2: n,
			y2: r,
			x: i,
			y: a
		});
	}, b = (e) => {
		h || (h = !0, (e === "even" ? l.length % 2 == 1 : l.length > e) && l.shift());
	}, x = (t, n) => {
		for (let r = 0; r < t.length;) {
			if (++g > Px) return !1;
			let h = t[r++];
			if (h >= 32 || h === 28) h === 28 ? (l.push((t[r] << 8 | t[r + 1]) << 16 >> 16), r += 2) : h <= 246 ? l.push(h - 139) : h <= 250 ? l.push((h - 247) * 256 + (t[r++] ?? 0) + 108) : h <= 254 ? l.push(-(h - 251) * 256 - (t[r++] ?? 0) - 108) : (l.push((t[r] << 24 | t[r + 1] << 16 | t[r + 2] << 8 | t[r + 3]) / 65536), r += 4);
			else switch (h) {
				case 1:
				case 3:
				case 18:
				case 23:
					b("even"), p += l.length >> 1, l.length = 0;
					break;
				case 19:
				case 20:
					b("even"), p += l.length >> 1, l.length = 0, r += p + 7 >> 3;
					break;
				case 21:
					b(2), d += l[l.length - 2] ?? 0, f += l[l.length - 1] ?? 0, _(d, f), l.length = 0;
					break;
				case 22:
					b(1), d += l[l.length - 1] ?? 0, _(d, f), l.length = 0;
					break;
				case 4:
					b(1), f += l[l.length - 1] ?? 0, _(d, f), l.length = 0;
					break;
				case 5:
					for (let e = 0; e + 1 < l.length; e += 2) d += l[e], f += l[e + 1], v(d, f);
					l.length = 0;
					break;
				case 6:
				case 7: {
					let e = h === 6;
					for (let t of l) e ? d += t : f += t, v(d, f), e = !e;
					l.length = 0;
					break;
				}
				case 8:
					for (let e = 0; e + 5 < l.length; e += 6) S(l, e);
					l.length = 0;
					break;
				case 24:
					{
						let e = 0;
						for (; e + 5 < l.length - 2; e += 6) S(l, e);
						d += l[e] ?? 0, f += l[e + 1] ?? 0, v(d, f);
					}
					l.length = 0;
					break;
				case 25:
					{
						let e = 0;
						for (; l.length - e > 6; e += 2) d += l[e], f += l[e + 1], v(d, f);
						S(l, e);
					}
					l.length = 0;
					break;
				case 26:
				case 27: {
					let e = 0, t = 0;
					for (l.length % 4 == 1 && (t = l[e++]); e + 3 < l.length; e += 4) {
						let n = h === 26, r = n ? d + t : d + l[e], i = n ? f + l[e] : f + t, a = r + l[e + 1], o = i + l[e + 2];
						d = n ? a : a + l[e + 3], f = n ? o + l[e + 3] : o, y(r, i, a, o, d, f), t = 0;
					}
					l.length = 0;
					break;
				}
				case 30:
				case 31: {
					let e = h === 31, t = 0;
					for (; t + 3 < l.length;) {
						let n = l.length - t === 5, r = e ? d + l[t] : d, i = e ? f : f + l[t], a = r + l[t + 1], o = i + l[t + 2];
						e ? (f = o + l[t + 3], d = a + (n ? l[t + 4] : 0)) : (d = a + l[t + 3], f = o + (n ? l[t + 4] : 0)), y(r, i, a, o, d, f), t += 4, e = !e;
					}
					l.length = 0;
					break;
				}
				case 10:
				case 29: {
					let t = (h === 10 ? a : e.globalSubrs)[(l.pop() ?? 0) + (h === 10 ? o : s)];
					if (t && n < Nx && !x(t, n + 1)) return !1;
					break;
				}
				case 11: return !0;
				case 14:
					if (b(l.length >= 4 ? 4 : 0), l.length >= 4) {
						let [e = 0, t = 0, n = 0, r = 0] = l;
						i = {
							adx: e,
							ady: t,
							bchar: n,
							achar: r
						};
					}
					return m && c.push({ op: "close" }), m = !1, !1;
				case 12: {
					let e = t[r++];
					if (Lx(e, l, u), e === 35 || e === 34 || e === 36 || e === 37) {
						let t = Rx(e, l, d, f);
						for (let e of t.curves) y(e[0], e[1], e[2], e[3], e[4], e[5]);
						d = t.x, f = t.y;
					}
					l.length = 0;
					break;
				}
				default: l.length = 0;
			}
		}
		return !0;
	};
	function S(e, t) {
		let n = d + (e[t] ?? 0), r = f + (e[t + 1] ?? 0), i = n + (e[t + 2] ?? 0), a = r + (e[t + 3] ?? 0);
		d = i + (e[t + 4] ?? 0), f = a + (e[t + 5] ?? 0), y(n, r, i, a, d, f);
	}
	x(r, 0), c.length > 0 && c[c.length - 1]?.op !== "close" && c.push({ op: "close" });
	let C = c.map((t) => zx(t, e.scale));
	if (i && !n) {
		let t = i, n = (t) => {
			let n = $e().get(t), r = n === void 0 ? void 0 : e.nameToGid?.get(n);
			return r === void 0 ? [] : Fx(e, r, !0) ?? [];
		};
		C.push(...n(t.bchar), ...n(t.achar).map((n) => Ix(n, t.adx * e.scale, t.ady * e.scale)));
	}
	return C.length > 0 ? C : void 0;
}
function Ix(e, t, n) {
	return e.op === "close" ? e : e.op === "cubic" ? {
		op: "cubic",
		x1: e.x1 + t,
		y1: e.y1 + n,
		x2: e.x2 + t,
		y2: e.y2 + n,
		x: e.x + t,
		y: e.y + n
	} : {
		op: e.op,
		x: e.x + t,
		y: e.y + n
	};
}
function Lx(e, t, n) {
	switch (e) {
		case 3:
		case 4:
		case 10:
		case 11:
		case 12:
		case 24:
			{
				let n = t.pop() ?? 0, r = t.pop() ?? 0;
				t.push(e === 3 ? +(r !== 0 && n !== 0) : e === 4 ? +(r !== 0 || n !== 0) : e === 10 ? r + n : e === 11 ? r - n : e === 12 ? n === 0 ? 0 : r / n : r * n);
			}
			break;
		case 5:
			t.push(+((t.pop() ?? 0) === 0));
			break;
		case 9:
			t.push(Math.abs(t.pop() ?? 0));
			break;
		case 14:
			t.push(-(t.pop() ?? 0));
			break;
		case 18:
			t.pop();
			break;
		case 20: {
			let e = t.pop() ?? 0;
			n[e & 31] = t.pop() ?? 0;
			break;
		}
		case 21:
			t.push(n[(t.pop() ?? 0) & 31] ?? 0);
			break;
		case 26:
			t.push(Math.sqrt(Math.abs(t.pop() ?? 0)));
			break;
		case 27: {
			let e = t[t.length - 1] ?? 0;
			t.push(e);
			break;
		}
		case 28: {
			let e = t.pop() ?? 0, n = t.pop() ?? 0;
			t.push(e, n);
			break;
		}
	}
}
function Rx(e, t, n, r) {
	let i = (e) => t[e] ?? 0, a = [], o = n, s = r, c = (e, t) => {
		let n = o + (e[0] ?? 0), r = s + (t[0] ?? 0), i = n + (e[1] ?? 0), c = r + (t[1] ?? 0);
		o = i + (e[2] ?? 0), s = c + (t[2] ?? 0), a.push([
			n,
			r,
			i,
			c,
			o,
			s
		]);
	};
	if (e === 35) c([
		i(0),
		i(2),
		i(4)
	], [
		i(1),
		i(3),
		i(5)
	]), c([
		i(6),
		i(8),
		i(10)
	], [
		i(7),
		i(9),
		i(11)
	]);
	else if (e === 34) {
		let e = s;
		c([
			i(0),
			i(1),
			i(3)
		], [
			0,
			i(2),
			0
		]), c([
			i(4),
			i(5),
			i(6)
		], [
			0,
			e - s,
			0
		]), s = e;
	} else if (e === 36) {
		let e = s;
		c([
			i(0),
			i(2),
			i(4)
		], [
			i(1),
			i(3),
			0
		]), c([
			i(5),
			i(6),
			i(8)
		], [
			0,
			i(7),
			e - (s + i(7))
		]), s = e;
	} else if (e === 37) {
		let e = o, t = s, n = 0, r = 0;
		for (let e = 0; e < 10; e += 2) n += i(e), r += i(e + 1);
		c([
			i(0),
			i(2),
			i(4)
		], [
			i(1),
			i(3),
			i(5)
		]);
		let l = Math.abs(n) > Math.abs(r), u = l ? o + i(6) + i(8) + i(10) : e, d = l ? t : s + i(7) + i(9) + i(10), f = o + i(6), p = s + i(7), m = f + i(8), h = p + i(9);
		a.push([
			f,
			p,
			m,
			h,
			u,
			d
		]), o = u, s = d;
	}
	return {
		curves: a,
		x: o,
		y: s
	};
}
function zx(e, t) {
	return e.op === "close" ? e : e.op === "cubic" ? {
		op: "cubic",
		x1: e.x1 * t,
		y1: e.y1 * t,
		x2: e.x2 * t,
		y2: e.y2 * t,
		x: e.x * t,
		y: e.y * t
	} : {
		op: e.op,
		x: e.x * t,
		y: e.y * t
	};
}
// src/ream/pdf-reader/glyf-outline.ts
function Bx(e) {
	let t;
	try {
		t = Yx(e);
	} catch {
		return;
	}
	let n = t.get("head"), r = t.get("loca"), i = t.get("glyf");
	if (!n || !r || !i) return;
	let a = new DataView(e.buffer, e.byteOffset, e.byteLength), o = oS(a, n.offset + 18) || 1e3, s = sS(a, n.offset + 50) === 1, c = /* @__PURE__ */ new Map(), l = (t) => {
		let n = s ? 4 : 2, o = r.offset + t * n;
		if (o + n * 2 > r.offset + r.length) return;
		let c = (e) => s ? cS(a, e) : oS(a, e) * 2, l = c(o), u = c(o + n);
		if (u !== l) {
			if (u < l) {
				u = i.length;
				for (let e = o + n * 2; e + n <= r.offset + r.length; e += n) {
					let t = c(e);
					if (t > l) {
						u = Math.min(t, i.length);
						break;
					}
				}
				if (u <= l) return;
			}
			if (!(i.offset + u > e.length)) return {
				start: i.offset + l,
				end: i.offset + u
			};
		}
	}, u = (e, t) => {
		let n = l(e);
		if (!n) return;
		let r = sS(a, n.start);
		if (r >= 0) return Xx(a, n.start, r, n.end);
		if (!(t >= Vx)) return $x(a, n.start + 10, n.end, (e) => u(e, t + 1));
	};
	return {
		count: Math.max(0, Math.floor(r.length / (s ? 4 : 2)) - 1),
		cmap: (t.get("cmap")?.length ?? 0) > 0,
		path: (e) => {
			let t = c.get(e);
			if (t !== void 0 || c.has(e)) return t;
			let n;
			try {
				let t = u(e, 0);
				n = t ? t.map((e) => nS(e, 1 / o)) : void 0;
			} catch {
				n = void 0;
			}
			return c.set(e, n), n;
		}
	};
}
var Vx = 5;
function Hx(e) {
	let t;
	try {
		t = Yx(e);
	} catch {
		return;
	}
	let n = t.get("post");
	if (!n || n.length < 34) return;
	let r = new DataView(e.buffer, e.byteOffset, e.byteLength);
	if (cS(r, n.offset) !== qx) return;
	let i = oS(r, n.offset + 32), a = n.offset + n.length;
	if (n.offset + 34 + i * 2 > a) return;
	let o = [];
	for (let t = n.offset + 34 + i * 2; t < a;) {
		let n = e[t] ?? 0;
		if (t + 1 + n > a) break;
		o.push(String.fromCharCode(...e.subarray(t + 1, t + 1 + n))), t += 1 + n;
	}
	let s = /* @__PURE__ */ new Map();
	for (let e = 0; e < i; e++) {
		let t = oS(r, n.offset + 34 + e * 2), i = t < Jx ? nt(t) : o[t - Jx];
		i !== void 0 && i.length > 0 && !s.has(i) && s.set(i, e);
	}
	return s.size > 0 ? s : void 0;
}
function Ux(e) {
	let t;
	try {
		t = Yx(e);
	} catch {
		return;
	}
	let n = t.get("OS/2");
	if (!(!n || n.length < 10 || n.offset + 10 > e.length)) return new DataView(e.buffer, e.byteOffset, e.byteLength).getUint16(n.offset + 8);
}
function Wx(e) {
	let t;
	try {
		t = Yx(e);
	} catch {
		return;
	}
	let n = t.get("head"), r = t.get("hhea"), i = t.get("hmtx");
	if (!n || !r || !i) return;
	let a = new DataView(e.buffer, e.byteOffset, e.byteLength), o = Gx(e), s = [
		o.get("3,1")?.(32),
		o.get("0,3")?.(32),
		o.get("3,0")?.(61472),
		o.get("3,0")?.(32),
		o.get("1,0")?.(32)
	].find((e) => e !== void 0 && e > 0) ?? Hx(e)?.get("space");
	if (s === void 0 || s <= 0) return;
	let c = oS(a, n.offset + 18) || 1e3, l = oS(a, r.offset + 34);
	if (l === 0) return;
	let u = i.offset + Math.min(s, l - 1) * 4;
	if (u + 2 > i.offset + i.length) return;
	let d = oS(a, u);
	return d > 0 ? d / c * 1e3 : void 0;
}
function Gx(e) {
	let t = /* @__PURE__ */ new Map(), n;
	try {
		n = Yx(e);
	} catch {
		return t;
	}
	let r = n.get("cmap");
	if (!r) return t;
	let i = new DataView(e.buffer, e.byteOffset, e.byteLength), a = oS(i, r.offset + 2);
	for (let e = 0; e < a; e++) {
		let n = r.offset + 4 + e * 8, a = `${oS(i, n)},${oS(i, n + 2)}`;
		if (t.has(a)) continue;
		let o = Kx(i, r.offset + cS(i, n + 4));
		o && t.set(a, o);
	}
	return t;
}
function Kx(e, t) {
	let n = oS(e, t);
	if (n === 0) return (n) => n >= 0 && n < 256 ? iS(e, t + 6 + n) : 0;
	if (n === 6) {
		let n = oS(e, t + 6), r = oS(e, t + 8);
		return (i) => i >= n && i < n + r ? oS(e, t + 10 + (i - n) * 2) : 0;
	}
	if (n === 4) {
		let n = oS(e, t + 6) >> 1, r = t + 14, i = r + n * 2 + 2, a = i + n * 2, o = a + n * 2;
		return (t) => {
			if (t < 0 || t > 65535) return 0;
			for (let s = 0; s < n; s++) {
				if (oS(e, r + s * 2) < t) continue;
				let n = oS(e, i + s * 2);
				if (n > t) return 0;
				let c = oS(e, a + s * 2), l = oS(e, o + s * 2);
				if (l === 0) return t + c & 65535;
				let u = oS(e, o + s * 2 + l + (t - n) * 2);
				return u === 0 ? 0 : u + c & 65535;
			}
			return 0;
		};
	}
	if (n === 12) {
		let n = cS(e, t + 12);
		return (r) => {
			for (let i = 0; i < n; i++) {
				let n = t + 16 + i * 12, a = cS(e, n), o = cS(e, n + 4);
				if (r >= a && r <= o) return cS(e, n + 8) + (r - a);
			}
			return 0;
		};
	}
}
var qx = 131072, Jx = 258;
function Yx(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = /* @__PURE__ */ new Map(), r = oS(t, 4);
	for (let i = 0; i < r; i++) {
		let r = 12 + i * 16;
		if (r + 16 > e.length) break;
		let a = String.fromCharCode(e[r], e[r + 1], e[r + 2], e[r + 3]);
		n.set(a, {
			offset: cS(t, r + 8),
			length: cS(t, r + 12)
		});
	}
	return n;
}
function Xx(e, t, n, r) {
	let i = t + 10, a = [];
	for (let t = 0; t < n; t++, i += 2) a.push(oS(e, i));
	let o = n > 0 ? (a[n - 1] ?? -1) + 1 : 0;
	if (o <= 0 || o > Zx) return;
	i += 2 + oS(e, i);
	let s = new Uint8Array(o);
	for (let t = 0; t < o && i < r;) {
		let n = iS(e, i++);
		if (s[t++] = n, n & 8) {
			let r = iS(e, i++);
			for (; r-- > 0 && t < o;) s[t++] = n;
		}
	}
	let c = new Int16Array(o), l = 0;
	for (let t = 0; t < o; t++) {
		let n = s[t];
		if (n & 2) {
			let t = iS(e, i++);
			l += n & 16 ? t : -t;
		} else n & 16 || (l += sS(e, i), i += 2);
		c[t] = l;
	}
	let u = new Int16Array(o), d = 0;
	for (let t = 0; t < o; t++) {
		let n = s[t];
		if (n & 4) {
			let t = iS(e, i++);
			d += n & 32 ? t : -t;
		} else n & 32 || (d += sS(e, i), i += 2);
		u[t] = d;
	}
	let f = [], p = 0;
	for (let e of a) {
		if (e >= o) break;
		Qx(f, s, c, u, p, e), p = e + 1;
	}
	return f.length > 0 ? f : void 0;
}
var Zx = 1e4;
function Qx(e, t, n, r, i, a) {
	let o = a - i + 1;
	if (o <= 0) return;
	let s = (e) => !!(t[i + (e % o + o) % o] & 1), c = (e) => n[i + (e % o + o) % o], l = (e) => r[i + (e % o + o) % o], u = 0;
	for (; u < o && !s(u);) u++;
	let d, f;
	u === o ? (u = 0, d = (c(0) + c(o - 1)) / 2, f = (l(0) + l(o - 1)) / 2) : (d = c(u), f = l(u)), e.push({
		op: "move",
		x: d,
		y: f
	});
	let p = u + 1, m = u + o;
	for (; p <= m;) {
		if (s(p)) {
			e.push({
				op: "line",
				x: c(p),
				y: l(p)
			}), d = c(p), f = l(p), p++;
			continue;
		}
		let t = c(p), n = l(p), r = s(p + 1), i = r ? c(p + 1) : (t + c(p + 1)) / 2, a = r ? l(p + 1) : (n + l(p + 1)) / 2;
		e.push({
			op: "cubic",
			x1: d + 2 / 3 * (t - d),
			y1: f + 2 / 3 * (n - f),
			x2: i + 2 / 3 * (t - i),
			y2: a + 2 / 3 * (n - a),
			x: i,
			y: a
		}), d = i, f = a, p += r ? 2 : 1;
	}
	e.push({ op: "close" });
}
function $x(e, t, n, r) {
	let i = [], a = t;
	for (let t = 0; t < eS && a + 4 <= n; t++) {
		let t = oS(e, a), n = oS(e, a + 2);
		a += 4;
		let o = 0, s = 0;
		t & 1 ? (t & 2 && (o = sS(e, a), s = sS(e, a + 2)), a += 4) : (t & 2 && (o = aS(e, a), s = aS(e, a + 1)), a += 2);
		let c = 1, l = 0, u = 0, d = 1;
		t & 8 ? (c = d = rS(e, a), a += 2) : t & 64 ? (c = rS(e, a), d = rS(e, a + 2), a += 4) : t & 128 && (c = rS(e, a), l = rS(e, a + 2), u = rS(e, a + 4), d = rS(e, a + 6), a += 8);
		let f = r(n);
		if (f) for (let e of f) i.push(tS(e, c, l, u, d, o, s));
		if (!(t & 32)) break;
	}
	return i.length > 0 ? i : void 0;
}
var eS = 32;
function tS(e, t, n, r, i, a, o) {
	let s = (e, s) => [t * e + r * s + a, n * e + i * s + o];
	if (e.op === "close") return e;
	if (e.op === "cubic") {
		let [t, n] = s(e.x1, e.y1), [r, i] = s(e.x2, e.y2), [a, o] = s(e.x, e.y);
		return {
			op: "cubic",
			x1: t,
			y1: n,
			x2: r,
			y2: i,
			x: a,
			y: o
		};
	}
	let [c, l] = s(e.x, e.y);
	return {
		op: e.op,
		x: c,
		y: l
	};
}
function nS(e, t) {
	return e.op === "close" ? e : e.op === "cubic" ? {
		op: "cubic",
		x1: e.x1 * t,
		y1: e.y1 * t,
		x2: e.x2 * t,
		y2: e.y2 * t,
		x: e.x * t,
		y: e.y * t
	} : {
		op: e.op,
		x: e.x * t,
		y: e.y * t
	};
}
function rS(e, t) {
	return sS(e, t) / 16384;
}
function iS(e, t) {
	return t >= 0 && t < e.byteLength ? e.getUint8(t) : 0;
}
function aS(e, t) {
	return t >= 0 && t < e.byteLength ? e.getInt8(t) : 0;
}
function oS(e, t) {
	return t >= 0 && t + 2 <= e.byteLength ? e.getUint16(t) : 0;
}
function sS(e, t) {
	return t >= 0 && t + 2 <= e.byteLength ? e.getInt16(t) : 0;
}
function cS(e, t) {
	return t >= 0 && t + 4 <= e.byteLength ? e.getUint32(t) : 0;
}
// src/ream/svg/svg-text.ts
var lS = "fff3a3", uS = class {
	sources = /* @__PURE__ */ new Map();
	ids = /* @__PURE__ */ new Map();
	defs = [];
	faceIds = /* @__PURE__ */ new Map();
	use(e, t) {
		let n = this.sourceOf(e);
		if (!n) return;
		let r = this.faceIds.get(e.parsed);
		r === void 0 && (r = this.faceIds.size, this.faceIds.set(e.parsed, r));
		let i = `g${String(r)}-${String(t)}`, a = this.ids.get(i);
		if (a !== void 0) return a;
		let o = n.path(t);
		return !o || o.length === 0 ? (this.ids.set(i, null), null) : (this.defs.push(`<path id="${i}" d="${l(o, bS)}"/>`), this.ids.set(i, i), i);
	}
	defsXml() {
		return this.defs.length > 0 ? `<defs>${this.defs.join("")}</defs>` : "";
	}
	sourceOf(e) {
		let t = this.sources.get(e.parsed);
		if (t === void 0) {
			let n = e.parsed.raw, r = e.parsed.tables.has("CFF ") ? wx(n) : void 0;
			t = (r ? _x(r) : Bx(n)) ?? null, this.sources.set(e.parsed, t);
		}
		return t ?? void 0;
	}
};
function dS(e, t, n) {
	let r = t.clip;
	if (r) {
		let t = `clip${String(n.ids.n++)}`;
		e.push(`<clipPath id="${t}"><rect x="${X(r.x)}" y="${X(r.y)}" width="${X(r.width)}" height="${X(r.height)}"/></clipPath>`, `<g clip-path="url(#${t})">`);
	}
	t.warp ? vS(e, t, n) : t.rotationDeg ? (e.push(`<g transform="rotate(${X(-t.rotationDeg)} ${X(t.originX)} ${X(t.baselineY)})">`), fS(e, t, n), e.push("</g>")) : fS(e, t, n), r && e.push("</g>");
}
function fS(e, t, n) {
	let r = t.line, i = t.originX, a = t.baselineY, o = $v(r), s = (e) => e.widthPt + (e.kind === "text" && e.isSpace ? o : 0), c = r.maxFontSizePt || 12, l = Math.max(c, r.mathAscentPt ?? 0), u = Math.max(c * .2, r.mathDescentPt ?? 0), d = i;
	for (let t of r.tokens) {
		let n = s(t);
		if (t.kind === "text") {
			let r = t.resolvedRun.shadingColorHex ?? (t.highlight === !0 ? lS : void 0);
			r !== void 0 && e.push(`<rect x="${X(d)}" y="${X(a - l)}" width="${X(n)}" height="${X(l + u)}" fill="#${r}"/>`);
		}
		d += n;
	}
	d = i;
	for (let t of r.tokens) {
		let n = s(t);
		t.kind === "text" && (t.resolvedRun.underline !== "none" || t.resolvedRun.strike) && hS(e, t, d, n, a), d += n;
	}
	let f = r.tokens.some((e) => e.bidiLevel % 2 == 1) ? Qv(r) : r.tokens.map((e, t) => t);
	d = i;
	for (let t of f) {
		let i = r.tokens[t];
		i.kind === "image" ? gS(e, i, d, a, n) : i.kind === "math" ? _S(e, i, d, a, n) : pS(e, i, d, a, n), d += s(i);
	}
	let p = r.tokens.map((e) => e.kind === "text" ? e.text : "").join("");
	p.trim().length > 0 && e.push(`<text x="${X(i)}" y="${X(a)}" font-size="${X(c)}" textLength="${X(d - i)}" lengthAdjust="spacingAndGlyphs" fill-opacity="0" xml:space="preserve">${yS(p)}</text>`);
}
function pS(e, t, n, r, i) {
	if (t.text.length === 0) return;
	let a = t.fontSizePt, o = (t.synthetic?.widthScale ?? 1) * (t.resolvedRun.widthScale ?? 1), s = t.synthetic?.italic === !0 ? Xv : 0, c = t.risePt ?? 0, l = t.bidiLevel % 2 == 1, u = l ? d(t.text) : t.text, f = t.font.measure.glyphRun(u), p = t.font.parsed.unitsPerEm, m = (t.resolvedRun.letterSpacingPt ?? 0) / (a * o), h = t.resolvedRun.textOutline, g = h === void 0 ? t.synthetic?.bold === !0 ? a * .03 : 0 : h.widthPt, _ = l ? t.charColorsHex?.slice().reverse() : t.charColorsHex, v = _ ? t.font.measure.glyphSources(u) : void 0, y = (e) => e === void 0 || e === t.resolvedRun.colorHex ? "" : ` fill="#${e}"${g > 0 && h === void 0 ? ` stroke="#${e}"` : ""}`, b = [], x = 0;
	for (let a = 0; a < f.gids.length; a++) {
		let o = i.glyphs.use(t.font, f.gids[a]);
		if (o === void 0) {
			mS(e, t, n, r);
			return;
		}
		let s = x + (f.xOffsets?.[a] ?? 0) / p, c = (f.yOffsets?.[a] ?? 0) / p;
		if (o !== null) {
			let e = y(v ? _?.[v[a]] : void 0);
			b.push(`<use href="#${o}"${s === 0 ? "" : ` x="${bS(s)}"`}${c === 0 ? "" : ` y="${bS(c)}"`}${e}/>`);
		}
		let l = !f.clusterEnds || f.clusterEnds[a] === !0;
		x += (f.advances[a] ?? 0) / p + (l ? m : 0);
	}
	if (b.length === 0) return;
	let S = g > 0 ? ` stroke="#${h?.colorHex ?? t.resolvedRun.colorHex}" stroke-width="${bS(g / a)}"` : "", C = `<g transform="matrix(${X(a * o)} 0 ${X(s * a)} ${X(-a)} ${X(n)} ${X(r - c)})" fill="#${t.resolvedRun.colorHex}"${S}>${b.join("")}</g>`, w = t.href === void 0 ? void 0 : nl(t.href);
	e.push(w === void 0 ? C : `<a href="${yS(w)}">${C}</a>`);
}
function mS(e, t, n, r) {
	t.text.trim().length !== 0 && e.push(`<text x="${X(n)}" y="${X(r - (t.risePt ?? 0))}" font-family="sans-serif" font-size="${X(t.fontSizePt)}" fill="#${t.resolvedRun.colorHex}">${yS(t.text)}</text>`);
}
function hS(e, t, n, r, i) {
	let a = t.fontSizePt, o = Math.max(.4, a * .06), s = t.resolvedRun.underline;
	if (s !== "none") {
		let c = t.resolvedRun.underlineColorHex ?? t.resolvedRun.colorHex, l = s === "thick" || s === "dottedHeavy" || s === "dashHeavy" ? o * 2 : o, u = i + a * .12, d = s === "dotted" || s === "dottedHeavy" ? [l, l * 2] : s === "dash" || s === "dashHeavy" ? [l * 4, l * 3] : void 0;
		d ? e.push(`<line x1="${X(n)}" y1="${X(u + l / 2)}" x2="${X(n + r)}" y2="${X(u + l / 2)}" stroke="#${c}" stroke-width="${X(l)}" stroke-dasharray="${d.map(X).join(" ")}"/>`) : (e.push(`<rect x="${X(n)}" y="${X(u)}" width="${X(r)}" height="${X(l)}" fill="#${c}"/>`), s === "double" && e.push(`<rect x="${X(n)}" y="${X(u + l * 2)}" width="${X(r)}" height="${X(l)}" fill="#${c}"/>`));
	}
	t.resolvedRun.strike && e.push(`<rect x="${X(n)}" y="${X(i - a * .26 - o)}" width="${X(r)}" height="${X(o)}" fill="#${t.resolvedRun.colorHex}"/>`);
}
function gS(e, t, n, r, i) {
	let a = t.drawBox, o = n + (a?.dxPt ?? 0), s = r - (a?.dyPt ?? 0), c = a?.widthPt ?? t.widthPt, l = a?.heightPt ?? t.heightPt, u = t.metafile;
	if (u) {
		for (let t of u.images ?? []) t.resourceName !== "" && i.image(e, {
			resourceName: t.resourceName,
			x: o + t.x,
			y: s - t.y - t.height,
			width: t.width,
			height: t.height,
			...t.rotationDeg === void 0 ? {} : { rotationDeg: t.rotationDeg }
		});
		for (let t of u.shapes) i.shape(e, {
			...t,
			transform: [
				1,
				0,
				0,
				-1,
				o,
				s
			]
		});
		for (let t of u.texts) {
			let n = t.line.tokens.find((e) => e.kind === "text");
			n?.kind === "text" && pS(e, n, o + t.x, s - t.y, i);
		}
		return;
	}
	if (!t.imageResourceName) return;
	let d = t.shadow;
	if (d) {
		let t = `shadow${String(i.ids.n++)}`, n = d.blurPt > 0;
		n && e.push(`<filter id="${t}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${X(d.blurPt / 2)}"/></filter>`), e.push(`<rect x="${X(o + d.dxPt)}" y="${X(s - l + d.dyPt)}" width="${X(c)}" height="${X(l)}" fill="#${d.colorHex}" opacity="${X(d.alpha)}"${n ? ` filter="url(#${t})"` : ""}/>`);
	}
	i.image(e, {
		resourceName: t.imageResourceName,
		x: o,
		y: s - l,
		width: c,
		height: l,
		...t.crop ? { crop: t.crop } : {},
		...t.rotationDeg === void 0 ? {} : { rotationDeg: t.rotationDeg },
		...t.flipH === !0 ? { flipH: !0 } : {},
		...t.flipV === !0 ? { flipV: !0 } : {}
	});
	let f = t.outline;
	f && e.push(`<rect x="${X(o)}" y="${X(s - l)}" width="${X(c)}" height="${X(l)}" fill="none" stroke="#${f.colorHex}" stroke-width="${X(f.widthPt)}"/>`);
}
function _S(e, t, n, r, i) {
	for (let a of t.items) if (a.kind === "glyph") {
		let t = a.font.measure.glyphRun(a.text), o = a.font.parsed.unitsPerEm, s = [], c = 0;
		for (let e = 0; e < t.gids.length; e++) {
			let n = i.glyphs.use(a.font, t.gids[e]);
			n && s.push(`<use href="#${n}"${c === 0 ? "" : ` x="${bS(c)}"`}/>`), c += (t.advances[e] ?? 0) / o;
		}
		s.length > 0 && e.push(`<g transform="matrix(${X(a.sizePt)} 0 0 ${X(-a.sizePt)} ${X(n + a.x)} ${X(r - a.y)})" fill="#000000">${s.join("")}</g>`);
	} else a.kind === "rule" ? e.push(`<rect x="${X(n + a.x)}" y="${X(r - a.y - a.h)}" width="${X(a.w)}" height="${X(a.h)}" fill="#000000"/>`) : i.shape(e, {
		paths: [{ segments: a.segments }],
		...a.fill === !0 ? { fillColorHex: "000000" } : {},
		...a.strokeWidthPt === void 0 ? {} : { stroke: {
			colorHex: "000000",
			widthPt: a.strokeWidthPt
		} },
		transform: [
			1,
			0,
			0,
			-1,
			n,
			r
		]
	});
}
function vS(e, t, n) {
	let r = t.warp, i = t.originX;
	for (let a of t.line.tokens) {
		if (a.kind !== "text" || a.isSpace) {
			i += a.widthPt;
			continue;
		}
		let o = a.fontSizePt, s = (e, t, n = a.resolvedRun.colorHex) => `<g transform="matrix(${X(e[0] * o)} ${X(e[1] * o)} ${X(e[2] * o)} ${X(e[3] * o)} ${X(e[4])} ${X(e[5])})" fill="#${n}">${t}</g>`;
		if (a.font.measure.clustered(a.text)) {
			let c = Ce(r, a.font.measure.glyphRun(a.text), i, a.widthPt, o / a.font.parsed.unitsPerEm, t.baselineY), l = a.charColorsHex, u = l ? a.font.measure.glyphSources(a.text) : void 0;
			for (let t of c) {
				let r = n.glyphs.use(a.font, t.gid), i = u ? l?.[u[t.index]] : void 0;
				r && e.push(s(t.matrix, `<use href="#${r}"/>`, i));
			}
			i += a.widthPt;
			continue;
		}
		let c = [...a.text], l = c.map((e) => a.font.measure.textWidthPt(e, o)), u = l.reduce((e, t) => e + t, 0), d = u > 0 ? a.widthPt / u : 1;
		for (let o = 0; o < c.length; o++) {
			let u = l[o] * d, f = C(r, i, u, t.baselineY);
			if (i += u, !f) continue;
			let p = a.font.measure.glyphRun(c[o]), m = a.font.parsed.unitsPerEm, h = [], g = 0;
			for (let e = 0; e < p.gids.length; e++) {
				let t = n.glyphs.use(a.font, p.gids[e]);
				t && h.push(`<use href="#${t}"${g === 0 ? "" : ` x="${bS(g)}"`}/>`), g += (p.advances[e] ?? 0) / m;
			}
			h.length !== 0 && e.push(s(f, h.join("")));
		}
	}
}
function yS(e) {
	return e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;");
}
function X(e) {
	let t = Math.round(e * 100) / 100;
	return Object.is(t, -0) ? "0" : String(t);
}
function bS(e) {
	let t = Math.round(e * 1e4) / 1e4;
	return Object.is(t, -0) ? "0" : String(t);
}
// src/ream/svg/svg-writer.ts
var xS = 12;
function SS(e, t = {}) {
	let n = t.pageGap ?? xS, r = [], i = Math.max(1, ...e.pages.map((e) => e.width)), a = e.pages.reduce((e, t) => e + t.height, 0) + n * Math.max(0, e.pages.length - 1), o = [], s = { n: 0 }, c = new uS(), l = {
		glyphs: c,
		ids: s,
		laid: e,
		image: (t, n) => DS(t, n, e, s),
		shape: (e, t) => kS(e, t, s)
	}, u = 0;
	return e.pages.forEach((e, t) => {
		o.push(`<g transform="translate(0 ${Z(u)})" data-page="${t + 1}">`), o.push(`<rect x="0" y="0" width="${Z(e.width)}" height="${Z(e.height)}" fill="#ffffff" stroke="#cccccc"/>`), wS(o, e, l), o.push("</g>"), u += e.height + n;
	}), o.push("</svg>"), o.unshift(`<svg xmlns="http://www.w3.org/2000/svg" width="${Z(i)}" height="${Z(a)}" viewBox="0 0 ${Z(i)} ${Z(a)}">`, c.defsXml()), {
		bytes: new TextEncoder().encode(o.join("\n")),
		losses: r
	};
}
var CS = {
	id: "svg",
	consumes: "page",
	supports: /* @__PURE__ */ new Set([
		L.text,
		L.tables,
		L.images,
		L.shapes
	]),
	write: (e, t) => SS(e, t ?? {})
};
function wS(e, t, n) {
	for (let r of hu(t.commands)) {
		let t = r.window;
		if (!t) {
			TS(e, r.items, n);
			continue;
		}
		let i = `win${String(n.ids.n++)}`;
		e.push(`<clipPath id="${i}"><rect x="${Z(t.x)}" y="${Z(t.y)}" width="${Z(t.width)}" height="${Z(t.height)}"/></clipPath>`, `<g clip-path="url(#${i})">`), TS(e, r.items, n), e.push("</g>");
	}
}
function TS(e, t, n) {
	let r = mu(t);
	for (let t of r.behind) OS(e, t, n);
	for (let t of r.fills) e.push(`<rect x="${Z(t.x)}" y="${Z(t.y)}" width="${Z(t.width)}" height="${Z(t.height)}" fill="#${t.fillColorHex}"/>`);
	for (let t of r.images) ES(e, t, n);
	for (let t of r.borders) {
		let n = t.x + t.width, r = t.y, i = t.y + t.height, [a, o, s, c] = t.side === "top" ? [
			t.x,
			r,
			n,
			r
		] : t.side === "bottom" ? [
			t.x,
			i,
			n,
			i
		] : t.side === "left" ? [
			t.x,
			r,
			t.x,
			i
		] : [
			n,
			r,
			n,
			i
		], l = t.borderStyle === void 0 ? void 0 : Zv.get(t.borderStyle);
		e.push(`<line x1="${Z(a)}" y1="${Z(o)}" x2="${Z(s)}" y2="${Z(c)}" stroke="#${t.borderColorHex}" stroke-width="${Z(t.borderSizePt)}"${l ? ` stroke-dasharray="${l.map(Z).join(" ")}"` : " stroke-linecap=\"square\""}/>`);
	}
	for (let t of r.shapes) kS(e, t.shape, n.ids);
	for (let t of r.pictures) for (let r of t) OS(e, r, n);
	for (let t of r.ordered) for (let r of t) OS(e, r, n);
	for (let t of r.lines) dS(e, t, n);
}
function ES(e, t, n) {
	let r;
	if (t.duotone) {
		let i = `duo${String(n.ids.n++)}`, a = (e, t) => parseInt(e.slice(t, t + 2), 16) / 255, o = (e) => `${Z(a(t.duotone.shadowHex, e))} ${Z(a(t.duotone.highlightHex, e))}`;
		e.push(`<filter id="${i}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${o(0)}"/><feFuncG type="table" tableValues="${o(2)}"/><feFuncB type="table" tableValues="${o(4)}"/></feComponentTransfer></filter>`), r = i;
	}
	let i = !1;
	if (t.clip) {
		let r = `pic${String(n.ids.n++)}`, [a, o, s, c, l, u] = t.clip.transform;
		e.push(`<clipPath id="${r}">` + t.clip.paths.map((e) => `<path d="${AS(e.segments)}" transform="matrix(${Z(a)} ${Z(o)} ${Z(s)} ${Z(c)} ${Z(l)} ${Z(u)})"/>`).join("") + "</clipPath>", `<g clip-path="url(#${r})">`), i = !0;
	}
	DS(e, {
		resourceName: t.imageResourceName,
		x: t.x,
		y: t.y,
		width: t.width,
		height: t.height,
		...t.crop ? { crop: t.crop } : {},
		...t.rotationDeg === void 0 ? {} : { rotationDeg: t.rotationDeg },
		...t.flipH === !0 ? { flipH: !0 } : {},
		...t.flipV === !0 ? { flipV: !0 } : {},
		...t.alpha === void 0 ? {} : { alpha: t.alpha }
	}, n.laid, n.ids, r, t.wash), i && e.push("</g>");
}
function DS(e, t, n, r, i, a) {
	let o = jS(t.resourceName, n);
	if (!o) return;
	let { x: s, y: c, width: l, height: u } = t, d = s + l / 2, f = c + u / 2, p = [];
	if (t.rotationDeg && p.push(`rotate(${Z(t.rotationDeg)} ${Z(d)} ${Z(f)})`), t.flipH === !0 || t.flipV === !0) {
		let e = t.flipH === !0 ? -1 : 1, n = t.flipV === !0 ? -1 : 1;
		p.push(`matrix(${String(e)} 0 0 ${String(n)} ${Z(e === -1 ? 2 * d : 0)} ${Z(n === -1 ? 2 * f : 0)})`);
	}
	let m = p.length > 0 ? `<g transform="${p.join(" ")}">` : "";
	m && e.push(m);
	let h = t.crop, g, _ = {
		x: s,
		y: c,
		width: l,
		height: u
	};
	if (h) {
		let t = 1 - h.left - h.right, n = 1 - h.top - h.bottom;
		if (t > 0 && n > 0) {
			let i = l / t, a = u / n;
			_ = {
				x: s - h.left * i,
				y: c - h.top * a,
				width: i,
				height: a
			}, g = `crop${String(r.n++)}`, e.push(`<clipPath id="${g}"><rect x="${Z(s)}" y="${Z(c)}" width="${Z(l)}" height="${Z(u)}"/></clipPath>`);
		}
	}
	let v = t.alpha !== void 0 && t.alpha < 1 ? ` opacity="${Z(t.alpha)}"` : "";
	e.push(`<image x="${Z(_.x)}" y="${Z(_.y)}" width="${Z(_.width)}" height="${Z(_.height)}" href="${o}" preserveAspectRatio="none"${g ? ` clip-path="url(#${g})"` : ""}${i ? ` filter="url(#${i})"` : ""}${v}/>`);
	let y = ty(a);
	if (y) {
		let t = Math.round(y.grey * 255).toString(16).padStart(2, "0");
		e.push(`<rect x="${Z(s)}" y="${Z(c)}" width="${Z(l)}" height="${Z(u)}" fill="#${t}${t}${t}" opacity="${Z(y.alpha)}"/>`);
	}
	m && e.push("</g>");
}
function OS(e, t, n) {
	t.type === "shape" ? kS(e, t.shape, n.ids) : t.type === "line" ? dS(e, t, n) : t.type === "image" ? ES(e, t, n) : t.type === "fill" && e.push(`<rect x="${Z(t.x)}" y="${Z(t.y)}" width="${Z(t.width)}" height="${Z(t.height)}" fill="#${t.fillColorHex}"/>`);
}
function kS(e, t, n) {
	let [r, i, a, o, s, c] = t.transform, l = `matrix(${Z(r)} ${Z(i)} ${Z(a)} ${Z(o)} ${Z(s)} ${Z(c)})`, u;
	if (t.fillGradient) {
		let r = `grad${String(n.n++)}`;
		e.push(O(r, t.fillGradient)), u = `url(#${r})`;
	} else u = t.fillColorHex ? `#${t.fillColorHex}` : "none";
	let d = t.fillAlpha !== void 0 && t.fillAlpha < 1 && u !== "none" ? ` fill-opacity="${Z(t.fillAlpha)}"` : "", f = t.stroke, p = f ? ` stroke="#${f.colorHex}" stroke-width="${Z(f.widthPt)}"` + (f.cap === void 0 ? "" : ` stroke-linecap="${f.cap}"`) + (f.join === void 0 ? "" : ` stroke-linejoin="${f.join}"`) + (f.dash && f.dash.length > 0 ? ` stroke-dasharray="${f.dash.map(Z).join(" ")}"` : "") : "", m = t.shadow;
	if (m) {
		let l = `shadow${String(n.n++)}`;
		m.blurPt > 0 && e.push(`<filter id="${l}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Z(m.blurPt / 2)}"/></filter>`);
		let u = `matrix(${Z(r)} ${Z(i)} ${Z(a)} ${Z(o)} ${Z(s + m.dxPt)} ${Z(c + m.dyPt)})`;
		e.push(`<g opacity="${Z(m.alpha)}"${m.blurPt > 0 ? ` filter="url(#${l})"` : ""}>`);
		for (let n of t.paths) {
			let t = n.fillRule === "evenodd" ? " fill-rule=\"evenodd\"" : "";
			e.push(`<path d="${AS(n.segments)}" fill="#${m.colorHex}"${t} transform="${u}"/>`);
		}
		e.push("</g>");
	}
	for (let n of t.paths) {
		let t = AS(n.segments), r = n.fillRule === "evenodd" ? " fill-rule=\"evenodd\"" : "";
		e.push(`<path d="${t}" fill="${u}"${d}${r}${p} transform="${l}"/>`);
	}
}
function AS(e) {
	return l(e, Z);
}
function jS(e, t) {
	if (e) for (let [n, r] of t.imageResources) {
		if (r.resourceName !== e) continue;
		let i = t.resources.get(n);
		return !i || !r.prepared ? void 0 : `data:${r.prepared.mimeType};base64,${we(i)}`;
	}
}
function Z(e) {
	let t = Math.round(e * 100) / 100;
	return Object.is(t, -0) ? "0" : String(t);
}
// src/ream/core/opc/tag-scan.ts
function MS(e) {
	return e >= 48 && e <= 57 || e >= 65 && e <= 90 || e >= 97 && e <= 122 || e === 95;
}
function* NS(e, t, n, r, i = 0) {
	let a = e.indexOf(t, i);
	for (; a >= 0;) {
		if (n && MS(e.charCodeAt(a + t.length))) {
			a = e.indexOf(t, a + 1);
			continue;
		}
		r.lastIndex = a;
		let i = r.exec(e);
		if (i) {
			let n = Math.max(r.lastIndex, a + 1);
			yield i, a = e.indexOf(t, n);
			continue;
		}
		let o = e.indexOf(">", a + t.length);
		if (o < 0) return;
		a = e.indexOf(t, o + 1);
	}
}
function PS(e, t, n, r, i = 0) {
	for (let a of NS(e, t, n, r, i)) return a;
}
// src/ream/word/omml-parser.ts
function FS(e) {
	return {
		type: "row",
		children: IS(R(e))
	};
}
function IS(e) {
	let t = [];
	for (let n of e) {
		let e = LS(n);
		e && t.push(e);
	}
	return t;
}
function LS(e) {
	switch (k(e)) {
		case "m:r": return zS(e);
		case "m:f": return BS(e);
		case "m:sSup": return VS(e, !1, !0);
		case "m:sSub": return VS(e, !0, !1);
		case "m:sSubSup": return VS(e, !0, !0);
		case "m:sPre": return {
			type: "script",
			base: RS(e, "m:e"),
			sub: RS(e, "m:sub"),
			sup: RS(e, "m:sup"),
			pre: !0
		};
		case "m:rad": return YS(e);
		case "m:nary": return HS(e);
		case "m:func": return {
			type: "func",
			name: RS(e, "m:fName"),
			body: RS(e, "m:e")
		};
		case "m:limLow": return {
			type: "limit",
			base: RS(e, "m:e"),
			lim: RS(e, "m:lim"),
			pos: "low"
		};
		case "m:limUpp": return {
			type: "limit",
			base: RS(e, "m:e"),
			lim: RS(e, "m:lim"),
			pos: "upp"
		};
		case "m:d": return US(e);
		case "m:m": return WS(e);
		case "m:eqArr": return GS(e);
		case "m:acc": return KS(e);
		case "m:bar": return qS(e);
		case "m:groupChr": return JS(e);
		case "m:rPr":
		case "m:fPr":
		case "m:ctrlPr": return null;
		default: {
			let t = IS(R(e));
			return t.length > 0 ? {
				type: "row",
				children: t
			} : null;
		}
	}
}
function RS(e, t) {
	let n = R(e).find((e) => F(e, t));
	return {
		type: "row",
		children: n ? IS(R(n)) : []
	};
}
function zS(e) {
	let t = "";
	for (let n of R(e)) F(n, "m:t") && (t += a(n));
	let n = R(e).find((e) => F(e, "m:rPr")), r = !1, i = !1, o = !1;
	if (n) {
		let e = j(R(n).find((e) => F(e, "m:sty")));
		e === "i" ? r = !0 : e === "b" ? i = !0 : e === "bi" ? (r = !0, i = !0) : e === "p" && (o = !0), R(n).some((e) => F(e, "m:nor")) && (o = !0);
	}
	return {
		type: "run",
		text: t,
		...r ? { italic: !0 } : {},
		...i ? { bold: !0 } : {},
		...o ? { nor: !0 } : {}
	};
}
function BS(e) {
	let t = RS(e, "m:num"), n = RS(e, "m:den"), r = R(e).find((e) => F(e, "m:fPr"));
	return {
		type: "fraction",
		num: t,
		den: n,
		...(r ? j(R(r).find((e) => F(e, "m:type"))) : void 0) === "noBar" ? { barless: !0 } : {}
	};
}
function VS(e, t, n) {
	return {
		type: "script",
		base: RS(e, "m:e"),
		...t ? { sub: RS(e, "m:sub") } : {},
		...n ? { sup: RS(e, "m:sup") } : {}
	};
}
function HS(e) {
	let t = R(e).find((e) => F(e, "m:naryPr")), n = "∫", r, i = (e) => {
		if (!t) return !1;
		let n = R(t).find((t) => F(t, e));
		return n !== void 0 && Be(n) !== !1;
	};
	if (t) {
		let e = j(R(t).find((e) => F(e, "m:chr")));
		e && (n = e);
		let i = j(R(t).find((e) => F(e, "m:limLoc")));
		(i === "undOvr" || i === "subSup") && (r = i);
	}
	return {
		type: "nary",
		op: n,
		body: RS(e, "m:e"),
		...i("m:subHide") ? {} : { sub: RS(e, "m:sub") },
		...i("m:supHide") ? {} : { sup: RS(e, "m:sup") },
		...r ? { limLoc: r } : {}
	};
}
function US(e) {
	let t = R(e).find((e) => F(e, "m:dPr")), n = (e) => t ? j(R(t).find((t) => F(t, e))) : void 0, r = n("m:begChr"), i = n("m:endChr"), a = n("m:sepChr"), o = ye(e, "m:e").map((e) => ({
		type: "row",
		children: IS(R(e))
	}));
	return {
		type: "delimiter",
		begChr: r ?? "(",
		endChr: i ?? ")",
		children: o,
		...a === void 0 ? {} : { sepChr: a }
	};
}
function WS(e) {
	return {
		type: "matrix",
		rows: ye(e, "m:mr").map((e) => ye(e, "m:e").map((e) => ({
			type: "row",
			children: IS(R(e))
		})))
	};
}
function GS(e) {
	return {
		type: "eqArr",
		rows: ye(e, "m:e").map((e) => ({
			type: "row",
			children: IS(R(e))
		}))
	};
}
function KS(e) {
	let t = R(e).find((e) => F(e, "m:accPr"));
	return {
		type: "accent",
		char: (t ? j(R(t).find((e) => F(e, "m:chr"))) : void 0) ?? "̂",
		base: RS(e, "m:e")
	};
}
function qS(e) {
	let t = R(e).find((e) => F(e, "m:barPr")), n = t ? j(R(t).find((e) => F(e, "m:pos"))) : void 0;
	return {
		type: "bar",
		base: RS(e, "m:e"),
		pos: n === "bot" ? "bot" : "top"
	};
}
function JS(e) {
	let t = R(e).find((e) => F(e, "m:groupChrPr")), n = t ? j(R(t).find((e) => F(e, "m:chr"))) : void 0, r = t ? j(R(t).find((e) => F(e, "m:pos"))) : void 0;
	return {
		type: "groupChr",
		char: n ?? "⏟",
		base: RS(e, "m:e"),
		pos: r === "top" ? "top" : "bot"
	};
}
function YS(e) {
	let t = R(e).find((e) => F(e, "m:deg")), n = t !== void 0 && IS(R(t)).length > 0;
	return {
		type: "radical",
		radicand: RS(e, "m:e"),
		...n ? { degree: RS(e, "m:deg") } : {}
	};
}
// src/ream/word/xml-helpers.ts
function Q(e) {
	if (e != null && !(typeof e != "object" || Array.isArray(e))) return e;
}
function XS(e) {
	return e == null ? [] : Array.isArray(e) ? e : [e];
}
function $(e, t) {
	let n = Q(e);
	if (!n) return;
	let r = n[`@_w:${t}`] ?? n[`@_${t}`];
	return typeof r == "string" ? r : void 0;
}
function ZS(e) {
	return $(e, "val");
}
function QS(e, t) {
	let n = $(e, t);
	if (n === void 0) return;
	let r = Number(n);
	if (Number.isFinite(r)) return r;
	let i = c(n);
	return i === void 0 ? void 0 : i / 10;
}
function $S(e, t) {
	let n = $(e, t);
	if (n === void 0) return;
	let r = Number(n);
	return Number.isFinite(r) ? r : c(n);
}
function eC(e) {
	if (e === void 0) return;
	if (e === null || e === "" || typeof e == "boolean" || typeof e == "number" || typeof e == "string") return !0;
	let t = $(e, "val");
	return t === void 0 || t !== "false" && t !== "0" && t !== "off";
}
function tC(e) {
	let t = Q(e);
	if (!t) return;
	let n;
	for (let [e, r] of Object.entries(t)) Array.isArray(r) && (n ??= { ...t }, n[e] = nC(r));
	return n ?? t;
}
function nC(e) {
	return Array.isArray(e) ? e.reduce(rC) : e;
}
function rC(e, t) {
	let n = Q(e) ?? {}, r = Q(t) ?? {};
	if (iC(n) && iC(r)) return t;
	let i = { ...n };
	for (let [e, t] of Object.entries(r)) i[e] = !Object.hasOwn(i, e) || e.startsWith("@_") ? t : e === "w:tab" ? [...XS(i[e]), ...XS(t)] : rC(nC(i[e]), nC(t));
	return i;
}
function iC(e) {
	return Object.keys(e).every((e) => e === "@_w:val" || e === "@_val");
}
// src/ream/word/theme-fonts.ts
var aC = /* @__PURE__ */ new Map([
	["majorascii", ["major", "latin"]],
	["majorhansi", ["major", "latin"]],
	["majoreastasia", ["major", "ea"]],
	["majorbidi", ["major", "cs"]],
	["minorascii", ["minor", "latin"]],
	["minorhansi", ["minor", "latin"]],
	["minoreastasia", ["minor", "ea"]],
	["minorbidi", ["minor", "cs"]]
]);
function oC(e, t) {
	if (e === void 0 || !t) return;
	let n = aC.get(e.trim().toLowerCase());
	if (!n) return;
	let [r, i] = n;
	return t[r][i];
}
// src/ream/word/shading.ts
var sC = /* @__PURE__ */ new Map([
	["solid", 1],
	["pct5", .05],
	["pct10", .1],
	["pct12", .125],
	["pct15", .15],
	["pct20", .2],
	["pct25", .25],
	["pct30", .3],
	["pct35", .35],
	["pct37", .375],
	["pct40", .4],
	["pct45", .45],
	["pct50", .5],
	["pct55", .55],
	["pct60", .6],
	["pct62", .625],
	["pct65", .65],
	["pct70", .7],
	["pct75", .75],
	["pct80", .8],
	["pct85", .85],
	["pct87", .875],
	["pct90", .9],
	["pct95", .95],
	["thinHorzStripe", .25],
	["thinVertStripe", .25],
	["thinDiagStripe", .25],
	["thinHorzCross", .3],
	["thinDiagCross", .3],
	["horzStripe", .4],
	["vertStripe", .4],
	["diagStripe", .4],
	["horzCross", .5],
	["diagCross", .5]
]), cC = /^[0-9A-Fa-f]{6}$/u;
function lC(e, t, n) {
	if (e === "nil") return;
	let r = n !== void 0 && cC.test(n) ? n.toUpperCase() : void 0, i = e === void 0 ? void 0 : sC.get(e);
	return i === void 0 ? r : uC(t !== void 0 && cC.test(t) ? t.toUpperCase() : "000000", r ?? "FFFFFF", i);
}
function uC(e, t, n) {
	let r = (e, t) => parseInt(e.slice(t * 2, t * 2 + 2), 16), i = (i) => Math.round(r(e, i) * n + r(t, i) * (1 - n)).toString(16).padStart(2, "0");
	return (i(0) + i(1) + i(2)).toUpperCase();
}
// src/ream/word/run-properties.ts
var dC = /* @__PURE__ */ new Set([
	"none",
	"single",
	"double",
	"thick",
	"dotted",
	"dottedHeavy",
	"dash",
	"dashHeavy",
	"wave"
]), fC = /* @__PURE__ */ new Set([
	"baseline",
	"superscript",
	"subscript"
]), pC = /* @__PURE__ */ new Set([
	"none",
	"standard",
	"contextual",
	"historical",
	"discretional",
	"standardContextual",
	"standardHistorical",
	"contextualHistorical",
	"standardDiscretional",
	"contextualDiscretional",
	"historicalDiscretional",
	"standardContextualHistorical",
	"standardContextualDiscretional",
	"standardHistoricalDiscretional",
	"contextualHistoricalDiscretional",
	"all"
]), mC = /* @__PURE__ */ new Map([
	["black", "000000"],
	["blue", "0000FF"],
	["cyan", "00FFFF"],
	["darkBlue", "000080"],
	["darkCyan", "008080"],
	["darkGray", "808080"],
	["darkGreen", "008000"],
	["darkMagenta", "800080"],
	["darkRed", "800000"],
	["darkYellow", "808000"],
	["green", "00FF00"],
	["lightGray", "C0C0C0"],
	["magenta", "FF00FF"],
	["red", "FF0000"],
	["white", "FFFFFF"],
	["yellow", "FFFF00"]
]);
function hC(e, t) {
	let n = tC(e);
	if (!n) return {};
	let r = {};
	if ("w:rStyle" in n) {
		let e = ZS(n["w:rStyle"]);
		e && (r.styleId = e);
	}
	if ("w:b" in n) {
		let e = eC(n["w:b"]);
		e !== void 0 && (r.bold = e);
	}
	if ("w:i" in n) {
		let e = eC(n["w:i"]);
		e !== void 0 && (r.italic = e);
	}
	if ("w:strike" in n) {
		let e = eC(n["w:strike"]);
		e !== void 0 && (r.strike = e);
	}
	if ("w:caps" in n) {
		let e = eC(n["w:caps"]);
		e !== void 0 && (r.caps = e);
	}
	if ("w:smallCaps" in n) {
		let e = eC(n["w:smallCaps"]);
		e !== void 0 && (r.smallCaps = e);
	}
	if ("w:u" in n) {
		let e = ZS(n["w:u"]);
		e && dC.has(e) && (r.underline = e);
		let t = $(n["w:u"], "color");
		t && /^[0-9A-Fa-f]{6}$/u.test(t) && (r.underlineColorHex = t.toUpperCase());
	}
	if ("w:sz" in n) {
		let e = QS(n["w:sz"], "val");
		e !== void 0 && (r.fontSizePt = D(e));
	}
	if ("w:color" in n) {
		let e = ZS(n["w:color"]);
		e && /^[0-9A-Fa-f]{6}$/.test(e) ? r.colorHex = e.toUpperCase() : e === "auto" && (r.colorHex = "000000");
	}
	if ("w:rFonts" in n) {
		let e = gC(n["w:rFonts"], t);
		e && (r.fontFamily = e);
	}
	if ("w:vertAlign" in n) {
		let e = ZS(n["w:vertAlign"]);
		e && fC.has(e) && (r.verticalAlign = e);
	}
	if ("w:rtl" in n) {
		let e = eC(n["w:rtl"]);
		e !== void 0 && (r.rtl = e);
	}
	if ("w:spacing" in n) {
		let e = ZS(n["w:spacing"]), t = e === void 0 ? NaN : Number(e);
		Number.isFinite(t) && t !== 0 && (r.letterSpacingPt = z(t));
	}
	if ("w:w" in n) {
		let e = Number(ZS(n["w:w"]));
		Number.isFinite(e) && e > 0 && (r.widthScale = Math.min(600, Math.max(1, e)) / 100);
	}
	if ("w:kern" in n) {
		let e = Number(ZS(n["w:kern"]));
		Number.isFinite(e) && e >= 0 && (r.kerningMinPt = D(e));
	}
	if ("w14:ligatures" in n) {
		let e = Q(n["w14:ligatures"])?.["@_w14:val"];
		typeof e == "string" && pC.has(e) && (r.ligatures = e);
	}
	if ("w:shd" in n) {
		let e = n["w:shd"], t = lC(ZS(e), $(e, "color"), $(e, "fill"));
		t !== void 0 && t !== "FFFFFF" && (r.shadingColorHex = t);
	}
	if ("w:highlight" in n) {
		let e = mC.get(ZS(n["w:highlight"]) ?? "");
		e !== void 0 && (r.shadingColorHex = e);
	}
	if ("w:lang" in n) {
		let e = $(n["w:lang"], "val");
		e && (r.lang = e);
	}
	return r;
}
function gC(e, t) {
	let n = {}, r = (n, r) => ge($(e, n), t) ?? oC($(e, r), t), i = r("ascii", "asciiTheme"), a = r("hAnsi", "hAnsiTheme"), o = r("cs", "cstheme"), s = r("eastAsia", "eastAsiaTheme");
	return i && (n.ascii = i), a && (n.hAnsi = a), o && (n.cs = o), s && (n.eastAsia = s), Object.keys(n).length > 0 ? n : void 0;
}
// src/ream/word/paragraph-properties.ts
var _C = /* @__PURE__ */ new Set([
	"left",
	"right",
	"center",
	"both",
	"distribute"
]), vC = /* @__PURE__ */ new Set([
	"auto",
	"exact",
	"atLeast"
]);
function yC(e, t) {
	let n = $(e, t);
	return n !== void 0 && n !== "false" && n !== "0" && n !== "off";
}
var bC = /* @__PURE__ */ new Set([
	"left",
	"center",
	"right",
	"inside",
	"outside"
]), xC = /* @__PURE__ */ new Set([
	"top",
	"center",
	"bottom",
	"inside",
	"outside"
]), SC = /* @__PURE__ */ new Set([
	"text",
	"margin",
	"page"
]), CC = /* @__PURE__ */ new Set([
	"auto",
	"around",
	"none",
	"notBeside",
	"tight",
	"through"
]);
function wC(e) {
	if (!Q(e)) return;
	let t = (t) => {
		let n = $S(e, t);
		return n === void 0 ? void 0 : z(n);
	}, n = (t, n) => {
		let r = $(e, t);
		return r !== void 0 && n.has(r) ? r : void 0;
	}, r = $(e, "hRule"), i = {}, a = t("w"), o = t("h"), s = t("x"), c = t("y"), l = t("hSpace"), u = t("vSpace");
	a !== void 0 && (i.widthPt = a), o !== void 0 && (i.heightPt = o), (r === "auto" || r === "exact" || r === "atLeast") && (i.heightRule = r), s !== void 0 && (i.xPt = s), c !== void 0 && (i.yPt = c), l !== void 0 && (i.hSpacePt = l), u !== void 0 && (i.vSpacePt = u);
	let d = n("xAlign", bC), f = n("yAlign", xC), p = n("hAnchor", SC), m = n("vAnchor", SC), h = n("wrap", CC);
	if (d && (i.xAlign = d), f && (i.yAlign = f), p && (i.hAnchor = p), m && (i.vAnchor = m), h && (i.wrap = h), a !== void 0 && a > 0 || o !== void 0 && o > 0 || (s !== void 0 || c !== void 0 || d !== void 0 || f !== void 0) && (s ?? 0) + (c ?? 0) !== 0) return Object.keys(i).length > 0 ? i : void 0;
}
function TC(e, t = 0, n) {
	let r = tC(e);
	if (!r) return {};
	let i = {};
	if ("w:pStyle" in r) {
		let e = ZS(r["w:pStyle"]);
		e && (i.styleId = e);
	}
	if ("w:jc" in r) {
		let e = ZS(r["w:jc"]);
		e && _C.has(e) && (i.alignment = e);
	}
	if ("w:spacing" in r) {
		let e = r["w:spacing"], n = $S(e, "before"), a = $S(e, "after"), o = $S(e, "line"), s = $(e, "lineRule");
		yC(e, "beforeAutospacing") && (i.spacingBeforeAuto = B(t)), yC(e, "afterAutospacing") && (i.spacingAfterAuto = B(t)), n !== void 0 && (i.spacingBefore = z(n)), a !== void 0 && (i.spacingAfter = z(a)), o !== void 0 && (i.spacingLine = z(o)), s && vC.has(s) && (i.spacingLineRule = s);
	}
	if ("w:ind" in r) {
		let e = r["w:ind"], t = $S(e, "left") ?? $S(e, "start"), n = $S(e, "right") ?? $S(e, "end"), a = $S(e, "firstLine"), o = $S(e, "hanging");
		t !== void 0 && (i.indentLeft = z(t)), n !== void 0 && (i.indentRight = z(n)), a === void 0 ? o !== void 0 && (i.indentFirstLine = z(-o)) : i.indentFirstLine = z(a);
	}
	if ("w:framePr" in r) {
		let e = wC(r["w:framePr"]);
		e && (i.frame = e);
	}
	if ("w:tabs" in r) {
		let e = jC(r["w:tabs"]);
		e.length > 0 && (i.tabs = e);
	}
	if ("w:pBdr" in r) {
		let e = AC(r["w:pBdr"]);
		e && (i.borders = e);
	}
	if ("w:shd" in r) {
		let e = $(r["w:shd"], "fill");
		e && e !== "auto" && /^[0-9A-Fa-f]{6}$/u.test(e) && (i.shading = { colorHex: e.toUpperCase() });
	}
	if ("w:textDirection" in r) {
		let e = ZS(r["w:textDirection"]);
		(e === "btLr" || e === "tbRl") && (i.textDirection = e);
	}
	if ("w:snapToGrid" in r) {
		let e = eC(r["w:snapToGrid"]);
		e !== void 0 && (i.snapToGrid = e);
	}
	if ("w:contextualSpacing" in r) {
		let e = eC(r["w:contextualSpacing"]);
		e !== void 0 && (i.contextualSpacing = e);
	}
	if ("w:pageBreakBefore" in r) {
		let e = eC(r["w:pageBreakBefore"]);
		e !== void 0 && (i.pageBreakBefore = e);
	}
	if ("w:keepNext" in r) {
		let e = eC(r["w:keepNext"]);
		e !== void 0 && (i.keepNext = e);
	}
	if ("w:keepLines" in r) {
		let e = eC(r["w:keepLines"]);
		e !== void 0 && (i.keepLines = e);
	}
	if ("w:widowControl" in r) {
		let e = eC(r["w:widowControl"]);
		e !== void 0 && (i.widowControl = e);
	}
	if ("w:bidi" in r) {
		let e = eC(r["w:bidi"]);
		e !== void 0 && (i.bidi = e);
	}
	if ("w:outlineLvl" in r) {
		let e = $S(r["w:outlineLvl"], "val");
		e !== void 0 && (i.outlineLevel = e);
	}
	if ("w:numPr" in r) {
		let e = Q(r["w:numPr"]);
		if (e) {
			let t = e["w:numId"], n = e["w:ilvl"], r = typeof t == "object" && t ? $(t, "val") : void 0, a = typeof n == "object" && n ? $(n, "val") : void 0, o = a === void 0 ? 0 : Number(a), s = Number.isFinite(o) ? o : 0;
			r === void 0 ? a !== void 0 && (i.numberingLevel = s) : i.numbering = {
				numId: r,
				ilvl: s
			};
		}
	}
	if ("w:rPr" in r) {
		let e = hC(r["w:rPr"], n);
		Object.keys(e).length > 0 && (i.runProperties = e);
	}
	return i;
}
var EC = /* @__PURE__ */ new Map([
	["left", "left"],
	["start", "left"],
	["center", "center"],
	["right", "right"],
	["end", "right"],
	["decimal", "decimal"]
]), DC = /* @__PURE__ */ new Set([
	"dot",
	"hyphen",
	"underscore",
	"middleDot"
]), OC = /* @__PURE__ */ new Set([
	"none",
	"single",
	"double",
	"thick",
	"dotted",
	"dashed",
	"dashSmallGap"
]);
function kC(e) {
	if (e) return e === "nil" || e === "none" ? "none" : OC.has(e) ? e : "single";
}
function AC(e) {
	let t = Q(e);
	if (!t) return;
	let n = (...e) => {
		let n = Q(e.map((e) => t[e]).find((e) => e !== void 0));
		if (!n) return;
		let r = kC(ZS(n));
		if (!r) return;
		let i = $S(n, "sz"), a = i === void 0 || i <= 0 ? i : Math.min(96, Math.max(2, i)), o = $S(n, "space"), s = $(n, "color");
		return {
			style: r,
			...a === void 0 ? {} : { width: ie(a) },
			...o === void 0 ? {} : { spacePt: B(o) },
			...s && s !== "auto" && /^[0-9A-Fa-f]{6}$/u.test(s) ? { colorHex: s.toUpperCase() } : {}
		};
	}, r = {}, i = n("w:top"), a = n("w:bottom"), o = n("w:left", "w:start"), s = n("w:right", "w:end"), c = n("w:between");
	return i && (r.top = i), a && (r.bottom = a), o && (r.left = o), s && (r.right = s), c && (r.insideH = c), Object.keys(r).length > 0 ? r : void 0;
}
function jC(e) {
	let t = [];
	for (let n of XS(Q(e)?.["w:tab"])) {
		let e = Q(n);
		if (!e) continue;
		let r = $S(e, "pos");
		if (r === void 0) continue;
		let i = EC.get($(e, "val") ?? "left");
		if (!i) continue;
		let a = $(e, "leader");
		t.push({
			positionPt: z(r),
			alignment: i,
			...a !== void 0 && DC.has(a) ? { leader: a } : {}
		});
	}
	return t.sort((e, t) => e.positionPt - t.positionPt);
}
// src/ream/word/po-to-flat.ts
var MC = ":@", NC = "#text";
function PC(e) {
	let t = {};
	if (!e) return t;
	let n = e[MC];
	if (n && typeof n == "object") for (let [e, r] of Object.entries(n)) t[e] = r;
	for (let n of R(e)) {
		if (NC in n) {
			let e = n[NC], r = typeof e == "string" ? e : typeof e == "number" ? String(e) : "";
			t[NC] = t[NC] === void 0 ? r : `${t[NC]}${r}`;
			continue;
		}
		let e = k(n);
		if (!e) continue;
		let r = PC(n), i = t[e];
		i === void 0 ? t[e] = r : Array.isArray(i) ? i.push(r) : t[e] = [i, r];
	}
	return t;
}
// src/ream/word/table-parser.ts
var FC = /* @__PURE__ */ new Set([
	"none",
	"single",
	"double",
	"thick",
	"dotted",
	"dashed",
	"dashSmallGap"
]), IC = /* @__PURE__ */ new Set([
	"triple",
	"doubleWave",
	"thinThickSmallGap",
	"thickThinSmallGap",
	"thinThickThinSmallGap",
	"thinThickMediumGap",
	"thickThinMediumGap",
	"thinThickThinMediumGap",
	"thinThickLargeGap",
	"thickThinLargeGap",
	"thinThickThinLargeGap",
	"outset",
	"inset"
]);
function LC(e) {
	return e === void 0 || e <= 0 ? e : Math.min(96, Math.max(2, e));
}
function RC(e, t) {
	let n = I(e, "w")?.trim();
	if (n !== void 0 && n.endsWith("%")) {
		let e = Number(n.slice(0, -1));
		return Number.isFinite(e) ? e / 100 : void 0;
	}
	return t === void 0 ? void 0 : t / 5e3;
}
var zC = /* @__PURE__ */ new Set([
	"auto",
	"dxa",
	"pct",
	"nil"
]), BC = /* @__PURE__ */ new Set([
	"auto",
	"atLeast",
	"exact"
]);
function VC(e) {
	let t = I(e, "horzAnchor"), n = I(e, "vertAnchor"), r = t === "page" ? "page" : t === "margin" ? "margin" : "column", i = n === "page" ? "page" : n === "margin" ? "margin" : "paragraph", a = I(e, "tblpXSpec"), o = a === "center" ? "center" : a === "right" ? "right" : a === "left" ? "left" : void 0, s = H(e, "tblpX"), c = H(e, "tblpY"), l = (t) => z(H(e, t) ?? 0);
	return {
		wrap: "square",
		posH: {
			relativeFrom: r,
			...o ? { align: o } : { offsetPt: z(s ?? 0) }
		},
		posV: {
			relativeFrom: i,
			offsetPt: z(c ?? 0)
		},
		wrapDist: {
			topPt: l("topFromText"),
			bottomPt: l("bottomFromText"),
			leftPt: l("leftFromText"),
			rightPt: l("rightFromText")
		}
	};
}
function HC(e, t = vw) {
	let n = KC(V(e, "w:tblPr")), r = JC(V(e, "w:tblGrid")), i = [];
	for (let n of UC(e, "w:tr")) YC(n) || i.push(XC(n, t));
	let a = GC(i.map((e) => e.cells)), o = i.map((e, t) => ({
		properties: e.properties,
		cells: e.cells.map((e, n) => {
			let r = a[t][n];
			return r ? {
				...e.cell,
				properties: {
					...e.cell.properties,
					merge: r
				}
			} : e.cell;
		})
	}));
	return V(V(e, "w:tblPr"), "w:bidiVisual") ? {
		properties: n,
		grid: [...r].reverse(),
		rows: o.map((e) => ({
			...e,
			cells: [...e.cells].reverse()
		}))
	} : {
		properties: n,
		grid: r,
		rows: o
	};
}
function UC(e, t) {
	return WC(e, t).map((e) => e.node);
}
function WC(e, t, n) {
	let r = [];
	for (let i of R(e)) if (F(i, t)) r.push({ node: i });
	else if (F(i, "w:sdt")) {
		let e = Xw(i, n);
		for (let n of ye(V(i, "w:sdtContent"), t)) r.push({
			node: n,
			...e ? { sdtRunProps: e } : {}
		});
	}
	return r;
}
function GC(e) {
	let t = e.map((e) => Array(e.length).fill(void 0)), n = /* @__PURE__ */ new Map();
	for (let t = 0; t < e.length; t++) {
		let r = e[t], i = 0;
		for (let e = 0; e < r.length; e++) {
			let a = r[e], o = n.get(i);
			o || (o = [], n.set(i, o)), o.push({
				rowIdx: t,
				cellIdx: e,
				vMerge: a.vMerge
			}), i += Math.max(1, a.cell.properties.colSpan ?? 1);
		}
	}
	for (let e of n.values()) for (let n = 0; n < e.length; n++) {
		let r = e[n], i = e[n + 1], a = !!i && i.vMerge === "continue", o;
		r.vMerge === "restart" ? o = a ? "start" : void 0 : r.vMerge === "continue" && (o = a ? "middle" : "end"), t[r.rowIdx][r.cellIdx] = o;
	}
	return t;
}
function KC(e) {
	if (!e) return {};
	let t = {}, n = V(e, "w:tblStyle");
	if (n) {
		let e = j(n);
		e && (t.styleId = e);
	}
	let r = V(e, "w:tblLook");
	if (r) {
		let e = qC(r);
		e && (t.look = e);
	}
	let i = V(e, "w:tblW");
	if (i) {
		let e = H(i, "w"), n = I(i, "type"), r = n === "pct" ? RC(i, e) : void 0;
		r === void 0 ? e !== void 0 && n !== "pct" && (t.widthPt = z(e)) : t.widthFraction = r, n && zC.has(n) && (t.widthType = n);
	}
	let a = V(e, "w:tblInd");
	if (a) {
		let e = H(a, "w"), n = I(a, "type");
		e !== void 0 && (n === void 0 || n === "dxa") && (t.indentPt = z(e));
	}
	let o = V(e, "w:tblpPr");
	o && (t.float = VC(o));
	let s = V(e, "w:tblLayout");
	if (s) {
		let e = I(s, "type");
		(e === "fixed" || e === "auto") && (t.layout = e);
	}
	let c = j(V(e, "w:jc"));
	c === "center" ? t.alignment = "center" : c === "right" || c === "end" ? t.alignment = "right" : (c === "left" || c === "start") && (t.alignment = "left");
	let l = tw(V(e, "w:tblBorders"));
	l && (t.borders = l);
	let u = rw(V(e, "w:tblCellMar"));
	return u && (t.defaultCellMargins = u), t;
}
function qC(e) {
	let t = (t, n) => {
		let r = I(e, t);
		if (r !== void 0) return r === "1" || r === "true";
		let i = I(e, "val");
		if (i === void 0) return;
		let a = parseInt(i, 16);
		return Number.isFinite(a) ? (a & n) !== 0 : void 0;
	}, n = t("firstRow", 32), r = t("lastRow", 64), i = t("firstColumn", 128), a = t("lastColumn", 256), o = t("noHBand", 512), s = t("noVBand", 1024), c = {
		...n === void 0 ? {} : { firstRow: n },
		...r === void 0 ? {} : { lastRow: r },
		...i === void 0 ? {} : { firstColumn: i },
		...a === void 0 ? {} : { lastColumn: a },
		...o === void 0 ? {} : { noHBand: o },
		...s === void 0 ? {} : { noVBand: s }
	};
	return Object.keys(c).length > 0 ? c : void 0;
}
function JC(e) {
	if (!e) return [];
	let t = [];
	for (let n of ye(e, "w:gridCol")) {
		let e = H(n, "w");
		t.push(z(e ?? 0));
	}
	return t;
}
function YC(e) {
	let t = V(e, "w:trPr");
	if (t && (V(t, "w:del") ?? V(t, "w:moveFrom"))) return !0;
	let n = UC(e, "w:tc");
	if (n.length === 0) return !1;
	let r = 0;
	for (let e of n) {
		for (let t of ye(e, "w:p")) {
			let e = V(V(t, "w:pPr"), "w:rPr");
			if (!e || !(V(e, "w:del") ?? V(e, "w:moveFrom"))) return !1;
			r++;
		}
		if (ye(e, "w:tbl").length > 0) return !1;
	}
	return r > 0;
}
function XC(e, t) {
	let n = QC(V(e, "w:trPr")), r = [];
	for (let { node: n, sdtRunProps: i } of WC(e, "w:tc", t.themeFonts)) r.push($C(n, t, i));
	return {
		properties: n,
		cells: r
	};
}
function ZC(e) {
	if (!e) return;
	let t = I(e, "val"), n = (e) => t?.[e] === "1", r = (t) => {
		let n = I(e, t);
		return n === void 0 ? void 0 : n === "1" || n === "true" || n === "on";
	}, i = r("firstRow") ?? n(0), a = r("lastRow") ?? n(1);
	if (i || a) return {
		...i ? { firstRow: i } : {},
		...a ? { lastRow: a } : {}
	};
}
function QC(e) {
	if (!e) return {};
	let t = {}, n = V(e, "w:trHeight");
	if (n) {
		let e = H(n, "val"), r = I(n, "hRule");
		e !== void 0 && (t.height = z(e)), r && BC.has(r) ? t.heightRule = r : e !== void 0 && (t.heightRule = "atLeast");
	}
	V(e, "w:cantSplit") && (t.cantSplit = Be(V(e, "w:cantSplit")) ?? !0), V(e, "w:tblHeader") && (t.isHeader = Be(V(e, "w:tblHeader")) ?? !0);
	let r = H(V(e, "w:gridBefore"), "val");
	r !== void 0 && r > 0 && (t.gridBefore = r);
	let i = ZC(V(e, "w:cnfStyle"));
	return i && (t.conditional = i), t;
}
function $C(e, t, n) {
	let { properties: r, vMerge: i } = ew(V(e, "w:tcPr"));
	return {
		cell: {
			properties: r,
			content: Nw(R(e), t, void 0, n)
		},
		...i ? { vMerge: i } : {}
	};
}
function ew(e) {
	if (!e) return { properties: {} };
	let t = {}, n, r = V(e, "w:tcW");
	if (r) {
		let e = H(r, "w"), n = I(r, "type");
		if ((n === "pct" || n === "dxa" || n === "auto" || n === "nil") && (t.widthType = n), n === "pct") {
			let n = RC(r, e);
			n !== void 0 && (t.widthFraction = n);
		} else e !== void 0 && n !== "auto" && n !== "nil" && (t.width = z(e));
	}
	let i = V(e, "w:gridSpan");
	if (i) {
		let e = H(i, "val");
		e !== void 0 && (t.colSpan = e);
	}
	let a = V(e, "w:vMerge");
	a && (n = j(a) === "restart" ? "restart" : "continue");
	let o = tw(V(e, "w:tcBorders"));
	o && (t.borders = o);
	let s = rw(V(e, "w:tcMar"));
	s && (t.margins = s);
	let c = V(e, "w:shd");
	if (c) {
		let e = I(c, "fill");
		e && e !== "auto" && /^[0-9A-Fa-f]{6}$/.test(e) && (t.shading = { colorHex: e.toUpperCase() });
	}
	let l = j(V(e, "w:vAlign"));
	(l === "center" || l === "bottom" || l === "top") && (t.verticalAlign = l);
	let u = j(V(e, "w:textDirection"));
	return u === "btLr" || u === "tbLr" ? t.textDirection = "vert270" : u === "tbRl" && (t.textDirection = "vert"), V(e, "w:hideMark") && (t.hideMark = !0), {
		properties: t,
		...n ? { vMerge: n } : {}
	};
}
function tw(e) {
	if (!e) return;
	let t = {}, n = nw(V(e, "w:top")), r = nw(V(e, "w:right") ?? V(e, "w:end")), i = nw(V(e, "w:bottom")), a = nw(V(e, "w:left") ?? V(e, "w:start")), o = nw(V(e, "w:insideH")), s = nw(V(e, "w:insideV"));
	return n && (t.top = n), r && (t.right = r), i && (t.bottom = i), a && (t.left = a), o && (t.insideH = o), s && (t.insideV = s), Object.keys(t).length > 0 ? t : void 0;
}
function nw(e) {
	if (!e) return;
	let t = j(e);
	if (!t) return;
	let n = t === "nil" ? "none" : FC.has(t) ? t : IC.has(t) ? "double" : "single", r = LC(H(e, "sz")), i = I(e, "color"), a = { style: n };
	r !== void 0 && (a.width = ie(IC.has(t) ? r * 3 : r));
	let o = H(e, "space");
	return o !== void 0 && (a.spacePt = B(o)), i && i !== "auto" && /^[0-9A-Fa-f]{6}$/.test(i) && (a.colorHex = i.toUpperCase()), a;
}
function rw(e) {
	if (!e) return;
	let t = {}, n = H(V(e, "w:top"), "w"), r = H(V(e, "w:bottom"), "w"), i = H(V(e, "w:left") ?? V(e, "w:start"), "w"), a = H(V(e, "w:right") ?? V(e, "w:end"), "w");
	return n !== void 0 && (t.top = z(Math.max(0, n))), r !== void 0 && (t.bottom = z(Math.max(0, r))), i !== void 0 && (t.left = z(Math.max(0, i))), a !== void 0 && (t.right = z(Math.max(0, a))), Object.keys(t).length > 0 ? t : void 0;
}
// src/ream/word/numbering-parser.ts
var iw = new TextDecoder("utf-8"), aw = new ct({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
}), ow = /* @__PURE__ */ new Set([
	"decimal",
	"decimalZero",
	"decimalFullWidth",
	"ordinal",
	"lowerLetter",
	"upperLetter",
	"lowerRoman",
	"upperRoman",
	"ideographTraditional",
	"ideographZodiac",
	"ideographLegalTraditional",
	"ideographDigital",
	"koreanDigital2",
	"chineseCounting",
	"chineseCountingThousand",
	"japaneseCounting",
	"koreanCounting",
	"taiwaneseCounting",
	"taiwaneseCountingThousand",
	"hebrew1",
	"hebrew2",
	"decimalEnclosedCircle",
	"chicago",
	"bullet",
	"none"
]), sw = {
	abstractNums: /* @__PURE__ */ new Map(),
	numInstances: /* @__PURE__ */ new Map()
};
function cw(e, t, n) {
	let r = iw.decode(e), i = Q(aw.parse(r)["w:numbering"]);
	if (!i) return sw;
	let a = uw(i, t), o = /* @__PURE__ */ new Map();
	for (let e of XS(i["w:abstractNum"])) {
		let t = Q(e);
		if (!t) continue;
		let r = $(t, "abstractNumId");
		if (!r) continue;
		let i = /* @__PURE__ */ new Map();
		for (let e of XS(t["w:lvl"])) {
			let t = lw(e, a, n);
			t && i.set(t.ilvl, t);
		}
		o.set(r, {
			id: r,
			levels: i
		});
	}
	let s = /* @__PURE__ */ new Map();
	for (let e of XS(i["w:num"])) {
		let t = Q(e);
		if (!t) continue;
		let r = $(t, "numId");
		if (!r) continue;
		let i = pw(t["w:abstractNumId"]);
		if (!i) continue;
		let o = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
		for (let e of XS(t["w:lvlOverride"])) {
			let t = Q(e);
			if (!t) continue;
			let r = Number($(t, "ilvl"));
			if (!Number.isFinite(r)) continue;
			let i = Number(pw(t["w:startOverride"]));
			Number.isFinite(i) && o.set(r, i);
			let s = lw(t["w:lvl"], a, n);
			s && c.set(r, s);
		}
		s.set(r, {
			numId: r,
			abstractNumId: i,
			...o.size > 0 ? { startOverrides: o } : {},
			...c.size > 0 ? { levelOverrides: c } : {}
		});
	}
	return {
		abstractNums: o,
		numInstances: s
	};
}
function lw(e, t, n) {
	let r = Q(e);
	if (!r) return;
	let i = $(r, "ilvl");
	if (!i) return;
	let a = Number(i);
	if (!Number.isFinite(a)) return;
	let o = pw(r["w:start"]), s = o === void 0 ? 0 : Number(o), c = pw(r["w:numFmt"]) ?? "decimal", l = ow.has(c) ? c : "decimal", u = pw(r["w:lvlText"]) ?? "", d = pw(r["w:lvlPicBulletId"]), f = d === void 0 ? void 0 : t.get(d), p = "w:isLgl" in r && pw(r["w:isLgl"]) !== "0", m = pw(r["w:suff"]), h = m === "space" || m === "nothing" ? m : void 0;
	return {
		ilvl: a,
		start: Number.isFinite(s) ? s : 1,
		format: l,
		lvlText: u,
		...p ? { isLegal: !0 } : {},
		...h ? { suffix: h } : {},
		...f ? { picBullet: f } : {},
		paragraphProperties: TC(r["w:pPr"], 0, n),
		runProperties: hC(r["w:rPr"], n)
	};
}
function uw(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of XS(e["w:numPicBullet"])) {
		let e = Q(r);
		if (!e) continue;
		let i = $(e, "numPicBulletId");
		if (i === void 0) continue;
		let a = Q(e["w:pict"]), o = a ? Q(a["v:shape"]) : void 0;
		if (!o) continue;
		let s = Q(o["v:imagedata"]), c = s ? $(s, "id") ?? $(s, "r:id") : void 0, l = $(o, "style") ?? "", u = fw(/(?:^|;)\s*width\s*:\s*([^;]+)/u.exec(l)?.[1]), d = fw(/(?:^|;)\s*height\s*:\s*([^;]+)/u.exec(l)?.[1]);
		if (u === void 0 || d === void 0) continue;
		let f = c === void 0 ? void 0 : t?.(c);
		f !== void 0 && n.set(i, {
			resource: f,
			widthPt: B(u),
			heightPt: B(d)
		});
	}
	return n;
}
var dw = /* @__PURE__ */ new Map([
	["pt", 1],
	["in", 72],
	["cm", 72 / 2.54],
	["mm", 72 / 25.4],
	["pc", 12],
	["px", .75]
]);
function fw(e) {
	let t = e === void 0 ? null : /^(-?[\d.]+)\s*([a-z%]*)$/u.exec(e.trim());
	if (!t) return;
	let n = Number(t[1]);
	if (!Number.isFinite(n)) return;
	let r = t[2] === "" ? "pt" : t[2], i = dw.get(r);
	return i === void 0 ? void 0 : n * i;
}
function pw(e) {
	if (!e || typeof e != "object") return;
	let t = e["@_w:val"] ?? e["@_val"];
	return typeof t == "string" ? t : void 0;
}
// src/ream/word/document-parser.ts
var mw = new TextDecoder("utf-8"), hw = (e, t) => Pe(e, void 0, void 0, t, void 0), gw = new ct({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1,
	maxNestedTags: 1e3
}), _w = /* @__PURE__ */ new Set([
	"w:hyperlink",
	"w:sdt",
	"w:sdtContent",
	"w:smartTag",
	"w:fldSimple",
	"w:ins",
	"w:moveTo"
]), vw = { resolveColor: Le };
function yw(e, t = vw, n) {
	let r = N(mw.decode(e)), i = bw(gw.parse(r));
	return i.length === 0 ? [] : Nw(i, t, n);
}
function bw(e) {
	let t = ve(e, ["w:document"]);
	if (!t) return [];
	let n = [];
	for (let e of R(t)) F(e, "w:body") && n.push(...R(e));
	return n;
}
function xw(e) {
	let t = Cw(e);
	if (!t) return;
	let n = R(t).find((e) => F(e, "v:background")), r = (I(t, "color") ?? (n ? I(n, "fillcolor") : void 0))?.replace(/^#/u, "");
	return r !== void 0 && /^[0-9A-Fa-f]{6}$/u.test(r) ? r.toUpperCase() : void 0;
}
function Sw(e, t) {
	let n = Cw(e);
	if (!n || I(n, "color") === void 0) return;
	let r = R(n).find((e) => F(e, "v:background"));
	if (!r) return;
	let i = _e(r, void 0, t);
	return i.kind === "gradient" || i.kind === "picture" ? i : void 0;
}
function Cw(e) {
	let t = gw.parse(N(mw.decode(e))), n = ve(t, ["w:document"]);
	return n ? R(n).find((e) => F(e, "w:background")) : void 0;
}
function ww() {
	return {
		index: [],
		next: 0
	};
}
function Tw(e, t) {
	let n = 0;
	for (; n < e.index.length && e.index[n] < t;) n++;
	return n;
}
var Ew = /* @__PURE__ */ new Set([
	"default",
	"first",
	"even"
]), Dw = {
	pageSize: {
		width: z(12240),
		height: z(15840)
	},
	headers: [],
	footers: []
};
function Ow(e) {
	let t = N(mw.decode(e)), n = bw(gw.parse(t));
	if (n.length === 0) return [];
	let r = [], i = 0, a, o = (e) => {
		for (let t of e) if (F(t, "w:sectPr")) a = kw(t);
		else if (F(t, "w:p")) {
			let e = R(t).find((e) => F(e, "w:pPr")), n = e ? R(e).find((e) => F(e, "w:sectPr")) : void 0;
			i++, n && r.push({
				properties: kw(n),
				endIndex: i
			});
		} else if (F(t, "w:tbl")) i++;
		else if (F(t, "w:sdt")) {
			let e = R(t).find((e) => F(e, "w:sdtContent"));
			o(e ? R(e) : []);
		}
	};
	return o(n), a && r.push({
		properties: a,
		endIndex: i
	}), (r.length === 0 || r[r.length - 1].endIndex < i) && r.push({
		properties: Dw,
		endIndex: i
	}), r;
}
function kw(e) {
	let t = {
		width: z(12240),
		height: z(15840)
	}, n, r = !1, i, a, o, s, c, l, u, d, f, p = [], m = [];
	for (let h of R(e)) if (F(h, "w:pgSz")) {
		let e = H(h, "w"), n = H(h, "h"), r = I(h, "orient");
		e !== void 0 && n !== void 0 && (t = {
			width: z(e),
			height: z(n),
			...r === "portrait" || r === "landscape" ? { orientation: r } : {}
		});
	} else if (F(h, "w:pgMar")) {
		let e = H(h, "top"), t = H(h, "right"), r = H(h, "bottom"), i = H(h, "left"), a = H(h, "header"), o = H(h, "footer"), s = H(h, "gutter");
		n = {
			top: z(e ?? 1440),
			right: z(t ?? 1440),
			bottom: z(r ?? 1440),
			left: z(i ?? 1440),
			...a === void 0 ? {} : { header: z(a) },
			...o === void 0 ? {} : { footer: z(o) },
			...s !== void 0 && s > 0 ? { gutter: z(s) } : {}
		};
	} else if (F(h, "w:headerReference")) jw(h, p);
	else if (F(h, "w:footerReference")) jw(h, m);
	else if (F(h, "w:titlePg")) {
		let e = I(h, "val");
		r = e === void 0 || e === "" || e !== "0" && e !== "false";
	} else if (F(h, "w:lnNumType")) {
		let e = H(h, "countBy") ?? 1, t = H(h, "start") ?? 1, n = H(h, "distance"), r = I(h, "restart");
		o = {
			countBy: e > 0 ? e : 1,
			start: t,
			...n === void 0 ? {} : { distancePt: z(n) },
			restart: r === "newSection" || r === "continuous" ? r : "newPage"
		};
	} else if (F(h, "w:pgNumType")) {
		let e = H(h, "start");
		e !== void 0 && (i = e);
		let t = I(h, "fmt");
		t !== void 0 && ow.has(t) && t !== "decimal" && (a = t);
	} else if (F(h, "w:cols")) s = Aw(h);
	else if (F(h, "w:pgBorders")) {
		let e = tw(h);
		e && (l = {
			borders: e,
			offsetFrom: I(h, "offsetFrom") === "page" ? "page" : "text"
		});
	} else if (F(h, "w:docGrid")) {
		let e = I(h, "type") ?? "default", t = H(h, "linePitch");
		(e === "lines" || e === "linesAndChars") && t !== void 0 && t > 0 && (u = z(t));
	} else if (F(h, "w:type")) {
		let e = I(h, "val");
		c = e === "continuous" || e === "oddPage" || e === "evenPage" ? e : "nextPage";
	} else if (F(h, "w:textDirection")) {
		let e = I(h, "val");
		(e === "tbRl" || e === "btLr") && (d = e);
	} else if (F(h, "w:vAlign")) {
		let e = I(h, "val");
		(e === "center" || e === "bottom" || e === "both") && (f = e);
	}
	return {
		pageSize: t,
		...n ? { margins: n } : {},
		headers: p,
		footers: m,
		...r ? { titlePg: !0 } : {},
		...i === void 0 ? {} : { pageNumberStart: i },
		...a === void 0 ? {} : { pageNumberFormat: a },
		...o ? { lineNumbering: o } : {},
		...s ? { columns: s } : {},
		...c ? { sectionStart: c } : {},
		...l ? { pageBorders: l } : {},
		...u === void 0 ? {} : { gridLinePitchPt: u },
		...d ? { textDirection: d } : {},
		...f ? { verticalAlign: f } : {}
	};
}
function Aw(e) {
	let t = I(e, "sep"), n = t !== void 0 && t !== "0" && t !== "false", r = [];
	for (let t of R(e)) {
		if (!F(t, "w:col")) continue;
		let e = H(t, "w");
		e !== void 0 && r.push({
			widthPt: z(e),
			spacePt: z(H(t, "space") ?? 0)
		});
	}
	let i = H(e, "num"), a = r.length > 0 ? r.length : i ?? 1;
	if (!(a <= 1)) return {
		count: a,
		spacePt: z(H(e, "space") ?? 720),
		...r.length > 0 ? { explicit: r } : {},
		...n ? { separator: !0 } : {}
	};
}
function jw(e, t) {
	let n = I(e, "id");
	if (!n) return;
	let r = I(e, "type") ?? "default", i = Ew.has(r) ? r : "default";
	t.push({
		type: i,
		relationshipId: n
	});
}
function Mw(e, t = vw) {
	let n = gw.parse(N(mw.decode(e))).find((e) => F(e, "w:hdr") || F(e, "w:ftr"));
	return n ? Nw(R(n), t) : [];
}
function Nw(e, t = vw, n, r) {
	let i = [], a = (e) => {
		if (n) for (let t = 0; t < e; t++) n.index.push(n.next);
	}, o, s = !1;
	for (let c of e) if (F(c, "w:br")) I(c, "type") === "page" && (s = !0);
	else if (F(c, "w:bookmarkStart")) {
		let e = I(c, "name");
		e !== void 0 && e !== "" && e !== "_GoBack" && (o ??= []).push(e);
	} else if (F(c, "w:p")) {
		let e = Iw(c, t);
		if (e) i.push(...e), a(e.length);
		else {
			let e = [], n = Rw(c, t, o, e, r), l = s ? {
				...n,
				properties: {
					...n.properties,
					pageBreakBefore: !0
				}
			} : n;
			s = !1, i.push(...e, {
				kind: "paragraph",
				paragraph: l
			}), a(e.length + 1), o = void 0;
		}
		n && n.next++;
	} else if (F(c, "w:tbl")) i.push({
		kind: "table",
		table: HC(c, t)
	}), a(1), n && n.next++;
	else if (F(c, "w:sdt")) {
		let e = R(c).find((e) => F(e, "w:sdtContent"));
		e && i.push(...Nw(R(e), t, n, r));
	}
	return i;
}
var Pw = /* @__PURE__ */ new Set([
	"w:ins",
	"w:moveTo",
	"w:sdt",
	"w:sdtContent",
	"w:smartTag"
]);
function Fw(e, t) {
	for (let n of pe(R(e))) {
		if (F(n, "w:pPr")) continue;
		if (F(n, "w:r")) {
			for (let e of pe(R(n))) F(e, "w:drawing") ? t.drawings.push(e) : F(e, "w:pict") || F(e, "w:object") ? !t.vml && (ce(e, "v:imagedata") ?? ce(e, "v:textpath")) !== void 0 && (t.vml = e) : (F(e, "w:t") && a(e).length > 0 || F(e, "w:tab") || F(e, "w:ptab") || F(e, "w:br") || F(e, "w:noBreakHyphen")) && (t.hasOther = !0);
			continue;
		}
		if (F(n, "m:oMath") || F(n, "m:oMathPara")) {
			t.hasOther = !0;
			continue;
		}
		let e = nT(n);
		e && Pw.has(e) ? Fw(n, t) : e && _w.has(e) && (t.hasOther = !0);
	}
}
function Iw(e, t) {
	let n = {
		hasOther: !1,
		drawings: []
	};
	Fw(e, n);
	let { drawings: r, vml: i } = n;
	if (n.hasOther || r.length === 0 && !i || !i && r.every((e) => R(e).some((e) => F(e, "wp:anchor")))) return null;
	let a = R(e).find((e) => F(e, "w:pPr"));
	if (a && R(a).some((e) => F(e, "w:framePr")) && !r.some((e) => R(e).some((e) => F(e, "wp:anchor")))) return null;
	let o = (e) => Nw(e, t), s = R(e).find((e) => F(e, "w:pPr")), c = s ? TC(PC(s), t.autoSpacingPt, t.themeFonts) : {};
	if (r.length === 0) {
		let e = ke(i, o);
		return !e || e.kind === "image" && t.resolveImage?.(e.imageId) === void 0 ? null : Lw(e, c, t);
	}
	let l = r.map((e) => Te(e, t.resolveColor, o, t.resolveImage, t.resolveChartPart, t.themeLineWidths, t.themeStyles, hw)).filter((e) => e !== null);
	if (l.length > 1 && l.some((e) => !e.float)) return null;
	let u = [];
	for (let e of l) u.push(...Lw(e, c, t) ?? []);
	return u.length > 0 ? u : null;
}
function Lw(e, t, n) {
	if (e.kind === "image") {
		let r = n.resolveImage?.(e.imageId);
		return [{
			kind: "image",
			image: {
				...r ? { resource: r } : {},
				...e.outline ? { outline: e.outline } : {},
				...e.shadow ? { shadow: e.shadow } : {},
				...e.wash ? { wash: e.wash } : {},
				width: e.width,
				height: e.height,
				...e.crop ? { crop: e.crop } : {},
				...e.rotation60k ? { rotation60k: e.rotation60k } : {},
				...e.flipH ? { flipH: !0 } : {},
				...e.flipV ? { flipV: !0 } : {},
				...e.relativeSize ? { relativeSize: e.relativeSize } : {},
				...e.effectExtent ? { effectExtent: e.effectExtent } : {},
				paragraphProperties: t,
				...e.altText ? { altText: e.altText } : {},
				...e.float ? { float: e.float } : {}
			}
		}];
	}
	if (e.kind === "chart") return [{
		kind: "chart",
		chart: {
			chartRelId: e.chartRelId,
			width: e.width,
			height: e.height,
			paragraphProperties: t,
			...e.altText ? { altText: e.altText } : {},
			...e.float ? { float: e.float } : {}
		}
	}];
	if (e.kind === "diagram") {
		let r = n.resolveDiagram?.(e.dmRelId, {
			cx: e.widthEmu,
			cy: e.heightEmu
		});
		if (!r) return n.onLoss?.(be()), null;
		let i = {
			x: 0,
			y: 0,
			cx: e.widthEmu,
			cy: e.heightEmu
		}, a = le(r.spTree, Ne(r.spTree, i), n.resolveColor, void 0, r.resolveImage);
		return [{
			kind: "shape",
			shape: {
				width: se(e.widthEmu),
				height: se(e.heightEmu),
				children: a.map(({ box: e, shape: t }) => ({
					shape: t,
					xPt: se(e.x),
					yPt: se(e.y)
				})),
				geometry: {
					kind: "preset",
					preset: "rect",
					adjust: /* @__PURE__ */ new Map()
				},
				fill: { kind: "none" },
				paragraphProperties: t,
				...e.altText ? { altText: e.altText } : {},
				...e.float ? { float: e.float } : {}
			}
		}];
	}
	return [{
		kind: "shape",
		shape: {
			...e.data,
			paragraphProperties: t,
			...e.altText ? { altText: e.altText } : {},
			...e.float ? { float: e.float } : {}
		}
	}];
}
function Rw(e, t, n, r, i) {
	let a = [...n ?? []];
	for (let t of R(e)) {
		if (!F(t, "w:bookmarkStart")) continue;
		let e = I(t, "name");
		e !== void 0 && e !== "" && e !== "_GoBack" && a.push(e);
	}
	let o = R(e).find((e) => F(e, "w:pPr")), s = TC(o ? PC(o) : void 0, t.autoSpacingPt, t.themeFonts);
	o && R(o).some((e) => F(e, "w:sectPr")) && (s = {
		...s,
		sectionBreak: !0
	});
	let c = R(e).find((e) => F(e, "m:oMathPara"));
	if (c && s.alignment === void 0) {
		let e = R(c).find((e) => F(e, "m:oMathParaPr")), t = e ? R(e).find((e) => F(e, "m:jc")) : void 0, n = I(t, "val"), r = n === "left" ? "left" : n === "right" ? "right" : "center";
		s = {
			...s,
			alignment: r
		};
	}
	let l = zw(e);
	l.length > 0 && (s = {
		...s,
		tabs: [...s.tabs ?? [], ...l]
	});
	let u = [];
	return Yw(e, u, t, void 0, void 0, r, i), {
		properties: s,
		runs: Jw(u),
		...a.length > 0 ? { bookmarks: a } : {}
	};
}
function zw(e) {
	let t = [], n = (e) => {
		for (let r of R(e)) if (F(r, "w:ptab")) {
			let e = I(r, "alignment");
			(e === "center" || e === "right") && t.push({
				positionPt: B(0),
				alignment: e,
				relativeTo: e
			});
		} else (F(r, "w:r") || F(r, "w:hyperlink") || F(r, "w:ins")) && n(r);
	};
	return n(e), t;
}
function Bw(e) {
	let t = /^\s*MACROBUTTON\s+\S+\s(.*)$/su.exec(e)?.[1]?.trimEnd();
	return t !== void 0 && t !== "" ? t : void 0;
}
function Vw(e) {
	let t = Hw(e);
	if (t === "PAGE" || t === "NUMPAGES") return { field: t };
	if (t === "PAGEREF" && e !== void 0) {
		let t = /^\s*PAGEREF\s+(?:"([^"]+)"|([^\s\\]+))(.*)$/isu.exec(e), n = t?.[1] ?? t?.[2];
		return n === void 0 || /\\p\b/iu.test(t?.[3] ?? "") ? void 0 : {
			field: "PAGEREF",
			target: n
		};
	}
}
function Hw(e) {
	if (e !== void 0) return /^\s*([A-Za-z]+)/.exec(e)?.[1]?.toUpperCase();
}
var Uw = "☐", Ww = "☒", Gw = /* @__PURE__ */ new Set([
	"SET",
	"ASK",
	"XE",
	"TC",
	"RD",
	"PRIVATE"
]);
function Kw(e, t, n, r) {
	let i = e[0], a = n ?? e.find((e) => e.href !== void 0)?.href, o = e.find((e) => e.anchor !== void 0)?.anchor;
	return {
		text: e.map((e) => e.text).join(""),
		properties: i?.properties ?? r ?? {},
		field: t.field,
		...t.field === "PAGEREF" ? { fieldTarget: t.target } : {},
		...a === void 0 ? {} : { href: a },
		...o === void 0 ? {} : { anchor: o }
	};
}
function qw(e) {
	let t = R(e), n = (e) => F(e, "w:fldChar") || F(e, "w:instrText");
	if (!t.some(n)) return [e];
	let r = t.filter((e) => F(e, "w:rPr")), i = [], a = null;
	for (let e of t) F(e, "w:rPr") || (n(e) ? (i.push([e]), a = null) : (a || (a = [], i.push(a)), a.push(e)));
	if (i.length <= 1) return [e];
	let o = e[":@"];
	return i.map((e) => ({
		"w:r": [...r, ...e],
		...o === void 0 ? {} : { ":@": o }
	}));
}
function Jw(e) {
	let t = [], n = null;
	for (let r of e) if (r.fldChar === "begin") n ? n.phase === "instr" ? n.depth++ : (t.push(...n.result), n = {
		phase: "instr",
		instr: "",
		result: [],
		depth: 0,
		properties: r.run.properties,
		begin: r.run
	}) : n = {
		phase: "instr",
		instr: "",
		result: [],
		depth: 0,
		...r.checkBox === void 0 ? {} : { checkBox: r.checkBox },
		properties: r.run.properties,
		begin: r.run
	};
	else if (!n) t.push(r.run);
	else if (r.fldChar === "separate") n.depth === 0 && (n.phase = "result");
	else if (r.fldChar === "end") {
		if (n.depth > 0) {
			n.depth--;
			continue;
		}
		let e = Vw(n.instr);
		if (!Gw.has(Hw(n.instr) ?? "")) {
			if (e) {
				let r = Kw(n.result, e, n.begin?.href, n.properties), i = r.anchor ?? n.begin?.anchor;
				t.push(i === void 0 ? r : {
					...r,
					anchor: i
				});
			} else if (n.result.length > 0) t.push(...n.result);
			else {
				let e = Bw(n.instr), r = Hw(n.instr) === "FORMCHECKBOX" && n.checkBox !== void 0 ? n.checkBox ? Ww : Uw : void 0;
				e === void 0 ? r !== void 0 && t.push({
					text: r,
					properties: n.properties ?? {}
				}) : t.push({
					text: e,
					properties: {}
				});
			}
		}
		n = null;
	} else n.phase === "instr" ? r.instrText !== void 0 && (n.instr += r.instrText) : n.result.push(r.run);
	return n && t.push(...n.result), t;
}
function Yw(e, t, n, r, i, a, o) {
	for (let s of R(e)) {
		if (F(s, "w:pPr")) continue;
		if (F(s, "w:commentRangeStart")) {
			let e = I(s, "id");
			e !== void 0 && n.openCommentRanges?.add(e);
			continue;
		}
		if (F(s, "w:commentRangeEnd")) {
			let e = I(s, "id");
			e !== void 0 && n.openCommentRanges?.delete(e);
			continue;
		}
		if (F(s, "w:r") && qw(s).length > 1) {
			Yw({ "w:r-parts": qw(s) }, t, n, r, i, a, o);
			continue;
		}
		if (F(s, "w:r")) {
			let e = eT(s, n, a), c = n.openCommentRanges && n.openCommentRanges.size > 0 ? [...n.openCommentRanges] : void 0;
			for (let n of e.runs) {
				let a = r !== void 0 || i !== void 0 || c !== void 0 || o ? {
					...n,
					...o ? { properties: {
						...o,
						...n.properties
					} } : {},
					...r === void 0 ? {} : { href: r },
					...i === void 0 ? {} : { anchor: i },
					...c === void 0 ? {} : { commentRangeRefs: c }
				} : n;
				t.push({
					run: a,
					...e.fldChar ? { fldChar: e.fldChar } : {},
					...e.instrText === void 0 ? {} : { instrText: e.instrText },
					...e.checkBox === void 0 ? {} : { checkBox: e.checkBox }
				});
			}
			continue;
		}
		if (F(s, "m:oMath")) {
			t.push({ run: {
				text: "",
				properties: {},
				math: FS(s)
			} });
			continue;
		}
		if (F(s, "m:oMathPara")) {
			for (let e of R(s)) F(e, "m:oMath") && t.push({ run: {
				text: "",
				properties: {},
				math: FS(e)
			} });
			continue;
		}
		let e = nT(s);
		if (e === "w:fldSimple") {
			let e = Vw(I(s, "instr"));
			if (e) {
				let c = [];
				Yw(s, c, n, r, i, a, o), t.push({ run: Kw(Jw(c), e, r) });
				continue;
			}
			Yw(s, t, n, r, i, a, o);
		} else if (e && _w.has(e)) {
			let c = r, l = i;
			if (e === "w:hyperlink") {
				let e = I(s, "id"), t = e ? n.resolveHyperlink?.(e) : void 0;
				if (t !== void 0) c = t;
				else {
					let e = I(s, "anchor");
					e !== void 0 && e !== "" && (l = e);
				}
			}
			let u = e === "w:sdt" ? Xw(s, n.themeFonts) ?? o : o;
			Yw(s, t, n, c, l, a, u);
		}
	}
}
function Xw(e, t) {
	let n = R(e).find((e) => F(e, "w:sdtPr")), r = n ? R(n).find((e) => F(e, "w:rPr")) : void 0;
	if (!r) return;
	let i = hC(PC(r), t);
	return Object.keys(i).length > 0 ? i : void 0;
}
var Zw = /* @__PURE__ */ new Map([
	[108, "●"],
	[109, "❍"],
	[110, "■"],
	[113, "❑"],
	[115, "□"],
	[116, "❒"],
	[118, "❖"],
	[167, "▪"],
	[168, "▫"],
	[252, "✔"],
	[253, "✖"],
	[254, "☒"],
	[251, "☑"],
	[224, "⇦"],
	[225, "⇨"],
	[226, "⇧"],
	[227, "⇩"],
	[231, "←"],
	[232, "→"],
	[233, "↑"],
	[234, "↓"],
	[235, "↖"],
	[236, "↗"],
	[237, "↙"],
	[238, "↘"]
]), Qw = /* @__PURE__ */ new Map([
	[34, "∀"],
	[36, "∃"],
	[64, "≅"],
	[92, "∴"],
	[97, "α"],
	[98, "β"],
	[99, "χ"],
	[100, "δ"],
	[101, "ε"],
	[102, "φ"],
	[103, "γ"],
	[104, "η"],
	[105, "ι"],
	[107, "κ"],
	[108, "λ"],
	[109, "μ"],
	[110, "ν"],
	[111, "ο"],
	[112, "π"],
	[113, "θ"],
	[114, "ρ"],
	[115, "σ"],
	[116, "τ"],
	[117, "υ"],
	[119, "ω"],
	[120, "ξ"],
	[121, "ψ"],
	[122, "ζ"],
	[165, "∞"],
	[177, "±"],
	[179, "≥"],
	[180, "×"],
	[183, "•"],
	[184, "÷"],
	[185, "≠"],
	[186, "≡"],
	[187, "≈"],
	[214, "√"],
	[229, "∑"]
]);
function $w(e, t) {
	let n = t === void 0 ? NaN : Number.parseInt(t, 16);
	if (!Number.isFinite(n) || n <= 0) return "";
	let r = n & 255, i = (/wingdings|webdings|zapf/iu.test(e ?? "") ? Zw : /symbol/iu.test(e ?? "") ? Qw : void 0)?.get(r);
	return i === void 0 ? String.fromCodePoint(n) : i;
}
function eT(e, t, n) {
	let r = R(e).find((e) => F(e, "w:rPr")), i = hC(r ? PC(r) : void 0, t.themeFonts), o = pe(R(e)), s = !o.some((e) => F(e, "w:fldChar") || F(e, "w:instrText")), c = [], l = "", u = !1, d = !1, f, p, m, h, g, _, v, y = !1, b = (e) => {
		(l !== "" || f !== void 0 || u || d || g !== void 0 || _ !== void 0 || v !== void 0 || y || e && c.length === 0) && c.push({
			text: l,
			properties: i,
			...f ? { inlineImage: f } : {},
			...u ? { pageBreak: !0 } : {},
			...d ? { columnBreak: !0 } : {},
			...g === void 0 ? {} : { footnoteRef: g },
			..._ === void 0 ? {} : { endnoteRef: _ },
			...v === void 0 ? {} : { commentRef: v },
			...y ? { noteNumber: !0 } : {}
		}), l = "", u = !1, d = !1, f = void 0, g = void 0, _ = void 0, v = void 0, y = !1;
	};
	for (let e of o) if (!F(e, "w:rPr")) {
		if (F(e, "w:fldChar")) {
			let t = I(e, "fldCharType");
			(t === "begin" || t === "separate" || t === "end") && (p = t), t === "begin" && (h = tT(e));
		} else if (F(e, "w:instrText")) m = (m ?? "") + a(e);
		else if (F(e, "w:footnoteReference")) {
			let t = I(e, "id");
			t !== void 0 && (g = t);
		} else if (F(e, "w:endnoteReference")) {
			let t = I(e, "id");
			t !== void 0 && (_ = t);
		} else if (F(e, "w:commentReference")) {
			let t = I(e, "id");
			t !== void 0 && (v = t);
		} else if (F(e, "w:footnoteRef") || F(e, "w:endnoteRef")) y = !0;
		else if (F(e, "w:t")) l += a(e);
		else if (F(e, "w:tab")) l += "	";
		else if (F(e, "w:ptab")) l += "	";
		else if (F(e, "w:br")) {
			let t = I(e, "type"), n = s && (t === "page" || t === "column");
			n && b(!1), t === "page" ? u = !0 : (t === "column" && (d = !0), l += "\n"), n && b(!1);
		} else if (F(e, "w:sym")) l += $w(I(e, "font"), I(e, "char"));
		else if (F(e, "w:noBreakHyphen")) l += "‑";
		else if (F(e, "w:softHyphen")) l += "­";
		else if (F(e, "w:drawing")) {
			let r = Te(e, t.resolveColor, (e) => Nw(e, t), t.resolveImage, t.resolveChartPart, t.themeLineWidths, t.themeStyles, hw);
			if (r?.float && n) n.push(...Lw(r, {}, t) ?? []);
			else if ((r?.kind === "chart" || r?.kind === "shape" || r?.kind === "diagram") && n) n.push(...Lw(r, {}, t) ?? []);
			else if (r && r.kind === "image") {
				let e = t.resolveImage?.(r.imageId);
				f = {
					...e ? { resource: e } : {},
					...r.outline ? { outline: r.outline } : {},
					...r.shadow ? { shadow: r.shadow } : {},
					...r.wash ? { wash: r.wash } : {},
					width: r.width,
					height: r.height,
					...r.crop ? { crop: r.crop } : {},
					...r.rotation60k ? { rotation60k: r.rotation60k } : {},
					...r.flipH ? { flipH: !0 } : {},
					...r.flipV ? { flipV: !0 } : {},
					...r.effectExtent ? { effectExtent: r.effectExtent } : {}
				};
			}
		} else if (F(e, "w:pict") || F(e, "w:object")) {
			let r = ke(e, (e) => Nw(e, t));
			if (r?.float && n) n.push(...Lw(r, {}, t) ?? []);
			else if (r && r.kind === "image") {
				let e = t.resolveImage?.(r.imageId);
				e && (f = {
					resource: e,
					...r.outline ? { outline: r.outline } : {},
					...r.shadow ? { shadow: r.shadow } : {},
					...r.wash ? { wash: r.wash } : {},
					width: r.width,
					height: r.height
				});
			} else r && n && n.push(...Lw(r, {}, t) ?? []);
		}
	}
	return b(!0), {
		runs: c,
		...p ? { fldChar: p } : {},
		...m === void 0 ? {} : { instrText: m },
		...h === void 0 ? {} : { checkBox: h }
	};
}
function tT(e) {
	let t = R(e).find((e) => F(e, "w:ffData")), n = t ? R(t).find((e) => F(e, "w:checkBox")) : void 0;
	if (!n) return;
	let r = (e) => {
		let t = R(n).find((t) => F(t, e));
		if (!t) return;
		let r = I(t, "val");
		return r === void 0 || r === "" || r !== "0" && r !== "false";
	};
	return r("w:checked") ?? r("w:default") ?? !1;
}
function nT(e) {
	for (let t of Object.keys(e)) if (t !== ":@" && t !== "#text") return t;
}
function rT(e, t, n, r = vw) {
	let i = N(mw.decode(e)), a = gw.parse(i), o = ve(a, [t]), s = /* @__PURE__ */ new Map();
	if (!o) return s;
	for (let e of R(o)) {
		if (!F(e, n)) continue;
		let t = I(e, "type");
		if (t !== void 0 && t !== "normal") continue;
		let i = I(e, "id");
		i !== void 0 && s.set(i, Nw(R(e), r));
	}
	return s;
}
function iT(e, t) {
	let n = N(mw.decode(e)), r = gw.parse(n), i = ve(r, ["w:comments"]), a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map();
	if (!i) return {
		comments: a,
		paraIds: o
	};
	for (let e of R(i)) {
		if (!F(e, "w:comment")) continue;
		let n = I(e, "id");
		if (n === void 0) continue;
		let r = I(e, "author"), i = I(e, "initials"), s = I(e, "date");
		a.set(n, {
			content: Nw(R(e), t),
			...r === void 0 ? {} : { author: r },
			...i === void 0 ? {} : { initials: i },
			...s === void 0 ? {} : { date: s }
		});
		let c;
		for (let t of R(e)) {
			if (!F(t, "w:p")) continue;
			let e = Ae(t, "paraId");
			e !== void 0 && (c = e);
		}
		c !== void 0 && o.set(n, c);
	}
	return {
		comments: a,
		paraIds: o
	};
}
function aT(e) {
	let t = gw.parse(N(mw.decode(e))), n = /* @__PURE__ */ new Map(), r = t.find((e) => He(e, "commentsEx"));
	if (!r) return n;
	for (let e of R(r)) {
		if (!He(e, "commentEx")) continue;
		let t = Ae(e, "paraId");
		if (t === void 0) continue;
		let r = Ae(e, "paraIdParent"), i = Ae(e, "done");
		n.set(t, {
			...r === void 0 ? {} : { paraIdParent: r },
			done: i === "1" || i === "true"
		});
	}
	return n;
}
function oT(e, t, n) {
	if (n.size === 0) return e;
	let r = /* @__PURE__ */ new Map();
	for (let [e, n] of t) r.set(n, e);
	let i = /* @__PURE__ */ new Map();
	for (let [a, o] of e) {
		let e = t.get(a), s = e === void 0 ? void 0 : n.get(e);
		if (!s) {
			i.set(a, o);
			continue;
		}
		let c = s.paraIdParent === void 0 ? void 0 : r.get(s.paraIdParent);
		i.set(a, {
			...o,
			...c === void 0 ? {} : { parentId: c },
			...s.done ? { done: !0 } : {}
		});
	}
	return i;
}
function sT(e, t, n = vw) {
	let { comments: r, paraIds: i } = iT(e, n);
	return t ? oT(r, i, aT(t)) : r;
}
function cT(e) {
	let t = gw.parse(N(mw.decode(e))), n = /* @__PURE__ */ new Map(), r = t.find((e) => He(e, "people"));
	if (!r) return n;
	for (let e of R(r)) {
		if (!He(e, "person")) continue;
		let t = Ae(e, "author");
		if (t === void 0) continue;
		let r;
		for (let t of R(e)) {
			if (!He(t, "presenceInfo")) continue;
			let e = Ae(t, "userId");
			e !== void 0 && (r = e);
		}
		r !== void 0 && n.set(t, r);
	}
	return n;
}
function lT(e, t) {
	if (t.size === 0) return e;
	let n = /* @__PURE__ */ new Map();
	for (let [r, i] of e) {
		let e = i.author === void 0 ? void 0 : t.get(i.author);
		n.set(r, e === void 0 ? i : {
			...i,
			authorId: e
		});
	}
	return n;
}
// src/ream/word/styles-parser.ts
var uT = new TextDecoder("utf-8"), dT = new ct({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	textNodeName: "#text",
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
}), fT = /* @__PURE__ */ new Set([
	"paragraph",
	"character",
	"table",
	"numbering"
]);
function pT(e, t) {
	let n = uT.decode(e), r = Q(dT.parse(n)["w:styles"]);
	if (!r) return m;
	let i = Q(r["w:docDefaults"]), a = {}, o = {};
	if (i) {
		let e = Q(i["w:rPrDefault"]);
		e && (a = hC(e["w:rPr"], t));
		let n = Q(i["w:pPrDefault"]);
		n && (o = TC(n["w:pPr"], 0, t));
	}
	let s = /* @__PURE__ */ new Map();
	for (let e of XS(r["w:style"])) {
		let n = Q(e);
		if (!n) continue;
		let r = $(n, "styleId"), i = $(n, "type");
		if (!r || !i || !fT.has(i)) continue;
		let a = i, o = ZS(n["w:basedOn"]), c = $(n, "default") === "1", l = {
			id: r,
			type: a,
			...o ? { basedOn: o } : {},
			isDefault: c,
			runProperties: hC(n["w:rPr"], t),
			paragraphProperties: TC(n["w:pPr"], 0, t),
			...a === "table" ? hT(n, t) : {}
		};
		s.set(r, l);
	}
	return {
		defaultRunProperties: a,
		defaultParagraphProperties: o,
		styles: s
	};
}
var mT = /* @__PURE__ */ new Set([
	"wholeTable",
	"band1Vert",
	"band2Vert",
	"band1Horz",
	"band2Horz",
	"firstCol",
	"lastCol",
	"firstRow",
	"lastRow",
	"nwCell",
	"neCell",
	"swCell",
	"seCell"
]);
function hT(e, t) {
	let n = {}, r = gT(e, t);
	r && (n.tableLayer = r);
	let i = Q(e["w:tblPr"]);
	if (i) {
		let e = ST(i["w:tblStyleRowBandSize"]), t = ST(i["w:tblStyleColBandSize"]);
		e !== void 0 && e > 0 && (n.rowBandSize = e), t !== void 0 && t > 0 && (n.colBandSize = t);
	}
	let a = [];
	for (let n of XS(e["w:tblStylePr"])) {
		let e = Q(n);
		if (!e) continue;
		let r = $(e, "type");
		if (!r || !mT.has(r)) continue;
		let i = gT(e, t);
		i && a.push({
			type: r,
			layer: i
		});
	}
	return a.length > 0 && (n.tableConditions = a), n;
}
function gT(e, t) {
	let n = Q(e["w:tblPr"]), r = Q(e["w:tcPr"]), i = yT(n ? Q(n["w:tblBorders"]) : void 0) ?? yT(r ? Q(r["w:tcBorders"]) : void 0), a = bT(n ? Q(n["w:tblCellMar"]) : void 0), o = n ? Q(n["w:tblInd"]) : void 0, s = o ? $S(o, "w") : void 0, c = o ? $(o, "type") : void 0, l = s !== void 0 && (c === void 0 || c === "dxa") ? z(s) : void 0, u = xT(r ? r["w:shd"] : void 0), d = hC(e["w:rPr"], t), f = TC(e["w:pPr"], 0, t), p = {
		...i ? { borders: i } : {},
		...a ? { cellMargins: a } : {},
		...l === void 0 ? {} : { indentPt: l },
		...u ? { shading: u } : {},
		...Object.keys(d).length > 0 ? { runProperties: d } : {},
		...Object.keys(f).length > 0 ? { paragraphProperties: f } : {}
	};
	return Object.keys(p).length > 0 ? p : void 0;
}
var _T = /* @__PURE__ */ new Set([
	"none",
	"single",
	"double",
	"thick",
	"dotted",
	"dashed",
	"dashSmallGap"
]);
function vT(e) {
	let t = Q(e);
	if (!t) return;
	let n = $(t, "val");
	if (!n || !_T.has(n)) return;
	let r = $(t, "sz"), i = r === void 0 ? NaN : Number(r), a = $(t, "color");
	return {
		style: n,
		...Number.isFinite(i) ? { width: ie(i) } : {},
		...a && a !== "auto" && /^[0-9A-Fa-f]{6}$/.test(a) ? { colorHex: a.toUpperCase() } : {}
	};
}
function yT(e) {
	if (!e) return;
	let t = vT(e["w:top"]), n = vT(e["w:right"] ?? e["w:end"]), r = vT(e["w:bottom"]), i = vT(e["w:left"] ?? e["w:start"]), a = vT(e["w:insideH"]), o = vT(e["w:insideV"]), s = {
		...t ? { top: t } : {},
		...n ? { right: n } : {},
		...r ? { bottom: r } : {},
		...i ? { left: i } : {},
		...a ? { insideH: a } : {},
		...o ? { insideV: o } : {}
	};
	return Object.keys(s).length > 0 ? s : void 0;
}
function bT(e) {
	if (!e) return;
	let t = (e) => {
		let t = Q(e);
		if (!t) return;
		let n = $(t, "w"), r = n === void 0 ? NaN : Number(n);
		return Number.isFinite(r) ? r : void 0;
	}, n = t(e["w:top"]), r = t(e["w:bottom"]), i = t(e["w:left"] ?? e["w:start"]), a = t(e["w:right"] ?? e["w:end"]), o = {
		...n === void 0 ? {} : { top: z(n) },
		...r === void 0 ? {} : { bottom: z(r) },
		...i === void 0 ? {} : { left: z(i) },
		...a === void 0 ? {} : { right: z(a) }
	};
	return Object.keys(o).length > 0 ? o : void 0;
}
function xT(e) {
	let t = Q(e);
	if (!t) return;
	let n = $(t, "fill");
	if (n && n !== "auto" && /^[0-9A-Fa-f]{6}$/.test(n)) return { colorHex: n.toUpperCase() };
}
function ST(e) {
	let t = ZS(e);
	if (t === void 0) return;
	let n = Number(t);
	return Number.isFinite(n) ? n : void 0;
}
// src/ream/word/font-table.ts
var CT = "word/fontTable.xml", wT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/font", TT = {
	Regular: "regular",
	Bold: "bold",
	Italic: "italic",
	BoldItalic: "boldItalic"
};
function ET(e, t) {
	let n = t.replace(/[{}-]/g, "");
	if (n.length !== 32) return e;
	let r = /* @__PURE__ */ new Uint8Array(16);
	for (let e = 0; e < 16; e++) r[e] = parseInt(n.substring(e * 2, e * 2 + 2), 16);
	r.reverse();
	let i = new Uint8Array(e), a = Math.min(32, i.length);
	for (let e = 0; e < a; e++) i[e] = i[e] ^ r[e % 16];
	return i;
}
function DT(e, t) {
	return ET(e, t);
}
function OT(e) {
	let t = new TextDecoder("utf-8").decode(e), n = [], r = t.slice(0, t.lastIndexOf("</w:font>") + 9);
	for (let e of NS(r, "<w:font", !0, kT)) {
		let t = e[1], r = {};
		for (let t of jT(e[2])) {
			let e = TT[t.tag];
			e && (r[e] = {
				rId: t.rId,
				fontKey: t.fontKey
			});
		}
		Object.keys(r).length > 0 && n.push({
			name: t,
			embeds: r
		});
	}
	return n;
}
var kT = /<w:font\b[^>]*\bw:name="([^"]+)"[^>]*>([\s\S]*?)<\/w:font>/y, AT = /<w:embed(Regular|Bold|Italic|BoldItalic)\b/y;
function jT(e) {
	let t = [], n = e.indexOf("<w:embed");
	for (; n >= 0;) {
		AT.lastIndex = n;
		let r = AT.exec(e);
		if (r === null) {
			n = e.indexOf("<w:embed", n + 1);
			continue;
		}
		let i = AT.lastIndex, a = MT(e, i), o = NT(e, i, a);
		if (o) t.push({
			tag: r[1],
			rId: o.rId,
			fontKey: o.fontKey
		}), n = e.indexOf("<w:embed", o.end);
		else if (a < e.length) n = e.indexOf("<w:embed", a + 1);
		else break;
	}
	return t;
}
function MT(e, t) {
	let n = e.indexOf(">", t);
	return n < 0 ? e.length : n;
}
function NT(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i = (t) => {
		if (r.has(t)) return r.get(t);
		let n = e.lastIndexOf(">", t - 1) + 1, i;
		for (let r = e.lastIndexOf("w:fontKey=\"", t - 11); r >= n; r = e.lastIndexOf("w:fontKey=\"", r - 1)) {
			let t = e.indexOf("\"", r + 11);
			if (!MS(e.charCodeAt(r - 1)) && t > r + 11) {
				i = {
					at: r,
					value: e.slice(r + 11, t),
					end: t + 1
				};
				break;
			}
			if (r === 0) break;
		}
		return r.set(t, i), i;
	};
	for (let r = e.lastIndexOf("r:id=\"", n - 6); r >= t; r = e.lastIndexOf("r:id=\"", r - 1)) {
		if (MS(e.charCodeAt(r - 1))) continue;
		let t = e.indexOf("\"", r + 6);
		if (t <= r + 6) continue;
		let a = i(t < n ? n : MT(e, t + 1));
		if (a !== void 0 && a.at > t) return {
			rId: e.slice(r + 6, t),
			fontKey: a.value,
			end: a.end
		};
	}
}
function PT(e) {
	let t = /* @__PURE__ */ new Map(), n = e.getPart(CT);
	if (!n) return t;
	let r = new Map(e.getPartRelationships(CT).map((e) => [e.id, e]));
	for (let i of OT(n)) {
		let n = {};
		for (let t of [
			"regular",
			"bold",
			"italic",
			"boldItalic"
		]) {
			let a = i.embeds[t];
			if (!a) continue;
			let o = r.get(a.rId);
			if (!o || o.type !== wT) continue;
			let s = e.resolveRelatedPart(CT, o);
			if (s) try {
				let e = ET(s.data, a.fontKey), r = (e[0] << 24 | e[1] << 16 | e[2] << 8 | e[3]) >>> 0;
				(r === 65536 || r === 1330926671 || r === 1953658213 || r === 1953784678) && (n[t] = e);
			} catch {}
		}
		if (n.regular) try {
			t.set(i.name.trim().toLowerCase(), P.fromBytes({
				...n,
				regular: n.regular
			}));
		} catch {}
	}
	return t;
}
// src/ream/word/settings-parser.ts
var FT = new TextDecoder("utf-8"), IT = new ct({
	htmlEntities: !0,
	ignoreAttributes: !1,
	attributeNamePrefix: "@_",
	preserveOrder: !0,
	parseAttributeValue: !1,
	parseTagValue: !1,
	trimValues: !1
}), LT = {
	evenAndOddHeaders: !1,
	doNotExpandShiftReturn: !1,
	displayBackgroundShape: !1,
	gutterAtTop: !1
};
function RT(e) {
	let t = FT.decode(e), n = IT.parse(t), r = ve(n, ["w:settings"]);
	if (!r) return LT;
	let i = !1, a = !1, o = !1, s = !1, c;
	for (let e of R(r)) if (F(e, "w:evenAndOddHeaders")) i = zT(e);
	else if (F(e, "w:displayBackgroundShape")) o = zT(e);
	else if (F(e, "w:gutterAtTop")) s = zT(e);
	else if (F(e, "w:compat")) {
		for (let t of R(e)) if (F(t, "w:doNotExpandShiftReturn")) a = zT(t);
		else if (F(t, "w:compatSetting") && I(t, "name") === "compatibilityMode") {
			let e = Number(I(t, "val"));
			Number.isFinite(e) && (c = e);
		}
	}
	return {
		evenAndOddHeaders: i,
		doNotExpandShiftReturn: a,
		displayBackgroundShape: o,
		gutterAtTop: s,
		...c === void 0 ? {} : { compatibilityMode: c }
	};
}
function zT(e) {
	let t = I(e, "val");
	return t === void 0 || t === "" || t !== "0" && t !== "false";
}
// src/ream/word/docx-reader.ts
var BT = "word/styles.xml", VT = "word/footnotes.xml", HT = "word/endnotes.xml", UT = "word/comments.xml", WT = "word/commentsExtended.xml", GT = "word/people.xml", KT = "word/numbering.xml", qT = "word/settings.xml", JT = "docProps/core.xml", YT = "word/document.xml", XT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", ZT = "word/theme/theme1.xml";
function QT(e) {
	let t = Se.open(e), r = t.getMainDocument(), i = dE(t, r.path), a = fE(t, r.path), o = a ? Re(a) : void 0, s = a ? Ee(a) : void 0, c = a ? {
		fills: he(a),
		bgFills: Oe(a),
		effects: Fe(a)
	} : void 0, l = new oe(), u = aE(t, l, r.path), d = cE(t, r.path), f = [], p = t.getPart(qT), h = p ? RT(p) : LT, g = {
		resolveColor: i,
		autoSpacingPt: 14,
		...o && o.length > 0 ? { themeLineWidths: o } : {},
		...c ? { themeStyles: c } : {},
		...s ? { themeFonts: s } : {},
		resolveImage: u,
		resolveHyperlink: d,
		resolveDiagram: tE(t, r.path, l),
		resolveChartPart: uE(t, r.path),
		onLoss: (e) => f.push(e),
		openCommentRanges: /* @__PURE__ */ new Set()
	}, _ = ww(), v = yw(r.data, g, _), y = xw(r.data), b = Sw(r.data, g.resolveImage), x = Ow(r.data).map((e) => ({
		...e,
		endIndex: Tw(_, e.endIndex)
	})), S = t.getPart(BT), C = S ? pT(S, s) : m, w = t.getPart(KT), T = w ? cw(w, aE(t, l, KT), s) : sw, E = (e) => ({
		resolveColor: i,
		...s ? { themeFonts: s } : {},
		resolveImage: aE(t, l, e),
		resolveHyperlink: cE(t, e)
	}), D = t.getPart(VT), O = D ? rT(D, "w:footnotes", "w:footnote", E(VT)) : void 0, k = t.getPart(HT), A = k ? rT(k, "w:endnotes", "w:endnote", E(HT)) : void 0, j = t.getPart(UT), te = t.getPart(WT), M = t.getPart(GT), N = j ? sT(j, te, E(UT)) : void 0;
	N && M && (N = lT(N, cT(M)));
	let P = pE(x.length > 0 ? x.map((e) => ({
		...e,
		properties: h.evenAndOddHeaders ? {
			...e.properties,
			evenAndOddHeaders: !0
		} : e.properties
	})) : [{
		properties: h.evenAndOddHeaders ? {
			...Dw,
			evenAndOddHeaders: !0
		} : Dw,
		endIndex: v.length
	}]), ne = mE(t, P, g, l, r.path), re = lE(t, i, hE(t, P, r.path)), ie = PT(t), ae = t.getPart(JT), se = eE(ae ? n(ae) : void 0), ce = gE(S, r.data);
	return {
		doc: {
			kind: "flow",
			body: ee(ep(Va(v, C), T, C), C),
			sections: P,
			styles: C,
			numbering: T,
			...O && O.size > 0 ? { footnotes: oE(O, C, T) } : {},
			...A && A.size > 0 ? { endnotes: oE(A, C, T) } : {},
			...N && N.size > 0 ? { comments: sE(N, C, T) } : {},
			headersFooters: We(np(ne, T, C), C),
			charts: re,
			resources: l,
			...ie.size > 0 ? { embeddedFonts: ie } : {},
			...se ? { info: se } : {},
			...ce ? { language: ce } : {},
			...h.doNotExpandShiftReturn ? { doNotExpandShiftReturn: !0 } : {},
			...h.displayBackgroundShape && b ? { pageBackgroundFill: b } : {},
			...h.displayBackgroundShape && y ? { pageBackgroundColorHex: y } : {},
			...h.gutterAtTop ? { gutterAtTop: !0 } : {},
			...h.compatibilityMode === void 0 ? {} : { compatibilityMode: h.compatibilityMode },
			typesetBy: "word"
		},
		losses: f
	};
}
var $T = {
	id: "docx",
	produces: "flow",
	supports: /* @__PURE__ */ new Set([
		L.text,
		L.tables,
		L.tablesNested,
		L.lists,
		L.sections,
		L.headersFooters,
		L.images,
		L.shapes,
		L.charts,
		L.math,
		L.rtl,
		L.trackedChanges,
		L.fontsEmbedding
	]),
	sniff: (e) => e[0] === 80 && e[1] === 75 && (w(e, "word/document.xml") || w(e, "word/styles.xml") || w(e, "word/_rels/")),
	read: (e) => QT(e)
};
function eE(e) {
	if (e) return {
		...e.title ? { title: e.title } : {},
		...e.creator ? { author: e.creator } : {},
		...e.subject ? { subject: e.subject } : {},
		...e.keywords ? { keywords: e.keywords } : {},
		...e.created ? { creationDate: e.created } : {},
		...e.modified ? { modificationDate: e.modified } : {}
	};
}
function tE(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	return (i, a) => {
		let o = `${i}|${a.cx}x${a.cy}`;
		if (r.has(o)) return r.get(o);
		let s, c = e.getPartRelationships(t).find((e) => e.id === i), l = c ? e.resolveRelatedPart(t, c) : void 0;
		if (l) {
			let r = e.getPartRelationships(l.path).find((e) => e.type.endsWith("/diagramDrawing")), i = r ? e.resolveRelatedPart(l.path, r) : iE(e, t, l.path), o = i ? g(i.data, Ie) : void 0;
			if (o && i) s = {
				spTree: o,
				resolveImage: aE(e, n, i.path)
			};
			else {
				let n = ae({
					data: l.data,
					layout: rE(e, t, l.path, "/diagramLayout"),
					colors: rE(e, t, l.path, "/diagramColors")
				}, a, Ie);
				n && (s = { spTree: n });
			}
		}
		return r.set(o, s), s;
	};
}
function nE(e) {
	let t = e.lastIndexOf(".");
	if (t < 0 || t === e.length - 1) return "";
	let n = t;
	for (; n > 0 && e.charCodeAt(n - 1) >= 48 && e.charCodeAt(n - 1) <= 57;) n--;
	return e.slice(n, t);
}
function rE(e, t, n, r) {
	let i = e.getPartRelationships(n).find((e) => e.type.endsWith(r));
	if (i) return e.resolveRelatedPart(n, i)?.data;
	let a = nE(n), o = e.getPartRelationships(t).filter((e) => e.type.endsWith(r)), s = o.find((e) => nE(e.target) === a) ?? (o.length === 1 ? o[0] : void 0);
	return s ? e.resolveRelatedPart(t, s)?.data : void 0;
}
function iE(e, t, n) {
	let r = e.getPartRelationships(t).filter((e) => e.type.endsWith("/diagramDrawing"));
	if (r.length === 0) return;
	let i = nE(n), a = r.find((e) => nE(e.target) === i) ?? (r.length === 1 ? r[0] : void 0);
	return a ? e.resolveRelatedPart(t, a) : void 0;
}
function aE(e, t, n = YT) {
	let r = /* @__PURE__ */ new Map();
	for (let t of e.getPartRelationships(n)) {
		if (!b(t.type, "image")) continue;
		let i = e.resolveRelatedPart(n, t);
		i && r.set(t.id, i.data);
	}
	let i = /* @__PURE__ */ new Map();
	return (e) => {
		if (i.has(e)) return i.get(e);
		let n = r.get(e), a = n ? t.put(n) : void 0;
		return i.set(e, a), a;
	};
}
function oE(e, t, n) {
	for (let n of e.values()) Va(n, t);
	return We(np(e, n), t);
}
function sE(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let [t, n] of e) r.set(t, [...n.content]);
	let i = oE(r, t, n), a = /* @__PURE__ */ new Map();
	for (let [t, n] of e) a.set(t, {
		...n,
		content: i.get(t) ?? n.content
	});
	return a;
}
function cE(e, t = YT) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e.getPartRelationships(t)) r.type === XT && r.targetMode === "External" && n.set(r.id, r.target);
	return (e) => n.get(e);
}
function lE(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of n) for (let n of e.getPartRelationships(i)) {
		if (!b(n.type, "chart")) continue;
		let a = e.resolveRelatedPart(i, n);
		if (!a || r.has(a.path)) continue;
		let o = re(a.data, t);
		o && r.set(a.path, E(o, e, a.path, t));
	}
	return r;
}
function uE(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e.getPartRelationships(t)) {
		if (!b(r.type, "chart")) continue;
		let i = e.resolveRelatedPart(t, r);
		i && n.set(r.id, i.path);
	}
	return (e) => n.get(e);
}
function dE(t, n) {
	let r = fE(t, n);
	if (!r) return De(e);
	let i = new Map(e);
	for (let [e, t] of de(r)) i.set(e, t);
	return De(i);
}
function fE(e, t) {
	for (let n of e.getPartRelationships(t)) {
		if (!b(n.type, "theme")) continue;
		let r = e.resolveRelatedPart(t, n);
		if (r) return r.data;
	}
	return e.getPart(ZT);
}
function pE(e) {
	let t = [], n = [], r = [], i = !1;
	for (let a of e) {
		let e = a.properties, o = e.headers.length === 0 && e.footers.length === 0;
		n = e.headers.length > 0 ? e.headers : n, r = e.footers.length > 0 ? e.footers : r, i = o ? i : e.titlePg ?? !1, t.push(n === e.headers && r === e.footers && i === (e.titlePg ?? !1) ? a : {
			...a,
			properties: {
				...e,
				headers: n,
				footers: r,
				...i ? { titlePg: !0 } : {}
			}
		});
	}
	return t;
}
function mE(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let t of e.properties.headers) a.add(t.relationshipId);
		for (let t of e.properties.footers) a.add(t.relationshipId);
	}
	if (a.size === 0) return /* @__PURE__ */ new Map();
	let o = e.getPartRelationships(i);
	if (o.length === 0) return /* @__PURE__ */ new Map();
	let s = /* @__PURE__ */ new Map();
	for (let t of o) {
		if (!a.has(t.id) || !b(t.type, "header") && !b(t.type, "footer")) continue;
		let o = e.resolveRelatedPart(i, t);
		if (!o) continue;
		let c = {
			resolveColor: n.resolveColor,
			resolveImage: aE(e, r, o.path),
			resolveHyperlink: cE(e, o.path),
			resolveChartPart: uE(e, o.path),
			...n.themeLineWidths ? { themeLineWidths: n.themeLineWidths } : {},
			...n.themeStyles ? { themeStyles: n.themeStyles } : {}
		};
		s.set(t.id, Mw(o.data, c));
	}
	return s;
}
function hE(e, t, n) {
	let r = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let t of e.properties.headers) r.add(t.relationshipId);
		for (let t of e.properties.footers) r.add(t.relationshipId);
	}
	let i = [n];
	for (let t of e.getPartRelationships(n)) {
		if (!r.has(t.id) || !b(t.type, "header") && !b(t.type, "footer")) continue;
		let a = e.resolveRelatedPart(n, t);
		a && i.push(a.path);
	}
	return i;
}
function gE(e, t) {
	let n = new TextDecoder();
	for (let r of [e, t]) {
		if (!r) continue;
		let e = PS(n.decode(r), "<w:lang", !0, /<w:lang\b[^>]*\bw:val="([^"]+)"/y);
		if (e?.[1]) return e[1];
	}
}
export { Gi as $, il as A, Ho as B, Mb as C, Bu as D, td as E, _s as F, so as G, ss as H, ps as I, io as J, oo as K, gs as L, bs as M, xs as N, sl as O, vs as P, Yi as Q, qo as R, zb as S, Of as T, rs as U, is as V, co as W, $i as X, Ya as Y, ea as Z, bx as _, NS as a, hx as b, Gx as c, Ux as d, St as et, Wx as f, _x as g, vx as h, oC as i, nl as j, ol as k, Bx as l, Sx as m, QT as n, CS as o, yx as p, ro as q, DT as r, SS as s, $T as t, Hx as u, wx as v, Hm as w, Rb as x, Cx as y, ds as z };

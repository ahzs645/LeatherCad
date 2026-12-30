// src/ream/core/crypto/primitives.ts
function e(e, t) {
	let n = /* @__PURE__ */ new Uint8Array(256);
	for (let e = 0; e < 256; e++) n[e] = e;
	let r = 0;
	for (let t = 0; t < 256; t++) r = r + n[t] + e[t % e.length] & 255, [n[t], n[r]] = [n[r], n[t]];
	let i = new Uint8Array(t.length), a = 0, o = 0;
	for (let e = 0; e < t.length; e++) a = a + 1 & 255, o = o + n[a] & 255, [n[a], n[o]] = [n[o], n[a]], i[e] = t[e] ^ n[n[a] + n[o] & 255];
	return i;
}
var t = [
	7,
	12,
	17,
	22,
	7,
	12,
	17,
	22,
	7,
	12,
	17,
	22,
	7,
	12,
	17,
	22,
	5,
	9,
	14,
	20,
	5,
	9,
	14,
	20,
	5,
	9,
	14,
	20,
	5,
	9,
	14,
	20,
	4,
	11,
	16,
	23,
	4,
	11,
	16,
	23,
	4,
	11,
	16,
	23,
	4,
	11,
	16,
	23,
	6,
	10,
	15,
	21,
	6,
	10,
	15,
	21,
	6,
	10,
	15,
	21,
	6,
	10,
	15,
	21
], n = Array.from({ length: 64 }, (e, t) => Math.floor(Math.abs(Math.sin(t + 1)) * 4294967296));
function r(e) {
	let r = e.length, i = (r + 8 >> 6) + 1, a = new Uint8Array(i * 64);
	a.set(e), a[r] = 128;
	let o = r * 8;
	for (let e = 0; e < 4; e++) a[a.length - 8 + e] = o >>> 8 * e & 255;
	let s = 1732584193, c = 4023233417, l = 2562383102, u = 271733878, d = (e, t) => e << t | e >>> 32 - t;
	for (let e = 0; e < a.length; e += 64) {
		let r = Array(16);
		for (let t = 0; t < 16; t++) r[t] = a[e + t * 4] | a[e + t * 4 + 1] << 8 | a[e + t * 4 + 2] << 16 | a[e + t * 4 + 3] << 24;
		let i = s, o = c, f = l, p = u;
		for (let e = 0; e < 64; e++) {
			let a, s;
			e < 16 ? (a = o & f | ~o & p, s = e) : e < 32 ? (a = p & o | ~p & f, s = (5 * e + 1) % 16) : e < 48 ? (a = o ^ f ^ p, s = (3 * e + 5) % 16) : (a = f ^ (o | ~p), s = 7 * e % 16), a = a + i + n[e] + r[s] | 0, i = p, p = f, f = o, o = o + d(a, t[e]) | 0;
		}
		s = s + i | 0, c = c + o | 0, l = l + f | 0, u = u + p | 0;
	}
	let f = /* @__PURE__ */ new Uint8Array(16);
	return [
		s,
		c,
		l,
		u
	].forEach((e, t) => {
		f[t * 4] = e & 255, f[t * 4 + 1] = e >>> 8 & 255, f[t * 4 + 2] = e >>> 16 & 255, f[t * 4 + 3] = e >>> 24 & 255;
	}), f;
}
var i = [
	1116352408,
	1899447441,
	3049323471,
	3921009573,
	961987163,
	1508970993,
	2453635748,
	2870763221,
	3624381080,
	310598401,
	607225278,
	1426881987,
	1925078388,
	2162078206,
	2614888103,
	3248222580,
	3835390401,
	4022224774,
	264347078,
	604807628,
	770255983,
	1249150122,
	1555081692,
	1996064986,
	2554220882,
	2821834349,
	2952996808,
	3210313671,
	3336571891,
	3584528711,
	113926993,
	338241895,
	666307205,
	773529912,
	1294757372,
	1396182291,
	1695183700,
	1986661051,
	2177026350,
	2456956037,
	2730485921,
	2820302411,
	3259730800,
	3345764771,
	3516065817,
	3600352804,
	4094571909,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	1322822218,
	1537002063,
	1747873779,
	1955562222,
	2024104815,
	2227730452,
	2361852424,
	2428436474,
	2756734187,
	3204031479,
	3329325298
];
function a(e) {
	let t = e.length * 8, n = new Uint8Array((e.length + 8 >> 6 << 6) + 64);
	n.set(e), n[e.length] = 128;
	let r = new DataView(n.buffer);
	r.setUint32(n.length - 4, t >>> 0, !1), r.setUint32(n.length - 8, Math.floor(t / 4294967296), !1);
	let i = 1732584193, a = 4023233417, o = 2562383102, s = 271733878, c = 3285377520, l = /* @__PURE__ */ new Uint32Array(80);
	for (let e = 0; e < n.length; e += 64) {
		for (let t = 0; t < 16; t++) l[t] = r.getUint32(e + t * 4, !1);
		for (let e = 16; e < 80; e++) {
			let t = l[e - 3] ^ l[e - 8] ^ l[e - 14] ^ l[e - 16];
			l[e] = t << 1 | t >>> 31;
		}
		let t = i, n = a, u = o, d = s, f = c;
		for (let e = 0; e < 80; e++) {
			let [r, i] = e < 20 ? [n & u | ~n & d, 1518500249] : e < 40 ? [n ^ u ^ d, 1859775393] : e < 60 ? [n & u | n & d | u & d, 2400959708] : [n ^ u ^ d, 3395469782], a = (t << 5 | t >>> 27) + r + f + i + l[e] >>> 0;
			f = d, d = u, u = (n << 30 | n >>> 2) >>> 0, n = t, t = a;
		}
		i = i + t >>> 0, a = a + n >>> 0, o = o + u >>> 0, s = s + d >>> 0, c = c + f >>> 0;
	}
	let u = /* @__PURE__ */ new Uint8Array(20);
	return new DataView(u.buffer).setUint32(0, i, !1), new DataView(u.buffer).setUint32(4, a, !1), new DataView(u.buffer).setUint32(8, o, !1), new DataView(u.buffer).setUint32(12, s, !1), new DataView(u.buffer).setUint32(16, c, !1), u;
}
function o(e) {
	let t = [
		1779033703,
		3144134277,
		1013904242,
		2773480762,
		1359893119,
		2600822924,
		528734635,
		1541459225
	], n = e.length, r = (n + 8 >> 6) + 1, a = new Uint8Array(r * 64);
	a.set(e), a[n] = 128;
	let o = n * 8, s = new DataView(a.buffer);
	s.setUint32(a.length - 4, o >>> 0), s.setUint32(a.length - 8, Math.floor(o / 4294967296));
	let c = (e, t) => e >>> t | e << 32 - t, l = Array(64);
	for (let e = 0; e < a.length; e += 64) {
		for (let t = 0; t < 16; t++) l[t] = s.getUint32(e + t * 4);
		for (let e = 16; e < 64; e++) {
			let t = c(l[e - 15], 7) ^ c(l[e - 15], 18) ^ l[e - 15] >>> 3, n = c(l[e - 2], 17) ^ c(l[e - 2], 19) ^ l[e - 2] >>> 10;
			l[e] = l[e - 16] + t + l[e - 7] + n | 0;
		}
		let [n, r, a, o, u, d, f, p] = t;
		for (let e = 0; e < 64; e++) {
			let t = c(u, 6) ^ c(u, 11) ^ c(u, 25), s = u & d ^ ~u & f, m = p + t + s + i[e] + l[e] | 0, h = (c(n, 2) ^ c(n, 13) ^ c(n, 22)) + (n & r ^ n & a ^ r & a) | 0;
			p = f, f = d, d = u, u = o + m | 0, o = a, a = r, r = n, n = m + h | 0;
		}
		t[0] = t[0] + n | 0, t[1] = t[1] + r | 0, t[2] = t[2] + a | 0, t[3] = t[3] + o | 0, t[4] = t[4] + u | 0, t[5] = t[5] + d | 0, t[6] = t[6] + f | 0, t[7] = t[7] + p | 0;
	}
	let u = /* @__PURE__ */ new Uint8Array(32);
	new DataView(u.buffer).setUint32(0, t[0] >>> 0);
	for (let e = 0; e < 8; e++) new DataView(u.buffer).setUint32(e * 4, t[e] >>> 0);
	return u;
}
var s = [
	4794697086780616226n,
	8158064640168781261n,
	13096744586834688815n,
	16840607885511220156n,
	4131703408338449720n,
	6480981068601479193n,
	10538285296894168987n,
	12329834152419229976n,
	15566598209576043074n,
	1334009975649890238n,
	2608012711638119052n,
	6128411473006802146n,
	8268148722764581231n,
	9286055187155687089n,
	11230858885718282805n,
	13951009754708518548n,
	16472876342353939154n,
	17275323862435702243n,
	1135362057144423861n,
	2597628984639134821n,
	3308224258029322869n,
	5365058923640841347n,
	6679025012923562964n,
	8573033837759648693n,
	10970295158949994411n,
	12119686244451234320n,
	12683024718118986047n,
	13788192230050041572n,
	14330467153632333762n,
	15395433587784984357n,
	489312712824947311n,
	1452737877330783856n,
	2861767655752347644n,
	3322285676063803686n,
	5560940570517711597n,
	5996557281743188959n,
	7280758554555802590n,
	8532644243296465576n,
	9350256976987008742n,
	10552545826968843579n,
	11727347734174303076n,
	12113106623233404929n,
	14000437183269869457n,
	14369950271660146224n,
	15101387698204529176n,
	15463397548674623760n,
	17586052441742319658n,
	1182934255886127544n,
	1847814050463011016n,
	2177327727835720531n,
	2830643537854262169n,
	3796741975233480872n,
	4115178125766777443n,
	5681478168544905931n,
	6601373596472566643n,
	7507060721942968483n,
	8399075790359081724n,
	8693463985226723168n,
	9568029438360202098n,
	10144078919501101548n,
	10430055236837252648n,
	11840083180663258601n,
	13761210420658862357n,
	14299343276471374635n,
	14566680578165727644n,
	15097957966210449927n,
	16922976911328602910n,
	17689382322260857208n,
	500013540394364858n,
	748580250866718886n,
	1242879168328830382n,
	1977374033974150939n,
	2944078676154940804n,
	3659926193048069267n,
	4368137639120453308n,
	4836135668995329356n,
	5532061633213252278n,
	6448918945643986474n,
	6902733635092675308n,
	7801388544844847127n
], c = /* @__PURE__ */ new Int32Array(80), l = /* @__PURE__ */ new Int32Array(80);
for (let e = 0; e < 80; e++) c[e] = Number(s[e] >> 32n & 4294967295n) | 0, l[e] = Number(s[e] & 4294967295n) | 0;
function u(e, t, n) {
	let r = /* @__PURE__ */ new Int32Array(8), i = /* @__PURE__ */ new Int32Array(8);
	for (let t = 0; t < 8; t++) r[t] = Number(e[t] >> 32n & 4294967295n) | 0, i[t] = Number(e[t] & 4294967295n) | 0;
	let a = t.length, o = (a + 16 >> 7) + 1, s = new Uint8Array(o * 128);
	s.set(t), s[a] = 128;
	let u = new DataView(s.buffer), d = a * 8;
	u.setUint32(s.length - 4, d >>> 0, !1), u.setUint32(s.length - 8, Math.floor(d / 4294967296), !1);
	let f = /* @__PURE__ */ new Int32Array(80), p = /* @__PURE__ */ new Int32Array(80);
	for (let e = 0; e < s.length; e += 128) {
		for (let t = 0; t < 16; t++) f[t] = u.getInt32(e + t * 8, !1), p[t] = u.getInt32(e + t * 8 + 4, !1);
		for (let e = 16; e < 80; e++) {
			let t = f[e - 15], n = p[e - 15], r = (t >>> 1 | n << 31) ^ (t >>> 8 | n << 24) ^ t >>> 7, i = (n >>> 1 | t << 31) ^ (n >>> 8 | t << 24) ^ (n >>> 7 | t << 25), a = f[e - 2], o = p[e - 2], s = (a >>> 19 | o << 13) ^ (o >>> 29 | a << 3) ^ a >>> 6, c = (o >>> 19 | a << 13) ^ (a >>> 29 | o << 3) ^ (o >>> 6 | a << 26), l = (p[e - 16] >>> 0) + (i >>> 0), u = (f[e - 16] >>> 0) + (r >>> 0) + +(l > 4294967295);
			l = (l >>> 0) + (p[e - 7] >>> 0), u = u + (f[e - 7] >>> 0) + +(l > 4294967295), l = (l >>> 0) + (c >>> 0), u = u + (s >>> 0) + +(l > 4294967295), f[e] = u | 0, p[e] = l | 0;
		}
		let t = r[0], n = i[0], a = r[1], o = i[1], s = r[2], d = i[2], m = r[3], h = i[3], g = r[4], _ = i[4], v = r[5], y = i[5], b = r[6], x = i[6], S = r[7], C = i[7];
		for (let e = 0; e < 80; e++) {
			let r = (g >>> 14 | _ << 18) ^ (g >>> 18 | _ << 14) ^ (_ >>> 9 | g << 23), i = (_ >>> 14 | g << 18) ^ (_ >>> 18 | g << 14) ^ (g >>> 9 | _ << 23), u = g & v ^ ~g & b, w = _ & y ^ ~_ & x, T = (t >>> 28 | n << 4) ^ (n >>> 2 | t << 30) ^ (n >>> 7 | t << 25), E = (n >>> 28 | t << 4) ^ (t >>> 2 | n << 30) ^ (t >>> 7 | n << 25), D = t & a ^ t & s ^ a & s, O = n & o ^ n & d ^ o & d, k = (C >>> 0) + (i >>> 0), A = (S >>> 0) + (r >>> 0) + +(k > 4294967295);
			k = (k >>> 0) + (w >>> 0), A = A + (u >>> 0) + +(k > 4294967295), k = (k >>> 0) + (l[e] >>> 0), A = A + (c[e] >>> 0) + +(k > 4294967295), k = (k >>> 0) + (p[e] >>> 0), A = A + (f[e] >>> 0) + +(k > 4294967295);
			let j = A | 0, M = k | 0, N = (E >>> 0) + (O >>> 0), P = (T >>> 0) + (D >>> 0) + +(N > 4294967295) | 0, F = N | 0;
			S = b, C = x, b = v, x = y, v = g, y = _, k = (h >>> 0) + (M >>> 0), g = (m >>> 0) + (j >>> 0) + +(k > 4294967295) | 0, _ = k | 0, m = s, h = d, s = a, d = o, a = t, o = n, k = (M >>> 0) + (F >>> 0), t = (j >>> 0) + (P >>> 0) + +(k > 4294967295) | 0, n = k | 0;
		}
		let w = (e, t, n) => {
			let a = (i[e] >>> 0) + (n >>> 0);
			r[e] = (r[e] >>> 0) + (t >>> 0) + +(a > 4294967295) | 0, i[e] = a | 0;
		};
		w(0, t, n), w(1, a, o), w(2, s, d), w(3, m, h), w(4, g, _), w(5, v, y), w(6, b, x), w(7, S, C);
	}
	let m = /* @__PURE__ */ new Uint8Array(64), h = new DataView(m.buffer);
	for (let e = 0; e < 8; e++) h.setInt32(e * 8, r[e], !1), h.setInt32(e * 8 + 4, i[e], !1);
	return m.slice(0, n);
}
function d(e) {
	return u([
		7640891576956012808n,
		13503953896175478587n,
		4354685564936845355n,
		11912009170470909681n,
		5840696475078001361n,
		11170449401992604703n,
		2270897969802886507n,
		6620516959819538809n
	], e, 64);
}
function f(e) {
	return u([
		14680500436340154072n,
		7105036623409894663n,
		10473403895298186519n,
		1526699215303891257n,
		7436329637833083697n,
		10282925794625328401n,
		15784041429090275239n,
		5167115440072839076n
	], e, 48);
}
var p = m();
function m() {
	let e = /* @__PURE__ */ new Uint8Array(256), t = /* @__PURE__ */ new Uint8Array(256), n = 1;
	for (let r = 0; r < 255; r++) e[r] = n, t[n] = r, n ^= n << 1 ^ (n & 128 ? 283 : 0), n &= 255;
	let r = /* @__PURE__ */ new Uint8Array(256), i = /* @__PURE__ */ new Uint8Array(256);
	for (let n = 0; n < 256; n++) {
		let a = n === 0 ? 0 : e[(255 - t[n]) % 255], o = a, s = a;
		for (let e = 0; e < 4; e++) s = (s << 1 | s >> 7) & 255, o ^= s;
		o ^= 99, r[n] = o, i[o] = n;
	}
	return {
		sbox: r,
		inv: i
	};
}
function h(e, t) {
	let n = 0;
	for (let r = 0; r < 8; r++) {
		t & 1 && (n ^= e);
		let r = e & 128;
		e = e << 1 & 255, r && (e ^= 27), t >>= 1;
	}
	return n;
}
function g(e) {
	let t = e.length / 4, n = 4 * (t + 6 + 1), r = new Uint8Array(n * 4);
	r.set(e);
	let i = 1;
	for (let e = t; e < n; e++) {
		let n = [
			r[(e - 1) * 4],
			r[(e - 1) * 4 + 1],
			r[(e - 1) * 4 + 2],
			r[(e - 1) * 4 + 3]
		];
		if (e % t === 0) {
			let e = n[0];
			n[0] = p.sbox[n[1]] ^ i, n[1] = p.sbox[n[2]], n[2] = p.sbox[n[3]], n[3] = p.sbox[e], i = h(i, 2);
		} else if (t > 6 && e % t === 4) for (let e = 0; e < 4; e++) n[e] = p.sbox[n[e]];
		for (let i = 0; i < 4; i++) r[e * 4 + i] = r[(e - t) * 4 + i] ^ n[i];
	}
	return r;
}
function _(e, t, n, r, i) {
	let a = e.slice(0, 16), o = (e) => {
		for (let n = 0; n < 16; n++) a[n] = a[n] ^ t[e * 16 + n];
	};
	o(n);
	for (let e = n - 1; e >= 1; e--) y(a), v(a), o(e), b(a);
	y(a), v(a), o(0), r.set(a, i);
}
function v(e) {
	for (let t = 0; t < 16; t++) e[t] = p.inv[e[t]];
}
function y(e) {
	let t = e.slice();
	for (let n = 1; n < 4; n++) for (let r = 0; r < 4; r++) e[r * 4 + n] = t[(r - n + 4) % 4 * 4 + n];
}
function b(e) {
	for (let t = 0; t < 4; t++) {
		let n = t * 4, r = e[n], i = e[n + 1], a = e[n + 2], o = e[n + 3];
		e[n] = h(r, 14) ^ h(i, 11) ^ h(a, 13) ^ h(o, 9), e[n + 1] = h(r, 9) ^ h(i, 14) ^ h(a, 11) ^ h(o, 13), e[n + 2] = h(r, 13) ^ h(i, 9) ^ h(a, 14) ^ h(o, 11), e[n + 3] = h(r, 11) ^ h(i, 13) ^ h(a, 9) ^ h(o, 14);
	}
}
function x(e, t, n, r) {
	let i = g(e), a = e.length / 4 + 6, o = Math.floor(n.length / 16), s = new Uint8Array(o * 16), c = t;
	for (let e = 0; e < o; e++) {
		let t = n.subarray(e * 16, e * 16 + 16);
		_(t, i, a, s, e * 16);
		for (let t = 0; t < 16; t++) s[e * 16 + t] = s[e * 16 + t] ^ c[t];
		c = t;
	}
	if (!r || s.length === 0) return s;
	let l = s[s.length - 1];
	return l >= 1 && l <= 16 && l <= s.length ? s.subarray(0, s.length - l) : s;
}
function S(e, t) {
	let n = g(e), r = e.length / 4 + 6, i = Math.floor(t.length / 16), a = new Uint8Array(i * 16);
	for (let e = 0; e < i; e++) _(t.subarray(e * 16, e * 16 + 16), n, r, a, e * 16);
	return a;
}
function C(e, t, n) {
	let r = g(e), i = e.length / 4 + 6, a = Math.floor(n.length / 16), o = new Uint8Array(a * 16), s = t;
	for (let e = 0; e < a; e++) {
		let t = n.slice(e * 16, e * 16 + 16);
		for (let e = 0; e < 16; e++) t[e] = t[e] ^ s[e];
		w(t, r, i, o, e * 16), s = o.subarray(e * 16, e * 16 + 16);
	}
	return o;
}
function w(e, t, n, r, i) {
	let a = e.slice(0, 16), o = (e) => {
		for (let n = 0; n < 16; n++) a[n] = a[n] ^ t[e * 16 + n];
	};
	o(0);
	for (let e = 1; e < n; e++) T(a), E(a), D(a), o(e);
	T(a), E(a), o(n), r.set(a, i);
}
function T(e) {
	for (let t = 0; t < 16; t++) e[t] = p.sbox[e[t]];
}
function E(e) {
	let t = e.slice();
	for (let n = 1; n < 4; n++) for (let r = 0; r < 4; r++) e[r * 4 + n] = t[(r + n) % 4 * 4 + n];
}
function D(e) {
	for (let t = 0; t < 4; t++) {
		let n = t * 4, r = e[n], i = e[n + 1], a = e[n + 2], o = e[n + 3];
		e[n] = h(r, 2) ^ h(i, 3) ^ a ^ o, e[n + 1] = r ^ h(i, 2) ^ h(a, 3) ^ o, e[n + 2] = r ^ i ^ h(a, 2) ^ h(o, 3), e[n + 3] = h(r, 3) ^ i ^ a ^ h(o, 2);
	}
}
export { e as a, f as c, r as i, d as l, C as n, a as o, S as r, o as s, x as t };

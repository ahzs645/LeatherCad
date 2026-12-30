// src/ream/core/lzw.ts
function e(e, t) {
	let n = t.earlyChange ?? 1, r = /* @__PURE__ */ new Uint8Array(4096), i = 0, a = (e) => {
		if (i + e.length > t.limit) return !1;
		if (i + e.length > r.length) {
			let t = r.length * 2;
			for (; t < i + e.length;) t *= 2;
			let n = new Uint8Array(t);
			n.set(r.subarray(0, i)), r = n;
		}
		return r.set(e, i), i += e.length, !0;
	}, o = 0, s = 0, c = 0, l = 9, u = () => {
		for (; s < l;) {
			if (c >= e.length) return -1;
			o = (o << 8 | e[c++]) >>> 0, s += 8;
		}
		return s -= l, o >>> s & (1 << l) - 1;
	}, d = Array(4096), f = 258, p = -1, m = () => {
		for (let e = 0; e < 256; e++) d[e] = Uint8Array.of(e);
		f = 258, l = 9, p = -1;
	};
	for (m();;) {
		let e = u();
		if (e < 0 || e === 257) break;
		if (e === 256) {
			m();
			continue;
		}
		if (p < 0) {
			let t = d[e];
			if (!t || !a(t)) break;
			p = e;
			continue;
		}
		let t = d[p], r = e < f ? d[e] : void 0;
		if (r || (r = new Uint8Array(t.length + 1), r.set(t), r[t.length] = t[0]), !a(r)) break;
		if (f < 4096) {
			let e = new Uint8Array(t.length + 1);
			e.set(t), e[t.length] = r[0], d[f++] = e, f + n === 512 ? l = 10 : f + n === 1024 ? l = 11 : f + n === 2048 && (l = 12);
		}
		p = e;
	}
	return r.subarray(0, i);
}
export { e as t };

// src/ream/core/font/binary-reader.ts
var e = class {
	data;
	offset;
	constructor(e, t = 0) {
		this.data = e, this.offset = t;
	}
	seek(e) {
		this.offset = e;
	}
	skip(e) {
		this.offset += e;
	}
	u8() {
		return this.data[this.offset++];
	}
	u16() {
		let e = this.data, t = this.offset;
		return this.offset += 2, e[t] << 8 | e[t + 1];
	}
	i16() {
		let e = this.u16();
		return e >= 32768 ? e - 65536 : e;
	}
	u32() {
		let e = this.data, t = this.offset;
		return this.offset += 4, e[t] * 16777216 + (e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3]);
	}
	i32() {
		let e = this.u32();
		return e >= 2147483648 ? e - 4294967296 : e;
	}
	tag() {
		let e = this.data, t = this.offset;
		return this.offset += 4, String.fromCharCode(e[t], e[t + 1], e[t + 2], e[t + 3]);
	}
};
// src/ream/core/font/cmap.ts
function t(t) {
	let i = new e(t);
	i.u16();
	let a = i.u16();
	if (4 + a * 8 > t.length) throw Error("Truncated cmap directory");
	let o = [];
	for (let n = 0; n < a; n++) {
		let n = i.u16(), r = i.u16(), a = i.u32();
		if (a + 2 > t.length) continue;
		let s = new e(t, a).u16();
		o.push({
			platform: n,
			encoding: r,
			absoluteOffset: a,
			format: s
		});
	}
	let s = [
		{
			platform: 3,
			encoding: 10
		},
		{
			platform: 0,
			encoding: 4
		},
		{
			platform: 0,
			encoding: 6
		},
		{
			platform: 3,
			encoding: 1
		},
		{
			platform: 0,
			encoding: 3
		},
		{
			platform: 0,
			encoding: 1
		},
		{
			platform: 0,
			encoding: 0
		}
	], c;
	for (let e of s) if (c = o.find((t) => t.platform === e.platform && t.encoding === e.encoding), c) break;
	if (c ||= o[0], !c) return () => 0;
	if (c.format === 4) return n(t, c.absoluteOffset);
	if (c.format === 12) return r(t, c.absoluteOffset);
	throw Error(`Unsupported cmap subtable format: ${c.format}`);
}
function n(t, n) {
	let r = new e(t, n);
	r.u16(), r.u16(), r.u16();
	let i = r.u16() >> 1;
	if (r.skip(6), n + 16 + i * 8 > t.length) throw Error("Truncated cmap segments");
	let a = new Uint16Array(i);
	for (let e = 0; e < i; e++) a[e] = r.u16();
	r.u16();
	let o = new Uint16Array(i);
	for (let e = 0; e < i; e++) o[e] = r.u16();
	let s = new Int16Array(i);
	for (let e = 0; e < i; e++) s[e] = r.i16();
	let c = r.offset, l = new Uint16Array(i);
	for (let e = 0; e < i; e++) l[e] = r.u16();
	return (n) => {
		if (n > 65535) return 0;
		let r = 0, u = i;
		for (; r < u;) {
			let e = r + u >>> 1;
			a[e] < n ? r = e + 1 : u = e;
		}
		if (r === i || o[r] > n) return 0;
		if (l[r] === 0) return n + s[r] & 65535;
		let d = c + r * 2 + l[r] + (n - o[r]) * 2;
		if (d + 2 > t.length) return 0;
		let f = new e(t, d).u16();
		return f === 0 ? 0 : f + s[r] & 65535;
	};
}
function r(t, n) {
	let r = new e(t, n);
	r.u16(), r.u16(), r.u32(), r.u32();
	let i = r.u32();
	if (!Number.isFinite(i) || n + 16 + i * 12 > t.length) throw Error("Truncated cmap groups");
	let a = new Uint32Array(i), o = new Uint32Array(i), s = new Uint32Array(i);
	for (let e = 0; e < i; e++) a[e] = r.u32(), o[e] = r.u32(), s[e] = r.u32();
	return (e) => {
		let t = 0, n = i - 1;
		for (; t <= n;) {
			let r = t + n >>> 1;
			if (e < a[r]) n = r - 1;
			else if (e > o[r]) t = r + 1;
			else return s[r] + (e - a[r]);
		}
		return 0;
	};
}
export { e as n, t };

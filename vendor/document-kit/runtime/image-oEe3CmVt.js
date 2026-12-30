// src/model/image.ts
var e = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
];
function t(t) {
	if (t.length < 24 || e.some((e, n) => t[n] !== e)) return null;
	let n = new DataView(t.buffer, t.byteOffset, t.byteLength);
	return {
		format: "png",
		width: n.getUint32(16),
		height: n.getUint32(20)
	};
}
function n(e) {
	if (e.length < 4 || e[0] !== 255 || e[1] !== 216) return null;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = 2;
	for (; n + 4 <= e.length;) {
		if (e[n] !== 255) {
			n += 1;
			continue;
		}
		let r = e[n + 1] ?? 0;
		if (r === 255) {
			n += 1;
			continue;
		}
		if (r === 1 || r >= 208 && r <= 216) {
			n += 2;
			continue;
		}
		if (r === 217 || r === 218) return null;
		let i = t.getUint16(n + 2);
		if (r >= 192 && r <= 207 && r !== 196 && r !== 200 && r !== 204) return n + 9 > e.length ? null : {
			format: "jpeg",
			height: t.getUint16(n + 5),
			width: t.getUint16(n + 7)
		};
		if (i < 2) return null;
		n += 2 + i;
	}
	return null;
}
function r(e) {
	let r = t(e) ?? n(e);
	return r && r.width > 0 && r.height > 0 ? r : null;
}
function i(e) {
	let t = e.format && e.width && e.height ? null : r(e.bytes), n = e.format ?? t?.format, i = e.width ?? t?.width, a = e.height ?? t?.height;
	if (!n || !i || !a) throw Error("document-kit: a picture is not a PNG or JPEG whose size can be read; give its format and size");
	return {
		format: n,
		width: i,
		height: a
	};
}
var a = 72 / 96;
function o(e, t, n = !1) {
	let r = {
		width: e.width * a,
		height: e.height * a
	}, i = [t.width === void 0 ? Infinity : t.width / r.width];
	i.push(t.height === void 0 ? Infinity : t.height / r.height);
	let o = Math.min(...i);
	return Number.isFinite(o) || (o = 1), n || (o = Math.min(o, 1)), {
		width: r.width * o,
		height: r.height * o
	};
}
export { i, o as n, r, a as t };

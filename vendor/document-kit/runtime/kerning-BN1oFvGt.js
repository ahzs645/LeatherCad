// src/model/lineHeight.ts
var e = 1584, t = (e, t) => {
	throw Error(`document-kit: the line height ${JSON.stringify(e)} ${t}`);
};
function n(n) {
	if (typeof n == "number") return (!Number.isFinite(n) || n <= 0 || n > 132) && t(n, "is not a multiple of single spacing from more than 0 to 132"), {
		rule: "multiple",
		value: n
	};
	if (typeof n != "object" || !n || Array.isArray(n)) return t(n, "is neither a multiple nor { exact } or { atLeast } in points");
	let r = Object.keys(n).filter((e) => n[e] !== void 0);
	if (r.length !== 1 || r[0] !== "exact" && r[0] !== "atLeast") return t(n, "takes one of exact or atLeast, in points");
	let i = r[0], a = n[i];
	return (typeof a != "number" || !Number.isFinite(a) || a <= 0 || a > e) && t(n, `needs a number of points from more than 0 to ${e}`), {
		rule: i,
		value: a
	};
}
var r = (e) => e !== void 0 && typeof e == "object", i = 1638;
function a(e) {
	if (e === !0) return 1;
	if (e === !1) return 0;
	if (typeof e != "number" || !Number.isFinite(e) || e < 0 || e > i) throw Error(`document-kit: the kerning ${JSON.stringify(e)} is not true, false or a size in points from 0 to ${i}`);
	return e;
}
function o(e, t) {
	let n = a(e);
	return n === 0 ? !1 : t === void 0 || t >= n;
}
export { n as i, o as n, r, a as t };

import { h as e, m as t, p as n, t as r, u as i, v as a } from "./document-CN5_WE3A.js";
import { Unzlib as o } from "fflate";
// src/layout/pdfAttachments.ts
var s = 67108864, c = 32, l = 1e4;
function u(t, n = {}) {
	if (!(t instanceof Uint8Array) || !d(t)) throw Error("Not a PDF file.");
	let i = r.parse(t, n.password ?? ""), o = n.maxBytes ?? s, u = n.names ? new Set(n.names) : null, m = i.catalog, h = [], g = /* @__PURE__ */ new Set(), _ = (e, t) => {
		let n = i.resolve(t);
		!(n instanceof Map) || g.has(n) || h.length >= l || (g.add(n), h.push({
			key: e,
			spec: n
		}));
	}, v = i.resolve(m.get("Names") ?? !1), y = v instanceof Map ? i.resolve(v.get("EmbeddedFiles") ?? !1) : void 0, b = /* @__PURE__ */ new Set(), x = (e, t) => {
		let n = i.resolve(e);
		if (!(n instanceof Map) || b.has(n) || t > c) return;
		b.add(n);
		let r = i.resolve(n.get("Names") ?? !1);
		if (Array.isArray(r)) for (let e = 0; e + 1 < r.length; e += 2) _(f(i.resolve(r[e])), r[e + 1]);
		let a = i.resolve(n.get("Kids") ?? !1);
		if (Array.isArray(a)) for (let e of a) x(e, t + 1);
	};
	y && x(y, 0);
	let S = i.resolve(m.get("AF") ?? !1);
	if (Array.isArray(S)) for (let e of S) _(void 0, e);
	let C = [];
	for (let { key: t, spec: n } of h) {
		let r = i.resolve(n.get("EF") ?? !1);
		if (!(r instanceof Map)) continue;
		let s = i.resolve(r.get("UF") ?? r.get("F") ?? !1);
		if (!(s instanceof a)) continue;
		let c = f(i.resolve(n.get("UF") ?? !1)) ?? f(i.resolve(n.get("F") ?? !1)) ?? t;
		if (c === void 0 || u && !u.has(c)) continue;
		let l = i.resolve(s.dict.get("Subtype") ?? !1), d = f(i.resolve(n.get("Desc") ?? !1)), m = i.resolve(n.get("AFRelationship") ?? !1);
		C.push({
			name: c,
			bytes: p(i, s, c, o),
			...l instanceof e ? { mimeType: l.value } : {},
			...d === void 0 ? {} : { description: d },
			...m instanceof e ? { relationship: m.value } : {}
		});
	}
	return C;
}
function d(e) {
	return new TextDecoder("latin1").decode(e.subarray(0, 1024)).includes("%PDF-");
}
function f(e) {
	if (e instanceof t) return i(e.bytes);
	if (typeof e == "string") return i(Uint8Array.from(e, (e) => e.charCodeAt(0) & 255));
}
function p(t, r, i, a) {
	let o = () => /* @__PURE__ */ Error(`The attachment "${i}" is larger than ${a} bytes.`), s = t.resolve(r.dict.get("Filter") ?? !1), c = (Array.isArray(s) ? s : s === !1 || s === n ? [] : [s]).map((e) => t.resolve(e)), l = t.resolve(r.dict.get("DecodeParms") ?? !1);
	if (c.length === 0) {
		if (r.data.byteLength > a) throw o();
		return r.data.slice();
	}
	if (c.length === 1 && c[0] instanceof e && (c[0].value === "FlateDecode" || c[0].value === "Fl") && !(l instanceof Map) && !(Array.isArray(l) && l.some((e) => t.resolve(e) instanceof Map))) return m(r.data, a, o);
	let u = t.streamData(r);
	if (u.byteLength > a) throw o();
	return u;
}
function m(e, t, n) {
	let r = [], i = 0, a = !1, s = new o((e) => {
		if (i += e.byteLength, i > t) throw a = !0, n();
		r.push(e);
	}), c = 1024;
	try {
		for (let t = 0; t < e.byteLength; t += c) s.push(e.subarray(t, Math.min(t + c, e.byteLength)), t + c >= e.byteLength);
	} catch {
		throw a ? n() : /* @__PURE__ */ Error("An attachment in this PDF is damaged and could not be inflated.");
	}
	let l = new Uint8Array(i), u = 0;
	for (let e of r) l.set(e, u), u += e.byteLength;
	return l;
}
export { u as t };

import { t as e } from "./cmap-pNyOW0IX.js";
// src/model/fonts.ts
var t = (e) => e instanceof Uint8Array ? e : new Uint8Array(e), n = (e, t) => String.fromCharCode(...e.subarray(t, t + 4));
function r(e, t) {
	if (e.length < 12) return;
	let r = new DataView(e.buffer, e.byteOffset, e.byteLength), i = r.getUint16(4);
	for (let a = 0; a < i; a += 1) {
		let i = 12 + a * 16;
		if (i + 16 > e.length) return;
		if (n(e, i) !== t) continue;
		let o = r.getUint32(i + 8), s = r.getUint32(i + 12);
		return o + s <= e.length ? {
			offset: o,
			length: s
		} : void 0;
	}
}
var i = /* @__PURE__ */ new WeakMap();
function a(t) {
	let n = i.get(t);
	if (n) return n;
	let a = r(t, "cmap"), o = (e) => 0;
	if (a) try {
		o = e(t.subarray(a.offset, a.offset + a.length));
	} catch {}
	let s = Object.freeze({ has: (e) => Number.isInteger(e) && e >= 0 && e <= 1114111 && o(e) > 0 });
	return i.set(t, s), s;
}
function o(e, t) {
	let n = e.subarray(t.offset, t.offset + t.length);
	if (n.length < 4) return !1;
	let r = n[2], i = (e) => {
		if (e + 2 > n.length) return;
		let t = n[e] << 8 | n[e + 1];
		if (t === 0) return {
			items: [],
			end: e + 2
		};
		let r = n[e + 2];
		if (r < 1 || r > 4) return;
		let i = (t) => {
			let i = 0;
			for (let a = 0; a < r; a += 1) i = i * 256 + n[e + 3 + t * r + a];
			return i;
		}, a = e + 3 + (t + 1) * r - 1, o = [];
		for (let e = 0; e < t; e += 1) o.push([a + i(e), a + i(e + 1)]);
		return {
			items: o,
			end: a + i(t)
		};
	}, a = i(r), o = (a ? i(a.end) : void 0)?.items[0];
	if (!o) return !1;
	for (let e = o[0]; e < o[1] && e < n.length;) {
		let t = n[e];
		if (t === 12) {
			if (n[e + 1] === 30) return !0;
			e += 2;
		} else if (t <= 21) e += 1;
		else if (t === 28) e += 3;
		else if (t === 29) e += 5;
		else if (t === 30) {
			for (e += 1; e < o[1] && (n[e] & 15) != 15 && n[e] >> 4 != 15;) e += 1;
			e += 1;
		} else e += t >= 32 && t <= 246 ? 1 : t >= 247 && t <= 254 ? 2 : 1;
	}
	return !1;
}
function s(e) {
	let i = t(e), a = i.length >= 4 ? n(i, 0) : "", s = "unknown";
	if (a === "ttcf") s = "collection";
	else if (a === "OTTO") {
		let e = r(i, "CFF ");
		s = e && o(i, e) ? "cff-cid" : "cff";
	} else (a === "true" || i[0] === 0 && i[1] === 1 && i[2] === 0 && i[3] === 0) && (s = r(i, "glyf") ? "truetype" : "unknown");
	let c = s === "collection" ? void 0 : r(i, "OS/2");
	if (!c || c.length < 10) return {
		format: s,
		level: "unknown",
		bitmapOnly: !1
	};
	let l = new DataView(i.buffer, i.byteOffset, i.byteLength), u = l.getUint16(c.offset), d = l.getUint16(c.offset + 8), f = d & 15, p;
	return p = f === 0 ? "installable" : (u <= 2 ? f & 8 : f === 8) ? "editable" : (u <= 2 ? f & 4 : f === 4) ? "previewPrint" : f & 2 ? "restricted" : "unknown", {
		format: s,
		fsType: d,
		level: p,
		bitmapOnly: !!(d & 512)
	};
}
function c(e) {
	let t = (e.weight ?? 400) >= 600, n = e.style === "italic";
	return t && n ? "boldItalic" : t ? "bold" : n ? "italic" : "regular";
}
var l = (e) => Math.abs((e.weight ?? 400) - ((e.weight ?? 400) >= 600 ? 700 : 400)), u = (e) => e.trim().toLowerCase();
function d(e) {
	let t = /* @__PURE__ */ new Map(), n = [];
	for (let r of e) {
		if (typeof r.family != "string" || !r.family.trim()) throw Error("document-kit: a font needs a family name");
		let e = u(r.family), i = t.get(e) ?? {
			family: r.family.trim(),
			faces: {}
		};
		t.set(e, i);
		let a = c(r), o = i.faces[a];
		o ? l(r) < l(o) ? (n.push(o), i.faces[a] = r) : n.push(r) : i.faces[a] = r;
	}
	return {
		families: t,
		extra: n
	};
}
var f = {
	installable: "installable embedding",
	editable: "editable embedding",
	previewPrint: "preview & print embedding only",
	restricted: "restricted licence embedding (no embedding)",
	unknown: "no embedding permission it states"
};
function p(e, t) {
	let { families: n, extra: r } = d(e), i = [], a = (e, t, n, r) => ({
		family: e.family.trim(),
		weight: e.weight ?? 400,
		style: e.style ?? "normal",
		slot: c(e),
		format: r.format,
		...r.fsType === void 0 ? {} : { fsType: r.fsType },
		embedded: t,
		reason: n
	});
	for (let n of e) {
		let e = s(n.bytes);
		if (r.includes(n)) {
			i.push(a(n, !1, `another face of "${n.family.trim()}" nearer the ${c(n)} weight fills its slot`, e));
			continue;
		}
		let o = m(e, t);
		o ? i.push(a(n, !1, o, e)) : i.push(a(n, !0, `${e.format === "truetype" ? "TrueType" : "OpenType"} face with ${f[e.level]}; embedded whole, not subset`, e));
	}
	if (t === "docx") for (let [, e] of n) {
		let t = (t) => i.some((n) => n.embedded && n.family === e.family && n.slot === t);
		if (!(t("regular") || t("bold"))) for (let t = 0; t < i.length; t += 1) {
			let n = i[t];
			n.embedded && u(n.family) === u(e.family) && (i[t] = {
				...n,
				embedded: !1,
				reason: `"${e.family}" has no regular or bold face that can be embedded, and Word needs one to read the family`
			});
		}
	}
	return i;
}
function m(e, t) {
	if (e.format === "collection") return "a font collection (.ttc) cannot be embedded; pass its faces one by one";
	if (e.format === "unknown") return "the file is not a TrueType or OpenType font";
	if (t === "docx" && e.format !== "truetype") return "OpenType (CFF) outlines: Word embeds TrueType outlines only; install the font where the document is opened, or supply a TrueType build";
	if (e.fsType === void 0) return "the font has no OS/2 table stating its embedding permission; install it where the document is opened";
	if (e.bitmapOnly) return "the font permits bitmap embedding only";
	if (e.level === "restricted") return "the font forbids embedding (restricted licence)";
	if (e.level === "unknown") return `the font's embedding flags (fsType ${e.fsType}) grant no embedding`;
	if (t === "docx" && e.level === "previewPrint") return "the font permits preview & print embedding only, which an editable Word file cannot use; install it where the document is opened";
}
export { c as a, s as i, a as n, d as o, p as r, u as t };

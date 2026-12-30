// src/model/fonts.ts
var e = (e) => e instanceof Uint8Array ? e : new Uint8Array(e), t = (e, t) => String.fromCharCode(...e.subarray(t, t + 4));
function n(e, n) {
	if (e.length < 12) return;
	let r = new DataView(e.buffer, e.byteOffset, e.byteLength), i = r.getUint16(4);
	for (let a = 0; a < i; a += 1) {
		let i = 12 + a * 16;
		if (i + 16 > e.length) return;
		if (t(e, i) !== n) continue;
		let o = r.getUint32(i + 8), s = r.getUint32(i + 12);
		return o + s <= e.length ? {
			offset: o,
			length: s
		} : void 0;
	}
}
function r(e, t) {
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
function i(i) {
	let a = e(i), o = a.length >= 4 ? t(a, 0) : "", s = "unknown";
	if (o === "ttcf") s = "collection";
	else if (o === "OTTO") {
		let e = n(a, "CFF ");
		s = e && r(a, e) ? "cff-cid" : "cff";
	} else (o === "true" || a[0] === 0 && a[1] === 1 && a[2] === 0 && a[3] === 0) && (s = n(a, "glyf") ? "truetype" : "unknown");
	let c = s === "collection" ? void 0 : n(a, "OS/2");
	if (!c || c.length < 10) return {
		format: s,
		level: "unknown",
		bitmapOnly: !1
	};
	let l = new DataView(a.buffer, a.byteOffset, a.byteLength), u = l.getUint16(c.offset), d = l.getUint16(c.offset + 8), f = d & 15, p;
	return p = f === 0 ? "installable" : (u <= 2 ? f & 8 : f === 8) ? "editable" : (u <= 2 ? f & 4 : f === 4) ? "previewPrint" : f & 2 ? "restricted" : "unknown", {
		format: s,
		fsType: d,
		level: p,
		bitmapOnly: !!(d & 512)
	};
}
function a(e) {
	let t = (e.weight ?? 400) >= 600, n = e.style === "italic";
	return t && n ? "boldItalic" : t ? "bold" : n ? "italic" : "regular";
}
var o = (e) => Math.abs((e.weight ?? 400) - ((e.weight ?? 400) >= 600 ? 700 : 400)), s = (e) => e.trim().toLowerCase();
function c(e) {
	let t = /* @__PURE__ */ new Map(), n = [];
	for (let r of e) {
		if (typeof r.family != "string" || !r.family.trim()) throw Error("document-kit: a font needs a family name");
		let e = s(r.family), i = t.get(e) ?? {
			family: r.family.trim(),
			faces: {}
		};
		t.set(e, i);
		let c = a(r), l = i.faces[c];
		l ? o(r) < o(l) ? (n.push(l), i.faces[c] = r) : n.push(r) : i.faces[c] = r;
	}
	return {
		families: t,
		extra: n
	};
}
var l = {
	installable: "installable embedding",
	editable: "editable embedding",
	previewPrint: "preview & print embedding only",
	restricted: "restricted licence embedding (no embedding)",
	unknown: "no embedding permission it states"
};
function u(e, t) {
	let { families: n, extra: r } = c(e), o = [], u = (e, t, n, r) => ({
		family: e.family.trim(),
		weight: e.weight ?? 400,
		style: e.style ?? "normal",
		slot: a(e),
		format: r.format,
		...r.fsType === void 0 ? {} : { fsType: r.fsType },
		embedded: t,
		reason: n
	});
	for (let n of e) {
		let e = i(n.bytes);
		if (r.includes(n)) {
			o.push(u(n, !1, `another face of "${n.family.trim()}" nearer the ${a(n)} weight fills its slot`, e));
			continue;
		}
		let s = d(e, t);
		s ? o.push(u(n, !1, s, e)) : o.push(u(n, !0, `${e.format === "truetype" ? "TrueType" : "OpenType"} face with ${l[e.level]}; embedded whole, not subset`, e));
	}
	if (t === "docx") for (let [, e] of n) {
		let t = (t) => o.some((n) => n.embedded && n.family === e.family && n.slot === t);
		if (!(t("regular") || t("bold"))) for (let t = 0; t < o.length; t += 1) {
			let n = o[t];
			n.embedded && s(n.family) === s(e.family) && (o[t] = {
				...n,
				embedded: !1,
				reason: `"${e.family}" has no regular or bold face that can be embedded, and Word needs one to read the family`
			});
		}
	}
	return o;
}
function d(e, t) {
	if (e.format === "collection") return "a font collection (.ttc) cannot be embedded; pass its faces one by one";
	if (e.format === "unknown") return "the file is not a TrueType or OpenType font";
	if (t === "docx" && e.format !== "truetype") return "OpenType (CFF) outlines: Word embeds TrueType outlines only; install the font where the document is opened, or supply a TrueType build";
	if (e.fsType === void 0) return "the font has no OS/2 table stating its embedding permission; install it where the document is opened";
	if (e.bitmapOnly) return "the font permits bitmap embedding only";
	if (e.level === "restricted") return "the font forbids embedding (restricted licence)";
	if (e.level === "unknown") return `the font's embedding flags (fsType ${e.fsType}) grant no embedding`;
	if (t === "docx" && e.level === "previewPrint") return "the font permits preview & print embedding only, which an editable Word file cannot use; install it where the document is opened";
}
export { c as a, a as i, u as n, i as r, s as t };

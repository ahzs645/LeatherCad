import { F as e, G as t, H as n, I as r, K as i, L as a, N as o, P as s, W as c, Y as l, Z as u, b as d, k as f, s as p, t as m, w as h, x as g } from "./docx-reader-Cn8_rONe.js";
import { W as _, in as v } from "./pptx-reader-Bqky1fmx.js";
import { a as y, r as b, t as x } from "./fonts-Brbx2xHK.js";
import { createPdfSource as S, openPdfPreview as C } from "./pdf-preview.js";
import { t as w } from "./pdfAttachments-BM-vPnxA.js";
// src/layout/fonts.ts
var T = {
	tinos: "Tinos",
	arimo: "Arimo",
	carlito: "Carlito",
	caladea: "Caladea",
	cousine: "Cousine"
}, E = {
	regular: "Regular",
	bold: "Bold",
	italic: "Italic",
	boldItalic: "BoldItalic"
}, D = Object.keys(T), O = Object.keys(E), k = D.flatMap((e) => O.map((t) => ({
	family: e,
	style: t,
	file: `${T[e]}-${E[t]}.ttf`
})));
function ee(e) {
	let t = n(e);
	return t === "notoserif" ? "tinos" : t;
}
function A(e) {
	return e instanceof Uint8Array ? e : new Uint8Array(e);
}
function j(e) {
	let t = /* @__PURE__ */ new Map(), n = async (t) => {
		let n = k.filter((e) => e.family === t), r = await Promise.all(n.map(async (t) => {
			try {
				let n = await e(t);
				return n ? {
					file: t,
					bytes: A(n)
				} : {
					file: t,
					reason: "not supplied"
				};
			} catch (e) {
				return {
					file: t,
					reason: `the loader failed: ${e instanceof Error ? e.message : String(e)}`
				};
			}
		})), i = {}, a = [];
		for (let e of r) "bytes" in e && e.bytes ? i[e.file.style] = e.bytes : a.push({
			style: e.file.style,
			reason: "reason" in e ? e.reason : "not supplied"
		});
		return i.regular ? {
			faces: {
				regular: i.regular,
				...i.bold ? { bold: i.bold } : {},
				...i.italic ? { italic: i.italic } : {},
				...i.boldItalic ? { boldItalic: i.boldItalic } : {}
			},
			missing: a
		} : { missing: a };
	};
	return {
		kind: "document-kit/font-provider",
		family: (e) => {
			let r = t.get(e);
			if (!r) {
				let i = n(e);
				r = i, t.set(e, i), i.then((n) => {
					n.missing.some((e) => e.reason.startsWith("the loader failed")) && t.get(e) === i && t.delete(e);
				});
			}
			return r;
		}
	};
}
// fonts/DocumentKitCircledNumbers-Bold.ttf?inline
var te = "data:font/ttf;base64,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AAAAAwABBAkAAQA4AJwAAwABBAkAAgAIANQAAwABBAkAAwBCANwAAwABBAkABABCANwAAwABBAkABQAaAR4AAwABBAkABgA8ATgAAwABBAkADQEiAXQAAwABBAkADgA2ApYAAwABBAkBBAAMAswAAwABBAkBCwAIANQAQwBvAHAAeQByAGkAZwBoAHQAIAAyADAAMgAyACAAVABoAGUAIABOAG8AdABvACAAUAByAG8AagBlAGMAdAAgAEEAdQB0AGgAbwByAHMAIAAoAGgAdAB0AHAAcwA6AC8ALwBnAGkAdABoAHUAYgAuAGMAbwBtAC8AbgBvAHQAbwBmAG8AbgB0AHMALwBzAHkAbQBiAG8AbABzACkARABvAGMAdQBtAGUAbgB0ACAASwBpAHQAIABDAGkAcgBjAGwAZQBkACAATgB1AG0AYgBlAHIAcwBCAG8AbABkAEQAbwBjAHUAbQBlAG4AdAAgAEsAaQB0ACAAQwBpAHIAYwBsAGUAZAAgAE4AdQBtAGIAZQByAHMAIABCAG8AbABkAFYAZQByAHMAaQBvAG4AIAAyAC4AMAAwADMARABvAGMAdQBtAGUAbgB0AEsAaQB0AEMAaQByAGMAbABlAGQATgB1AG0AYgBlAHIAcwAtAEIAbwBsAGQAVABoAGkAcwAgAEYAbwBuAHQAIABTAG8AZgB0AHcAYQByAGUAIABpAHMAIABsAGkAYwBlAG4AcwBlAGQAIAB1AG4AZABlAHIAIAB0AGgAZQAgAFMASQBMACAATwBwAGUAbgAgAEYAbwBuAHQAIABMAGkAYwBlAG4AcwBlACwAIABWAGUAcgBzAGkAbwBuACAAMQAuADEALgAgAFQAaABpAHMAIABsAGkAYwBlAG4AcwBlACAAaQBzACAAYQB2AGEAaQBsAGEAYgBsAGUAIAB3AGkAdABoACAAYQAgAEYAQQBRACAAYQB0ADoAIABoAHQAdABwAHMAOgAvAC8AcwBjAHIAaQBwAHQAcwAuAHMAaQBsAC4AbwByAGcALwBPAEYATABoAHQAdABwAHMAOgAvAC8AcwBjAHIAaQBwAHQAcwAuAHMAaQBsAC4AbwByAGcALwBPAEYATABXAGUAaQBnAGgAdAAAAAMAAAAAAAD/nAAyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAB//8ADwABAAAADAAAAAAAAAACAAEAAAAVAAEAAAABAAAACgAcAB4AAURGTFQACAAEAAAAAP//AAAAAAAAAAEAAAAKADgAOgAFREZMVAAgY3lybAAqZGV2MgAqZ3JlawAqbGF0bgAqAAQAAAAA//8AAAAAAAAAAAAAAAEAAQAIAAEAAAAUAAEAAAAcAAJ3Z2h0AQQAAAACAAEAAAAAAQsCvAAAAAAAARAAAfT+DAPoAAACsvnsBhQAAAABAAAAAAAAAAAAAAAAAAEAAAL+ArICsgKyArICsgKyArICsgKyArICsgKyArICsgKyArICsgKyArICsgKyAAA=", ne = "data:font/ttf;base64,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AAEECQAAAJwAAAADAAEECQABADgAnAADAAEECQACAA4A1AADAAEECQADAEgA4gADAAEECQAEAEgA4gADAAEECQAFABoBKgADAAEECQAGAEIBRAADAAEECQANASIBhgADAAEECQAOADYCqAADAAEECQEEAAwC3gBDAG8AcAB5AHIAaQBnAGgAdAAgADIAMAAyADIAIABUAGgAZQAgAE4AbwB0AG8AIABQAHIAbwBqAGUAYwB0ACAAQQB1AHQAaABvAHIAcwAgACgAaAB0AHQAcABzADoALwAvAGcAaQB0AGgAdQBiAC4AYwBvAG0ALwBuAG8AdABvAGYAbwBuAHQAcwAvAHMAeQBtAGIAbwBsAHMAKQBEAG8AYwB1AG0AZQBuAHQAIABLAGkAdAAgAEMAaQByAGMAbABlAGQAIABOAHUAbQBiAGUAcgBzAFIAZQBnAHUAbABhAHIARABvAGMAdQBtAGUAbgB0ACAASwBpAHQAIABDAGkAcgBjAGwAZQBkACAATgB1AG0AYgBlAHIAcwAgAFIAZQBnAHUAbABhAHIAVgBlAHIAcwBpAG8AbgAgADIALgAwADAAMwBEAG8AYwB1AG0AZQBuAHQASwBpAHQAQwBpAHIAYwBsAGUAZABOAHUAbQBiAGUAcgBzAC0AUgBlAGcAdQBsAGEAcgBUAGgAaQBzACAARgBvAG4AdAAgAFMAbwBmAHQAdwBhAHIAZQAgAGkAcwAgAGwAaQBjAGUAbgBzAGUAZAAgAHUAbgBkAGUAcgAgAHQAaABlACAAUwBJAEwAIABPAHAAZQBuACAARgBvAG4AdAAgAEwAaQBjAGUAbgBzAGUALAAgAFYAZQByAHMAaQBvAG4AIAAxAC4AMQAuACAAVABoAGkAcwAgAGwAaQBjAGUAbgBzAGUAIABpAHMAIABhAHYAYQBpAGwAYQBiAGwAZQAgAHcAaQB0AGgAIABhACAARgBBAFEAIABhAHQAOgAgAGgAdAB0AHAAcwA6AC8ALwBzAGMAcgBpAHAAdABzAC4AcwBpAGwALgBvAHIAZwAvAE8ARgBMAGgAdAB0AHAAcwA6AC8ALwBzAGMAcgBpAHAAdABzAC4AcwBpAGwALgBvAHIAZwAvAE8ARgBMAFcAZQBpAGcAaAB0AAMAAAAAAAD/nAAyAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAB//8ADwABAAAADAAAAAAAAAACAAEAAAAVAAEAAAABAAAACgAcAB4AAURGTFQACAAEAAAAAP//AAAAAAAAAAEAAAAKADgAOgAFREZMVAAgY3lybAAqZGV2MgAqZ3JlawAqbGF0bgAqAAQAAAAA//8AAAAAAAAAAAAAAAEAAQAIAAEAAAAUAAEAAAAcAAJ3Z2h0AQQAAAACAAMAAAACAAIBkAAAArwAAAAAAAEQAAH0/gwD6AAAAsf6AQX/AAAAAQAAAAAAAAAAAAAAAAABAAAC/gLHAscCxwLHAscCxwLHAscCxwLHAscCxwLHAscCxwLHAscCxwLHAscCxwAA";
// src/layout/circledNumbers.ts
function M(e) {
	return e === 9450 || e >= 9312 && e <= 9331;
}
function N(e) {
	return Uint8Array.from(atob(e.slice(e.indexOf(",") + 1)), (e) => e.charCodeAt(0));
}
var P;
function F() {
	return P ??= _.fromBytes({
		regular: N(ne),
		bold: N(te)
	}), P;
}
// src/layout/tickBoxes.ts
var I = [
	9744,
	9745,
	9746
], L = 90, R = 760, re = -10, ie = 660, z = 56, B = 850, V = (e, t, n, r) => [
	{
		op: "move",
		x: e,
		y: t
	},
	{
		op: "line",
		x: e,
		y: r
	},
	{
		op: "line",
		x: n,
		y: r
	},
	{
		op: "line",
		x: n,
		y: t
	},
	{ op: "close" }
];
function H(e, t, n, r, i) {
	let a = Math.hypot(n - e, r - t), o = -(r - t) / a * (i / 2), s = (n - e) / a * (i / 2);
	return [
		{
			op: "move",
			x: e + o,
			y: t + s
		},
		{
			op: "line",
			x: n + o,
			y: r + s
		},
		{
			op: "line",
			x: n - o,
			y: r - s
		},
		{
			op: "line",
			x: e - o,
			y: t - s
		},
		{ op: "close" }
	];
}
var U = () => [
	...V(L, re, R, 46),
	...V(L, 604, R, ie),
	...V(L, 46, 146, 604),
	...V(704, 46, R, 604)
];
function W() {
	return [...H(216, 116, 634, 534, z * 1.3), ...H(216, 534, 634, 116, z * 1.3)];
}
function G() {
	let e = 374.84000000000003;
	return [...H(216, 304.1, e, 116, z * 1.3), ...H(e, 116, 634, 534, z * 1.3)];
}
var K;
function q() {
	return K ??= _.fromBytes({ regular: u({
		family: "document-kit Tick Boxes",
		bold: !1,
		italic: !1,
		postScriptName: "DocumentKitTickBoxes",
		ascent: 900,
		descent: -250,
		capHeight: 660,
		xHeight: 480,
		fsType: 0,
		glyphs: [
			{
				codePoints: [9744],
				outline: U(),
				advance: B
			},
			{
				codePoints: [9745],
				outline: [...U(), ...G()],
				advance: B
			},
			{
				codePoints: [9746],
				outline: [...U(), ...W()],
				advance: B
			}
		]
	}) }), K;
}
// src/layout/convert.ts
async function J(e, t = {}) {
	let { flow: n, losses: r } = X(e, t.password), i = {
		...await pe(n, t.fonts, r, t.namedFonts ?? []),
		compact: !0,
		kernAsAsked: !0,
		...t.pdfA ? { pdfA: t.pdfA } : {},
		...t.tagged ? { tagged: !0 } : {}
	}, a = h(n.body, i), o = a.pages.map((e) => ({
		widthPt: e.width,
		heightPt: e.height
	})), s = a.pages.map(xe), c = s.map(Se), l = [...r];
	return {
		pageCount: a.pages.length,
		pageSizes: o,
		pageText: c,
		pageLines: s,
		losses: l,
		toPdf(e = {}) {
			let r = n.info || e.info ? {
				...n.info,
				...e.info
			} : void 0, s = [...l], c = se(e.attachments, t.pdfA, s);
			return {
				bytes: g(a, {
					...i,
					...r ? { info: r } : {},
					...c.length > 0 ? { attachments: c } : {}
				}, new d()),
				pageCount: a.pages.length,
				pageSizes: o,
				losses: s
			};
		},
		toPages(e = {}) {
			let t = [...l], n = le(a, e.sharedGlyphs === !0, t);
			return {
				pages: n.pages,
				...n.glyphDefs === void 0 ? {} : { glyphDefs: n.glyphDefs },
				pageSizes: o,
				pageText: c,
				pageLines: s,
				losses: t
			};
		}
	};
}
async function Y(e, t = {}) {
	return (await J(e, t)).toPdf({
		...t.info ? { info: t.info } : {},
		...t.attachments ? { attachments: t.attachments } : {}
	});
}
var ae = /^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}$/, oe = /* @__PURE__ */ new Set([
	"Source",
	"Data",
	"Alternative",
	"Supplement",
	"Unspecified"
]);
function se(e, t, n) {
	if (!e || e.length === 0) return [];
	let r = /* @__PURE__ */ new Set();
	for (let t of e) {
		let e = typeof t?.name == "string" && t.name ? `"${t.name}"` : "an attachment";
		if (typeof t?.name != "string" || t.name.trim() === "") throw Error("A PDF attachment needs a name.");
		if (r.has(t.name)) throw Error(`Two PDF attachments are named ${e}.`);
		if (r.add(t.name), !(t.bytes instanceof Uint8Array)) throw Error(`The PDF attachment ${e} has no bytes (a Uint8Array).`);
		if (typeof t.mimeType != "string" || !ae.test(t.mimeType)) throw Error(`The PDF attachment ${e} needs a media type such as "application/json", not ${JSON.stringify(t.mimeType)}.`);
		if (t.relationship !== void 0 && !oe.has(t.relationship)) throw Error(`The PDF attachment ${e} has an unknown relationship ${JSON.stringify(t.relationship)}.`);
	}
	let i = t ? Number(/^PDF\/A-(\d)/.exec(t)?.[1]) : void 0;
	if (i === 1 || i === 2) {
		for (let r of e) n.push({
			severity: "dropped",
			feature: "attachments",
			detail: `The attachment "${r.name}" was left out: ${t} does not allow embedded files (PDF/A-3 does).`
		});
		return [];
	}
	return [...e];
}
async function ce(e, t = {}) {
	return (await J(e, t)).toPages(t.sharedGlyphs ? { sharedGlyphs: !0 } : {});
}
function le(e, t, n) {
	let r = new TextDecoder(), i = [];
	for (let t of e.pages) {
		let a = {
			...e,
			pages: [t]
		}, o = p(a);
		n.push(...o.losses), i.push(Q(r.decode(o.bytes), `dk-p${i.length + 1}-`));
	}
	return t ? be(i) : { pages: i };
}
function ue(e, t = {}) {
	try {
		let { flow: n, losses: r } = X(e, t.password), i = f(n);
		return r.push(...i.losses), Promise.resolve({
			html: new TextDecoder().decode(i.bytes),
			losses: r
		});
	} catch (e) {
		return Promise.reject(e instanceof Error ? e : Error(String(e)));
	}
}
function X(e, n) {
	let r = e;
	if (t(e)) {
		if (n === void 0) throw new i("This Word file is password-protected: pass `password`.");
		r = c(e, n);
	}
	if (!m.sniff(r)) throw Error("Not a Word file (.docx): no word/document.xml in the package.");
	let { doc: a, losses: o } = m.read(r);
	return {
		flow: a,
		losses: [...o]
	};
}
var de = {
	regular: "Regular",
	bold: "Bold",
	italic: "Italic",
	boldItalic: "Bold Italic"
}, fe = {
	bold: "bold text in it is drawn from another of its faces, thickened by the layout",
	italic: "italic text in it is drawn from another of its faces, slanted by the layout",
	boldItalic: "bold italic text in it is drawn from another of its faces"
};
async function pe(t, r, i, a) {
	let c = new Map(t.embeddedFonts ?? []);
	for (let [e, t] of me(a, i)) c.set(e, t);
	let u = /* @__PURE__ */ new Map([["arimo", []]]);
	for (let e of o(t)) {
		if (c.has(e)) continue;
		let t = ve(n(e)), r = u.get(t) ?? [];
		r.push(e), u.set(t, r);
	}
	let d = /* @__PURE__ */ new Map();
	for (let e of u.keys()) d.set(e, r ? await r.family(e) : { missing: [{
		style: "regular",
		reason: "no font provider was given"
	}] });
	let f = /* @__PURE__ */ new Map();
	for (let [e, t] of d) t.faces && f.set(e, _.fromBytes(t.faces));
	let p = f.keys().next().value, m = (p ? f.get(p) : void 0) ?? c.values().next().value;
	if (!m) throw Error("No fonts to lay the document out with: it embeds none and no stand-in was supplied (pass `fonts: createFontProvider(…)`).");
	let h = p ? T[p] : `the embedded font "${c.keys().next().value ?? ""}"`;
	for (let [e, t] of u) {
		let n = d.get(e), r = T[e];
		if (n.faces) {
			for (let e of t) i.push({
				severity: "substituted",
				feature: v.fontsSubstitution,
				detail: `"${e}" drawn with its stand-in ${r}`
			});
			for (let e of n.missing) e.style !== "regular" && i.push({
				severity: "degraded",
				feature: v.fontsSubstitution,
				detail: `${r} ${de[e.style]} was not available (${e.reason}); ${fe[e.style]}`
			});
		} else {
			let e = n.missing.find((e) => e.style === "regular")?.reason ?? "not supplied", a = t.length > 0 ? t.map((e) => `"${e}"`).join(", ") : "text with no named font";
			i.push({
				severity: "substituted",
				feature: v.fontsSubstitution,
				detail: `${a} drawn with ${h}: ${r} Regular was not available (${e})`
			});
		}
	}
	let g = [...f.keys()];
	for (let e of s(t, g)) i.push({
		severity: "degraded",
		feature: v.fontsSubstitution,
		detail: `Greek or Cyrillic letters in Caladea (Cambria) text want ${ge[e] ?? e}, which document-kit does not bundle; they are drawn from another face on hand, at its own widths`
	});
	let y = [...f.values(), ...c.values()].flatMap(Z), b = /* @__PURE__ */ new Set(), x = !1;
	e(t, (e) => {
		for (let t of e) {
			let e = t.codePointAt(0) ?? 0;
			I.includes(e) && b.add(e), M(e) && (x = !0);
		}
	});
	let S = (e) => !y.some((t) => t.glyphForCodepoint(e) !== 0);
	[...b].some(S) && f.set("symbols2", q()), x && f.set("symbols1", F());
	let C = [...f.values(), ...c.values()].flatMap(Z), w = (e) => C.some((t) => t.glyphForCodepoint(e) !== 0);
	for (let [e, n] of he(t)) {
		let t = [...n].filter((e) => !w(e));
		if (t.length === 0) continue;
		let r = t.slice(0, 8).map((e) => `U+${e.toString(16).toUpperCase().padStart(4, "0")}`).join(", ");
		i.push({
			severity: "degraded",
			feature: v.fontsSubstitution,
			detail: `the document has ${e} text that no supplied face draws (${r}${t.length > 8 ? ", …" : ""}); document-kit bundles no face for that script, and those letters are drawn as empty boxes`
		});
	}
	return {
		...l(t),
		...c.size > 0 ? { embeddedFonts: c } : {},
		registry: m,
		...f.size > 0 ? { registriesByFamily: f } : {},
		losses: i
	};
}
function me(e, t) {
	let n = /* @__PURE__ */ new Map();
	if (e.length === 0) return n;
	let r = [];
	for (let n of e) {
		let e = b(n.bytes);
		if (e.format === "truetype" || e.format === "cff") {
			r.push(n);
			continue;
		}
		let i = e.format === "cff-cid" ? "a CID-keyed CFF font, which the PDF writer cannot place by glyph" : e.format === "collection" ? "a font collection; pass its faces one by one" : "not a TrueType or OpenType font";
		t.push({
			severity: "substituted",
			feature: v.fontsSubstitution,
			detail: `the face given for "${n.family}" (weight ${n.weight ?? 400}${n.style === "italic" ? ", italic" : ""}) is ${i}; it is not used`
		});
	}
	let { families: i } = y(r);
	for (let [e, { family: r, faces: a }] of i) {
		let i = (e) => e ? e.bytes instanceof Uint8Array ? e.bytes : new Uint8Array(e.bytes) : void 0, o = i(a.regular ?? a.bold ?? a.italic ?? a.boldItalic);
		try {
			let t = i(a.bold), r = i(a.italic), s = i(a.boldItalic);
			n.set(x(e), _.fromBytes({
				regular: o,
				...t && a.regular ? { bold: t } : {},
				...r && (a.regular || a.bold) ? { italic: r } : {},
				...s ? { boldItalic: s } : {}
			}));
		} catch (e) {
			let n = e instanceof Error ? e.message : String(e);
			t.push({
				severity: "substituted",
				feature: v.fontsSubstitution,
				detail: `the faces given for "${r}" could not be read (${n}); the family is drawn as if none were given`
			});
		}
	}
	return n;
}
function Z(e) {
	let t = /* @__PURE__ */ new Set();
	for (let [n, r] of [
		[!1, !1],
		[!0, !1],
		[!1, !0],
		[!0, !0]
	]) t.add(e.resolveByStyle(n, r).parsed);
	return [...t];
}
function he(t) {
	let { hanFace: n } = a(t), i = /* @__PURE__ */ new Map();
	return e(t, (e) => {
		for (let t of e) {
			let e = t.codePointAt(0) ?? 0;
			if (e < 1424) continue;
			let a = r(e, n);
			if (a === void 0) continue;
			let o = _e[a] ?? a, s = i.get(o);
			s || i.set(o, s = /* @__PURE__ */ new Set()), s.add(e);
		}
	}), i;
}
var ge = { notoserif: "Noto Serif" }, _e = {
	jp: "Japanese",
	kr: "Korean",
	sc: "Chinese",
	arabic: "Arabic",
	hebrew: "Hebrew",
	thai: "Thai",
	devanagari: "Devanagari",
	bengali: "Bengali",
	gurmukhi: "Gurmukhi",
	gujarati: "Gujarati",
	oriya: "Oriya",
	tamil: "Tamil",
	telugu: "Telugu",
	kannada: "Kannada",
	malayalam: "Malayalam",
	symbols1: "symbol",
	symbols2: "symbol"
};
function ve(e) {
	return e === "notoserif" ? "tinos" : e;
}
function Q(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let t of e.matchAll(/\sid="([^"]+)"/g)) n.add(t[1]);
	return n.size === 0 ? e : e.replace(/(\sid=")([^"]+)"/g, (e, n, r) => `${n}${t}${r}"`).replace(/(href="#|url\(#)([^")]+)/g, (e, r, i) => n.has(i) ? `${r}${t}${i}` : e);
}
var ye = "dk-g";
function be(e) {
	let t = /* @__PURE__ */ new Map(), n = [], r = /<path id="(dk-p\d+-g\d+-\d+)" d="([^"]*)"\/>/g;
	return {
		pages: e.map((e) => {
			let i = /* @__PURE__ */ new Map(), a = e.replace(r, (e, r, a) => {
				let o = t.get(a);
				return o === void 0 && (o = `${ye}${t.size + 1}`, t.set(a, o), n.push(`<path id="${o}" d="${a}"/>`)), i.set(r, o), "";
			});
			return i.size === 0 ? e : a.replace(/<defs><\/defs>/g, "").replace(/href="#(dk-p\d+-g\d+-\d+)"/g, (e, t) => {
				let n = i.get(t);
				return n === void 0 ? e : `href="#${n}"`;
			});
		}),
		glyphDefs: `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${n.join("")}</defs></svg>`
	};
}
function xe(e) {
	let t = [];
	for (let n of e.commands) {
		if (n.type !== "line") continue;
		let e = "";
		for (let t of n.line.tokens) t.kind === "text" && (e += t.text);
		t.push({
			text: e.replace(/\u2011/g, "-"),
			x: $(n.originX),
			y: $(n.baselineY)
		});
	}
	return t;
}
var $ = (e) => Math.round(e * 100) / 100;
function Se(e) {
	return e.map((e) => e.text).join("\n");
}
export { k as STAND_IN_FILES, T as STAND_IN_NAMES, i as WrongPasswordError, j as createFontProvider, S as createPdfSource, ue as docxToHtml, ce as docxToPages, Y as docxToPdf, J as layoutDocx, C as openPdfPreview, w as readPdfAttachments, ee as standInFor };

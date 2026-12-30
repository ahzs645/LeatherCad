import { c as e } from "./textRules-BQb8FV78.js";
// src/model/captions.ts
function t(e) {
	return e.type === "table" || e.type === "spreadsheet" ? "table" : e.type === "figure" || e.type === "figureGrid" ? "figure" : null;
}
var n = (e) => e !== void 0 && e.numbered !== !1;
function r(r) {
	let i = /* @__PURE__ */ new Map(), a = {
		table: 0,
		figure: 0
	}, o = Array.isArray(r) ? { sections: [{ body: r }] } : r;
	for (let { block: r } of e(o, { headers: !1 })) {
		let e = t(r);
		if (!e) continue;
		let o = r;
		n(o.caption) && (a[e] += 1, i.set(o, a[e]));
	}
	return i;
}
function i(e, t, n) {
	return `${e === "table" ? n.captions.table : n.captions.figure} ${t}`;
}
function a(e, t, n, r, a = !0) {
	return t.numbered === !1 || t.numbered === "silent" || n === void 0 ? "" : i(e, n, r) + (a ? r.captions.separator : "");
}
// src/model/styles.ts
var o = {
	normal: "Normal",
	title: "Title",
	subtitle: "Subtitle",
	caption: "Caption",
	note: "KitNote",
	small: "KitSmall",
	heading1: "Heading1",
	heading2: "Heading2",
	heading3: "Heading3",
	heading4: "Heading4",
	heading5: "Heading5",
	heading6: "Heading6",
	header: "Header",
	footer: "Footer",
	table: "KitTable"
}, s = new Set([
	...Object.keys(o),
	...Object.values(o),
	"KitTocTitle",
	"ListParagraph",
	"Hyperlink",
	"FootnoteText",
	"FootnoteReference"
].map((e) => e.toLowerCase())), c = /^[A-Za-z][A-Za-z0-9]{0,99}$/, l = class extends Error {
	constructor(e) {
		super(`document-kit: ${e}`), this.name = "StyleError";
	}
}, u = (e) => Object.fromEntries(Object.entries(e ?? {}).filter(([, e]) => e !== void 0));
function d(e) {
	let t = {
		after: 6,
		line: 1.15,
		...u(e.body)
	}, n = (e, n, r, i = {}) => ({
		id: e,
		name: n,
		basedOn: "Normal",
		next: "Normal",
		defined: !1,
		text: {
			...t,
			...u(r)
		},
		...i
	}), r = e.headings.map((t, r) => n(`Heading${r + 1}`, `heading ${r + 1}`, {
		...t,
		color: t.color ?? e.body.color,
		keepWithNext: t.keepWithNext ?? !0
	}));
	return [
		{
			id: "Normal",
			name: "Normal",
			defined: !1,
			text: t
		},
		n("Title", "Title", {
			...e.title,
			color: e.title.color ?? e.body.color
		}),
		n("Subtitle", "Subtitle", e.subtitle),
		...r,
		n("Caption", "caption", e.caption),
		n("KitNote", "Note", e.note),
		n("KitSmall", "Small", e.small),
		n("Header", "header", {
			after: 0,
			line: 1,
			...u(e.header)
		}),
		n("Footer", "footer", {
			after: 0,
			line: 1,
			...u(e.footer)
		}),
		n("KitTable", "Table text", {
			size: e.table.size,
			before: 0,
			after: 0,
			line: e.table.line ?? 1
		})
	];
}
function f(e, t, n) {
	let r = o[e];
	if (r) return r;
	if (t.has(e)) return e;
	throw new l(`${n} names the style "${e}", which is neither a theme style nor one the document defines`);
}
function p(e, t, n) {
	if (typeof e != "string" || !c.test(e)) throw new l(`the ${n} style id ${JSON.stringify(e)} must be a letter followed by letters and digits`);
	if (s.has(e.toLowerCase())) throw new l(`the ${n} style id "${e}" is the theme's own; choose another`);
	if (t.has(e.toLowerCase())) throw new l(`the style id "${e}" is defined twice`);
	t.add(e.toLowerCase());
}
function m(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let t of d(e)) n.set(t.id, t);
	let r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Set(), a = t?.paragraph ?? [], o = t?.character ?? [];
	for (let e of a) p(e.id, i, "paragraph");
	for (let e of o) p(e.id, i, "character");
	let s = new Set(a.map((e) => e.id)), c = new Set(o.map((e) => e.id)), m = new Map(a.map((e) => [e.id, e])), h = /* @__PURE__ */ new Set(), g = (e) => {
		let t = n.get(e.id);
		if (t) return t;
		if (h.has(e.id)) throw new l(`the paragraph style "${e.id}" is based on itself`);
		h.add(e.id);
		let r = f(e.basedOn ?? "normal", s, `the paragraph style "${e.id}"`), i = e.next === void 0 ? void 0 : f(e.next, s, `the paragraph style "${e.id}"`), a = m.has(r) ? g(m.get(r)) : n.get(r), o = u(e.text), c = {
			id: e.id,
			name: e.name ?? e.id,
			basedOn: r,
			...i ? { next: i } : {},
			defined: !0,
			text: {
				...a.text,
				...o
			},
			...e.indent ?? a.indent ? { indent: {
				...a.indent,
				...e.indent
			} } : {},
			...e.borders ?? a.borders ? { borders: {
				...a.borders,
				...e.borders
			} } : {},
			...e.shading ?? a.shading ? { shading: e.shading ?? a.shading } : {},
			...(e.keepLinesTogether ?? a.keepLinesTogether) === void 0 ? {} : { keepLinesTogether: e.keepLinesTogether ?? a.keepLinesTogether },
			definition: e
		};
		return h.delete(e.id), n.set(e.id, c), c;
	};
	for (let e of a) g(e);
	let _ = new Map(o.map((e) => [e.id, e])), v = (e) => {
		let t = r.get(e.id);
		if (t) return t;
		if (h.has(e.id)) throw new l(`the character style "${e.id}" is based on itself`);
		h.add(e.id);
		let n = {};
		if (e.basedOn !== void 0) {
			let t = _.get(e.basedOn);
			if (!t || !c.has(e.basedOn)) throw new l(`the character style "${e.id}" is based on "${e.basedOn}", which the document does not define`);
			n = v(t).text;
		}
		let i = {
			id: e.id,
			name: e.name ?? e.id,
			...e.basedOn === void 0 ? {} : { basedOn: e.basedOn },
			text: {
				...n,
				...e.text
			},
			definition: e
		};
		return h.delete(e.id), r.set(e.id, i), i;
	};
	for (let e of o) v(e);
	return {
		paragraph: n,
		character: r
	};
}
function h(e, t) {
	if (t === void 0 || t === "normal") return;
	let n = o[t];
	if (n && !t.startsWith("heading") && ![
		"header",
		"footer",
		"table"
	].includes(t)) return n;
	if (e.paragraph.get(t)?.defined) return t;
	throw new l(`a paragraph names the style "${t}", which is neither a theme style nor one the document defines`);
}
function g(e, t) {
	if (t !== void 0) {
		if (e.character.has(t)) return t;
		throw new l(`a run names the character style "${t}", which the document does not define`);
	}
}
export { m as a, a as c, h as i, r as l, o as n, t as o, g as r, i as s, l as t, n as u };

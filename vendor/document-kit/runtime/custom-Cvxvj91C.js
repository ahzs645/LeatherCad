import { i as e, r as t } from "./theme-C87xaQr7.js";
// src/model/page.ts
function n(e, n) {
	let i = e?.paper ?? n.page.paper, a = typeof i == "string" ? t[i] : i;
	if (!a || !(a.width > 0) || !(a.height > 0)) throw Error(`document-kit: unknown paper ${JSON.stringify(i)}`);
	let o = e?.orientation ?? n.page.orientation, s = Math.min(a.width, a.height), c = Math.max(a.width, a.height), l = o === "landscape" ? c : s, u = o === "landscape" ? s : c, d = {
		...n.page.margins,
		...r(e?.margins)
	};
	return {
		width: l,
		height: u,
		orientation: o,
		margins: d,
		contentWidth: l - d.left - d.right,
		contentHeight: u - d.top - d.bottom
	};
}
function r(e) {
	return e ? Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0)) : {};
}
// src/model/inline.ts
function i(e) {
	return typeof e == "string" ? [e] : a(e) ? e : [e];
}
var a = (e) => Array.isArray(e);
function o(e) {
	return typeof e == "string" || Array.isArray(e) ? !0 : typeof e == "object" && !!e && typeof e.type == "string";
}
var s = /\{(\w+)\}/g, c = "☒", l = "☐";
function u(e, t) {
	let n = [], r = e.replace(s, (e, r) => {
		let i = t[r];
		return i == null || i === "" ? (n.includes(r) || n.push(r), "") : String(i);
	});
	return {
		text: n.length ? null : r,
		missing: n
	};
}
var d = (e) => e.missing === "placeholder" ? g(p(e)) : u(e.template, e.values).text, f = (e) => e == null || e === "";
function p(e) {
	let { type: t, template: n, values: r, label: i, missing: a, ...o } = e, c = [], l = 0, u = "", d = () => {
		u && c.push({
			...o,
			type: "text",
			text: u
		}), u = "";
	};
	for (let e of n.matchAll(s)) {
		let t = e[1] ?? "", i = e.index ?? 0;
		u += n.slice(l, i), l = i + e[0].length;
		let a = r[t];
		f(a) ? (d(), c.push({
			...o,
			type: "blank",
			what: t,
			show: "placeholder"
		})) : u += String(a);
	}
	return u += n.slice(l), d(), c;
}
var m = (e) => typeof e == "string" && /^\s*$/.test(e);
function h(e) {
	let t = i(e);
	if (!t.some((e) => typeof e != "string" && e.type === "sentence")) return [...t];
	let n = [], r = !1;
	for (let e of t) if (typeof e != "string" && e.type === "sentence") {
		if (e.missing === "placeholder" && u(e.template, e.values).text === null) {
			n.push(...p(e)), r = !1;
			continue;
		}
		let t = d(e);
		if (t === null) {
			r = !0;
			continue;
		}
		let { type: i, template: a, values: o, label: s, missing: c, ...l } = e;
		n.push({
			...l,
			type: "text",
			text: t
		}), r = !1;
	} else r && m(e) ? r = !1 : (r = !1, n.push(e));
	for (; n.length && m(n[n.length - 1]);) n.pop();
	for (; n.length && m(n[0]);) n.shift();
	return n;
}
function g(e) {
	return e == null ? "" : i(e).map((e) => {
		if (typeof e == "string") return e;
		switch (e.type) {
			case "text": return e.text;
			case "footnote":
			case "field": return "#";
			case "break": return "\n";
			case "tab": return "	";
			case "blank": return e.show === "placeholder" ? `[${e.what ?? ""}]` : "______";
			case "checkbox": return e.checked ? "☒" : "☐";
			case "image": return e.alt ?? "";
			case "sentence": return d(e) ?? "";
		}
	}).join("");
}
function _(e) {
	return e == null || i(e).every((e) => e === "");
}
// src/model/table.ts
var v = (e) => typeof e == "object" && !!e && !Array.isArray(e) && !("type" in e);
function y(e) {
	return v(e) ? e : { content: e };
}
function b(e) {
	return e.columnWidths?.length ? e.columnWidths.length : S(e.rows, Infinity).columns;
}
function x(e) {
	let t = b(e);
	return {
		...S(e.rows, t),
		columns: t
	};
}
function S(e, t) {
	let n = e.map(() => /* @__PURE__ */ new Map()), r = [], i = [], a = 0;
	return e.forEach((o, s) => {
		let c = [], l = (o.role === "note" || o.role === "spacer") && o.cells.length <= 1 && Number.isFinite(t), u = 0, d = () => {
			for (; n[s]?.has(u);) {
				let e = n[s]?.get(u);
				e && e.column === u && c.push({
					kind: "covered",
					by: e
				}), u += 1;
			}
		}, f = o.cells.length ? o.cells : o.role === "spacer" || o.role === "note" ? [""] : [];
		for (let r of f) {
			d();
			let a = y(r), o = l && !a.colSpan ? Math.max(1, t - u) : Math.max(1, Math.floor(a.colSpan ?? 1)), f = Math.max(1, Math.floor(a.rowSpan ?? 1));
			if (u + o > t) throw Error(`document-kit: table row ${s + 1} needs ${u + o} columns but the table has ${t}`);
			if (s + f > e.length) throw Error(`document-kit: a cell in table row ${s + 1} spans ${f} rows, past the table's last row`);
			let p = {
				cell: a,
				row: s,
				column: u,
				colSpan: o,
				rowSpan: f
			};
			i.push(p), c.push({
				kind: "cell",
				placed: p
			});
			for (let e = 1; e < f; e += 1) for (let t = u; t < u + o; t += 1) {
				let r = n[s + e];
				if (r?.has(t)) throw Error(`document-kit: two cells overlap in table row ${s + e + 1}`);
				r?.set(t, p);
			}
			u += o;
		}
		d(), a = Math.max(a, u), r.push(c);
	}), {
		columns: Number.isFinite(t) ? t : a,
		rows: r,
		cells: i
	};
}
// src/model/custom.ts
var C = class extends Error {
	kind;
	constructor(e, t) {
		super(`document-kit: no expander is registered for custom block kind "${e}"` + (t.length ? ` (registered: ${t.join(", ")})` : " (no kinds are registered)")), this.name = "UnknownCustomBlockError", this.kind = e;
	}
};
function w(e = {}) {
	return T(new Map(Object.entries(e)));
}
function T(e) {
	return {
		get: (t) => e.get(t),
		has: (t) => e.has(t),
		kinds: [...e.keys()],
		with: (t, n) => {
			if (!t) throw Error("document-kit: a custom block kind needs a name");
			let r = new Map(e);
			return r.set(t, n), T(r);
		}
	};
}
var E = 16;
function D(e, t, n, r = 0) {
	if (r > 16) throw Error("document-kit: custom blocks expanded more than 16 levels deep; is one a loop?");
	let i = [];
	for (let a of e) if (a.type === "custom") {
		let e = t?.get(a.kind);
		if (!e) throw new C(a.kind, t?.kinds ?? []);
		let o = D(e(a.data, n, a), t, n, r + 1);
		if (a.pageBreakBefore && o[0] && (o[0] = {
			...o[0],
			pageBreakBefore: !0
		}), a.pending?.length) {
			if (o[0]) {
				let e = o[0];
				o[0] = {
					...e,
					pending: [...e.pending ?? [], ...a.pending]
				};
			} else i.push({
				type: "spacer",
				height: 0,
				pending: a.pending
			});
		}
		i.push(...o);
	} else a.type === "table" ? i.push(O(a, t, n, r)) : (a.type === "pinned" || a.type === "frame") && a.blocks.some(k) ? i.push({
		...a,
		blocks: D(a.blocks, t, n, r)
	}) : i.push(a);
	return i;
}
function O(e, t, n, r) {
	let i = !1, a = e.rows.map((e) => {
		let a = !1, o = e.cells.map((e) => {
			let i = y(e);
			return i.blocks?.some(k) ? (a = !0, {
				...i,
				blocks: D(i.blocks, t, n, r)
			}) : e;
		});
		return a ? (i = !0, {
			...e,
			cells: o
		}) : e;
	});
	return i ? {
		...e,
		rows: a
	} : e;
}
function k(e) {
	return e.type === "custom" ? !0 : e.type === "pinned" || e.type === "frame" ? e.blocks.some(k) : e.type === "table" && e.rows.some((e) => e.cells.some((e) => y(e).blocks?.some(k) ?? !1));
}
function A(e) {
	return e.sections.some((e) => j(e).some((e) => e.some(k)));
}
function j(e) {
	return [
		e.body,
		e.header ?? [],
		e.footer ?? [],
		e.firstPage?.header ?? [],
		e.firstPage?.footer ?? []
	];
}
function M(t, r) {
	if (!A(t)) return t;
	let i = e(t.theme), a = t.sections.map((e, t) => {
		let a = {
			theme: i,
			page: n(e.page, i),
			section: t
		}, o = (e) => e === void 0 ? void 0 : D(e, r, a), s = {
			...e,
			body: D(e.body, r, a)
		}, c = o(e.header), l = o(e.footer);
		if (c && (s.header = c), l && (s.footer = l), e.firstPage) {
			let t = {}, n = o(e.firstPage.header), r = o(e.firstPage.footer);
			n && (t.header = n), r && (t.footer = r), s.firstPage = t;
		}
		return s;
	});
	return {
		...t,
		sections: a
	};
}
export { g as _, M as a, n as b, x as c, l as d, u as f, p as g, o as h, D as i, y as l, _ as m, C as n, A as o, i as p, w as r, b as s, E as t, c as u, h as v, d as y };

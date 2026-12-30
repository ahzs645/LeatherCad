import { _ as e, a as t, c as n, f as r, h as i, l as a, p as o } from "./custom-Cvxvj91C.js";
import { c as s } from "./textRules-BQb8FV78.js";
// src/model/complete.ts
function c(n, r = {}) {
	let i = r.registry ? t(n, r.registry) : n, a = [], o, c = "";
	for (let t of s(i)) {
		let n = `${t.section}:${t.part}`;
		n !== c && (c = n, o = void 0);
		let { block: r } = t, i = (e) => {
			let n = {
				...e,
				section: t.section,
				part: t.part
			};
			o !== void 0 && (n.heading = o), a.push(n);
		};
		for (let e of r.pending ?? []) i({
			kind: "pending",
			what: e.what,
			...e.missing ? { missing: e.missing } : {},
			...e.source ? { source: e.source } : {}
		});
		d(r, i), r.type === "heading" && (o = e(r.content));
	}
	return a;
}
function l(e, t, n) {
	if (e != null) {
		for (let i of o(e)) if (typeof i != "string") {
			if (i.type === "blank") t({
				kind: "blank",
				what: i.what ?? n ?? "Blank",
				...i.source ? { source: i.source } : {}
			});
			else if (i.type === "sentence") {
				let { missing: e } = r(i.template, i.values);
				e.length && t({
					kind: "sentence",
					what: i.label ?? i.template,
					missing: e,
					...i.source ? { source: i.source } : {}
				});
			}
		}
	}
}
var u = (e) => e ? { source: e } : {};
function d(t, n) {
	switch (t.type) {
		case "heading":
		case "paragraph":
			l(t.content, n);
			return;
		case "list": {
			let e = (t) => {
				for (let r of t) if (i(r)) l(r, n);
				else {
					let t = r;
					l(t.content, n), t.items && e(t.items);
				}
			};
			e(t.items);
			return;
		}
		case "fields":
			l(t.title, n);
			for (let r of t.rows) {
				let t = e(r.label).replace(/:\s*$/, "");
				l(r.label, n), r.value === null ? n({
					kind: "field",
					what: r.what ?? t,
					...u(r.source)
				}) : l(r.value, n, t);
			}
			return;
		case "table": {
			t.caption && l(t.caption.text, n);
			let r = t.caption ? e(t.caption.text) : "", i = f(t), o = p(t, i);
			t.rows.forEach((t, s) => {
				let c = 0, d = m(i, s);
				t.cells.forEach((i, f) => {
					for (; d.has(c);) c += 1;
					let p = a(i), m = c;
					if (c += Math.max(1, Math.floor(p.colSpan ?? 1)), !p.blocks?.length) {
						if (p.content === null) {
							let i = f === 0 ? `row ${s + 1}` : e(a(t.cells[0] ?? "").content ?? "") || `row ${s + 1}`;
							n({
								kind: "cell",
								what: p.what ?? [
									r,
									i,
									o[m] || `column ${m + 1}`
								].filter(Boolean).join(", "),
								...u(p.source)
							});
						} else l(p.content, n);
					}
				});
			}), l(t.note, n);
			return;
		}
		case "spreadsheet":
			if (t.caption && l(t.caption.text, n), t.workbook === null) {
				let r = typeof t.sheet == "string" ? t.sheet : "";
				n({
					kind: "spreadsheet",
					what: e(t.caption?.text) || e(t.placeholder) || r || "Spreadsheet",
					...u(t.source)
				});
			}
			l(t.note, n);
			return;
		case "figure":
			t.caption && l(t.caption.text, n), t.image === null && n({
				kind: "figure",
				what: e(t.caption?.text) || e(t.placeholder) || t.alt || "Figure",
				...u(t.source)
			});
			return;
		case "figureGrid":
			t.caption && l(t.caption.text, n);
			for (let r of t.items) l(r.label, n), r.image === null && n({
				kind: "figure",
				what: e(r.label) || e(r.placeholder) || e(t.caption?.text) || "Figure",
				...u(t.source)
			});
			return;
		case "signature":
			l(t.label, n), t.name === null ? n({
				kind: "signature",
				what: e(t.label) || "Name of the signatory"
			}) : l(t.name, n), t.title === null ? n({
				kind: "signature",
				what: "Title of the signatory"
			}) : l(t.title, n);
			for (let r of t.lines ?? []) {
				let t = e(r.label).replace(/:\s*$/, "");
				r.value === null ? n({
					kind: "signature",
					what: r.what ?? t,
					...u(r.source)
				}) : l(r.value, n, t);
			}
			return;
		case "choices": {
			l(t.label, n);
			let r = e(t.label).replace(/[:?]?\s*$/, "") || "Tick-box question", i = t.chosen;
			(i == null || Array.isArray(i) && !i.length) && n({
				kind: "choice",
				what: r,
				...u(t.source)
			}), t.answer === null ? n({
				kind: "answer",
				what: r,
				...u(t.source)
			}) : l(t.answer, n, r);
			return;
		}
		case "toc":
			l(t.title, n);
			return;
		case "pinned":
		case "frame": return;
		case "floatingImage":
			t.image === null && n({
				kind: "figure",
				what: t.alt || "Floating picture",
				...u(t.source)
			});
			return;
		case "pageBreak":
		case "spacer":
		case "custom": return;
	}
}
function f(e) {
	try {
		return n(e);
	} catch {
		return null;
	}
}
function p(t, n) {
	let r = [];
	return n && t.rows.forEach((t, i) => {
		if (t.role === "header") for (let t of n.rows[i] ?? []) {
			if (t.kind !== "cell") continue;
			let n = e(t.placed.cell.content ?? "");
			if (n) for (let e = t.placed.column; e < t.placed.column + t.placed.colSpan; e += 1) r[e] = n;
		}
	}), r;
}
function m(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let r of e?.rows[t] ?? []) if (r.kind === "covered") for (let e = r.by.column; e < r.by.column + r.by.colSpan; e += 1) n.add(e);
	return n;
}
export { c as t };

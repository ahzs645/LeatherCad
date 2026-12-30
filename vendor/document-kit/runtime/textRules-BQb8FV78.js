import { l as e, v as t } from "./custom-Cvxvj91C.js";
// src/model/walk.ts
function* n(t, r) {
	for (let i of t) if (yield {
		...r,
		block: i
	}, i.type === "pinned" || i.type === "frame") yield* n(i.blocks, {
		...r,
		parents: [...r.parents, i]
	});
	else if (i.type === "table") for (let t of i.rows) for (let a of t.cells) {
		let t = e(a);
		t.blocks?.length && (yield* n(t.blocks, {
			...r,
			parents: [...r.parents, i]
		}));
	}
}
function* r(e, t = {}) {
	for (let [r, i] of e.sections.entries()) yield* n(i.body, {
		section: r,
		part: "body",
		parents: []
	}), t.headers !== !1 && (i.header && (yield* n(i.header, {
		section: r,
		part: "header",
		parents: []
	})), i.footer && (yield* n(i.footer, {
		section: r,
		part: "footer",
		parents: []
	})), i.firstPage?.header && (yield* n(i.firstPage.header, {
		section: r,
		part: "firstHeader",
		parents: []
	})), i.firstPage?.footer && (yield* n(i.firstPage.footer, {
		section: r,
		part: "firstFooter",
		parents: []
	})));
}
// src/model/textRules.ts
var i = {
	rules: 100,
	patternLength: 200,
	repeat: 100,
	cost: 12e3,
	terms: 1e3,
	termLength: 100,
	textLength: 1e4,
	matches: 2e4
}, a = class extends Error {
	problems;
	constructor(e, t = []) {
		super(`document-kit: ${e}`), this.name = "TextRuleError", this.problems = t;
	}
}, o = /* @__PURE__ */ new Set([
	"id",
	"pattern",
	"flags",
	"terms",
	"ignoreCase",
	"builtIn",
	"group",
	"style",
	"link",
	"schemes",
	"domains",
	"markers",
	"formulas",
	"in",
	"auto"
]), s = /* @__PURE__ */ new Set([
	"links",
	"trailingMarker",
	"leadingMarker",
	"formulaDigits"
]), c = /* @__PURE__ */ new Set([
	"paragraph",
	"heading",
	"list",
	"label",
	"value",
	"cell",
	"caption",
	"note",
	"signature",
	"choice",
	"header",
	"footer"
]), l = /* @__PURE__ */ new Set([
	"bold",
	"italic",
	"underline",
	"strike",
	"superscript",
	"subscript",
	"smallCaps",
	"allCaps",
	"color",
	"size",
	"font",
	"highlight"
]), u = [
	"https",
	"http",
	"mailto"
], d = [
	"com",
	"org",
	"net",
	"edu",
	"gov",
	"int",
	"info",
	"io",
	"ca",
	"us",
	"uk",
	"au",
	"nz",
	"ie",
	"eu",
	"de",
	"fr"
];
function f(e, t) {
	if (e.length === 0) return { problem: "is empty" };
	if (e.length > t.patternLength) return { problem: `is longer than ${t.patternLength} characters` };
	let n = "", r = {
		repeats: !1,
		alternates: !1
	}, i = [], a = () => i[i.length - 1] ?? r, o = null, s = 1, c = 0;
	for (; c < e.length;) {
		let r = e[c];
		if (r === "\\") {
			let t = e[c + 1];
			if (t === void 0) return { problem: "ends in a lone \\" };
			if (/[1-9]/.test(t) || t === "k") return { problem: `uses a back-reference (\\${t}), which cannot be bounded` };
			if (t === "p" || t === "P") return { problem: `uses a Unicode property (\\${t}{…}), which this subset does not read` };
			if (t === "c") return { problem: "uses a control escape (\\c), which this subset does not read" };
			if (t === "u") {
				if (!/^[0-9a-fA-F]{4}$/.test(e.slice(c + 2, c + 6))) return { problem: "has a \\u that is not four hex digits" };
				n += e.slice(c, c + 6), c += 6, o = "atom";
				continue;
			}
			if (t === "x") {
				if (!/^[0-9a-fA-F]{2}$/.test(e.slice(c + 2, c + 4))) return { problem: "has a \\x that is not two hex digits" };
				n += e.slice(c, c + 4), c += 4, o = "atom";
				continue;
			}
			n += r + t, c += 2, o = t === "b" || t === "B" ? null : "atom";
		} else if (r === "[") {
			let t = c + 1;
			for (e[t] === "^" && (t += 1), e[t] === "]" && (t += 1); t < e.length && e[t] !== "]";) if (e[t] === "\\") {
				let n = e[t + 1];
				if (n === "p" || n === "P") return { problem: `uses a Unicode property (\\${n}{…}), which this subset does not read` };
				t += 2;
			} else t += 1;
			if (t >= e.length) return { problem: "has a [ with no ]" };
			n += e.slice(c, t + 1), c = t + 1, o = "atom";
		} else if (r === "(") {
			if (e.startsWith("(?=", c) || e.startsWith("(?!", c) || e.startsWith("(?<=", c) || e.startsWith("(?<!", c)) return { problem: "uses a look-around ((?= (?! (?<= (?<!), which this subset does not read" };
			let t = "(";
			if (e.startsWith("(?:", c)) t = "(?:";
			else if (e.startsWith("(?<", c)) {
				let n = /^\(\?<([A-Za-z_][A-Za-z0-9_]*)>/.exec(e.slice(c));
				if (!n) return { problem: "has a (?< that is not a named group (?<name>…)" };
				t = n[0];
			} else if (e.startsWith("(?", c)) return { problem: "has a (? this subset does not read" };
			n += t, c += t.length, i.push({
				repeats: !1,
				alternates: !1
			}), o = null;
		} else if (r === ")") {
			let e = i.pop();
			if (!e) return { problem: "has a ) with no (" };
			let t = a();
			t.repeats ||= e.repeats, t.alternates ||= e.alternates, n += ")", c += 1, o = e;
		} else if (r === "|") a().alternates = !0, n += r, c += 1, o = null;
		else if (r === "*" || r === "+" || r === "?" || r === "{") {
			let i, l, u = 1;
			if (r === "{") {
				let n = /^\{(\d{1,4})(,(\d{0,4}))?\}/.exec(e.slice(c));
				if (!n) return { problem: "has a { that is not a repeat ({2}, {1,3}); write \\{ for the character" };
				if (i = Number(n[1]), l = n[2] === void 0 ? i : n[3] === "" ? Infinity : Number(n[3]), u = n[0].length, l !== Infinity && l > t.repeat) return { problem: `repeats up to ${l} times; ${t.repeat} is the most` };
				if (i > l || i > t.repeat) return { problem: `has a repeat ${n[0]} that cannot be met` };
			} else i = +(r === "+"), l = r === "?" ? 1 : Infinity;
			if (o === null) return { problem: `has a ${r} with nothing to repeat` };
			if (o !== "atom" && (o.repeats || o.alternates)) return { problem: "repeats a group that holds a repeat or an alternative ((a+)+, (a|b)*), which cannot be bounded" };
			if (l === Infinity && (l = Math.max(i, t.repeat)), a().repeats = !0, s *= l + 1, s > t.cost) return { problem: `repeats too much: its repeats together could try more than ${t.cost} ways` };
			n += r === "?" ? "?" : `{${i},${l}}`, c += u, e[c] === "?" && (n += "?", c += 1), o = null;
		} else r === "^" || r === "$" ? (n += r, c += 1, o = null) : (n += r, c += 1, o = "atom");
	}
	return i.length ? { problem: "has a ( with no )" } : { source: n };
}
var p = "[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\\.[A-Za-z0-9-]{1,63}){1,8}", m = "\\b[A-Za-z][A-Za-z0-9+.-]{0,30}:\\/\\/[^\\s<>\"]{1,2000}|\\bmailto:[^\\s<>\"]{1,500}", h = "\\bwww\\.[^\\s<>\"]{1,2000}";
function g(e, t) {
	let n = new Set(t.map((e) => e.toLowerCase())), r = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(e)?.[1]?.toLowerCase();
	if (r && (e.slice(r.length + 1).startsWith("//") || r === "mailto")) return n.has(r) ? e : void 0;
	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return n.has("mailto") ? `mailto:${e}` : void 0;
	if (/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(\/\S*)?$/.test(e)) {
		if (n.has("https")) return `https://${e}`;
		if (n.has("http")) return `http://${e}`;
	}
}
function _(e) {
	let t = e;
	for (;;) {
		let e = t[t.length - 1];
		if (e === void 0) return t;
		if (".,;:!?'\"’”".includes(e)) t = t.slice(0, -1);
		else if (e === ")" && v(t, "(") < v(t, ")")) t = t.slice(0, -1);
		else if (e === "]" && v(t, "[") < v(t, "]")) t = t.slice(0, -1);
		else return t;
	}
}
var v = (e, t) => e.split(t).length - 1;
function y(e) {
	let t = e.schemes ?? u, n = (e.domains ?? d).map((e) => e.replace(/[^A-Za-z0-9-]/g, "")).filter(Boolean), r = `${p}|${m}|${h}${n.length ? `|\\b(?:[A-Za-z0-9-]{1,63}\\.){1,8}(?:${n.join("|")})\\b(?:\\/[^\\s<>"]{0,2000})?` : ""}`;
	return (n) => {
		let i = [], a = new RegExp(r, "gi");
		for (let r of n.matchAll(a)) {
			let a = r.index ?? 0, o = n[a - 1];
			if (o !== void 0 && /[A-Za-z0-9@./_-]/.test(o)) continue;
			let s = _(r[0]);
			if (!s) continue;
			let c = g(s, t);
			c && i.push({
				start: a,
				end: a + s.length,
				href: c,
				...e.style ? { style: e.style } : {}
			});
		}
		return i;
	};
}
function b(e) {
	if (!e || e.length > 40) return null;
	let t = /* @__PURE__ */ new Set();
	for (let n = 0; n < e.length; n += 1) {
		let r = e[n];
		if (!/[A-Za-z0-9*†‡§]/.test(r)) return null;
		if (e[n + 1] === "-" && e[n + 2] !== void 0) {
			let i = e[n + 2], a = r.charCodeAt(0), o = i.charCodeAt(0);
			if (o < a || o - a > 60) return null;
			for (let e = a; e <= o; e += 1) t.add(String.fromCharCode(e));
			n += 2;
		} else t.add(r);
	}
	return t;
}
var x = (e) => e !== void 0 && /\s/.test(e);
function S(e, t) {
	return (n) => {
		let r = n.length - 1;
		if (r < 0 || !e.has(n[r])) return [];
		let i = r;
		for (--r;;) {
			let t = r;
			for (; t >= 0 && n[t] === " ";) --t;
			if (n[t] !== ",") break;
			for (--t; t >= 0 && n[t] === " ";) --t;
			if (t < 0 || !e.has(n[t]) || t > 0 && !x(n[t - 1]) && n[t - 1] !== ",") break;
			i = t, r = t - 1;
		}
		if (!x(n[i - 1])) return [];
		let a = i - 1;
		for (; a >= 0 && x(n[a]);) --a;
		return a < 0 ? [] : [{
			start: i,
			end: n.length,
			style: t
		}];
	};
}
function C(e, t) {
	return (n) => {
		let r = n[0];
		if (r === void 0 || !e.has(r)) return [];
		let i = n[1], a = x(i) && /\S/.test(n.slice(1)), o = i !== void 0 && /[A-Z]/.test(i);
		return a || o ? [{
			start: 0,
			end: 1,
			style: t
		}] : [];
	};
}
var w = (e) => e.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
function T(e, t) {
	let n = `(?<![A-Za-z0-9])(?:${[...e].sort((e, t) => t.length - e.length).map(w).join("|")})(?![A-Za-z0-9])`;
	return (e) => {
		let r = [];
		for (let i of e.matchAll(new RegExp(n, "g"))) {
			let e = i.index ?? 0;
			for (let n of i[0].matchAll(/\d+/g)) {
				let i = e + (n.index ?? 0);
				r.push({
					start: i,
					end: i + n[0].length,
					style: t
				});
			}
		}
		return r;
	};
}
function E(e, t) {
	let n = t.group;
	return (r) => {
		let i = [];
		for (e.lastIndex = 0;;) {
			let a = e.exec(r);
			if (!a) break;
			if (a[0] === "") {
				e.lastIndex += 1;
				continue;
			}
			let o = n === void 0 ? a.indices?.[0] : typeof n == "number" ? a.indices?.[n] : a.indices?.groups?.[n];
			if (!o || o[0] === o[1]) continue;
			let s = {
				start: o[0],
				end: o[1],
				...t.style ? { style: t.style } : {}
			};
			if (t.link) {
				let e = g(r.slice(o[0], o[1]), t.schemes ?? u);
				e && (s.href = e);
			}
			(s.style || s.href) && i.push(s);
		}
		return i;
	};
}
var D = (e) => typeof e == "object" && !!e && !Array.isArray(e);
function O(e, t = {}) {
	let n = {
		...i,
		...t
	}, r = [], u = [], d = e ?? [];
	if (!Array.isArray(d)) throw new a("the text rules are not a list");
	d.length > n.rules && u.push({
		rule: n.rules,
		key: "",
		message: `more than ${n.rules} rules`
	});
	let p = /* @__PURE__ */ new Set();
	if (d.slice(0, n.rules).forEach((e, t) => {
		let i = (e, n) => u.push({
			rule: t,
			key: e,
			message: n
		});
		if (!D(e)) return i("", "is not an object");
		let a = e;
		for (let t of Object.keys(e)) o.has(t) || i(t, `has no key "${t}"`);
		if (a.id !== void 0 && (typeof a.id != "string" || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(a.id) ? i("id", "is not an id (letters, digits, - _ .)") : p.has(a.id) ? i("id", `repeats the id "${a.id}"`) : p.add(a.id)), [
			"pattern",
			"terms",
			"builtIn"
		].filter((t) => e[t] !== void 0).length !== 1 && i("", "gives one of pattern, terms or builtIn"), a.style !== void 0) {
			if (!D(a.style)) i("style", "is not an object");
			else for (let e of Object.keys(a.style)) l.has(e) || i(`style.${e}`, `is not a text style (${[...l].join(", ")})`);
		}
		a.link !== void 0 && typeof a.link != "boolean" && i("link", "is not true or false"), a.auto !== void 0 && typeof a.auto != "boolean" && i("auto", "is not true or false"), a.ignoreCase !== void 0 && typeof a.ignoreCase != "boolean" && i("ignoreCase", "is not true or false");
		for (let e of [
			"schemes",
			"domains",
			"formulas",
			"terms"
		]) {
			let t = a[e];
			t !== void 0 && (!Array.isArray(t) || t.some((e) => typeof e != "string" || !e)) && i(e, "is not a list of words");
		}
		let d = null;
		a.in !== void 0 && (!Array.isArray(a.in) || a.in.some((e) => !c.has(e)) ? i("in", `is not a list of ${[...c].join(", ")}`) : d = new Set(a.in));
		let m = null, h = !1;
		if (a.pattern !== void 0) {
			if (h = !0, typeof a.pattern != "string") i("pattern", "is not text");
			else if (a.flags !== void 0 && (typeof a.flags != "string" || !/^i?$/.test(a.flags))) i("flags", "is not \"i\" (the only flag)");
			else if (a.group !== void 0 && !(typeof a.group == "string" || Number.isInteger(a.group) && a.group >= 0)) i("group", "is not a group number or name");
			else if (!a.style && !a.link) i("", "says neither style nor link: it would do nothing");
			else {
				let e = f(a.pattern, n);
				if ("problem" in e) i("pattern", e.problem);
				else try {
					let t = new RegExp(e.source, `gd${a.flags ?? ""}`);
					typeof a.group == "number" && a.group > k(t) ? i("group", `names group ${a.group}; the pattern has ${k(t)}`) : typeof a.group == "string" && !e.source.includes(`(?<${a.group}>`) ? i("group", `names a group "${a.group}" the pattern does not have`) : m = E(t, a);
				} catch (e) {
					i("pattern", `does not read: ${e instanceof Error ? e.message : String(e)}`);
				}
			}
		} else if (a.terms !== void 0) {
			h = !0;
			let e = Array.isArray(a.terms) ? a.terms : [];
			if (e.length === 0) i("terms", "is empty");
			else if (e.length > n.terms) i("terms", `holds more than ${n.terms} terms`);
			else if (e.some((e) => typeof e == "string" && e.length > n.termLength)) i("terms", `holds a term longer than ${n.termLength} characters`);
			else if (!a.style && !a.link) i("", "says neither style nor link: it would do nothing");
			else if (e.every((e) => typeof e == "string" && e)) {
				let t = [...e].sort((e, t) => t.length - e.length).map((e) => `${/^\w/.test(e) ? "(?<![A-Za-z0-9_])" : ""}${w(e)}${/\w$/.test(e) ? "(?![A-Za-z0-9_])" : ""}`), { group: n, ...r } = a;
				m = E(new RegExp(t.join("|"), `gd${a.ignoreCase ? "i" : ""}`), r);
			}
		} else if (a.builtIn !== void 0) {
			if (!s.has(a.builtIn)) i("builtIn", `is not one of ${[...s].join(", ")}`);
			else if (a.builtIn === "links") m = y(a);
			else if (a.builtIn === "formulaDigits") {
				let e = Array.isArray(a.formulas) ? a.formulas : [];
				e.length ? e.length > n.terms ? i("formulas", `holds more than ${n.terms} formulas`) : e.some((e) => typeof e != "string" || !/^[A-Za-z0-9()]{1,40}$/.test(e) || !/\d/.test(e)) ? i("formulas", "holds something that is not a formula with a digit (letters, digits and brackets)") : m = T(e, a.style ?? { subscript: !0 }) : i("formulas", "lists no formulas (formulaDigits sets only the formulas listed)");
			} else {
				let e = b(a.markers ?? "a-z");
				if (!e) i("markers", "is not a list of marker characters with ranges (a-h)");
				else {
					let t = a.style ?? { superscript: !0 };
					m = a.builtIn === "trailingMarker" ? S(e, t) : C(e, t);
				}
			}
		}
		m && r.push({
			index: t,
			...typeof a.id == "string" ? { id: a.id } : {},
			auto: a.auto !== !1,
			places: d,
			bounded: h,
			find: m
		});
	}), u.length) {
		let e = u[0], t = u.length > 1 ? ` and ${u.length - 1} more` : "";
		throw new a(`text rule ${e.rule}${e.key ? ` (${e.key})` : ""} ${e.message}${t}`, u);
	}
	return {
		rules: r,
		limits: n
	};
}
var k = (e) => (RegExp(`${e.source}|`).exec("")?.length ?? 1) - 1, A = (e) => typeof e == "string" || e.type === "text" && !e.link, j = (e) => typeof e == "string" ? e : e.text;
function M(e, t, n) {
	let r = [], i = 0;
	for (; i < e.length;) {
		let a = e[i];
		if (!A(a)) {
			r.push(a), i += 1;
			continue;
		}
		let o = i;
		for (; o < e.length && A(e[o]);) o += 1;
		r.push(...N(e.slice(i, o), t, n)), i = o;
	}
	return r;
}
function N(e, t, n) {
	let r = e.map(j).join("");
	if (!r) return [...e];
	if (t.bounded && r.length > n.textLength) return n.skipped.push({
		rule: t.index,
		...t.id ? { id: t.id } : {},
		length: r.length,
		start: r.slice(0, 40)
	}), [...e];
	let i = [];
	for (let e of t.find(r).sort((e, t) => e.start - t.start)) {
		let t = i[i.length - 1];
		e.end <= e.start || t && e.start < t.end || i.push(e);
	}
	if (!i.length) return [...e];
	if (n.matches += i.length, n.matches > n.limit) throw new a(`the text rules found more than ${n.limit} matches in one document (rule ${t.index}${t.id ? `, "${t.id}"` : ""} reached it)`);
	let o = [], s = 0;
	for (let t of e) {
		let e = j(t), n = s, r = s + e.length;
		if (s = r, !e) continue;
		let a = /* @__PURE__ */ new Set([n, r]);
		for (let e of i) e.start > n && e.start < r && a.add(e.start), e.end > n && e.end < r && a.add(e.end);
		let c = [...a].sort((e, t) => e - t);
		for (let r = 0; r + 1 < c.length; r += 1) {
			let a = c[r], s = c[r + 1], l = e.slice(a - n, s - n), u = i.find((e) => e.start <= a && e.end >= s);
			if (!u) {
				o.push(typeof t == "string" ? l : {
					...t,
					text: l
				});
				continue;
			}
			let d = typeof t == "string" ? {
				type: "text",
				text: l
			} : {
				...t,
				text: l
			};
			o.push({
				...d,
				...u.style ?? {},
				...u.href ? { link: u.href } : {}
			});
		}
	}
	return o;
}
function P(e, t, n) {
	if (t === !1) return [];
	let r = new Set(t ?? []);
	return e.rules.filter((e) => (e.auto || e.id !== void 0 && r.has(e.id)) && (!e.places || e.places.has(n)));
}
function F(e, n, r = {}) {
	let i = I(n.limits), a = r.use ? n.rules.filter((e) => e.id !== void 0 && r.use.includes(e.id)) : P(n, r.setting, r.place ?? "paragraph"), o = t(e);
	if (!o.length) return o;
	for (let e of a) o = M(o, e, i);
	return o;
}
var I = (e) => ({
	matches: 0,
	limit: e.matches,
	skipped: [],
	textLength: e.textLength
});
function L(e, t = {}) {
	if (!e.textRules?.length) return {
		document: e,
		skipped: []
	};
	let n = O(e.textRules, t), r = I(n.limits), i = {
		compiled: n,
		budget: r,
		part: null
	}, a = e.sections.map((e) => {
		let t = {
			...e,
			body: R(e.body, {
				...i,
				part: null
			}, void 0)
		};
		if (e.header && (t.header = R(e.header, {
			...i,
			part: "header"
		}, void 0)), e.footer && (t.footer = R(e.footer, {
			...i,
			part: "footer"
		}, void 0)), e.firstPage) {
			let n = {};
			e.firstPage.header && (n.header = R(e.firstPage.header, {
				...i,
				part: "header"
			}, void 0)), e.firstPage.footer && (n.footer = R(e.firstPage.footer, {
				...i,
				part: "footer"
			}, void 0)), t.firstPage = n;
		}
		return t;
	}), { textRules: o, ...s } = e;
	return {
		document: {
			...s,
			sections: a
		},
		skipped: r.skipped
	};
}
function R(e, t, n) {
	return e.map((e) => z(e, t, e.textRules === void 0 ? n : e.textRules));
}
function z(e, n, r) {
	let i = (e, i) => {
		let a = n.part ?? i, o = P(n.compiled, r, a);
		if (!o.length) return e;
		let s = t(e);
		for (let e of o) s = M(s, e, n.budget);
		return s.length === 1 && typeof s[0] == "string" ? s[0] : s;
	}, a = (e, t) => e === void 0 ? void 0 : i(e, t), o = (e, t) => e == null ? e : i(e, t), s = (e, t, n) => ({
		...e,
		label: i(e.label, t),
		value: o(e.value, n) ?? null
	}), c = (e, t) => {
		let n = { ...e };
		for (let [e, r] of Object.entries(t)) r !== void 0 && (n[e] = r);
		return n;
	};
	switch (e.type) {
		case "heading": return {
			...e,
			content: i(e.content, "heading")
		};
		case "paragraph": {
			let t = e.style === "caption" ? "caption" : e.style === "note" || e.style === "small" ? "note" : "paragraph";
			return {
				...e,
				content: i(e.content, t)
			};
		}
		case "list": {
			let t = (e) => e.map((e) => {
				if (typeof e != "object" || !e || Array.isArray(e) || "type" in e) return i(e, "list");
				let n = e;
				return {
					...n,
					content: i(n.content, "list"),
					...n.items ? { items: t(n.items) } : {}
				};
			});
			return {
				...e,
				items: t(e.items)
			};
		}
		case "fields": return c(e, {
			title: a(e.title, "label"),
			rows: e.rows.map((e) => s(e, "label", "value"))
		});
		case "table": return B(e, n, r, i);
		case "figure":
		case "spreadsheet": return c(e, {
			caption: e.caption ? {
				...e.caption,
				text: i(e.caption.text, "caption")
			} : void 0,
			note: a(e.note, "note"),
			placeholder: a(e.placeholder, "note")
		});
		case "figureGrid": return c(e, {
			caption: e.caption ? {
				...e.caption,
				text: i(e.caption.text, "caption")
			} : void 0,
			items: e.items.map((e) => c(e, {
				label: a(e.label, "caption"),
				placeholder: a(e.placeholder, "note")
			}))
		});
		case "signature": return c(e, {
			label: a(e.label, "signature"),
			name: o(e.name, "signature"),
			title: o(e.title, "signature"),
			lines: e.lines?.map((e) => s(e, "label", "value"))
		});
		case "choices": return c(e, {
			label: a(e.label, "choice"),
			answer: o(e.answer, "value")
		});
		case "pinned":
		case "frame": return {
			...e,
			blocks: R(e.blocks, n, r)
		};
		case "toc": return c(e, { title: a(e.title, "heading") });
		default: return e;
	}
}
function B(t, n, r, i) {
	let a = t.rows.map((t) => ({
		...t,
		cells: t.cells.map((t) => {
			let a = e(t);
			if (a.blocks?.length) return {
				...a,
				blocks: R(a.blocks, n, r)
			};
			if (a.content === null || a.content === void 0) return t;
			let o = i(a.content, "cell");
			return t === null || typeof t == "string" || Array.isArray(t) || typeof t == "object" && "type" in t ? o : {
				...a,
				content: o
			};
		})
	})), o = {
		...t,
		rows: a
	};
	return t.caption && (o.caption = {
		...t.caption,
		text: i(t.caption.text, "caption")
	}), t.note !== void 0 && (o.note = i(t.note, "note")), o;
}
export { g as a, r as c, O as i, a as n, F as o, L as r, n as s, i as t };

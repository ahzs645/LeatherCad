import { t as e } from "./lzw-BWcpU7Cq.js";
import { a as t, c as n, i as r, l as i, n as a, s as o, t as s } from "./primitives-BWL0qa3h.js";
import { unzlibSync as c, zlibSync as l } from "fflate";
// src/ream/pdf/objects.ts
var u = Symbol("PDF_NULL"), d = class {
	value;
	constructor(e) {
		this.value = e;
	}
}, f = class {
	id;
	generation;
	constructor(e, t = 0) {
		this.id = e, this.generation = t;
	}
}, p = class {
	dict;
	data;
	constructor(e, t) {
		this.dict = e, this.data = t;
	}
}, m = class {
	bytes;
	constructor(e) {
		this.bytes = e;
	}
}, ee = class {
	token;
	constructor(e) {
		this.token = e;
	}
}, h = (e) => new d(e), te = (e, t = 0) => new f(e, t), g = (e) => new Map(Object.entries(e)), ne = (e, t) => new p(g(e), t), re = (e, t) => new p(g({
	...e,
	Filter: h("FlateDecode")
}), l(t)), ie = (e) => {
	let t = [];
	for (let n of e) t.push(n.codePointAt(0));
	let n = [];
	for (let e of t) if (e < 65536) n.push(e);
	else {
		let t = e - 65536;
		n.push(55296 + (t >> 10)), n.push(56320 + (t & 1023));
	}
	let r = new Uint8Array(2 + n.length * 2);
	r[0] = 254, r[1] = 255;
	for (let e = 0; e < n.length; e++) r[2 + e * 2] = n[e] >> 8 & 255, r[2 + e * 2 + 1] = n[e] & 255;
	return new m(r);
};
// src/ream/pdf-reader/encodings.ts
function _(e, ...t) {
	let n = /* @__PURE__ */ new Map(), r = e;
	for (let e of t) for (let t of e.split(/\s+/u).filter(Boolean)) t !== "." && n.set(r, t), r++;
	return n;
}
var v = _(32, "space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright asterisk plus comma hyphen period slash", "zero one two three four five six seven eight nine colon semicolon less equal greater question", "at A B C D E F G H I J K L M N O", "P Q R S T U V W X Y Z bracketleft backslash bracketright asciicircum underscore", "grave a b c d e f g h i j k l m n o", "p q r s t u v w x y z braceleft bar braceright asciitilde ."), y = new Map([
	...v,
	..._(39, "quoteright"),
	..._(96, "quoteleft"),
	..._(160, ". exclamdown cent sterling fraction yen florin section currency quotesingle quotedblleft guillemotleft guilsinglleft guilsinglright fi fl", ". endash dagger daggerdbl periodcentered . paragraph bullet quotesinglbase quotedblbase quotedblright guillemotright ellipsis perthousand . questiondown", ". grave acute circumflex tilde macron breve dotaccent dieresis . ring cedilla . hungarumlaut ogonek caron", "emdash . . . . . . . . . . . . . . .", ". AE . ordfeminine . . . . Lslash Oslash OE ordmasculine . . . .", ". ae . . . dotlessi . . lslash oslash oe germandbls . . . .")
]), ae = new Map([...v, ..._(128, "Euro . quotesinglbase florin quotedblbase ellipsis dagger daggerdbl circumflex perthousand Scaron guilsinglleft OE . Zcaron .", ". quoteleft quoteright quotedblleft quotedblright bullet endash emdash tilde trademark scaron guilsinglright oe . zcaron Ydieresis")]), oe = new Map([...v, ..._(128, "Adieresis Aring Ccedilla Eacute Ntilde Odieresis Udieresis aacute agrave acircumflex adieresis atilde aring ccedilla eacute egrave", "ecircumflex edieresis iacute igrave icircumflex idieresis ntilde oacute ograve ocircumflex odieresis otilde uacute ugrave ucircumflex udieresis", "dagger degree cent sterling section bullet paragraph germandbls registered copyright trademark acute dieresis notequal AE Oslash", "infinity plusminus lessequal greaterequal yen mu partialdiff summation product pi integral ordfeminine ordmasculine Omega ae oslash", "questiondown exclamdown logicalnot radical florin approxequal Delta guillemotleft guillemotright ellipsis space Agrave Atilde Otilde OE oe", "endash emdash quotedblleft quotedblright quoteleft quoteright divide lozenge ydieresis Ydieresis fraction currency guilsinglleft guilsinglright fi fl", "daggerdbl periodcentered quotesinglbase quotedblbase perthousand Acircumflex Ecircumflex Aacute Edieresis Egrave Iacute Icircumflex Idieresis Igrave Oacute Ocircumflex", ". Ograve Uacute Ucircumflex Ugrave dotlessi circumflex tilde macron breve dotaccent ring cedilla hungarumlaut ogonek caron")]), se = _(160, "space exclamdown cent sterling currency yen brokenbar section dieresis copyright ordfeminine guillemotleft logicalnot hyphen registered macron", "degree plusminus twosuperior threesuperior acute mu paragraph periodcentered cedilla onesuperior ordmasculine guillemotright onequarter onehalf threequarters questiondown", "Agrave Aacute Acircumflex Atilde Adieresis Aring AE Ccedilla Egrave Eacute Ecircumflex Edieresis Igrave Iacute Icircumflex Idieresis", "Eth Ntilde Ograve Oacute Ocircumflex Otilde Odieresis multiply Oslash Ugrave Uacute Ucircumflex Udieresis Yacute Thorn germandbls", "agrave aacute acircumflex atilde adieresis aring ae ccedilla egrave eacute ecircumflex edieresis igrave iacute icircumflex idieresis", "eth ntilde ograve oacute ocircumflex otilde odieresis divide oslash ugrave uacute ucircumflex udieresis yacute thorn ydieresis");
function ce(e) {
	return se.get(e);
}
var le = {
	StandardEncoding: y,
	WinAnsiEncoding: ae,
	MacRomanEncoding: oe
};
function ue(e) {
	return e in le ? le[e] : void 0;
}
function de() {
	return y;
}
var fe = /* @__PURE__ */ new Set([
	"courier",
	"courier-bold",
	"courier-oblique",
	"courier-boldoblique",
	"helvetica",
	"helvetica-bold",
	"helvetica-oblique",
	"helvetica-boldoblique",
	"times-roman",
	"times-bold",
	"times-italic",
	"times-bolditalic"
]), pe = "\n.notdef .null nonmarkingreturn space exclam quotedbl numbersign dollar\npercent ampersand quotesingle parenleft parenright asterisk plus comma\nhyphen period slash zero one two three four\nfive six seven eight nine colon semicolon less\nequal greater question at A B C D\nE F G H I J K L\nM N O P Q R S T\nU V W X Y Z bracketleft backslash\nbracketright asciicircum underscore grave a b c d\ne f g h i j k l\nm n o p q r s t\nu v w x y z braceleft bar\nbraceright asciitilde Adieresis Aring Ccedilla Eacute Ntilde Odieresis\nUdieresis aacute agrave acircumflex adieresis atilde aring ccedilla\neacute egrave ecircumflex edieresis iacute igrave icircumflex idieresis\nntilde oacute ograve ocircumflex odieresis otilde uacute ugrave\nucircumflex udieresis dagger degree cent sterling section bullet\nparagraph germandbls registered copyright trademark acute dieresis notequal\nAE Oslash infinity plusminus lessequal greaterequal yen mu\npartialdiff summation product pi integral ordfeminine ordmasculine Omega\nae oslash questiondown exclamdown logicalnot radical florin approxequal\nDelta guillemotleft guillemotright ellipsis nonbreakingspace Agrave Atilde Otilde\nOE oe endash emdash quotedblleft quotedblright quoteleft quoteright\ndivide lozenge ydieresis Ydieresis fraction currency guilsinglleft guilsinglright\nfi fl daggerdbl periodcentered quotesinglbase quotedblbase perthousand Acircumflex\nEcircumflex Aacute Edieresis Egrave Iacute Icircumflex Idieresis Igrave\nOacute Ocircumflex apple Ograve Uacute Ucircumflex Ugrave dotlessi\ncircumflex tilde macron breve dotaccent ring cedilla hungarumlaut\nogonek caron Lslash lslash Scaron scaron Zcaron zcaron\nbrokenbar Eth eth Yacute yacute Thorn thorn minus\nmultiply onesuperior twosuperior threesuperior onehalf onequarter threequarters franc\nGbreve gbreve Idotaccent Scedilla scedilla Cacute cacute Ccaron\nccaron dcroat\n".split(/\s+/u).filter(Boolean);
function me(e) {
	return pe[e];
}
function he(e) {
	return fe.has(e.trim().replace(/^[A-Za-z]{6}\+/u, "").toLowerCase());
}
var ge = new Map([
	...[
		728,
		711,
		710,
		729,
		733,
		731,
		730,
		732
	].map((e, t) => [24 + t, e]),
	...[
		8226,
		8224,
		8225,
		8230,
		8212,
		8211,
		402,
		8260,
		8249,
		8250,
		8722,
		8240,
		8222,
		8220,
		8221,
		8216,
		8217,
		8218,
		8482,
		64257,
		64258,
		321,
		338,
		352,
		376,
		381,
		305,
		322,
		339,
		353,
		382
	].map((e, t) => [128 + t, e]),
	[160, 8364]
]);
function _e(e) {
	if (e[0] === 254 && e[1] === 255) {
		let t = "";
		for (let n = 2; n + 1 < e.length; n += 2) t += String.fromCharCode(e[n] << 8 | e[n + 1]);
		return t;
	}
	if (e[0] === 239 && e[1] === 187 && e[2] === 191) return new TextDecoder("utf-8").decode(e.subarray(3));
	let t = "";
	for (let n of e) t += String.fromCodePoint(ge.get(n) ?? n);
	return t;
}
// src/ream/pdf-reader/decrypt.ts
var b = Uint8Array.from([
	40,
	191,
	78,
	94,
	78,
	117,
	138,
	65,
	100,
	0,
	78,
	86,
	255,
	250,
	1,
	8,
	46,
	46,
	0,
	182,
	208,
	104,
	62,
	128,
	47,
	12,
	169,
	254,
	100,
	83,
	105,
	122
]), ve = Uint8Array.from([
	115,
	65,
	108,
	84
]), x = /* @__PURE__ */ new Uint8Array(16), S = /* @__PURE__ */ new Uint8Array();
function ye(e, t, n = "") {
	let r = e.get("Filter");
	if (!(r instanceof d) || r.value !== "Standard") return { refused: "handler" };
	let i = k(e.get("V")), a = k(e.get("R")), o = A(e.get("O")), s = A(e.get("U")), c = Te(e, i, a);
	if (c.stream === "none" && c.string === "none") return { decryptor: { decrypt: (e) => e } };
	let l;
	if (a >= 5 || i >= 5) l = Ce(s, A(e.get("UE")), n) ?? we(o, s, A(e.get("OE")), n);
	else {
		let r = Math.max(5, Math.min(16, (k(e.get("Length")) || 40) / 8)), i = Array.isArray(t) ? A(t[0]) : S, c = (t) => {
			let n = be(o, k(e.get("P")) | 0, i, a, r, e.get("EncryptMetadata") !== !1, t);
			return xe(n, a, i, s) ? n : void 0;
		};
		l = c(w(n)) ?? c(Se(n, o, a, r));
	}
	if (!l) return { refused: "password" };
	let u = l;
	return { decryptor: { decrypt: (e, t, n) => O(e, t, n, u, c) } };
}
function be(e, t, n, i, a, o, s) {
	let c = i >= 4 && !o ? Uint8Array.from([
		255,
		255,
		255,
		255
	]) : S, l = r(M(s, e.subarray(0, 32), Oe(t), n, c));
	if (i >= 3) for (let e = 0; e < 50; e++) l = r(l.subarray(0, a));
	return l.subarray(0, a);
}
function xe(e, n, i, a) {
	if (n <= 2) return a.length < 32 || N(t(e, b), a.subarray(0, 32));
	if (a.length < 16) return !0;
	let o = t(e, r(M(b, i)));
	for (let n = 1; n <= 19; n++) o = t(C(e, n), o);
	return N(o, a.subarray(0, 16));
}
function Se(e, n, i, a) {
	let o = r(w(e));
	if (i >= 3) for (let e = 0; e < 50; e++) o = r(o);
	let s = o.subarray(0, i >= 3 ? a : 5), c = n.subarray(0, 32);
	if (i <= 2) return t(s, c);
	for (let e = 19; e >= 0; e--) c = t(C(s, e), c);
	return c;
}
function C(e, t) {
	return e.map((e) => e ^ t);
}
function Ce(e, t, n) {
	if (e.length < 48 || t.length < 32) return;
	let r = T(n), i = e.subarray(32, 40), a = e.subarray(40, 48);
	if (!N(E(r, i, S), e.subarray(0, 32))) return;
	let o = E(r, a, S);
	return s(o, x, t.subarray(0, 32), !1);
}
function we(e, t, n, r) {
	if (e.length < 48 || t.length < 48 || n.length < 32) return;
	let i = T(r), a = t.subarray(0, 48);
	if (!N(E(i, e.subarray(32, 40), a), e.subarray(0, 32))) return;
	let o = E(i, e.subarray(40, 48), a);
	return s(o, x, n.subarray(0, 32), !1);
}
function w(e) {
	let t = j(e), n = /* @__PURE__ */ new Uint8Array(32), r = Math.min(t.length, 32);
	return n.set(t.subarray(0, r), 0), n.set(b.subarray(0, 32 - r), r), n;
}
function T(e) {
	return new TextEncoder().encode(e).subarray(0, 127);
}
function E(e, t, r) {
	let s = o(M(e, t, r));
	for (let t = 1; t <= 256; t++) {
		let c = M(e, s, r), l = new Uint8Array(c.length * 64);
		for (let e = 0; e < 64; e++) l.set(c, e * c.length);
		let u = a(s.subarray(0, 16), s.subarray(16, 32), l), d = 0;
		for (let e = 0; e < 16; e++) d += u[e];
		let f = d % 3;
		if (s = f === 0 ? o(u) : f === 1 ? n(u) : i(u), t >= 64 && u[u.length - 1] <= t - 32) break;
	}
	return s.subarray(0, 32);
}
function Te(e, t, n) {
	if (t < 4) return {
		stream: "rc4",
		string: "rc4"
	};
	let r = n >= 5 || t >= 5 ? "aesv3" : "rc4", i = (t) => {
		let n = e.get(t), i = n instanceof d ? n.value : "StdCF";
		if (i === "Identity") return "none";
		let a = e.get("CF"), o = a instanceof Map ? a.get(i) : void 0, s = o instanceof Map ? o.get("CFM") : void 0;
		if (s instanceof d) {
			if (s.value === "AESV2") return "aesv2";
			if (s.value === "AESV3") return "aesv3";
			if (s.value === "V2") return "rc4";
			if (s.value === "None") return "none";
		}
		return r;
	};
	return {
		stream: i("StmF"),
		string: i("StrF")
	};
}
function Ee(e, t, n, i) {
	let a = i ? ve : S, o = new Uint8Array(e.length + 5 + a.length);
	return o.set(e, 0), o[e.length] = t & 255, o[e.length + 1] = t >> 8 & 255, o[e.length + 2] = t >> 16 & 255, o[e.length + 3] = n & 255, o[e.length + 4] = n >> 8 & 255, o.set(a, e.length + 5), r(o).subarray(0, Math.min(e.length + 5, 16));
}
function D(e, n, r, i, a) {
	if (a === "none") return e;
	if (a === "aesv3") return e.length < 16 ? e : s(i, e.subarray(0, 16), e.subarray(16), !0);
	let o = Ee(i, n, r, a === "aesv2");
	return a === "aesv2" ? e.length < 16 ? e : s(o, e.subarray(0, 16), e.subarray(16), !0) : t(o, e);
}
function O(e, t, n, r, i) {
	if (typeof e == "string") return De(D(j(e), t, n, r, i.string));
	if (e instanceof m) return new m(D(e.bytes, t, n, r, i.string));
	if (e instanceof p) {
		let a = O(e.dict, t, n, r, i), o = D(e.data, t, n, r, i.stream);
		return new p(a instanceof Map ? a : e.dict, o);
	}
	if (Array.isArray(e)) return e.map((e) => O(e, t, n, r, i));
	if (e instanceof Map) {
		let a = /* @__PURE__ */ new Map();
		for (let [o, s] of e) a.set(o, O(s, t, n, r, i));
		return a;
	}
	return e;
}
function k(e) {
	return typeof e == "number" ? e : 0;
}
function A(e) {
	return e instanceof m ? e.bytes : typeof e == "string" ? j(e) : S;
}
function j(e) {
	let t = new Uint8Array(e.length);
	for (let n = 0; n < e.length; n++) t[n] = e.charCodeAt(n) & 255;
	return t;
}
function De(e) {
	let t = "";
	for (let n of e) t += String.fromCharCode(n);
	return t;
}
function Oe(e) {
	let t = e >>> 0;
	return Uint8Array.from([
		t & 255,
		t >> 8 & 255,
		t >> 16 & 255,
		t >> 24 & 255
	]);
}
function M(...e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function N(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return !1;
	return !0;
}
// src/ream/pdf-reader/lexer.ts
function P(e) {
	return e === 0 || e === 9 || e === 10 || e === 12 || e === 13 || e === 32;
}
function F(e) {
	return e === 40 || e === 41 || e === 60 || e === 62 || e === 91 || e === 93 || e === 123 || e === 125 || e === 47 || e === 37;
}
function I(e) {
	return !P(e) && !F(e);
}
function L(e) {
	return e >= 48 && e <= 57 ? e - 48 : e >= 65 && e <= 70 ? e - 65 + 10 : e >= 97 && e <= 102 ? e - 97 + 10 : -1;
}
var R = class {
	buf;
	pos;
	constructor(e, t = 0) {
		this.buf = e, this.pos = t;
	}
	get length() {
		return this.buf.length;
	}
	slice(e, t) {
		return this.buf.subarray(Math.max(0, e), Math.min(this.buf.length, Math.max(e, t)));
	}
	byteAt(e) {
		return e >= 0 && e < this.buf.length ? this.buf[e] : -1;
	}
	skipWhitespace() {
		let e = this.buf;
		for (; this.pos < e.length;) {
			let t = e[this.pos];
			if (P(t)) this.pos++;
			else if (t === 37) for (this.pos++; this.pos < e.length && e[this.pos] !== 10 && e[this.pos] !== 13;) this.pos++;
			else break;
		}
	}
	nextToken() {
		this.skipWhitespace();
		let e = this.buf;
		if (this.pos >= e.length) return { kind: "eof" };
		let t = e[this.pos];
		switch (t) {
			case 91: return this.pos++, { kind: "arrayOpen" };
			case 93: return this.pos++, { kind: "arrayClose" };
			case 60: return e[this.pos + 1] === 60 ? (this.pos += 2, { kind: "dictOpen" }) : this.readHexString();
			case 62: return e[this.pos + 1] === 62 ? (this.pos += 2, { kind: "dictClose" }) : (this.pos++, this.nextToken());
			case 40: return this.readLiteralString();
			case 47: return this.readName();
			case 123:
			case 125: return this.pos++, {
				kind: "keyword",
				value: String.fromCharCode(t)
			};
		}
		return t === 43 || t === 45 || t === 46 || t >= 48 && t <= 57 ? this.readNumber() : I(t) ? this.readKeyword() : (this.pos++, this.nextToken());
	}
	readNumber() {
		let e = this.buf, t = this.pos;
		for ((e[this.pos] === 43 || e[this.pos] === 45) && this.pos++; this.pos < e.length;) {
			let t = e[this.pos];
			if (t >= 48 && t <= 57 || t === 46) this.pos++;
			else break;
		}
		let n = z(e.subarray(t, this.pos)), r = Number(n);
		return {
			kind: "num",
			value: Number.isFinite(r) ? r : 0
		};
	}
	readName() {
		let e = this.buf;
		this.pos++;
		let t = [];
		for (; this.pos < e.length;) {
			let n = e[this.pos];
			if (!I(n)) break;
			if (n === 35 && this.pos + 2 < e.length) {
				let n = L(e[this.pos + 1]), r = L(e[this.pos + 2]);
				if (n >= 0 && r >= 0) {
					t.push(n * 16 + r), this.pos += 3;
					continue;
				}
			}
			t.push(n), this.pos++;
		}
		return {
			kind: "name",
			value: z(Uint8Array.from(t))
		};
	}
	readKeyword() {
		let e = this.buf, t = this.pos;
		for (; this.pos < e.length && I(e[this.pos]);) this.pos++;
		return {
			kind: "keyword",
			value: z(e.subarray(t, this.pos))
		};
	}
	readHexString() {
		let e = this.buf;
		this.pos++;
		let t = [], n = -1;
		for (; this.pos < e.length;) {
			let r = e[this.pos];
			if (this.pos++, r === 62) break;
			let i = L(r);
			i < 0 || (n < 0 ? n = i : (t.push(n * 16 + i), n = -1));
		}
		return n >= 0 && t.push(n * 16), {
			kind: "hexstr",
			bytes: Uint8Array.from(t)
		};
	}
	readLiteralString() {
		let e = this.buf;
		this.pos++;
		let t = [], n = 1;
		for (; this.pos < e.length;) {
			let r = e[this.pos];
			if (this.pos++, r === 92) {
				if (this.pos >= e.length) break;
				let n = e[this.pos];
				switch (this.pos++, n) {
					case 110:
						t.push(10);
						break;
					case 114:
						t.push(13);
						break;
					case 116:
						t.push(9);
						break;
					case 98:
						t.push(8);
						break;
					case 102:
						t.push(12);
						break;
					case 10: break;
					case 13:
						e[this.pos] === 10 && this.pos++;
						break;
					default: if (n >= 48 && n <= 55) {
						let r = n - 48;
						for (let t = 0; t < 2 && this.pos < e.length; t++) {
							let t = e[this.pos];
							if (t < 48 || t > 55) break;
							r = r * 8 + (t - 48), this.pos++;
						}
						t.push(r & 255);
					} else t.push(n);
				}
			} else if (r === 40) n++, t.push(r);
			else if (r === 41) {
				if (n--, n === 0) break;
				t.push(r);
			} else t.push(r);
		}
		return {
			kind: "str",
			value: z(Uint8Array.from(t))
		};
	}
	indexOfAscii(e, t) {
		let n = this.buf, r = e.length;
		outer: for (let i = t; i <= n.length - r; i++) {
			for (let t = 0; t < r; t++) if (n[i + t] !== e.charCodeAt(t)) continue outer;
			return i;
		}
		return -1;
	}
	indexOfKeyword(e, t) {
		for (let n = this.indexOfAscii(e, t); n >= 0; n = this.indexOfAscii(e, n + 1)) {
			let r = this.byteAt(n - 1), i = this.byteAt(n + e.length);
			if ((n === t || r < 0 || P(r)) && (i < 0 || P(i) || F(i))) return n;
		}
		return -1;
	}
	readStreamBody(e) {
		let t = this.buf;
		t[this.pos] === 13 && t[this.pos + 1] === 10 ? this.pos += 2 : (t[this.pos] === 10 || t[this.pos] === 13) && (this.pos += 1);
		let n = this.pos;
		if (e !== void 0 && e >= 0 && n + e <= t.length) return this.pos = n + e, t.subarray(n, n + e);
		let r = this.indexOfAscii("endstream", n), i = r < 0 ? t.length : r, a = i;
		return a > n && t[a - 1] === 10 && a--, a > n && t[a - 1] === 13 && a--, this.pos = i, t.subarray(n, a);
	}
};
function z(e) {
	let t = "";
	for (let n of e) t += String.fromCharCode(n);
	return t;
}
// src/ream/pdf-reader/parser.ts
function B(e, t) {
	return H(e, e.nextToken(), t);
}
function V(e, t) {
	let n = e.nextToken();
	if (n.kind !== "num") return;
	let r = e.nextToken();
	if (r.kind !== "num") return;
	let i = e.nextToken();
	if (i.kind !== "keyword" || i.value !== "obj") return;
	let a = B(e, t), o = e.pos, s = e.nextToken();
	return (s.kind !== "keyword" || s.value !== "endobj") && (e.pos = o), {
		id: n.value,
		generation: r.value,
		value: a
	};
}
function H(e, t, n) {
	switch (t.kind) {
		case "num": return ke(e, t.value);
		case "name": return new d(t.value);
		case "str": return t.value;
		case "hexstr": return new m(t.bytes);
		case "arrayOpen": return Ae(e, n);
		case "dictOpen": return je(e, n);
		case "keyword": return t.value === "true" || t.value !== "false" && u;
		default: return u;
	}
}
function ke(e, t) {
	if (!Number.isInteger(t) || t < 0) return t;
	let n = e.pos, r = e.nextToken();
	if (r.kind === "num" && Number.isInteger(r.value)) {
		let n = e.nextToken();
		if (n.kind === "keyword" && n.value === "R") return new f(t, r.value);
	}
	return e.pos = n, t;
}
function Ae(e, t) {
	let n = [];
	for (;;) {
		let r = e.nextToken();
		if (r.kind === "arrayClose" || r.kind === "eof") break;
		n.push(H(e, r, t));
	}
	return n;
}
function je(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (;;) {
		let r = e.nextToken();
		if (r.kind === "dictClose" || r.kind === "eof") break;
		if (r.kind !== "name") {
			(r.kind === "arrayOpen" || r.kind === "dictOpen") && H(e, r, t);
			continue;
		}
		let i = B(e, t);
		n.set(r.value, i);
	}
	let r = e.pos, i = e.nextToken();
	if (i.kind === "keyword" && i.value === "stream") {
		let r = n.get("Length"), i;
		typeof r == "number" ? i = r : r instanceof f && t && (i = t(r));
		let a = e.readStreamBody(i), o = e.nextToken();
		return o.kind !== "keyword" || o.value, new p(n, a);
	}
	return e.pos = r, n;
}
// src/ream/pdf-reader/predictor.ts
function U(e, t) {
	if (t.predictor < 2) return e;
	let n = Math.max(1, Math.ceil(t.colors * t.bitsPerComponent / 8)), r = Math.ceil(t.colors * t.bitsPerComponent * t.columns / 8);
	if (r <= 0) return e;
	if (t.predictor === 2) {
		if (t.bitsPerComponent !== 8) return e;
		let i = Math.floor(e.length / r), a = e.slice(0, i * r);
		for (let e = 0; e < i; e++) {
			let t = e * r;
			for (let e = n; e < r; e++) a[t + e] = a[t + e] + a[t + e - n] & 255;
		}
		return a;
	}
	let i = r + 1, a = Math.floor(e.length / i), o = new Uint8Array(a * r), s = new Uint8Array(r);
	for (let t = 0; t < a; t++) {
		let a = e[t * i], c = t * i + 1, l = t * r;
		for (let t = 0; t < r; t++) {
			let r = e[c + t], i = t >= n ? o[l + t - n] : 0, u = s[t], d = t >= n ? s[t - n] : 0, f;
			switch (a) {
				case 1:
					f = r + i;
					break;
				case 2:
					f = r + u;
					break;
				case 3:
					f = r + (i + u >> 1);
					break;
				case 4:
					f = r + Me(i, u, d);
					break;
				default: f = r;
			}
			o[l + t] = f & 255;
		}
		s = o.subarray(l, l + r);
	}
	return o;
}
function Me(e, t, n) {
	let r = e + t - n, i = Math.abs(r - e), a = Math.abs(r - t), o = Math.abs(r - n);
	return i <= a && i <= o ? e : a <= o ? t : n;
}
// src/ream/pdf-reader/stream-filters.ts
function W(e) {
	let t = [], n = 0;
	for (; n < e.length;) {
		let r = e[n++];
		if (r === 128) break;
		if (r < 128) for (let i = 0; i <= r && n < e.length; i++) t.push(e[n++]);
		else {
			let i = e[n++] ?? 0;
			for (let e = 0; e < 257 - r; e++) t.push(i);
		}
	}
	return Uint8Array.from(t);
}
function G(e) {
	let t = [], n = 0, r = 0;
	for (let i of e) {
		if (i === 126) break;
		i <= 32 || (i === 122 && r === 0 ? t.push(0, 0, 0, 0) : i < 33 || i > 117 || (n = n * 85 + (i - 33), ++r === 5 && (t.push(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255), n = 0, r = 0)));
	}
	if (r > 0) {
		for (let e = r; e < 5; e++) n = n * 85 + 84;
		for (let e = 0; e < r - 1; e++) t.push(n >>> 24 - e * 8 & 255);
	}
	return Uint8Array.from(t);
}
function K(e) {
	let t = [], n = -1;
	for (let r of e) {
		if (r === 62) break;
		let e = Ne(r);
		e < 0 || (n < 0 ? n = e : (t.push(n << 4 | e), n = -1));
	}
	return n >= 0 && t.push(n << 4), Uint8Array.from(t);
}
function Ne(e) {
	return e >= 48 && e <= 57 ? e - 48 : e >= 65 && e <= 70 ? e - 65 + 10 : e >= 97 && e <= 102 ? e - 97 + 10 : -1;
}
// src/ream/pdf-reader/document.ts
var Pe = [
	0,
	0,
	612,
	792
], q = 5e4, Fe = 2e5, Ie = class t {
	buf;
	xref;
	trailer;
	filters;
	cache = /* @__PURE__ */ new Map();
	objStmCache = /* @__PURE__ */ new Map();
	decryptor;
	refused;
	encryptObjNum = -1;
	constructor(e, t, n, r = {}) {
		this.buf = e, this.xref = t, this.trailer = n, this.filters = r;
	}
	static parse(e, n = "", r = {}) {
		let i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map();
		try {
			let t = ze(e);
			if (t >= 0) {
				let n = Be(e, t, i, r);
				a = n.xref, o = n.trailer;
			}
		} catch {}
		if (a.size === 0 || !(o.get("Root") instanceof f)) {
			let t = Ke(e, i, r);
			for (let [e, n] of t.xref) a.has(e) || a.set(e, n);
			!(o.get("Root") instanceof f) && t.root && (o = new Map(o), o.set("Root", t.root));
		}
		let s = new t(e, a, o, r);
		for (let e of i) s.unknownFilters.add(e);
		return s.initEncryption(n), s;
	}
	initEncryption(e) {
		let t = this.trailer.get("Encrypt");
		if (t === void 0) return;
		t instanceof f && (this.encryptObjNum = t.id);
		let n = this.resolve(t);
		if (!(n instanceof Map)) return;
		let r = this.trailer.get("ID"), i = ye(n, Array.isArray(r) ? r : void 0, e);
		"decryptor" in i ? this.decryptor = i.decryptor : this.refused = i.refused;
	}
	lengthResolver = (e) => {
		let t = this.resolve(e);
		return typeof t == "number" ? t : void 0;
	};
	resolve(e) {
		if (!(e instanceof f)) return e;
		let t = this.cache.get(e.id);
		if (t !== void 0) return t;
		let n = this.xref.get(e.id);
		if (n === void 0) return u;
		this.cache.set(e.id, u);
		let r = u;
		if (n.kind === "uncompressed") {
			if (n.offset >= 0 && n.offset < this.buf.length) {
				let t = V(new R(this.buf, n.offset), this.lengthResolver);
				r = t ? t.value : u, this.decryptor && e.id !== this.encryptObjNum && (r = this.decryptor.decrypt(r, e.id, t?.generation ?? 0));
			}
		} else r = this.objectFromStream(n.streamObj).get(e.id) ?? u;
		return this.cache.set(e.id, r), r;
	}
	objectFromStream(e) {
		let t = this.objStmCache.get(e);
		if (t) return t;
		let n = /* @__PURE__ */ new Map();
		this.objStmCache.set(e, n);
		let r = this.xref.get(e);
		if (!r || r.kind !== "uncompressed") return n;
		let i = V(new R(this.buf, r.offset), this.lengthResolver);
		if (!i || !(i.value instanceof p)) return n;
		let a = i.value;
		if (this.decryptor) {
			let t = this.decryptor.decrypt(a, e, i.generation);
			t instanceof p && (a = t);
		}
		let o = X(a, this.unknownFilters, this.filters), s = Q(this.resolve(a.dict.get("First") ?? u));
		for (let e of We(o, Q(this.resolve(a.dict.get("N") ?? u)))) n.set(e.id, B(new R(o, s + e.off), this.lengthResolver));
		return n;
	}
	get(e, t) {
		return this.resolve(e.get(t) ?? u);
	}
	get catalog() {
		let e = this.resolve(this.trailer.get("Root") ?? u);
		return e instanceof Map ? e : /* @__PURE__ */ new Map();
	}
	get encryptionUnsupported() {
		return this.trailer.get("Encrypt") !== void 0 && this.decryptor === void 0;
	}
	get passwordRefused() {
		return this.refused === "password";
	}
	pages() {
		let e = [], t = this.get(this.catalog, "Pages");
		return t instanceof Map && this.walkPageTree(t, {}, e, /* @__PURE__ */ new Set()), e;
	}
	walkPageTree(e, t, n, r) {
		if (n.length >= q || r.has(e)) return;
		r.add(e);
		let i = $(this.get(e, "MediaBox")) ?? t.mediaBox, a = $(this.get(e, "CropBox")) ?? t.cropBox, o = this.get(e, "Resources"), s = o instanceof Map ? o : t.resources, c = qe(this.get(e, "Rotate")) ?? t.rotate, l = e.get("Type"), u = this.get(e, "Kids");
		if (l instanceof d && l.value === "Pages" && Array.isArray(u)) {
			for (let e of u) {
				let t = this.resolve(e);
				if (t instanceof Map && this.walkPageTree(t, {
					mediaBox: i,
					cropBox: a,
					resources: s,
					rotate: c
				}, n, r), n.length >= q) break;
			}
			return;
		}
		let f = i !== void 0 && Xe(i) ? i : Pe;
		n.push({
			dict: e,
			mediaBox: f,
			cropBox: Ze(f, a),
			rotate: c ?? 0,
			resources: s
		});
	}
	pageContent(e) {
		let t = this.get(e.dict, "Contents"), n = [];
		if (t instanceof p) n.push(t);
		else if (Array.isArray(t)) for (let e of t) {
			let t = this.resolve(e);
			t instanceof p && n.push(t);
		}
		return Je(n.map((e) => this.streamData(e)));
	}
	streamData(t) {
		let n = t.data, r = this.resolve(t.dict.get("Filter") ?? u), i = Array.isArray(r) ? r : [r], a = !1;
		for (let r of i) if (r instanceof d) {
			if (r.value === "FlateDecode" || r.value === "Fl") try {
				n = c(n), a = !0;
			} catch {}
			else if (Y[r.value]) n = Y[r.value](n), a = !0;
			else if (r.value === "LZWDecode" || r.value === "LZW") {
				let r = this.resolve(t.dict.get("DecodeParms") ?? u), i = Array.isArray(r) ? this.resolve(r[0] ?? u) : r, o = i instanceof Map ? this.resolve(i.get("EarlyChange") ?? u) : void 0;
				n = e(n, {
					earlyChange: o === 0 ? 0 : 1,
					limit: Le
				}), a = !0;
			} else if (this.filters[r.value]) {
				let e = J(this.filters[r.value], n);
				e ? n = e : this.unknownFilters.add(r.value);
			} else Re.has(r.value) || this.unknownFilters.add(r.value);
		}
		return a ? Ge(this, t.dict, n) : n;
	}
	unknownFilters = /* @__PURE__ */ new Set();
};
function J(e, t) {
	if (e) try {
		let n = e(t);
		return n.length > 0 ? n : void 0;
	} catch {
		return;
	}
}
var Le = 1 << 28, Y = {
	ASCIIHexDecode: K,
	AHx: K,
	ASCII85Decode: G,
	A85: G,
	RunLengthDecode: W,
	RL: W
}, Re = /* @__PURE__ */ new Set([
	"DCTDecode",
	"DCT",
	"JPXDecode",
	"JBIG2Decode",
	"CCITTFaxDecode",
	"CCF",
	"Crypt"
]);
function ze(e) {
	let t = Ye(e, "startxref");
	if (t < 0) return -1;
	let n = new R(e, t + 9).nextToken();
	return n.kind === "num" ? n.value : -1;
}
function Be(e, t, n, r = {}) {
	let i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Set(), s = [t];
	for (; s.length > 0;) {
		let t = s.shift();
		if (t < 0 || t >= e.length || o.has(t)) continue;
		o.add(t);
		let c = Ve(e, t, n, r);
		if (!c) continue;
		for (let [e, t] of c.xref) i.has(e) || i.set(e, t);
		a.size === 0 && (a = c.trailer);
		let l = c.trailer.get("XRefStm");
		typeof l == "number" && s.push(l);
		let u = c.trailer.get("Prev");
		typeof u == "number" && s.push(u);
	}
	return {
		xref: i,
		trailer: a
	};
}
function Ve(e, t, n, r = {}) {
	let i = new R(e, t), a = i.nextToken();
	if (a.kind === "keyword" && a.value === "xref") return He(i);
	let o = V(new R(e, t));
	if (o && o.value instanceof p) return Ue(o.value, n, r);
}
function He(e) {
	let t = /* @__PURE__ */ new Map();
	for (;;) {
		let n = e.nextToken();
		if (n.kind === "keyword" && n.value === "trailer") break;
		if (n.kind !== "num") return;
		let r = n.value, i = e.nextToken();
		if (i.kind !== "num") return;
		let a = i.value;
		for (let n = 0; n < a; n++) {
			let i = e.nextToken(), a = e.nextToken(), o = e.nextToken();
			if (i.kind !== "num" || a.kind !== "num" || o.kind !== "keyword") return;
			o.value === "n" && !t.has(r + n) && t.set(r + n, {
				kind: "uncompressed",
				offset: i.value
			});
		}
	}
	let n = B(e);
	return {
		xref: t,
		trailer: n instanceof Map ? n : /* @__PURE__ */ new Map()
	};
}
function Ue(e, t, n = {}) {
	let r = e.dict, i = r.get("W");
	if (!Array.isArray(i) || i.length < 3) return;
	let a = Q(i[0]), o = Q(i[1]), s = Q(i[2]), c = a + o + s;
	if (c <= 0) return;
	let l = X(e, t, n), u = Q(r.get("Size")), d = r.get("Index"), f = Array.isArray(d) ? d.map(Q) : [0, u], p = /* @__PURE__ */ new Map(), m = 0;
	for (let e = 0; e + 1 < f.length; e += 2) {
		let t = f[e], n = f[e + 1];
		for (let e = 0; e < n && m + c <= l.length; e++) {
			let n = a === 0 ? 1 : Z(l, m, a), r = Z(l, m + a, o), i = Z(l, m + a + o, s);
			m += c;
			let u = t + e;
			p.has(u) || (n === 1 ? p.set(u, {
				kind: "uncompressed",
				offset: r
			}) : n === 2 && p.set(u, {
				kind: "compressed",
				streamObj: r,
				index: i
			}));
		}
	}
	return {
		xref: p,
		trailer: r
	};
}
function We(e, t) {
	let n = [], r = new R(e, 0);
	for (let e = 0; e < Math.min(t, Fe); e++) {
		let e = r.nextToken(), t = r.nextToken();
		if (e.kind !== "num" || t.kind !== "num") break;
		n.push({
			id: e.value,
			off: t.value
		});
	}
	return n;
}
function X(e, t, n = {}) {
	let r = e.data, i = e.dict.get("Filter") ?? u, a = Array.isArray(i) ? i : [i];
	for (let e of a) if (e instanceof d) {
		if (e.value === "FlateDecode" || e.value === "Fl") try {
			r = c(r);
		} catch {
			return /* @__PURE__ */ new Uint8Array();
		}
		else if (!Re.has(e.value)) {
			let i = J(n[e.value], r);
			i ? r = i : t?.add(e.value);
		}
	}
	let o = e.dict.get("DecodeParms") ?? e.dict.get("DP"), s = o instanceof Map ? o : Array.isArray(o) ? o.find((e) => e instanceof Map) : void 0;
	if (s) {
		let e = Q(s.get("Predictor"));
		e >= 2 && (r = U(r, {
			predictor: e,
			colors: Q(s.get("Colors")) || 1,
			bitsPerComponent: Q(s.get("BitsPerComponent")) || 8,
			columns: Q(s.get("Columns")) || 1
		}));
	}
	return r;
}
function Ge(e, t, n) {
	let r = e.get(t, "DecodeParms"), i = r instanceof Map ? r : void 0;
	if (!i) return n;
	let a = Q(e.get(i, "Predictor"));
	return a < 2 ? n : U(n, {
		predictor: a,
		colors: Q(e.get(i, "Colors")) || 1,
		bitsPerComponent: Q(e.get(i, "BitsPerComponent")) || 8,
		columns: Q(e.get(i, "Columns")) || 1
	});
}
function Ke(e, t, n = {}) {
	let r = /* @__PURE__ */ new Map(), i = [], a, o = new R(e), s, c;
	for (;;) {
		o.skipWhitespace();
		let t = o.pos, n = o.nextToken();
		if (n.kind === "eof") break;
		if (n.kind === "keyword" && n.value === "obj" && s && c) {
			r.set(s.value, {
				kind: "uncompressed",
				offset: s.start
			});
			let t = V(new R(e, s.start))?.value, n = t instanceof p ? t.dict : t;
			if (n instanceof Map) {
				let e = n.get("Type");
				e instanceof d && e.value === "Catalog" && a === void 0 ? a = new f(s.value, c.value) : e instanceof d && e.value === "ObjStm" && i.push(s.value);
			}
		}
		s = c, c = n.kind === "num" ? {
			start: t,
			value: n.value
		} : void 0;
	}
	for (let o of i) {
		let i = r.get(o);
		if (!i || i.kind !== "uncompressed") continue;
		let s = V(new R(e, i.offset));
		if (!s || !(s.value instanceof p)) continue;
		let c = X(s.value, t, n), l = Q(s.value.dict.get("First") ?? u);
		We(c, Q(s.value.dict.get("N") ?? u)).forEach((e, t) => {
			if (r.has(e.id) || r.set(e.id, {
				kind: "compressed",
				streamObj: o,
				index: t
			}), a === void 0) {
				let t = B(new R(c, l + e.off));
				if (t instanceof Map) {
					let n = t.get("Type");
					n instanceof d && n.value === "Catalog" && (a = new f(e.id, 0));
				}
			}
		});
	}
	return {
		xref: r,
		root: a
	};
}
function Z(e, t, n) {
	let r = 0;
	for (let i = 0; i < n; i++) r = r * 256 + (e[t + i] ?? 0);
	return r;
}
function Q(e) {
	return typeof e == "number" ? e : 0;
}
function $(e) {
	if (!Array.isArray(e) || e.length < 4) return;
	let t = e.slice(0, 4).map((e) => typeof e == "number" ? e : NaN);
	if (!t.some((e) => !Number.isFinite(e))) return [
		t[0],
		t[1],
		t[2],
		t[3]
	];
}
function qe(e) {
	if (typeof e == "number" && Number.isFinite(e) && e % 90 == 0) return [
		0,
		90,
		180,
		270
	][(e / 90 % 4 + 4) % 4];
}
function Je(e) {
	if (e.length === 1) return e[0];
	let t = e.reduce((e, t) => e + t.length + 1, 0), n = new Uint8Array(Math.max(0, t - 1)), r = 0;
	return e.forEach((t, i) => {
		n.set(t, r), r += t.length, i < e.length - 1 && (n[r++] = 10);
	}), n;
}
function Ye(e, t) {
	let n = t.length;
	outer: for (let r = e.length - n; r >= 0; r--) {
		for (let i = 0; i < n; i++) if (e[r + i] !== t.charCodeAt(i)) continue outer;
		return r;
	}
	return -1;
}
function Xe([e, t, n, r]) {
	return Math.abs(n - e) > 1 && Math.abs(r - t) > 1;
}
function Ze(e, t) {
	if (!t) return e;
	let [n, r, i, a] = e, [o, s, c, l] = t, u = Math.max(Math.min(n, i), Math.min(o, c)), d = Math.max(Math.min(r, a), Math.min(s, l)), f = Math.min(Math.max(n, i), Math.max(o, c)), p = Math.min(Math.max(r, a), Math.max(s, l));
	return f - u > 1 && p - d > 1 ? [
		u,
		d,
		f,
		p
	] : e;
}
export { ne as C, te as S, f as _, U as a, g as b, he as c, de as d, ce as f, ee as g, d as h, W as i, me as l, m, G as n, R as o, u as p, K as r, ue as s, Ie as t, _e as u, p as v, ie as w, h as x, re as y };

/* Confere a junção do progresso de dois aparelhos (junta.js). Sem erro, mostra só "junção ok". */
const fs = require("fs"), assert = require("assert");
eval(fs.readFileSync(__dirname + "/../junta.js", "utf8") + ";globalThis.J=JUNTA");
const v = x => ({ l: {}, d: {}, r: {}, t: {}, c: {}, s: null, h: [], ...x }), j = (a, b, z) => J(v(a), v(b), z && v(z)), eq = assert.deepStrictEqual;
const sim = (a, m = {}) => ({ t: "rapido", ids: ["x", "y"], p: [[0], [0]], a, i: 0, fim: 9, ...m });
/* sem base: nada se perde e a mesma cópia não conta em dobro */
eq(j({ r: { x: [1, 0, 1] } }, { r: { y: [0, 1, 0] } }).e.r, { x: [1, 0, 1], y: [0, 1, 0] });
eq(j({ r: { x: [2, 1, 1] }, l: { a: 1 } }, { r: { x: [2, 1, 1] } }).e.r, { x: [2, 1, 1] });
/* com base: as respostas dos dois somam, inclusive em questão nova */
eq(j({ r: { x: [2, 0, 1], n: [1, 0, 1] } }, { r: { x: [1, 1, 0], n: [1, 0, 1] } }, { r: { x: [1, 0, 1] } }).e.r, { x: [2, 1, 0], n: [2, 0, 1] });
/* desmarcar vale; a tarefa marcada no outro continua */
eq(j({ l: {}, d: { q: [0, 0] } }, { l: { a: 1, b: 1 }, d: { q: [1, 1] } }, { l: { a: 1 }, d: { q: [1, 0] } }).e, v({ l: { b: 1 }, d: { q: [0, 1] } }));
/* o mesmo simulado aberto nos dois: as respostas se completam */
eq(j({ s: sim([0, null]) }, { s: sim([null, 3]) }, { s: sim([null, null]) }).e.s.a, [0, 3]);
/* cronômetro: a pausa feita em um aparelho chega ao outro, sem virar outro simulado; se os dois contaram, fica o maior */
{ const k = (g, p = 0) => ({ k: { g, p } }), x = j({ s: sim([0, null], k(0)) }, { s: sim([null, null], k(0, 7)) }, { s: sim([null, null], k(0)) }); eq([x.e.s.k, x.e.s.a, x.outro], [{ g: 0, p: 7 }, [0, null], null]); eq(j({ s: sim([0, null], k(5)) }, { s: sim([0, null], k(8)) }, { s: sim([0, null], k(2)) }).e.s.k.g, 8); }
/* encerrado em um, continua encerrado */
eq(j({ s: null, h: [{ d: 5, t: "rapido", b: 0 }] }, { s: sim([0, 1]) }, { s: sim([0, null]) }).e.s, null);
/* simulados diferentes: nenhum some em silêncio */
{ const x = j({ s: sim([0, null]) }, { s: sim([1, 1], { fim: 20 }) }); eq([x.e.s.fim, x.outro.fim], [9, 20]); }
/* o tempo acabou nos dois ao mesmo tempo: um resultado só e respostas contadas uma vez */
{ const x = j({ r: { x: [1, 0, 1] }, h: [{ d: 10, t: "rapido", b: 1 }] }, { r: { x: [1, 0, 1], y: [0, 1, 0] }, h: [{ d: 11, t: "rapido", b: 0 }] }, { s: sim([0, null]) }).e; eq(x.h, [{ d: 11, t: "rapido", b: 0 }]); eq(x.r, { x: [1, 0, 1], y: [0, 1, 0] }); }
/* histórico: entra o que é novo de cada lado, sem repetir */
eq(j({ h: [{ d: 3, t: "a" }, { d: 1, t: "a" }] }, { h: [{ d: 2, t: "a" }, { d: 1, t: "a" }] }, { h: [{ d: 1, t: "a" }] }).e.h.map(x => x.d), [3, 2, 1]);
/* a ordem dos aparelhos não muda o resultado */
{ const a = { r: { x: [3, 1, 1] }, c: { 1: [2, 50] } }, b = { r: { x: [1, 4, 0] }, c: { 1: [0, 0] } }; eq(j(a, b).e.r, j(b, a).e.r); eq(j(a, b).e.c, { 1: [2, 50] }); eq(j(b, a).e.c, { 1: [2, 50] }); }
console.log("junção ok");

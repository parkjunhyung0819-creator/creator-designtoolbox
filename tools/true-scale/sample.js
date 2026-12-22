async function sample2() {
  let a = library2(),
    im = await demo(-1);
  S.objs = [
    obj2({ ...a["아크릴"][7], w: 85, h: 93.5, im, outline: true, margin: 2 }, 0, 0),
    obj2(a["문구"][5], 107, 18),
    obj2(a["원화"][4], 184, 31.74),
  ];
  S.sel = S.objs[0].key;
}

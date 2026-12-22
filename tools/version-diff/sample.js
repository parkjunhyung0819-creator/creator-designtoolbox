async function sample1() {
  S.a = [await demo()];
  S.b = [await demo(0, true)];
  pairUp();
}

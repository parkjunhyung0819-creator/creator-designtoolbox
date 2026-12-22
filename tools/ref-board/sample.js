async function sample4() {
  let imgs = [];
  for (let i of [3, 4, 0, 1, 6, 2, 5, 7, 10]) imgs.push(await demo(i));
  await import4(imgs);
  layout4();
}

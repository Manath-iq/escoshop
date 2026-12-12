import {mkdir,writeFile} from 'node:fs/promises';

// Public product-reference photography, not a claim about Esco stock.
const selections=[
  ['airpods-max','apple-airpods-max-silver'],
  ['airpods','apple-airpods'],
  ['homepod','apple-homepod-mini-cosmic-grey'],
  ['beats-flex','beats-flex-wireless-earphones'],
  ['magsafe-case','iphone-12-silicone-case-with-magsafe-plum'],
  ['battery-pack','apple-magsafe-battery-pack'],
  ['echo','amazon-echo-plus'],
  ['watch','apple-watch-series-4-gold']
];
await mkdir('public/assets/products',{recursive:true});
await Promise.all(selections.map(async([id,slug])=>{
  const url=`https://cdn.dummyjson.com/product-images/mobile-accessories/${slug}/1.webp`;
  const response=await fetch(url);
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error(`Image unavailable: ${id}`);
  const data=Buffer.from(await response.arrayBuffer());
  await writeFile(`public/assets/products/${id}.webp`,data);
  console.log(`${id}: ${data.length} bytes`);
}));

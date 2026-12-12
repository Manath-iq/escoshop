import {mkdir,writeFile} from 'node:fs/promises';
const token=process.env.BOT_TOKEN;
if(!token)throw new Error('BOT_TOKEN required via private card');
const directory='docs/brand/emoji-originals';
await mkdir(directory,{recursive:true});
async function api(method,body){
  try{
    const r=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json();if(!d.ok)throw new Error();return d.result;
  }catch{throw new Error(`Telegram ${method} failed`);}
}
const set=await api('getStickerSet',{name:'emodzi_eskoshop_by_TgEmodziBot'});
const manifest={source:'https://t.me/addemoji/emodzi_eskoshop_by_TgEmodziBot',title:set.title,items:[]};
for(const [index,sticker] of set.stickers.slice(0,100).entries()){
  const fileId=sticker.is_animated||sticker.is_video?sticker.thumbnail?.file_id:sticker.file_id;
  if(!fileId)continue;
  const info=await api('getFile',{file_id:fileId});
  const ext=info.file_path.split('.').at(-1);
  if(!['webp','png','jpg'].includes(ext))continue;
  let r;try{r=await fetch(`https://api.telegram.org/file/bot${token}/${info.file_path}`);}catch{throw new Error('Emoji file download failed');}
  if(!r.ok)throw new Error('Emoji file download failed');
  const file=`${String(index).padStart(3,'0')}.${ext}`;
  await writeFile(`${directory}/${file}`,Buffer.from(await r.arrayBuffer()));
  manifest.items.push({index,file,emoji:sticker.emoji,customEmojiId:sticker.custom_emoji_id,preview:!!(sticker.is_animated||sticker.is_video)});
}
await writeFile('docs/brand/emoji-manifest.json',JSON.stringify(manifest,null,2));
console.log(JSON.stringify({title:manifest.title,downloaded:manifest.items.length,path:directory}));

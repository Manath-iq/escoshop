import {products as initialProducts,type Product} from '../src/catalog';

export const isAdmin=(id:number)=>id===726186585||id===784079458;
type Row={id:string;data:string;revision:number;deleted:number;image_type:string|null};
export type CatalogProduct=Product&{revision:number};
export async function listProducts(db:D1Database):Promise<CatalogProduct[]>{
  const {results}=await db.prepare('SELECT id,data,revision,deleted,image_type FROM catalog_products ORDER BY updated_at DESC,id').all<Row>();
  const overridden=new Set(results.map(row=>row.id));
  return [...results.filter(row=>!row.deleted).map(row=>({...JSON.parse(row.data),id:row.id,revision:row.revision,...(row.image_type?{image:`/api/product-images/${row.id}?v=${row.revision}`}:{})})),...initialProducts.filter(p=>!overridden.has(p.id)).map(p=>({...p,revision:0}))];
}
export function parseProduct(input:unknown):Omit<Product,'id'|'image'|'inStock'>&{inStock:boolean}{
  if(!input||typeof input!=='object')throw new Error('Проверь поля товара');
  const body=input as Record<string,unknown>;
  function text(key:string,max:number,required=false){
    const value=body[key];
    if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))throw new Error(`Проверь поле «${{name:'Название',brand:'Бренд',category:'Категория',color:'Цвет',caption:'Краткое описание',description:'Описание'}[key]||key}»`);
    return value.trim();
  }
  const specs=body.specs;
  if(!Array.isArray(specs)||specs.length>10||specs.some(pair=>!Array.isArray(pair)||pair.length!==2||pair.some(v=>typeof v!=='string'||v.length>150)))throw new Error('Не более 10 характеристик, до 150 символов каждая');
  return {name:text('name',100,true),brand:text('brand',60),category:text('category',50,true),color:text('color',40),caption:text('caption',150),description:text('description',3000),specs:specs.map(([k,v]):[string,string]=>[k.trim(),v.trim()]).filter(([k,v])=>k&&v),inStock:body.inStock!==false};
}
export function decodeImage(value:unknown):{bytes:ArrayBuffer;type:string}|null{
  if(value===undefined||value===null||value==='')return null;
  if(typeof value!=='string'||value.length>550000)throw new Error('Фото слишком большое');
  const match=value.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if(!match)throw new Error('Нужна фотография JPEG, PNG или WebP');
  let bytes:Uint8Array<ArrayBuffer>;
  try{bytes=Uint8Array.from(atob(match[2]),char=>char.charCodeAt(0));}catch{throw new Error('Не удалось прочитать фото');}
  if(bytes.length<12||bytes.length>400000)throw new Error('Размер фото должен быть до 400 КБ');
  const type=match[1];
  const valid=type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:type==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if(!valid)throw new Error('Формат фотографии не совпадает с файлом');
  return {bytes:bytes.buffer,type};
}

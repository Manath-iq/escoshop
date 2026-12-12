import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowLeft,Check,ImagePlus,LoaderCircle,Pencil,Plus,Trash2,X} from 'lucide-react';
import type {Product} from './catalog';

const empty:Product={id:'',name:'',brand:'Apple',category:'Смартфоны',color:'',caption:'',description:'',image:'',specs:[]};
async function preparePhoto(file:File){
  if(file.size>15_000_000)throw new Error('Выбери фото до 15 МБ');
  if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(file.type))throw new Error('Выбери JPEG, PNG или WebP');
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();image.src=url;await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw new Error();
    const canvas=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error();ctx.drawImage(image,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.68,.5,.32]){
      const data=canvas.toDataURL('image/webp',quality);
      if(data.length<530000)return data;
    }
    throw new Error('Фото слишком детальное. Выбери изображение поменьше.');
  }catch(error){throw new Error(error instanceof Error&&error.message.includes('Фото')?error.message:'Не удалось открыть фото. На iPhone выбери JPEG или PNG.');}
  finally{URL.revokeObjectURL(url);}
}
export function AdminCatalog({products,onRefresh,onNotice}:{products:Product[];onRefresh:()=>Promise<void>;onNotice:(text:string)=>void}){
  const [editing,setEditing]=useState<Product|null>(null),[draft,setDraft]=useState<Product>(empty),[imageData,setImageData]=useState('');
  const [busy,setBusy]=useState(false),[photoBusy,setPhotoBusy]=useState(false),[error,setError]=useState(''),[remove,setRemove]=useState<Product|null>(null);
  const deletion=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(remove)deletion.current?.showModal();},[remove]);
  useEffect(()=>{heading.current?.focus();document.querySelector('.screen-scroll')?.scrollTo({top:0});},[editing]);
  const edit=(product:Product)=>{setDraft({...product,specs:product.specs.map(p=>[...p])});setEditing(product);setImageData('');setError('');};
  async function mutate(method:string,body:unknown){
    const response=await fetch('/api/admin/products',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await response.json() as {error?:string};if(!response.ok)throw new Error(result.error||'Не удалось сохранить');
  }
  async function save(event:FormEvent){
    event.preventDefault();if(busy||photoBusy)return;setBusy(true);setError('');
    try{
      await mutate(draft.id?'PUT':'POST',{...draft,...(imageData?{imageData}:{})});
      setEditing(null);onNotice('Товар сохранён');
      await onRefresh().catch(()=>onNotice('Товар сохранён. Переоткрой приложение, чтобы обновить список.'));
    }catch(error){setError(error instanceof Error?error.message:'Не удалось сохранить. Проверь соединение.');}finally{setBusy(false);}
  }
  async function deleteProduct(){
    if(!remove||busy)return;setBusy(true);setError('');
    try{await mutate('DELETE',{id:remove.id,revision:remove.revision});deletion.current?.close();setRemove(null);onNotice('Товар удалён');await onRefresh().catch(()=>onNotice('Товар удалён. Переоткрой приложение, чтобы обновить список.'));}
    catch(error){setError(error instanceof Error?error.message:'Не удалось удалить');}finally{setBusy(false);}
  }
  return <section className="admin-catalog">
    {editing?<>
      <button className="admin-back" disabled={busy} onClick={()=>setEditing(null)}><ArrowLeft size={17}/> Все товары</button>
      <h2 ref={heading} tabIndex={-1}>{draft.id?'Редактировать товар':'Новый товар'}</h2>
      <form className="product-form" onSubmit={save}>
        <label className="photo-picker"><span className="photo-picker-preview">{imageData||draft.image?<img src={imageData||draft.image} alt="Фото товара"/>:<ImagePlus size={32}/>}</span><span>{photoBusy?'Обрабатываем фото…':draft.image||imageData?'Заменить фото':'Добавить фото'}</span><input aria-label="Фото товара" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" disabled={busy||photoBusy} onChange={async event=>{const file=event.target.files?.[0];if(!file)return;setPhotoBusy(true);setError('');try{setImageData(await preparePhoto(file));}catch(e){setError(e instanceof Error?e.message:'Не удалось загрузить фото');}finally{setPhotoBusy(false);event.target.value='';}}}/></label>
        <label>Название<input required maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="iPhone 16 Pro"/></label>
        <div className="form-two"><label>Бренд<input maxLength={60} value={draft.brand} onChange={e=>setDraft({...draft,brand:e.target.value})}/></label><label>Категория<input required maxLength={50} list="catalog-category-options" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}/><datalist id="catalog-category-options">{[...new Set(['Смартфоны',...products.map(p=>p.category)])].map(c=><option key={c} value={c}/>)}</datalist></label></div>
        <label>Краткое описание<input maxLength={150} value={draft.caption} onChange={e=>setDraft({...draft,caption:e.target.value})} placeholder="256 ГБ · новый"/></label>
        <label>Цвет<input maxLength={40} value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})} placeholder="Чёрный"/></label>
        <label>Описание<textarea rows={4} maxLength={3000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
        <fieldset><legend>Характеристики</legend>{draft.specs.map(([name,value],i)=><div className="spec-row" key={i}><input aria-label={`Характеристика ${i+1}`} placeholder="Память" maxLength={150} value={name} onChange={e=>setDraft({...draft,specs:draft.specs.map((pair,j)=>j===i?[e.target.value,pair[1]]:pair)})}/><input aria-label={`Значение ${i+1}`} placeholder="256 ГБ" maxLength={150} value={value} onChange={e=>setDraft({...draft,specs:draft.specs.map((pair,j)=>j===i?[pair[0],e.target.value]:pair)})}/><button type="button" className="icon-button" aria-label={`Удалить характеристику ${i+1}`} onClick={()=>setDraft({...draft,specs:draft.specs.filter((_,j)=>j!==i)})}><X size={16}/></button></div>)}{draft.specs.length<10&&<button type="button" className="add-spec" onClick={()=>setDraft({...draft,specs:[...draft.specs,['','']]})}><Plus size={16}/> Добавить характеристику</button>}</fieldset>
        {error&&<p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary" disabled={busy||photoBusy||(!draft.image&&!imageData)}>{busy?<LoaderCircle size={18}/>:<Check size={18}/>} {busy?'Сохраняем…':'Сохранить товар'}</button>
      </form>
    </>:<>
      <div className="admin-intro"><span>{products.length} товаров в каталоге</span><button className="button button-primary" onClick={()=>edit(empty)}><Plus size={18}/> Добавить товар</button></div>
      {products.map(product=><div className="admin-product" key={product.id}><img src={product.image} alt=""/><div><strong>{product.name}</strong><small>{product.category}</small></div><button className="icon-button" aria-label={`Изменить ${product.name}`} onClick={()=>edit(product)}><Pencil size={18}/></button><button className="icon-button delete-product" aria-label={`Удалить ${product.name}`} onClick={()=>{setError('');setRemove(product);}}><Trash2 size={18}/></button></div>)}
    </>}
    {remove&&<dialog ref={deletion} className="admin-confirm" aria-labelledby="delete-title" onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>setRemove(null)}><h2 id="delete-title">Удалить товар?</h2><p>{remove.name} исчезнет из каталога.</p>{error&&<p role="alert" className="form-error">{error}</p>}<button className="button button-secondary" autoFocus disabled={busy} onClick={()=>deletion.current?.close()}>Оставить</button><button className="button button-danger" disabled={busy} onClick={()=>void deleteProduct()}>{busy?'Удаляем…':'Удалить товар'}</button></dialog>}
  </section>;
}

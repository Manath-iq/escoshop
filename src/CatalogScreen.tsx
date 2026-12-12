import {useState} from 'react';
import {ArrowRight,ChevronRight,LayoutGrid,Search,X} from 'lucide-react';
import {type Product} from './catalog';

export function CatalogScreen({products,onStore,onProduct,loading,error,onRetry}:{products:Product[];onStore:()=>void;onProduct:(product:Product)=>void;loading:boolean;error:string;onRetry:()=>void}){
  const categories=['Все',...new Set(products.map(product=>product.category))];
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('Все');
  const found=products.filter(p=>(category==='Все'||p.category===category)&&`${p.name} ${p.brand}`.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')));
  return <section className="catalog-screen" aria-label="Каталог товаров">
    <div className="catalog-brand-heading"><h2>Выбирай<br/>своё.</h2><span>{products.length} <small>в каталоге</small></span></div>
    <label className="catalog-search"><Search size={19}/><input aria-label="Поиск по каталогу" type="search" placeholder="Название или бренд" value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button aria-label="Очистить поиск" onClick={()=>setQuery('')}><X size={17}/></button>}</label>
    <div className="catalog-categories" aria-label="Категории">{categories.map(item=><button key={item} aria-pressed={category===item} onClick={()=>setCategory(item)}>{item}</button>)}<span>{found.length} товаров</span></div>
    {loading&&<p className="catalog-reference" role="status">Загружаем каталог…</p>}
    {error&&<div className="error-banner" role="alert">{error}<button onClick={onRetry}>Повторить</button></div>}
    {found.length?<div className="catalog-grid">{found.map(product=><button key={product.id} className="catalog-card" aria-label={`Подробнее: ${product.name}`} onClick={()=>onProduct(product)}><span className="catalog-image"><img src={product.image} alt={product.name} width={600} height={600} loading="lazy"/></span><small>{product.brand}</small><strong>{product.name}</strong><span>{product.caption}</span><ChevronRight size={16}/></button>)}</div>:<div className="catalog-empty"><span className="catalog-empty-icon"><LayoutGrid size={28}/></span><h2>{query?'Ничего не найдено':'Пока нет товаров'}</h2><p>{query?'Попробуй другое название.':'Товары появятся здесь после добавления в каталог.'}</p>{query?<button className="button button-secondary" onClick={()=>setQuery('')}>Очистить поиск</button>:<button className="catalog-store-link" onClick={onStore}>Информация о магазине <ArrowRight size={16}/></button>}</div>}
  </section>;
}

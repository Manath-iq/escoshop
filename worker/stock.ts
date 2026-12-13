/** Уведомления бота: «Сообщить о наличии» по товару и подписки по параметрам (категория, бренд).
 *  Каждый получатель получает одно сообщение на событие. Напоминания по товару после отправки снимаются. */
type Item={id:string;name:string;category:string;brand:string};
export async function notifyCatalogEvent(db:D1Database,botToken:string,item:Item,appUrl:string,reason:'new'|'restock'){
  const users=new Set<number>();
  if(reason==='restock'){
    const {results}=await db.prepare('SELECT user_id FROM stock_alerts WHERE product_id=?').bind(item.id).all<{user_id:number}>();
    results.forEach(r=>users.add(r.user_id));
  }
  const {results:subs}=await db.prepare("SELECT DISTINCT user_id FROM catalog_subs WHERE (category='' OR category=?) AND (brand='' OR brand=?)").bind(item.category,item.brand).all<{user_id:number}>();
  subs.forEach(r=>users.add(r.user_id));
  const head=reason==='restock'?'Товар снова в наличии':'Новое в каталоге';
  for(const chat_id of users){
    try{
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        chat_id,
        text:`${head}: «${item.name}»${item.brand?`, ${item.brand}`:''}.\nEsco, Нижнекамск, Рамус Молл, первый этаж.`,
        reply_markup:{inline_keyboard:[[{text:'Открыть приложение',web_app:{url:appUrl}}]]}
      })});
    }catch{/* пользователь мог не запускать бота: пропускаем */}
  }
  if(reason==='restock')await db.prepare('DELETE FROM stock_alerts WHERE product_id=?').bind(item.id).run();
  return users.size;
}

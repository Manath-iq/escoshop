/** «Сообщить о наличии»: когда администратор снова отмечает товар «в наличии», бот пишет подписчикам один раз. */
export async function notifyBackInStock(db:D1Database,botToken:string,productId:string,name:string,appUrl:string){
  const {results}=await db.prepare('SELECT user_id FROM stock_alerts WHERE product_id=?').bind(productId).all<{user_id:number}>();
  for(const {user_id} of results){
    try{
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        chat_id:user_id,
        text:`Товар снова в наличии: «${name}».\nEsco, Нижнекамск, Рамус Молл, первый этаж.`,
        reply_markup:{inline_keyboard:[[{text:'Открыть приложение',web_app:{url:appUrl}}]]}
      })});
    }catch{/* пользователь мог не запускать бота: пропускаем */}
  }
  await db.prepare('DELETE FROM stock_alerts WHERE product_id=?').bind(productId).run();
  return results.length;
}

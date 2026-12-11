export type Product = { id:string; name:string; category:string; family:'orbit'|'loop'|'halo'; color:string; detail:string; material:string; size:string; tag?:string };
export const products:Product[] = [
  {id:'orbit-01',name:'Orbit',category:'С собой',family:'orbit',color:'Графит',detail:'Любимый напиток. Свой ритм. Лаконичная термобутылка с мягким силиконовым кольцом — для длинного дня в городе.',material:'Сталь · силикон',size:'500 мл',tag:'Выбор Esco'},
  {id:'loop-01',name:'Loop',category:'Аксессуары',family:'loop',color:'Ледяной синий',detail:'Маленькие вещи больше не теряются. Мягкий органайзер для проводов, ключей и всего, что хочется держать рядом.',material:'Мягкий силикон',size:'16 × 9 см',tag:'Новая форма'},
  {id:'halo-01',name:'Halo',category:'Для дома',family:'halo',color:'Молочный',detail:'Тихий свет для своего пространства. Матовый плафон рассеивает свет и превращает обычный вечер в маленький ритуал.',material:'Стекло · алюминий',size:'18 × 14 см'},
  {id:'orbit-02',name:'Orbit Mini',category:'С собой',family:'orbit',color:'Графит',detail:'Та же выразительная форма в компактном размере. Помещается в маленькую сумку и всегда готова к прогулке.',material:'Сталь · силикон',size:'350 мл'},
  {id:'loop-02',name:'Loop Pocket',category:'Аксессуары',family:'loop',color:'Ледяной синий',detail:'Карманный порядок. Компактный пенал для самых нужных мелочей с приятной на ощупь поверхностью.',material:'Мягкий силикон',size:'11 × 7 см'},
  {id:'halo-02',name:'Halo Mini',category:'Для дома',family:'halo',color:'Молочный',detail:'Небольшой световой объект для полки или прикроватного столика. Простая форма, мягкое настроение.',material:'Стекло · алюминий',size:'12 × 10 см'},
  {id:'orbit-03',name:'Orbit Wide',category:'С собой',family:'orbit',color:'Графит',detail:'Больше пространства для привычного ритуала. Широкая термобутылка с устойчивым основанием.',material:'Сталь · силикон',size:'750 мл'},
  {id:'loop-03',name:'Loop Case',category:'Аксессуары',family:'loop',color:'Ледяной синий',detail:'Всё важное в одной форме. Вместительный органайзер для рабочего стола и повседневных поездок.',material:'Мягкий силикон',size:'21 × 12 см'}
];
export const categories = ['Всё','С собой','Аксессуары','Для дома'];

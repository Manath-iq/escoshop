export type Product = {
  revision?: number;
  id: string;
  name: string;
  brand: string;
  category: string;
  color: string;
  caption: string;
  description: string;
  image: string;
  specs: [string, string][];
};

// Reference selection requested by the owner; not a claim about shop availability.
export const products: Product[] = [
  {id:'airpods-max',name:'AirPods Max',brand:'Apple',category:'Аудио',color:'Серебристый',caption:'Полноразмерные наушники',description:'Полноразмерные беспроводные наушники Apple. Алюминиевые чашки и сетчатое оголовье в серебристом исполнении.',image:'/assets/products/airpods-max.webp',specs:[['Формат','Полноразмерные'],['Подключение','Bluetooth'],['Цвет','Серебристый']]},
  {id:'magsafe-case',name:'Silicone Case',brand:'Apple',category:'Аксессуары',color:'Фиолетовый',caption:'Чехол для iPhone 12 / 12 Pro',description:'Силиконовый чехол с MagSafe для iPhone 12 и iPhone 12 Pro. Сливовый оттенок Plum.',image:'/assets/products/magsafe-case.webp',specs:[['Совместимость','iPhone 12 / 12 Pro'],['Материал','Силикон'],['Цвет','Plum']]},
  {id:'homepod',name:'HomePod mini',brand:'Apple',category:'Аудио',color:'Чёрный',caption:'Компактная умная колонка',description:'Компактная колонка Apple в тканевой оболочке с сенсорной панелью сверху.',image:'/assets/products/homepod.webp',specs:[['Формат','Умная колонка'],['Экосистема','Apple'],['Цвет','Space Gray']]},
  {id:'airpods',name:'AirPods',brand:'Apple',category:'Аудио',color:'Белый',caption:'Беспроводные наушники',description:'Беспроводные наушники-вкладыши Apple с зарядным футляром.',image:'/assets/products/airpods.webp',specs:[['Формат','Вкладыши'],['Подключение','Bluetooth'],['Цвет','Белый']]},
  {id:'beats-flex',name:'Beats Flex',brand:'Beats',category:'Аудио',color:'Чёрный',caption:'Наушники с шейным кабелем',description:'Беспроводные внутриканальные наушники Beats с гибким соединительным кабелем.',image:'/assets/products/beats-flex.webp',specs:[['Формат','Внутриканальные'],['Подключение','Bluetooth'],['Цвет','Чёрный']]},
  {id:'battery-pack',name:'MagSafe Battery Pack',brand:'Apple',category:'Аксессуары',color:'Белый',caption:'Магнитный аккумулятор',description:'Внешний аккумулятор Apple с магнитным креплением для совместимых моделей iPhone с MagSafe.',image:'/assets/products/battery-pack.webp',specs:[['Тип','Внешний аккумулятор'],['Крепление','MagSafe'],['Цвет','Белый']]},
  {id:'watch',name:'Watch Series 4',brand:'Apple',category:'Часы',color:'Золотистый',caption:'Часы с ремешком Sport Band',description:'Apple Watch Series 4 в золотистом корпусе со спортивным ремешком.',image:'/assets/products/watch.webp',specs:[['Серия','Series 4'],['Ремешок','Sport Band'],['Цвет','Золотистый']]},
  {id:'echo',name:'Echo Plus',brand:'Amazon',category:'Аудио',color:'Чёрный',caption:'Умная колонка',description:'Умная колонка из семейства Amazon Echo с голосовым помощником Alexa.',image:'/assets/products/echo.webp',specs:[['Формат','Умная колонка'],['Экосистема','Amazon Alexa'],['Цвет','Чёрный']]}
];
export const categories = ['Все', ...new Set(products.map(product => product.category))];

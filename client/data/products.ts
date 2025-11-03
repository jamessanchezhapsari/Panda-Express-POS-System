import { Product } from "../types";

export const products: Product[] = [
  {
    id: "combo1",
    name: "Bowl",
    description: "1 Side & 1 Entree",
    price: 8.30,
    category: "combos",
    image: "https://olo-images-live.imgix.net/72/7288570f72a54140a41afdcfbd0e8980.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=5c543defe38946e36a8694d0b149fda4",
    popular: true
  },
  {
    id: "combo2",
    name: "Plate",
    description: "1 Side & 2 Entrees",
    price: 11.00,
    category: "combos",
    image: "https://olo-images-live.imgix.net/dd/dd91fc53f7124f86ae7833eede4a802f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=b08d9fd5cc269c84f2b223298752819d",
    popular: true
  },
  {
    id: "combo3",
    name: "Bigger Plate",
    description: "1 Side & 3 Entrees",
    price: 13.40,
    category: "combos",
    image: "https://olo-images-live.imgix.net/39/39cf53c131764ddbb70efaedaaf60201.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=716&h=474&fit=crop&fm=png32&s=c60acecc206a1ae26f7ce8c6cef07399",
    popular: true
  },
  {
    id: "1",
    name: "Orange Chicken",
    description: "Our signature sweet and spicy chicken",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_OrangeChicken.png",
    popular: true
  },
  {
    id: "2",
    name: "Beijing Beef",
    description: "Crispy beef, bell peppers and onions in a sweet-tangy sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BeijingBeef.png",
    popular: true
  },
  {
    id: "3",
    name: "Kung Pao Chicken",
    description: "Spicy chicken with peanuts and vegetables",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_KungPaoChicken.png"
  },
  {
    id: "4",
    name: "Broccoli Beef",
    description: "Tender beef and fresh broccoli in a ginger soy sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Beef_BroccoliBeef.png",
    popular: true
  },
  {
    id: "5",
    name: "Honey Walnut Shrimp",
    description: "Large tempura-battered shrimp, honey sauce and candied walnuts",
    price: 11.00,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Seafood_HoneyWalnutShrimp.png"
  },
  {
    id: "6",
    name: "Grilled Teriyaki Chicken",
    description: "Grilled chicken thigh hand-sliced to order and served with teriyaki sauce",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Chicken_GrilledTeriyakiChicken.png",
  },
  {
    id: "7",
    name: "Honey Sesame Chicken Breast",
    description: "Crispy strips of white-meat chicken with veggies in a mildly sweet sauce with honey",
    price: 9.20,
    category: "entrees",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/ChickenBreast_HoneySesameChickenBreast.png"
  },
  {
    id: "8",
    name: "Fried Rice",
    description: "Prepared steamed white rice with soy sauce, eggs, peas, carrots and green onions",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_FriedRice.png",
    popular: true
  },
  {
    id: "9",
    name: "Chow Mein",
    description: "Stir-fried wheat noodles with onions, celery and cabbage",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_ChowMein.png",
    popular: true
  },
  {
    id: "10",
    name: "Super Greens",
    description: "A healthier side of hand-cut super greens (broccoli, kale, cabbage)",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Vegetables_SuperGreens.png"
  },
  {
    id: "11",
    name: "White Steamed Rice",
    description: "Healthy and delicious white rice from the stovetop",
    price: 4.40,
    category: "sides",
    image: "https://nomnom-files.pandaexpress.com/global/assets/modifiers/Sides_WhiteSteamedRice.png"
  },
  {
    id: "12",
    name: "Chicken Egg Roll",
    description: "Cabbage, carrots, green onions and chicken in a crispy wonton wrapper",
    price: 2.00,
    category: "appetizers",
    image: "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
  },
  {
    id: "13",
    name: "Cream Cheese Rangoon",
    description: "Wonton wrappers filled with cream cheese and served with sweet and sour sauce",
    price: 2.00,
    category: "appetizers",
    image: "https://olo-images-live.imgix.net/fe/fef7db209d7d41e6ae065af16afa1577.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=f14d518edf4e7ee0fd22b4d3cddc59b8"
  },
  {
    id: "14",
    name: "Fountain Drink",
    description: "Coca-Cola, Sprite, Dr.Pepper, Root Beer, Lemonade",
    price: 2.50,
    category: "drinks",
    image: "https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172"
  },
  {
    id: "15",
    name: "Water Bottle",
    description: "Dasani water",
    price: 2.50,
    category: "drinks",
    image: "https://olo-images-live.imgix.net/db/db44f8336b344f5b86ad11251a34a662.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=0b4162326778325aef37834b1d03e3d0"
  }
];

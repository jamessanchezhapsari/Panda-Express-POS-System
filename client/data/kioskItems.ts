import { Product } from "@/components/ProductCard";
import { getMenuItemImage } from "../utils/menuImages";

export type QuickAddCategory =
  | "family-meal"
  | "sides"
  | "appetizers"
  | "drinks"
  | "entrees";

export const SIDE_ITEMS: Product[] = [
  {
    id: "8",
    name: "Fried Rice",
    description:
      "Steamed rice wok-tossed with eggs, peas, carrots and green onions",
    price: 4.4,
    category: "sides",
    image: getMenuItemImage("Fried Rice"),
  },
  {
    id: "9",
    name: "Chow Mein",
    description: "Stir-fried wheat noodles with onions, celery and cabbage",
    price: 4.4,
    category: "sides",
    image: getMenuItemImage("Chow Mein"),
  },
  {
    id: "11",
    name: "White Rice",
    description: "Steamed white rice, light and fluffy",
    price: 4.4,
    category: "sides",
    image: getMenuItemImage("White Steamed Rice"),
  },
  {
    id: "10",
    name: "Super Greens",
    description: "Broccoli, kale and cabbage tossed with garlic broth",
    price: 4.4,
    category: "sides",
    image: getMenuItemImage("Super Greens"),
  },
];

export const ENTREE_ITEMS: Product[] = [
  {
    id: "1",
    name: "Orange Chicken",
    description: "Our signature sweet and spicy chicken",
    price: 9.2,
    category: "entrees",
    image: getMenuItemImage("Orange Chicken"),
  },
  {
    id: "2",
    name: "Beijing Beef",
    description: "Crispy beef with bell peppers and onions",
    price: 9.2,
    category: "entrees",
    image: getMenuItemImage("Beijing Beef"),
  },
  {
    id: "4",
    name: "Broccoli Beef",
    description: "Tender beef and fresh broccoli in ginger soy sauce",
    price: 9.2,
    category: "entrees",
    image: getMenuItemImage("Broccoli Beef"),
  },
  {
    id: "3",
    name: "Kung Pao Chicken",
    description: "Spicy chicken with peanuts and vegetables",
    price: 9.2,
    category: "entrees",
    image: getMenuItemImage("Kung Pao Chicken"),
  },
  {
    id: "5",
    name: "Honey Walnut Shrimp",
    description: "Tempura shrimp in honey sauce with candied walnuts",
    price: 11.0,
    category: "entrees",
    image: getMenuItemImage("Honey Walnut Shrimp"),
  },
  {
    id: "6",
    name: "Grilled Teriyaki Chicken",
    description: "Grilled chicken thigh sliced to order with teriyaki sauce",
    price: 9.2,
    category: "entrees",
    image: getMenuItemImage("Grilled Teriyaki Chicken"),
  },
];

export const APPETIZER_ITEMS: Product[] = [
  {
    id: "app-egg-roll",
    name: "Chicken Egg Roll (2)",
    description: "Two crispy rolls filled with chicken and veggies",
    price: 3.2,
    category: "appetizers",
    image: getMenuItemImage("Chicken Egg Roll"),
  },
  {
    id: "app-veggie-roll",
    name: "Veggie Spring Roll (2)",
    description: "Savory cabbage, carrots and mushrooms in a crispy wrap",
    price: 3.0,
    category: "appetizers",
    image: getMenuItemImage("Veggie Spring Roll"),
  },
  {
    id: "app-rangoon",
    name: "Cream Cheese Rangoon (3)",
    description: "Crispy rangoons filled with cream cheese",
    price: 2.9,
    category: "appetizers",
    image: getMenuItemImage("Cream Cheese Rangoon"),
  },
];

export const DRINK_ITEMS: Product[] = [
  {
    id: "drink-fountain",
    name: "Fountain Drink",
    description: "22oz Coca-Cola Freestyle beverage",
    price: 2.5,
    category: "drinks",
    image: getMenuItemImage("Fountain Drink"),
  },
  {
    id: "drink-dr-pepper",
    name: "Dr Pepper",
    description: "Classic 20oz Dr Pepper bottle",
    price: 2.9,
    category: "drinks",
    image: getMenuItemImage("Dr Pepper"),
  },
  {
    id: "drink-water",
    name: "Bottled Water",
    description: "Purified 16.9oz bottled water",
    price: 2.2,
    category: "drinks",
    image: getMenuItemImage("Bottled Water"),
  },
];

export const FAMILY_MEAL_ITEMS: Product[] = [
  {
    id: "family-classic",
    name: "Family Meal",
    description: "Feeds 4: 2 large sides & 3 large entrees",
    price: 38.0,
    category: "family",
    image:
      "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160",
  },
  {
    id: "family-feast",
    name: "Bigger Family Feast",
    description: "Feeds 6+: 3 large sides & 4 large entrees",
    price: 49.0,
    category: "family",
    image:
      "https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160",
  },
];

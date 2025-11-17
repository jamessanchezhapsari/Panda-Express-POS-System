import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Button } from "../ui/button";
import { POSMenuButton } from "../POSMenuButton";
import { CurrentOrder } from "../CurrentOrder";
import { ScrollArea } from "../ui/scroll-area";
import { CheckoutForm } from "../CheckoutForm";
import { ComboBuilder } from "../ComboBuilder";
import { LogOut } from "lucide-react";
import { Order } from "./types";
import { API_ENDPOINTS } from "../../config";
import { getMenuItemImage } from "../../utils/menuImages";
import pandaLogo from "../assets/panda-logo.svg";

export default function KitchenDisplay(): JSX.Element {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      try {

        setLoading(true);
        const orderQueue = await fetch(API_ENDPOINTS.ORDER.UNFINISHED, { credentials: "include"})
        const data: Order[] = await orderQueue.json();

        console.log("Orders:", data);
        setOrders(data);

      } catch (err) {
        console.error("Failed to fetch orders:", err);
      } finally{
        setLoading(false);
      }
    }

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);

    return () => clearInterval(interval);
  }, []);

  async function markAsCompleted(id: number) {
    await fetch(API_ENDPOINTS.ORDER.STATUS(id), {
      method: "PATCH",
      body: JSON.stringify({status: "completed"})
    });

    setOrders(prev => prev.filter(order => order.ID !== id));
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>Kitchen Display</h1>

      <div style={styles.grid}>
        {orders.map((order) => (
          <div key={order.ID} style={styles.card}>
            <div style={styles.row}>
              <h2>Order #{order.ID}</h2>
              <span>Name {order.Customer_Name}</span>
            </div>

            { /*
            <ul>
              {order.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            */}

            <button style={styles.button} onClick={() => markAsCompleted(order.ID)}>
              Complete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: 20,
    background: "#111",
    color: "white",
    height: "100vh",
  },
  header: {
    marginBottom: 20,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: 20,
  },
  card: {
    background: "#222",
    padding: 20,
    borderRadius: 12,
    border: "1px solid #444",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
  },
  button: {
    marginTop: 10,
    padding: "10px 15px",
    border: "none",
    borderRadius: 8,
    background: "#28a745",
    color: "white",
    fontSize: 18,
    cursor: "pointer",
  },
};

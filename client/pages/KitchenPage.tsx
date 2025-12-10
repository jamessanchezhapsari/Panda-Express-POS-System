import KitchenDisplay from "../components/kitchen/OrderQueue";
import { KitchenStatusProvider } from "../contexts/KitchenStatusContext";

export function KitchenPage(): JSX.Element {
  return (
    <KitchenStatusProvider>
      <KitchenDisplay />
    </KitchenStatusProvider>
  );
}

export default KitchenPage;

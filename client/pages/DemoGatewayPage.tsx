import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Store, UserCog, ChefHat, LayoutGrid } from "lucide-react";
import { useTextToSpeech } from "@/contexts/TextToSpeechContext";
import { useTTSButton } from "@/hooks/useTTSButton";
import pandaLogo from "../assets/panda-logo.svg";
import { MenuBoardSheet } from "@/components/MenuBoardSheet";
import { KioskSelectionDialog } from "@/components/KioskSelectionDialog";

interface DemoGatewayPageProps {
  onSelectKiosk: () => void;
  onSelectCashier: () => void;
  onSelectKitchen: () => void;
}

export function DemoGatewayPage({ onSelectKiosk, onSelectCashier, onSelectKitchen }: DemoGatewayPageProps) {
  const [menuBoardOpen, setMenuBoardOpen] = useState(false);
  const [kioskDialogOpen, setKioskDialogOpen] = useState(false);
  //const { textToSpeechEnabled } = useTextToSpeech();  unused
  const startOrderHandler = useTTSButton(() => setKioskDialogOpen(true), "Start Order");
  const loginHandler = useTTSButton(() => window.open("/login", "_blank"), "Login");
  const kitchenHandler = useTTSButton(() => window.open("/kitchen", "_blank"), "Kitchen Display");

  const handleSelectKiosk = (kioskId: number) => {
    window.open(`/kiosk/${kioskId}`, "_blank");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b p-6">
        <div className="flex items-center justify-center">
          <img src={pandaLogo} alt="Panda Express" className="h-16 w-auto" />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-6xl w-full">
          <h1 className="text-center mb-12">Welcome to Panda Express</h1>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Customer Kiosk Card */}
            <Card
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary"
            >
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-24 h-24 rounded-full bg-primary flex items-center justify-center">
                  <Store className="w-12 h-12 text-primary-foreground" />
                </div>
                <CardTitle className="text-3xl">Customer Kiosk</CardTitle>
                <CardDescription className="text-lg">
                  Order your meal here
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-16 text-xl"
                  onClick={startOrderHandler}
                >
                  Start Order
                </Button>
                <p className="text-center text-muted-foreground mt-4">
                  Browse menu, customize your meal, and checkout
                </p>
              </CardContent>
            </Card>

            {/* Cashier/Manager Card */}
            <Card
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary"
            >
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                  <UserCog className="w-12 h-12 text-foreground" />
                </div>
                <CardTitle className="text-3xl">Employee Login</CardTitle>
                <CardDescription className="text-lg">
                  For cashiers and managers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-16 text-xl"
                  onClick={loginHandler}
                >
                  Login
                </Button>
                <p className="text-center text-muted-foreground mt-4">
                  Access POS terminal and management dashboard
                </p>
              </CardContent>
            </Card>

            {/* Kitchen Display Card */}
            <Card
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary"
            >
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-24 h-24 rounded-full bg-orange-500 flex items-center justify-center">
                  <ChefHat className="w-12 h-12 text-white" />
                </div>
                <CardTitle className="text-3xl">Kitchen Display</CardTitle>
                <CardDescription className="text-lg">
                  View and manage orders
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-16 text-xl"
                  onClick={kitchenHandler}
                >
                  Open Kitchen
                </Button>
                <p className="text-center text-muted-foreground mt-4">
                  Monitor incoming orders and update status
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Floating Menu Board Button */}
      <Button
        onClick={() => setMenuBoardOpen(true)}
        className="fixed bottom-4 right-4 h-12 px-4 bg-[#C8102E] hover:bg-[#a00d24] text-white shadow-lg rounded-full flex items-center gap-2"
      >
        <LayoutGrid className="w-5 h-5" />
        <span className="font-medium">Menu</span>
      </Button>

      {/* Menu Board Sheet */}
      <MenuBoardSheet open={menuBoardOpen} onClose={() => setMenuBoardOpen(false)} />

      {/* Kiosk Selection Dialog */}
      <KioskSelectionDialog
        open={kioskDialogOpen}
        onClose={() => setKioskDialogOpen(false)}
        onSelectKiosk={handleSelectKiosk}
      />
    </div>
  );
}

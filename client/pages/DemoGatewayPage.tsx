/**
 * @fileoverview Demo gateway landing page for role selection.
 * Provides entry points for kiosk, cashier, kitchen, and menu displays.
 * @module pages/DemoGatewayPage
 */

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Store, UserCog, ChefHat, LayoutGrid } from "lucide-react";
import { useTTSButton } from "@/hooks/useTTSButton";
import pandaLogo from "../assets/panda-logo.svg";
import { KioskSelectionDialog } from "@/components/KioskSelectionDialog";

/**
 * Props for the DemoGatewayPage component.
 * @interface DemoGatewayPageProps
 */
interface DemoGatewayPageProps {
  /** Handler invoked when the kiosk experience is selected. */
  onSelectKiosk: () => void;
  /** Handler invoked when the employee login is selected. */
  onSelectCashier: () => void;
  /** Handler for kitchen display selection. */
  onSelectKitchen: () => void;
  /** Handler for menu board selection. */
  onSelectMenu: () => void;
}

/**
 * Demo gateway landing page for role/mode selection.
 * Allows users to choose between kiosk, login, kitchen, or menu board.
 *
 * @param {DemoGatewayPageProps} props - Component props.
 * @returns {JSX.Element} The gateway page.
 */
export function DemoGatewayPage({ onSelectKiosk, onSelectCashier, onSelectKitchen, onSelectMenu }: DemoGatewayPageProps) {
  const [kioskDialogOpen, setKioskDialogOpen] = useState(false);
  const startOrderHandler = useTTSButton(() => setKioskDialogOpen(true), "Start Order");
  const loginHandler = useTTSButton(() => window.open("/login", "_blank"), "Login");
  const kitchenHandler = useTTSButton(() => window.open("/kitchen", "_blank"), "Kitchen Display");
  const menuHandler = useTTSButton(() => window.open("/menu", "_blank"), "Menu Board");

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
        <div className="max-w-7xl w-full">
          <h1 className="text-center mb-12 text-4xl font-bold">Welcome to Panda Express</h1>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Customer Kiosk Card */}
            <Card
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary"
            >
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-24 h-24 rounded-full bg-primary flex items-center justify-center">
                  <Store className="w-12 h-12 text-primary-foreground" />
                </div>
                <CardTitle className="text-2xl">Customer Kiosk</CardTitle>
                <CardDescription className="text-base">
                  Order your meal here
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-14 text-lg"
                  onClick={startOrderHandler}
                >
                  Start Order
                </Button>
                <p className="text-center text-muted-foreground mt-4 text-sm">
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
                <CardTitle className="text-2xl">Employee Login</CardTitle>
                <CardDescription className="text-base">
                  For cashiers and managers
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-14 text-lg"
                  onClick={loginHandler}
                >
                  Login
                </Button>
                <p className="text-center text-muted-foreground mt-4 text-sm">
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
                <CardTitle className="text-2xl">Kitchen Display</CardTitle>
                <CardDescription className="text-base">
                  View and manage orders
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-14 text-lg"
                  onClick={kitchenHandler}
                >
                  Open Kitchen
                </Button>
                <p className="text-center text-muted-foreground mt-4 text-sm">
                  Monitor incoming orders and update status
                </p>
              </CardContent>
            </Card>

            {/* Menu Board Card */}
            <Card
              className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-primary"
            >
              <CardHeader className="text-center pb-4">
                <div className="mx-auto mb-4 w-24 h-24 rounded-full bg-[#D12030] flex items-center justify-center">
                  <LayoutGrid className="w-12 h-12 text-white" />
                </div>
                <CardTitle className="text-2xl">Menu Board</CardTitle>
                <CardDescription className="text-base">
                  View current menu
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-14 text-lg"
                  onClick={menuHandler}
                >
                  View Menu
                </Button>
                <p className="text-center text-muted-foreground mt-4 text-sm">
                  Digital menu board display for customers
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Kiosk Selection Dialog */}
      <KioskSelectionDialog
        open={kioskDialogOpen}
        onClose={() => setKioskDialogOpen(false)}
        onSelectKiosk={handleSelectKiosk}
      />
    </div>
  );
}

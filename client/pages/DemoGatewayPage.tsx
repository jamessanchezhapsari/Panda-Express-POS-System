import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Store, UserCog, Languages, Accessibility } from "lucide-react";
import { useTextToSpeech } from "@/contexts/TextToSpeechContext";
import { useTTSButton } from "@/hooks/useTTSButton";
import pandaLogo from "../assets/panda-logo.svg";

interface DemoGatewayPageProps {
  onSelectKiosk: () => void;
  onSelectCashier: () => void;
}

export function DemoGatewayPage({ onSelectKiosk, onSelectCashier }: DemoGatewayPageProps) {
  const { textToSpeechEnabled } = useTextToSpeech();
  const startOrderHandler = useTTSButton(onSelectKiosk, "Start Order");
  const loginHandler = useTTSButton(onSelectCashier, "Login");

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
          
          <div className="grid md:grid-cols-2 gap-8">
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
          </div>
        </div>
      </main>

      {/* Footer
      <footer className="border-t p-6">
        <div className="flex items-center justify-center gap-8">
          <Button variant="ghost" size="lg" className="h-14 gap-2">
            <Languages className="w-5 h-5" />
            Language
          </Button>
          <Button variant="ghost" size="lg" className="h-14 gap-2">
            <Accessibility className="w-5 h-5" />
            Accessibility
          </Button>
        </div>
      </footer> */}
    </div>
  );
}


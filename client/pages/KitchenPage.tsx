import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import KitchenDisplay from "../components/kitchen/OrderQueue";
import { API_ENDPOINTS } from "../config";
import { Button } from "../components/ui/button";
import pandaLogo from "../assets/panda-logo.svg";

export function KitchenPage(): JSX.Element {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function verifyAccess() {
      try {
        const response = await fetch(API_ENDPOINTS.KITCHEN.VERIFY, {
          credentials: "include",
        });

        if (response.ok) {
          setIsAuthorized(true);
        } else if (response.status === 401) {
          setIsAuthorized(false);
          setError("Please log in to access the kitchen display.");
        } else if (response.status === 403) {
          setIsAuthorized(false);
          setError("You don't have permission to access the kitchen display. Please contact a manager.");
        } else {
          setIsAuthorized(false);
          setError("Unable to verify access. Please try again.");
        }
      } catch (err) {
        console.error("Failed to verify kitchen access:", err);
        setIsAuthorized(false);
        setError("Connection error. Please check your network.");
      }
    }

    verifyAccess();
  }, []);

  // Loading state
  if (isAuthorized === null) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background">
        <img src={pandaLogo} alt="Panda Express" className="h-16 w-auto mb-4" />
        <p className="text-muted-foreground">Verifying access...</p>
      </div>
    );
  }

  // Not authorized - show login prompt
  if (!isAuthorized) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-background">
        <img src={pandaLogo} alt="Panda Express" className="h-16 w-auto mb-6" />
        <h1 className="text-2xl font-semibold mb-4">Kitchen Display System</h1>
        <div className="bg-destructive/15 text-destructive px-6 py-4 rounded-md mb-6 max-w-md text-center">
          {error}
        </div>
        <Button onClick={() => navigate("/login?redirect=/kitchen")} size="lg">
          Go to Login
        </Button>
      </div>
    );
  }

  // Authorized - show kitchen display
  return <KitchenDisplay />;
}

export default KitchenPage;

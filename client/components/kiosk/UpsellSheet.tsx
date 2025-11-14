import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { ImageWithFallback } from "../figma/ImageWithFallback";

interface UpsellSheetProps {
  open: boolean;
  onAddBundle: () => void;
  onSkip: () => void;
}

export function UpsellSheet({ open, onAddBundle, onSkip }: UpsellSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onSkip()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col">
        <SheetTitle className="sr-only" data-i18n>Special Offer</SheetTitle>
        <SheetDescription className="sr-only" data-i18n>
          Add a drink and appetizer combo to complete your meal and save money
        </SheetDescription>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="max-w-2xl w-full">
            <h2 className="text-center mb-8" data-i18n>Complete Your Meal?</h2>
            
            <Card className="overflow-hidden border-2">
              <div className="grid md:grid-cols-2">
                {/* Images */}
                <div className="grid grid-cols-2 gap-2 p-4 bg-muted">
                  <div className="aspect-square rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="https://olo-images-live.imgix.net/30/30391bd46a144cedb219c0471be498fe.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=e821e1c6b612c6a431714fef0d0bb172"
                      alt="Fountain Drink"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="aspect-square rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="https://olo-images-live.imgix.net/52/524bbb9023e2409b8d3fceae944a808f.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=4f4cc30df356786bbe3968181f8c5160"
                      alt="Egg Roll"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="col-span-2 aspect-video rounded-lg overflow-hidden">
                    <ImageWithFallback
                      src="https://olo-images-live.imgix.net/fe/fef7db209d7d41e6ae065af16afa1577.png?auto=format%2Ccompress&q=60&cs=tinysrgb&w=810&h=540&fit=crop&fm=png32&s=f14d518edf4e7ee0fd22b4d3cddc59b8"
                      alt="Cream Cheese Rangoon"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="p-8 flex flex-col">
                  <Badge className="w-fit mb-4 bg-destructive text-destructive-foreground" data-i18n>
                    Special Offer
                  </Badge>
                  
                  <h3 className="mb-4" data-i18n>Drink & Appetizer Combo</h3>
                  
                  <div className="space-y-3 mb-6 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span data-i18n>1 Fountain Drink (any size)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span data-i18n>2 Chicken Egg Rolls</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span data-i18n>3 Cream Cheese Rangoons</span>
                    </div>
                  </div>

                  <div className="space-y-2 mb-6">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground line-through" data-i18n>Regular Price: $8.50</span>
                    </div>
                    <div className="flex items-center justify-between text-[28px]">
                      <span data-i18n>Bundle Price</span>
                      <span className="text-destructive" data-i18n>$6.99</span>
                    </div>
                    <p className="text-green-600 text-center" data-i18n>Save $1.51!</p>
                  </div>

                  <div className="space-y-3">
                    <Button 
                      size="lg"
                      className="w-full h-14 text-[18px]"
                      onClick={onAddBundle} data-i18n
                    >
                      Add to Order • $6.99
                    </Button>
                    <Button 
                      variant="ghost"
                      size="lg"
                      className="w-full h-14 text-[18px]"
                      onClick={onSkip} data-i18n
                    >
                      No Thanks
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}


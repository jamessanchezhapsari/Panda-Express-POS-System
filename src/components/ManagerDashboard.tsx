import { useState } from "react";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Checkbox } from "./ui/checkbox";
import { SmallCheckbox } from "./SmallCheckbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { LogOut, FileText, UtensilsCrossed, Package, Users } from "lucide-react";
import { Product } from "./ProductCard";
import pandaLogo from "../assets/panda-logo.svg";

interface CartItem {
  product: Product;
  quantity: number;
}

interface Order {
  id: string;
  items: CartItem[];
  orderDetails: {
    name: string;
    email: string;
    phone: string;
    address: string;
    deliveryMethod: string;
    notes: string;
  };
  timestamp: Date;
  total: number;
}

interface ManagerDashboardProps {
  orders: Order[];
  products: Product[];
  onClose: () => void;
  onResetDailySales?: () => void;
  onLogout?: () => void;
  currentUser?: { username: string; role: string } | null;
}

// Mock data for employees
const mockEmployees = [
  { id: "11753", name: "Scarlett Marshall", role: "manager", shift: 3, salary: 57239.00 },
  { id: "12336", name: "Brian Williams", role: "cashier", shift: 3, salary: 47239.00 },
  { id: "15542", name: "Jill Robinson", role: "cook", shift: 1, salary: 39876.00 },
  { id: "21122", name: "Karol Dominguez", role: "cook", shift: 2, salary: 44259.00 },
  { id: "24132", name: "Patrick Mcdonald", role: "manager", shift: 1, salary: 33899.00 },
  { id: "24411", name: "Dawn Perry", role: "cashier", shift: 1, salary: 55308.00 },
  { id: "24649", name: "Dylan Watkins", role: "cook", shift: 1, salary: 43927.00 },
  { id: "34035", name: "Greg Nguyen", role: "manager", shift: 1, salary: 59650.00 },
  { id: "38603", name: "Joyce Meyer", role: "cashier", shift: 1, salary: 32239.00 },
  { id: "42516", name: "Joel Smith", role: "cashier", shift: 1, salary: 47736.00 },
  { id: "49834", name: "Matthew Bentley", role: "cook", shift: 3, salary: 46409.00 },
  { id: "60063", name: "Miles Lane", role: "cashier", shift: 1, salary: 54162.00 },
  { id: "60182", name: "Diane Perez", role: "cook", shift: 3, salary: 48349.00 },
  { id: "65222", name: "Daniel Glover", role: "cook", shift: 1, salary: 46439.00 },
  { id: "65226", name: "Jarrah Chandler", role: "cook", shift: 1, salary: 38925.00 },
  { id: "73681", name: "Addison Clark", role: "cashier", shift: 1, salary: 41842.00 },
];

// Mock data for inventory
const mockInventory = [
  { id: "1116", name: "Orange Juice", quantity: 278.00, unit: "oz", reorder: 20, availability: true },
  { id: "1119", name: "Orange Sauce", quantity: 378.00, unit: "oz", reorder: 20, availability: true },
  { id: "1229", name: "Fountain Drink", quantity: 576.00, unit: "oz", reorder: 50, availability: true },
  { id: "1344", name: "Soy Sauce", quantity: 123.00, unit: "oz", reorder: 15, availability: true },
  { id: "1499", name: "Honey Sauce", quantity: 270.00, unit: "oz", reorder: 20, availability: true },
  { id: "1536", name: "Tri-Gr Beans", quantity: 1490.00, unit: "each", reorder: 200, availability: true },
  { id: "1889", name: "Eggs", quantity: 125.00, unit: "each", reorder: 50, availability: true },
  { id: "2023", name: "Peanuts", quantity: 60.00, unit: "oz", reorder: 15, availability: true },
  { id: "2327", name: "Peas", quantity: 112.00, unit: "lbs", reorder: 30, availability: true },
  { id: "2462", name: "Mushrooms", quantity: 67.00, unit: "lbs", reorder: 20, availability: true },
  { id: "2472", name: "Bottled Water", quantity: 934.00, unit: "each", reorder: 50, availability: true },
  { id: "2618", name: "Sweet & Sour Sauce", quantity: 324.00, unit: "oz", reorder: 20, availability: true },
  { id: "2668", name: "White Rice", quantity: 1026.00, unit: "lbs", reorder: 150, availability: true },
  { id: "2912", name: "Brown Rice", quantity: 980.00, unit: "lbs", reorder: 100, availability: true },
];

export function ManagerDashboard({ orders, products, onClose, onResetDailySales, onLogout, currentUser }: ManagerDashboardProps) {
  const [dateFrom, setDateFrom] = useState("2025-09-20");
  const [dateTo, setDateTo] = useState("2025-10-20");
  const [showXReport, setShowXReport] = useState(false);
  const [showZReport, setShowZReport] = useState(false);
  const [showZConfirm, setShowZConfirm] = useState(false);
  const [inventoryAvailability, setInventoryAvailability] = useState<{[key: string]: boolean}>(
    mockInventory.reduce((acc, item) => ({ ...acc, [item.id]: item.availability }), {})
  );
  const [menuAvailability, setMenuAvailability] = useState<{[key: string]: boolean}>(
    products.reduce((acc, item) => ({ ...acc, [item.id]: true }), {})
  );

  const toggleInventoryAvailability = (id: string) => {
    setInventoryAvailability(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const toggleMenuAvailability = (id: string) => {
    setMenuAvailability(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Get today's date in YYYY-MM-DD format
  const getTodayString = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Filter orders for today only
  const getTodayOrders = () => {
    const today = getTodayString();
    return orders.filter(order => {
      const orderDate = order.timestamp.toISOString().split('T')[0];
      return orderDate === today;
    });
  };

  // Generate hourly sales data for X-Report
  const generateHourlySales = () => {
    const todayOrders = getTodayOrders();
    const hourlySales: { [hour: string]: { revenue: number; orders: number } } = {};

    // Initialize all hours from 8 AM to 11 PM (typical restaurant hours)
    for (let i = 8; i <= 23; i++) {
      const hour = i.toString().padStart(2, '0') + ':00';
      hourlySales[hour] = { revenue: 0, orders: 0 };
    }

    // Populate with actual data
    todayOrders.forEach(order => {
      const hour = order.timestamp.getHours().toString().padStart(2, '0') + ':00';
      if (hourlySales[hour]) {
        hourlySales[hour].revenue += order.total;
        hourlySales[hour].orders += 1;
      }
    });

    return Object.entries(hourlySales).map(([hour, data]) => ({
      hour,
      revenue: data.revenue,
      orders: data.orders
    }));
  };

  // Calculate daily totals for Z-Report
  const calculateDailyTotals = () => {
    const todayOrders = getTodayOrders();
    const totalRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);
    const totalOrders = todayOrders.length;
    const totalItems = todayOrders.reduce((sum, order) => 
      sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    );

    // Calculate sales by category
    const categoryTotals: { [category: string]: number } = {};
    todayOrders.forEach(order => {
      order.items.forEach(item => {
        const category = item.product.category;
        categoryTotals[category] = (categoryTotals[category] || 0) + (item.product.price * item.quantity);
      });
    });

    return {
      totalRevenue,
      totalOrders,
      totalItems,
      categoryTotals,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0
    };
  };

  const handleXReport = () => {
    setShowXReport(true);
  };

  const handleZReportRequest = () => {
    setShowZConfirm(true);
  };

  const handleZReportConfirm = () => {
    setShowZConfirm(false);
    setShowZReport(true);
  };

  const handleZReportClose = () => {
    setShowZReport(false);
    if (onResetDailySales) {
      onResetDailySales();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-background">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={pandaLogo} alt="Panda Express" className="h-12 w-auto" />
            <h1>Panda Express Manager Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">
              {currentUser?.username || 'admin'}
            </span>
            <Button 
              variant="outline" 
              onClick={onClose}
              className="h-11 min-w-[44px]"
            >
              Close
            </Button>
            {onLogout && (
              <Button 
                variant="outline" 
                onClick={onLogout}
                className="h-11 min-w-[44px]"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            )}
          </div>
        </div>
      </header>

      <Tabs defaultValue="reports" className="w-full">
        <div>
          <div className="container mx-auto px-4 flex justify-center">
            <TabsList className="h-12 bg-muted gap-2 p-1 rounded-xl">
              <TabsTrigger value="reports" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <FileText className="w-4 h-4" />
                Reports
              </TabsTrigger>
              <TabsTrigger value="menu" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <UtensilsCrossed className="w-4 h-4" />
                Menu
              </TabsTrigger>
              <TabsTrigger value="inventory" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Package className="w-4 h-4" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="employees" className="gap-2 px-6 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Users className="w-4 h-4" />
                Employees
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <div className="container mx-auto px-4 py-6">
          <TabsContent value="reports" className="mt-0">
            <div className="space-y-6">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Label htmlFor="dateFrom" className="text-sm">From (YYYY-MM-DD):</Label>
                  <Input
                    id="dateFrom"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-36 h-9 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="dateTo" className="text-sm">To:</Label>
                  <Input
                    id="dateTo"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-36 h-9 text-sm"
                  />
                </div>
                <Button variant="outline" className="h-9 px-3 text-sm">Sales by Day</Button>
                <Button variant="outline" className="h-9 px-3 text-sm">Sales by Item</Button>
                <Button variant="outline" className="h-9 px-3 text-sm">Product Use</Button>
                <Button variant="outline" className="h-9 px-3 text-sm">Restock Report</Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={handleXReport}>
                  X-Report
                </Button>
                <Button variant="outline" className="h-9 px-3 text-sm" onClick={handleZReportRequest}>
                  Z-Report
                </Button>
              </div>

              <Separator />

              <div>
                <h3 className="mb-4">Recent Orders</h3>
                <ScrollArea className="h-[500px]">
                  {orders.length === 0 ? (
                    <div className="flex items-center justify-center h-40 text-muted-foreground">
                      No orders yet
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => (
                        <div key={order.id} className="border rounded-lg p-4 space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4>Order #{order.id}</h4>
                              <p className="text-muted-foreground">
                                {order.timestamp.toLocaleString()}
                              </p>
                            </div>
                            <Badge>{order.orderDetails.deliveryMethod}</Badge>
                          </div>
                          
                          <Separator />
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-muted-foreground">Customer</p>
                              <p>{order.orderDetails.name}</p>
                              <p className="text-sm">{order.orderDetails.phone}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Items</p>
                              {order.items.map((item) => (
                                <p key={item.product.id} className="text-sm">
                                  {item.product.name} x{item.quantity}
                                </p>
                              ))}
                            </div>
                          </div>
                          
                          <div className="flex justify-between border-t pt-2">
                            <span>Total</span>
                            <span>${order.total.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="menu" className="mt-0">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button variant="outline">Add Item</Button>
                <Button variant="outline">Update Price</Button>
                <Button variant="outline">Delete Item</Button>
                <Button variant="outline">Edit Ingredients</Button>
              </div>

              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>id</TableHead>
                      <TableHead>name</TableHead>
                      <TableHead>category</TableHead>
                      <TableHead>price</TableHead>
                      <TableHead>availability</TableHead>
                      <TableHead>start_date</TableHead>
                      <TableHead>end_date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.id}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.category}</TableCell>
                        <TableCell>{item.price.toFixed(2)}</TableCell>
                        <TableCell>
                          <SmallCheckbox 
                            checked={menuAvailability[item.id]}
                            onCheckedChange={() => toggleMenuAvailability(item.id)}
                          />
                        </TableCell>
                        <TableCell>2000-01-01</TableCell>
                        <TableCell>9999-12-31</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </TabsContent>

          <TabsContent value="inventory" className="mt-0">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button variant="outline">Add Item</Button>
                <Button variant="outline">Update Quantity</Button>
                <Button variant="outline">Delete Item</Button>
                <Button variant="outline">Restock History</Button>
              </div>

              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Reorder Threshold</TableHead>
                      <TableHead>Availability</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockInventory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.id}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>{item.reorder}</TableCell>
                        <TableCell>
                          <SmallCheckbox 
                            checked={inventoryAvailability[item.id]}
                            onCheckedChange={() => toggleInventoryAvailability(item.id)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </TabsContent>

          <TabsContent value="employees" className="mt-0">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button variant="outline">Add Employee</Button>
                <Button variant="outline">Update Role</Button>
                <Button variant="outline">Delete Employee</Button>
              </div>

              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockEmployees.map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell>{employee.id}</TableCell>
                        <TableCell>{employee.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{employee.role}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      {/* X-Report Dialog */}
      <AlertDialog open={showXReport} onOpenChange={setShowXReport}>
        <AlertDialogContent className="max-w-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>X-Report - Hourly Sales ({getTodayString()})</AlertDialogTitle>
            <AlertDialogDescription>
              Current day sales report. This report does not reset totals and can be run multiple times.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ScrollArea className="max-h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hour</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {generateHourlySales().map((data) => (
                  <TableRow key={data.hour}>
                    <TableCell>{data.hour}</TableCell>
                    <TableCell className="text-right">{data.orders}</TableCell>
                    <TableCell className="text-right">${data.revenue.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right">
                    {generateHourlySales().reduce((sum, h) => sum + h.orders, 0)}
                  </TableCell>
                  <TableCell className="text-right">
                    ${generateHourlySales().reduce((sum, h) => sum + h.revenue, 0).toFixed(2)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </ScrollArea>
          <AlertDialogFooter>
            <AlertDialogAction>Close</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Z-Report Confirmation Dialog */}
      <AlertDialog open={showZConfirm} onOpenChange={setShowZConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Z-Report</AlertDialogTitle>
            <AlertDialogDescription>
              The Z-Report is run at end of day and will reset all daily totals to zero. 
              This action should only be performed once per day when closing. Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleZReportConfirm}>Run Z-Report</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Z-Report Dialog */}
      <AlertDialog open={showZReport} onOpenChange={handleZReportClose}>
        <AlertDialogContent className="max-w-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Z-Report - End of Day ({getTodayString()})</AlertDialogTitle>
            <AlertDialogDescription>
              Final daily sales report. Totals will be reset to zero after closing this report.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ScrollArea className="max-h-[500px]">
            <div className="space-y-6">
              {/* Summary Section */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground text-sm">Total Orders</p>
                  <p className="text-2xl">{calculateDailyTotals().totalOrders}</p>
                </div>
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground text-sm">Total Revenue</p>
                  <p className="text-2xl">${calculateDailyTotals().totalRevenue.toFixed(2)}</p>
                </div>
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground text-sm">Total Items Sold</p>
                  <p className="text-2xl">{calculateDailyTotals().totalItems}</p>
                </div>
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground text-sm">Avg Order Value</p>
                  <p className="text-2xl">${calculateDailyTotals().averageOrderValue.toFixed(2)}</p>
                </div>
              </div>

              <Separator />

              {/* Hourly Breakdown */}
              <div>
                <h4 className="mb-3">Hourly Breakdown</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hour</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {generateHourlySales().filter(h => h.orders > 0).map((data) => (
                      <TableRow key={data.hour}>
                        <TableCell>{data.hour}</TableCell>
                        <TableCell className="text-right">{data.orders}</TableCell>
                        <TableCell className="text-right">${data.revenue.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <Separator />

              {/* Category Breakdown */}
              <div>
                <h4 className="mb-3">Sales by Category</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.entries(calculateDailyTotals().categoryTotals).map(([category, revenue]) => (
                      <TableRow key={category}>
                        <TableCell className="capitalize">{category}</TableCell>
                        <TableCell className="text-right">${revenue.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </ScrollArea>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleZReportClose}>
              Close & Reset Totals
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
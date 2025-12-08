import { useState } from "react";
import { RefreshCw, Eye, Edit } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Employee, User } from "../../types";
import { API_ENDPOINTS } from "../../config";
import { authFetch } from "../../utils/authFetch";

interface EmployeeManagementProps {
  employees: Employee[];
  isLoading: boolean;
  error: string | null;
  currentUser?: User | null;
  onFetchEmployees: () => Promise<void>;
  onSetError: (error: string) => void;
  onSetSuccessMessage: (message: string) => void;
}

export function EmployeeManagement({
  employees,
  isLoading,
  error,
  currentUser,
  onFetchEmployees,
  onSetError,
  onSetSuccessMessage,
}: EmployeeManagementProps) {
  const [showAddEmployeeDialog, setShowAddEmployeeDialog] = useState(false);
  const [showUpdateRoleDialog, setShowUpdateRoleDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showDeleteEmployeeDialog, setShowDeleteEmployeeDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [showViewEmployeeDialog, setShowViewEmployeeDialog] = useState(false);
  const [showEditEmployeeDialog, setShowEditEmployeeDialog] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [newEmployee, setNewEmployee] = useState({ name: "", role: "", password: "" });
  const [newRole, setNewRole] = useState("");
  const [editFormData, setEditFormData] = useState({ name: "", role: "" });
  const [isFetchingEmployee, setIsFetchingEmployee] = useState(false);

  const handleViewEmployee = async (employeeId: number) => {
    setIsFetchingEmployee(true);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.GET_EMPLOYEE(employeeId), {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch employee");
      }
      const employee = await response.json();
      setSelectedEmployee(employee);
      setShowViewEmployeeDialog(true);
    } catch (err) {
      onSetError(err instanceof Error ? err.message : "Failed to fetch employee");
    } finally {
      setIsFetchingEmployee(false);
    }
  };

  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setEditFormData({ name: employee.name, role: employee.role });
    setShowEditEmployeeDialog(true);
  };

  const handleSubmitEditEmployee = async () => {
    if (!selectedEmployee) return;
    setIsLoading(true);
    try {
      const response = await authFetch(API_ENDPOINTS.MANAGER.UPDATE_EMPLOYEE(selectedEmployee.id), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(editFormData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update employee");
      }

      onSetSuccessMessage("Employee updated successfully!");
      await onFetchEmployees();
      setShowEditEmployeeDialog(false);
      setSelectedEmployee(null);
      setEditFormData({ name: "", role: "" });
    } catch (err) {
      onSetError(err instanceof Error ? err.message : "Error updating employee");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex gap-2 items-center">
          <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowAddEmployeeDialog(true)}>Add Employee</Button>
          <Button variant="outline" className="h-9 px-3 text-sm" onClick={() => setShowDeleteEmployeeDialog({ open: true, id: null })}>Delete Employee</Button>
          <span className="text-sm text-muted-foreground ml-auto">
            {employees.length} employees
          </span>
        </div>

        {error && (
          <div className="bg-destructive/15 text-destructive px-4 py-2 rounded-md">
            {error}
          </div>
        )}

        <ScrollArea className="h-[calc(100vh-280px)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    {isLoading ? "Loading..." : "No employees data"}
                  </TableCell>
                </TableRow>
              ) : (
                employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell>{employee.id}</TableCell>
                    <TableCell>{employee.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{employee.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewEmployee(employee.id)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditEmployee(employee)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </div>

      {/* Add Employee Dialog */}
      <Dialog open={showAddEmployeeDialog} onOpenChange={setShowAddEmployeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
            <DialogDescription>Create a new employee account</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Name</Label>
            <Input
              placeholder="Employee full name"
              value={newEmployee.name}
              onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
            />

            <Label>Role</Label>
            <Input
              placeholder="e.g., manager, cashier"
              value={newEmployee.role}
              onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
            />

            <Label>Password</Label>
            <Input
              placeholder="New Password"
              value={newEmployee.password}
              onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddEmployeeDialog(false);
                  setNewEmployee({ name: "", role: "", password: "" });
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    if (!newEmployee.name || !newEmployee.role || !newEmployee.password) {
                      onSetError("Please provide complete info");
                      return;
                    }

                    const res = await authFetch(API_ENDPOINTS.MANAGER.INSERT_EMPLOYEE, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify(newEmployee),
                    });

                    if (!res.ok) throw new Error("Failed to add employee");

                    onSetSuccessMessage("Employee added successfully!");
                    await onFetchEmployees();
                    setShowAddEmployeeDialog(false);
                    setNewEmployee({ name: "", role: "", password: "" });
                  } catch (err) {
                    console.error(err);
                    onSetError(err instanceof Error ? err.message : "Error adding employee");
                  }
                }}
              >
                Add Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Role Dialog */}
      <Dialog
        open={showUpdateRoleDialog.open}
        onOpenChange={(o) => setShowUpdateRoleDialog({ open: o, id: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Employee Role</DialogTitle>
            <DialogDescription>Change the role of an existing employee</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Employee ID</Label>
            <Input
              type="number"
              placeholder="e.g., 12345"
              value={showUpdateRoleDialog.id || ""}
              onChange={(e) =>
                setShowUpdateRoleDialog({
                  ...showUpdateRoleDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <Label>New Role</Label>
            <Input
              placeholder="e.g., manager, cashier"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUpdateRoleDialog({ open: false, id: null });
                  setNewRole("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  try {
                    if (!showUpdateRoleDialog.id || !newRole) {
                      onSetError("Please provide both employee ID and new role");
                      return;
                    }

                    const res = await fetch(
                      API_ENDPOINTS.MANAGER.UPDATE_EMPLOYEE_ROLE(showUpdateRoleDialog.id),
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ role: newRole }),
                      }
                    );

                    if (!res.ok) throw new Error("Failed to update role");

                    onSetSuccessMessage("Employee role updated successfully!");
                    await onFetchEmployees();
                    setShowUpdateRoleDialog({ open: false, id: null });
                    setNewRole("");
                  } catch (err) {
                    console.error(err);
                    onSetError(err instanceof Error ? err.message : "Error updating role");
                  }
                }}
              >
                Update Role
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Employee Dialog */}
      <Dialog
        open={showDeleteEmployeeDialog.open}
        onOpenChange={(o) => setShowDeleteEmployeeDialog({ open: o, id: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
            <DialogDescription>
              This will deactivate the employee account. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Employee ID</Label>
            <Input
              type="number"
              placeholder="e.g., 12345"
              value={showDeleteEmployeeDialog.id || ""}
              onChange={(e) =>
                setShowDeleteEmployeeDialog({
                  ...showDeleteEmployeeDialog,
                  id: Number(e.target.value),
                })
              }
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowDeleteEmployeeDialog({ open: false, id: null })}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  try {
                    if (!showDeleteEmployeeDialog.id) {
                      onSetError("Please enter an employee ID");
                      return;
                    }

                    const res = await fetch(
                      API_ENDPOINTS.MANAGER.DELETE_EMPLOYEE(showDeleteEmployeeDialog.id),
                      {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({ currId: currentUser?.employee_id }),
                      }
                    );

                    if (!res.ok) {
                      const errorData = await res.json();
                      throw new Error(errorData.error || "Failed to delete employee");
                    }

                    onSetSuccessMessage("Employee deleted successfully!");
                    await onFetchEmployees();
                    setShowDeleteEmployeeDialog({ open: false, id: null });
                  } catch (err) {
                    console.error(err);
                    onSetError(err instanceof Error ? err.message : "Error deleting employee");
                  }
                }}
              >
                Delete Employee
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Employee Dialog */}
      <Dialog open={showViewEmployeeDialog} onOpenChange={setShowViewEmployeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Employee Details</DialogTitle>
            <DialogDescription>
              Viewing details for employee #{selectedEmployee?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">ID</Label>
                  <p className="font-medium">{selectedEmployee.id}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Name</Label>
                  <p className="font-medium">{selectedEmployee.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Role</Label>
                  <Badge variant="outline">{selectedEmployee.role}</Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                if (selectedEmployee) handleEditEmployee(selectedEmployee);
                setShowViewEmployeeDialog(false);
              }}
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button onClick={() => setShowViewEmployeeDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Employee Dialog - Full Modification */}
      <Dialog open={showEditEmployeeDialog} onOpenChange={setShowEditEmployeeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Employee</DialogTitle>
            <DialogDescription>
              Update details for {selectedEmployee?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-employee-role">Role</Label>
              <Select
                value={editFormData.role}
                onValueChange={(value) => setEditFormData({ ...editFormData, role: value })}
              >
                <SelectTrigger id="edit-employee-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="cashier">Cashier</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowEditEmployeeDialog(false);
                setSelectedEmployee(null);
                setEditFormData({ name: "", role: "" });
              }}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmitEditEmployee} disabled={isLoading}>
              {isLoading ? "Updating..." : "Update Employee"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

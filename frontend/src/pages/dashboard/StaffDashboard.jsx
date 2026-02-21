import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, CheckCircle, ClipboardList, LayoutDashboard } from "lucide-react";

const StaffDashboard = () => {
  const {
    bookings,
    updateBookingStatus,
    updateBookingImage,
    respondToAssignment,
    user
  } = useAuth();

  const [updatingId, setUpdatingId] = useState(null);

  const menuItems = [
    { icon: LayoutDashboard, label: "Staff Dashboard", path: "/dashboard/staff" },
    { icon: ClipboardList, label: "Active Jobs", path: "/dashboard/staff" },
    { icon: CheckCircle, label: "Completed Jobs", path: "/dashboard/staff" }
  ];

  const resolveId = (val) => {
    if (!val) return null;
    if (typeof val === "string") return val;
    if (typeof val === "object") return val._id || val.id || null;
    return null;
  };

  const currentStaffId = resolveId(user?._id || user?.id);

  const isAssignedToMe = (booking) => {
    const staffId = resolveId(booking.assignedStaffId);
    return staffId === currentStaffId;
  };

  const pendingAssignments = bookings.filter(
    (b) =>
      isAssignedToMe(b) &&
      b.staffStatus === "pending" &&
      b.status === "Assigned"
  );

  const activeBookings = bookings.filter(
    (b) =>
      isAssignedToMe(b) &&
      (b.staffStatus === "accepted" || b.staffStatus === "completed") &&
      b.status !== "Closed" &&
      b.status !== "Vehicle At Merchant"
  );

  const completedBookings = bookings.filter(
    (b) =>
      isAssignedToMe(b) &&
      (b.status === "Vehicle At Merchant" || b.status === "Closed")
  );

  const handleUpload = (bookingId, type) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async () => {
        setUpdatingId(bookingId);
        await updateBookingImage(bookingId, type, reader.result);
        setUpdatingId(null);
      };
      reader.readAsDataURL(file);
    };

    input.click();
  };

  const getNextAction = (status) => {
    switch (status) {
      case "Accepted":
        return { label: "Mark Vehicle Picked", next: "Vehicle Picked" };
      case "Vehicle Picked":
        return { label: "Reached Merchant", next: "Reached Merchant" };
      case "Reached Merchant":
        return { label: "Handover To Merchant", next: "Vehicle At Merchant" };
      default:
        return null;
    }
  };

  const handleStatusUpdate = async (booking) => {
    const action = getNextAction(booking.status);
    if (!action) return;

    setUpdatingId(booking._id);
    await updateBookingStatus(booking._id, action.next);
    setUpdatingId(null);
  };

  return (
    <DashboardLayout title="Staff Dashboard" menuItems={menuItems}>
      <div className="space-y-10">
        {pendingAssignments.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-blue-600">
                New Assignments
              </h3>
              <Badge variant="outline" className="border-blue-200 text-blue-600">
                {pendingAssignments.length} New
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingAssignments.map((booking) => (
                <Card
                  key={booking._id || booking.id}
                  className="border-blue-200 bg-blue-50/40"
                >
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-semibold text-slate-900">
                        {booking.service}
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        {booking.customerName} • {booking.vehicleNumber}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {booking.date} • {booking.slot}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant="outline" className="border-blue-200 text-blue-700">
                        Awaiting Response
                      </Badge>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            respondToAssignment(booking._id, "staff", "rejected")
                          }
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            respondToAssignment(booking._id, "staff", "accepted")
                          }
                        >
                          Accept
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
              <ClipboardList className="w-5 h-5" />
              Active Jobs
            </h3>
            <Badge variant="outline" className="text-slate-600 border-slate-200">
              {activeBookings.length} Active
            </Badge>
          </div>

          {activeBookings.length === 0 ? (
            <Card className="bg-white border-slate-200 text-slate-900 p-10 text-center">
              <div className="flex flex-col items-center justify-center">
                <ClipboardList className="w-14 h-14 text-slate-300 mb-4" />
                <h3 className="text-lg font-semibold mb-1">No Active Jobs</h3>
                <p className="text-slate-500 text-sm max-w-md">
                  Jobs assigned to you and accepted will appear here for live
                  updates and image uploads.
                </p>
              </div>
            </Card>
          ) : (
            activeBookings.map((booking) => {
              const nextAction = getNextAction(booking.status);

              return (
                <Card
                  key={booking._id || booking.id}
                  className="bg-white border-slate-200 text-slate-900 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <CardTitle className="text-lg">
                        {booking.service}
                      </CardTitle>
                      <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                        <span>{booking.customerName}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300" />
                        <span className="font-mono text-slate-600">
                          {booking.vehicleNumber}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge>{booking.status}</Badge>
                      <Badge variant="outline" className="text-xs text-slate-500">
                        Staff: {booking.staffStatus || "pending"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6 pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Date
                        </span>
                        <span className="flex items-center gap-2">
                          <span>{booking.date}</span>
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Time Slot
                        </span>
                        <span className="flex items-center gap-2">
                          <span>{booking.slot}</span>
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Assigned Store
                        </span>
                        <span className="flex items-center gap-2">
                          <span>
                            {booking.assignedCenterId?.name || "Not assigned"}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Pickup Image</p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updatingId === booking._id}
                          onClick={() => handleUpload(booking._id, "pickup")}
                        >
                          <Camera className="w-4 h-4 mr-2" />
                          {booking.images?.pickup
                            ? "Replace Image"
                            : "Upload Image"}
                        </Button>
                        {booking.images?.pickup && (
                          <CheckCircle className="text-green-500 w-5 h-5" />
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">Before Service</p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updatingId === booking._id}
                          onClick={() => handleUpload(booking._id, "before")}
                        >
                          Upload Before Image
                        </Button>
                        {booking.images?.before && (
                          <CheckCircle className="text-green-500 w-5 h-5" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium">After Service</p>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingId === booking._id}
                        onClick={() => handleUpload(booking._id, "after")}
                      >
                        Upload After Image
                      </Button>
                      {booking.images?.after && (
                        <CheckCircle className="text-green-500 w-5 h-5" />
                      )}
                    </div>

                    {nextAction && (
                      <div className="flex justify-end pt-4 border-t border-slate-100">
                        <Button
                          disabled={updatingId === booking._id}
                          onClick={() => handleStatusUpdate(booking)}
                        >
                          {updatingId === booking._id
                            ? "Updating..."
                            : nextAction.label}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              Completed Jobs
            </h3>
            <Badge variant="outline" className="text-slate-600 border-slate-200">
              {completedBookings.length} Completed
            </Badge>
          </div>

          {completedBookings.length === 0 ? (
            <Card className="bg-slate-50 border-slate-200 text-slate-700 p-6 text-center">
              <p className="text-sm">
                Once you complete jobs, they will appear here for quick
                reference.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedBookings.map((booking) => (
                <Card
                  key={booking._id || booking.id}
                  className="border-emerald-200 bg-emerald-50/40"
                >
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-emerald-500" />
                        {booking.service}
                      </h4>
                      <p className="text-sm text-slate-600 mt-1">
                        {booking.customerName} • {booking.vehicleNumber}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {booking.date} • {booking.slot}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-300">
                        Completed
                      </Badge>
                      <Badge variant="outline" className="text-xs text-slate-600">
                        {booking.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StaffDashboard;

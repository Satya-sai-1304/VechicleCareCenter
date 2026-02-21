import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  LayoutDashboard,
  ClipboardList,
  Upload as UploadIcon,
  RefreshCw,
  CheckSquare,
  Camera,
  CheckCircle,
  Car,
  Calendar,
  Clock,
  User,
  Store
} from "lucide-react";
import { toast } from "sonner";

const API_URL = "http://localhost:5000";//kkg

const MerchantDashboard = () => {
  const {
    bookings,
    merchantAcceptBooking,
    merchantRejectBooking,
    merchantStartBooking,
    merchantUpdateBooking,
    merchantMarkReadyForDelivery,
    merchantCompleteBooking,
    user
  } = useAuth();

  const [updatingBookingId, setUpdatingBookingId] = useState(null);
  const [editingDetails, setEditingDetails] = useState({});

  const merchantBookings = Array.isArray(bookings) ? bookings : [];

  const ordersToAccept = merchantBookings.filter(
    (b) => b.merchantStatus === "Pending Acceptance"
  );

  const activeOrders = merchantBookings.filter((b) =>
    ["Accepted", "In Progress", "Ready for Delivery"].includes(b.merchantStatus)
  );

  const completedOrders = merchantBookings.filter(
    (b) => b.merchantStatus === "Completed"
  );

  const menuItems = [
    { icon: LayoutDashboard, label: "Merchant Dashboard", path: "/dashboard/merchant" },
    { icon: ClipboardList, label: "Orders to Accept", path: "/dashboard/merchant" },
    { icon: Store, label: "My Shop", path: "/dashboard/merchant", action: () => toast.info("Shop management coming soon") },
    { icon: RefreshCw, label: "Update Progress", path: "/dashboard/merchant", action: () => toast.info("Select an order to update progress") },
    { icon: CheckSquare, label: "Completed Orders", path: "/dashboard/merchant", action: () => toast.info("Completed orders are listed below") }
  ];

  const merchantWorkflow = [
    "Pending",
    "Assigned",
    "In Service",
    "Completed by Technician",
    "Awaiting Merchant Acceptance",
    "Accepted",
    "In Progress",
    "Ready for Delivery",
    "Closed"
  ];

  const mapStatusToWorkflowIndex = (status, merchantStatus) => {
    switch (merchantStatus) {
      case "Pending Acceptance":
        return 4;
      case "Accepted":
        return 5;
      case "In Progress":
        return 6;
      case "Ready for Delivery":
        return 7;
      case "Completed":
        return 8;
      default:
        if (status === "WAITING_FOR_MERCHANT") return 4;
        if (status === "Closed") return 8;
        return 0;
    }
  };

  const getMerchantStatusBadge = (merchantStatus) => {
    switch (merchantStatus) {
      case "Pending Acceptance":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      case "Accepted":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "In Progress":
        return "bg-indigo-50 text-indigo-700 border border-indigo-200";
      case "Ready for Delivery":
        return "bg-sky-50 text-sky-700 border border-sky-200";
      case "Completed":
        return "bg-green-50 text-green-700 border border-green-200";
      default:
        return "bg-slate-50 text-slate-700 border border-slate-200";
    }
  };

  const getEditingFor = (booking) => {
    const id = booking._id || booking.id;
    const existing = editingDetails[id];
    if (existing) return existing;
    return {
      notes: booking.merchantNotes || "",
      additionalCharges:
        typeof booking.merchantAdditionalCharges === "number"
          ? booking.merchantAdditionalCharges.toString()
          : "",
      finalAmount:
        typeof booking.merchantFinalAmount === "number"
          ? booking.merchantFinalAmount.toString()
          : ""
    };
  };

  const handleChangeDetails = (booking, field, value) => {
    const id = booking._id || booking.id;
    const base = getEditingFor(booking);
    setEditingDetails((prev) => ({
      ...prev,
      [id]: { ...base, [field]: value }
    }));
  };

  const handleSaveDetails = async (booking) => {
    const id = booking._id || booking.id;
    const current = getEditingFor(booking);
    const payload = {};

    if (current.notes !== undefined) {
      payload.notes = current.notes;
    }
    if (current.additionalCharges !== "") {
      const parsed = parseFloat(current.additionalCharges);
      if (!Number.isNaN(parsed)) {
        payload.additionalCharges = parsed;
      }
    }
    if (current.finalAmount !== "") {
      const parsed = parseFloat(current.finalAmount);
      if (!Number.isNaN(parsed)) {
        payload.finalAmount = parsed;
      }
    }

    if (!Object.keys(payload).length) {
      toast.info("Nothing to update");
      return;
    }

    setUpdatingBookingId(id);
    try {
      const result = await merchantUpdateBooking(id, payload);
      if (result && result.success) {
        toast.success("Order details updated");
      } else {
        toast.error(result?.message || "Failed to update order details");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleUploadMerchantImage = (booking) => {
    const id = booking._id || booking.id;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = async () => {
        const imageData = reader.result;
        const token = localStorage.getItem("token");
        setUpdatingBookingId(id);
        try {
          const response = await fetch(`${API_URL}/api/uploads`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              imageData,
              fileName: file.name
            })
          });
          const data = await response.json();
          if (!data.success || !data.url) {
            toast.error(data.message || "Failed to upload image");
            return;
          }
          const updateResult = await merchantUpdateBooking(id, {
            imageUrl: data.url
          });
          if (updateResult && updateResult.success) {
            toast.success("Image added to order");
          } else {
            toast.error(updateResult?.message || "Failed to attach image to order");
          }
        } catch (error) {
          toast.error("Error uploading image");
        } finally {
          setUpdatingBookingId(null);
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleAcceptOrder = async (booking) => {
    const id = booking._id || booking.id;
    setUpdatingBookingId(id);
    try {
      const result = await merchantAcceptBooking(id);
      if (result && result.success) {
        toast.success("Order accepted");
      } else {
        toast.error(result?.message || "Unable to accept order");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleRejectOrder = async (booking) => {
    const id = booking._id || booking.id;
    setUpdatingBookingId(id);
    try {
      const result = await merchantRejectBooking(id);
      if (result && result.success) {
        toast.success("Order rejected");
      } else {
        toast.error(result?.message || "Unable to reject order");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleStartProcessing = async (booking) => {
    const id = booking._id || booking.id;
    setUpdatingBookingId(id);
    try {
      const result = await merchantStartBooking(id);
      if (result && result.success) {
        toast.success("Order moved to In Progress");
      } else {
        toast.error(result?.message || "Unable to start processing");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleReadyForDelivery = async (booking) => {
    const id = booking._id || booking.id;
    setUpdatingBookingId(id);
    try {
      const result = await merchantMarkReadyForDelivery(id);
      if (result && result.success) {
        toast.success("Order marked as Ready for Delivery");
      } else {
        toast.error(result?.message || "Unable to mark ready for delivery");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleCompleteOrder = async (booking) => {
    const id = booking._id || booking.id;
    setUpdatingBookingId(id);
    try {
      const result = await merchantCompleteBooking(id);
      if (result && result.success) {
        toast.success("Order completed");
      } else {
        toast.error(result?.message || "Unable to complete order");
      }
    } finally {
      setUpdatingBookingId(null);
    }
  };

  return (
    <DashboardLayout title="Merchant Workspace" menuItems={menuItems}>
      <div className="space-y-10">
        {ordersToAccept.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold flex items-center gap-2 text-purple-700">
              <Clock className="w-5 h-5" />
              Orders to Accept
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ordersToAccept.map((booking) => {
                const id = booking._id || booking.id;
                return (
                  <Card
                    key={id}
                    className="border-amber-200 bg-amber-50/40 hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                          <Car className="w-4 h-4 text-purple-500" />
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
                        <Badge className={getMerchantStatusBadge(booking.merchantStatus)}>
                          {booking.merchantStatus || "Pending Acceptance"}
                        </Badge>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-200 text-red-600 hover:bg-red-50"
                            disabled={updatingBookingId === id}
                            onClick={() => handleRejectOrder(booking)}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                            disabled={updatingBookingId === id}
                            onClick={() => handleAcceptOrder(booking)}
                          >
                            Accept Order
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
            <Store className="w-5 h-5 text-purple-500" />
            Active Orders
          </h3>
          <Badge variant="outline" className="text-slate-600 border-slate-200">
            {activeOrders.length} Active
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {activeOrders.length === 0 ? (
            <Card className="bg-white border-slate-200 text-slate-900 p-10 text-center">
              <div className="flex flex-col items-center justify-center">
                <ClipboardList className="w-14 h-14 text-slate-300 mb-4" />
                <h3 className="text-lg font-semibold mb-1">No Active Orders</h3>
                <p className="text-slate-500 text-sm max-w-md">
                  Orders handed over by admin and accepted by you will appear here for
                  processing.
                </p>
              </div>
            </Card>
          ) : (
            activeOrders.map((booking) => {
              const id = booking._id || booking.id;
              const workflowIndex = mapStatusToWorkflowIndex(
                booking.status,
                booking.merchantStatus
              );
              const safeIndex =
                workflowIndex < 0 || workflowIndex >= merchantWorkflow.length
                  ? 0
                  : workflowIndex;
              const progressPercent =
                merchantWorkflow.length > 1
                  ? (safeIndex / (merchantWorkflow.length - 1)) * 100
                  : 0;
              const details = getEditingFor(booking);
              const canStart = booking.merchantStatus === "Accepted";
              const canReady = booking.merchantStatus === "In Progress";
              const canComplete = booking.merchantStatus === "Ready for Delivery";

              return (
                <Card
                  key={id}
                  className="bg-white border-slate-200 text-slate-900 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center">
                        <Car className="w-6 h-6 text-purple-500" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{booking.service}</CardTitle>
                        <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" /> {booking.customerName}
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="font-mono text-slate-600">
                            {booking.vehicleNumber}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={getMerchantStatusBadge(booking.merchantStatus)}>
                        {booking.merchantStatus || "Pending Acceptance"}
                      </Badge>
                      <Badge variant="outline" className="text-xs text-slate-500">
                        {booking.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Date
                        </span>
                        <span className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" /> {booking.date}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Time Slot
                        </span>
                        <span className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400" /> {booking.slot}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Store
                        </span>
                        <span className="flex items-center gap-2">
                          <Store className="w-4 h-4 text-slate-400" />
                          {booking.assignedCenterId?.name || user?.name}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-lg">
                        <span className="text-slate-500 text-xs uppercase font-semibold block mb-1">
                          Technician
                        </span>
                        <span className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400" />
                          {booking.assignedTechnicianId?.name || "Not assigned"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-slate-500 font-medium">Booking Journey</span>
                        <span className="font-semibold text-slate-900">
                          {merchantWorkflow[safeIndex]}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-purple-500 h-full transition-all duration-500 ease-out"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-2 text-[10px] text-slate-500">
                        {merchantWorkflow.map((step, index) => (
                          <div
                            key={step}
                            className={`flex-1 text-center ${
                              index === safeIndex
                                ? "text-purple-600 font-semibold"
                                : index < safeIndex
                                ? "text-slate-700"
                                : ""
                            }`}
                          >
                            <span className="truncate">{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-slate-100 pt-6">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-slate-700">
                            Order Notes
                          </span>
                        </div>
                        <textarea
                          className="w-full min-h-[88px] rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400"
                          placeholder="Add service notes or remarks for the customer"
                          value={details.notes}
                          onChange={(e) =>
                            handleChangeDetails(booking, "notes", e.target.value)
                          }
                        />
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
                              Additional Charges
                            </span>
                            <input
                              type="number"
                              min="0"
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400"
                              placeholder="0"
                              value={details.additionalCharges}
                              onChange={(e) =>
                                handleChangeDetails(
                                  booking,
                                  "additionalCharges",
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
                              Final Amount
                            </span>
                            <input
                              type="number"
                              min="0"
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400"
                              placeholder="Total payable"
                              value={details.finalAmount}
                              onChange={(e) =>
                                handleChangeDetails(booking, "finalAmount", e.target.value)
                              }
                            />
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full border-purple-300 text-purple-700 hover:bg-purple-50"
                          disabled={updatingBookingId === id}
                          onClick={() => handleSaveDetails(booking)}
                        >
                          Save Billing & Notes
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-6">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
                          <Camera className="w-4 h-4 text-slate-500" />
                          Service Images
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-2 border-slate-300 hover:bg-slate-50"
                          disabled={updatingBookingId === id}
                          onClick={() => handleUploadMerchantImage(booking)}
                        >
                          <UploadIcon className="w-3 h-3" />
                          Upload Image
                        </Button>
                      </div>
                      <div className="flex gap-3 overflow-x-auto pb-1">
                        {Array.isArray(booking.merchantImages) &&
                        booking.merchantImages.length > 0 ? (
                          booking.merchantImages.map((url, index) => (
                            <div
                              key={url + index}
                              className="w-24 h-24 rounded-lg overflow-hidden border border-slate-200 flex-shrink-0"
                            >
                              <img
                                src={url}
                                alt={`Service image ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-slate-500 italic">
                            No images uploaded yet
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap gap-2 justify-end sticky bottom-0 bg-white pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                          disabled={!canStart || updatingBookingId === id}
                          onClick={() => handleStartProcessing(booking)}
                        >
                          Start Processing
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-sky-300 text-sky-700 hover:bg-sky-50"
                          disabled={!canReady || updatingBookingId === id}
                          onClick={() => handleReadyForDelivery(booking)}
                        >
                          Ready for Delivery
                        </Button>
                        <Button
                          size="sm"
                          className="bg-green-500 hover:bg-green-600 text-white"
                          disabled={!canComplete || updatingBookingId === id}
                          onClick={() => handleCompleteOrder(booking)}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Complete Order
                        </Button>
                      </div>
                    </div>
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
              Completed Orders
            </h3>
            <Badge variant="outline" className="text-slate-600 border-slate-200">
              {completedOrders.length} Completed
            </Badge>
          </div>
          {completedOrders.length === 0 ? (
            <Card className="bg-slate-50 border-slate-200 text-slate-700 p-6 text-center">
              <p className="text-sm">
                Once you complete orders, they will appear here for quick reference.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedOrders.map((booking) => {
                const id = booking._id || booking.id;
                return (
                  <Card key={id} className="border-emerald-200 bg-emerald-50/40">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                          <Car className="w-4 h-4 text-emerald-600" />
                          {booking.service}
                        </h4>
                        <p className="text-sm text-slate-600 mt-1">
                          {booking.customerName} • {booking.vehicleNumber}
                        </p>
                        {typeof booking.merchantFinalAmount === "number" && (
                          <p className="text-xs text-slate-500 mt-1">
                            Final Amount: ₹{booking.merchantFinalAmount}
                          </p>
                        )}
                      </div>
                      <Badge className={getMerchantStatusBadge(booking.merchantStatus)}>
                        {booking.merchantStatus}
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MerchantDashboard;

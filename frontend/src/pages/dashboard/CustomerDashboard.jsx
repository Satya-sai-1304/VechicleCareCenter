import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  LayoutDashboard, 
  Car, 
  Calendar, 
  MapPin, 
  FileText, 
  CreditCard, 
  Settings, 
  CheckCircle, 
  Clock, 
  ChevronRight,
  Plus,
  Trash2,
  Package,
  Check,
  Star,
  Loader2
} from "lucide-react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import LiveTracking from "@/components/LiveTracking";
import ErrorBoundary from "@/components/ErrorBoundary";

const API = "http://localhost:5000/api";

const TrackingStage = ({ label, active, completed, last }) => (
    <div className="flex flex-col items-center relative flex-1">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center z-10 transition-colors duration-500 ${
        active ? "bg-orange-500 text-white shadow-lg shadow-orange-500/50 scale-110" : 
        completed ? "bg-green-500 text-white" : "bg-slate-200 text-slate-400"
      }`}>
        {completed ? <CheckCircle className="w-5 h-5" /> : <div className="w-3 h-3 rounded-full bg-current" />}
      </div>
      <span className={`text-[10px] md:text-xs mt-2 font-medium text-center transition-colors duration-300 ${
        active ? "text-orange-500" : completed ? "text-green-500" : "text-slate-400"
      }`}>
        {label}
      </span>
      {!last && (
        <div className={`absolute top-4 left-1/2 w-full h-0.5 -z-0 transition-colors duration-500 ${
          completed ? "bg-green-500" : "bg-slate-200"
        }`} />
      )}
    </div>
  );

const CustomerDashboard = () => {
  const { 
    user, 
    bookings, 
    refreshUserBookings,
    paymentMethods, 
    addPaymentMethod, 
    removePaymentMethod, 
    setAsDefaultPaymentMethod,
    accessories, 
    documents, 
    vehicles, 
    addVehicle, 
    deleteVehicle 
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "dashboard";
  const location = useLocation();
  const isTrackingPage = location.pathname === "/track";
  
  const [showAddCard, setShowAddCard] = useState(false);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({ make: "", model: "", year: "", plate: "", mileage: "" });
  const [newCard, setNewCard] = useState({
    holder: "",
    number: "",
    expiry: "",
    cvc: ""
  });

  const [isLoading] = useState(false);

  useEffect(() => {
    if (user?.id) {
      console.log("CustomerDashboard refreshing bookings for user:", user.id);
      refreshUserBookings(user.id);
    }
  }, [user?.id]);

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard/customer" },
    { icon: Car, label: "My Vehicles", path: "/dashboard/customer?tab=vehicles" },
    { icon: Calendar, label: "Book Service", path: "/book-service" },
    { icon: Clock, label: "My Bookings", path: "/dashboard/customer?tab=bookings" },
    { icon: MapPin, label: "Live Tracking", path: "/track" },
    { icon: Package, label: "Accessories", path: "/dashboard/customer?tab=accessories" },
    { icon: FileText, label: "Documents", path: "/dashboard/customer?tab=documents" },
    { icon: CreditCard, label: "Payments", path: "/dashboard/customer?tab=payments" },
    { icon: Settings, label: "Settings", path: "/dashboard/customer?tab=settings" },
  ];

  const userBookings = bookings.filter((booking) => {
    const bookingUserId = booking.userId || booking.customerId;
    if (bookingUserId && user?.id) {
      return bookingUserId === user.id;
    }
    if (booking.customerName && user?.name) {
      return booking.customerName === user.name;
    }
    return false;
  });

  const sortedUserBookings = [...userBookings].sort((a, b) => {
    if (a.date && b.date) {
      const dateDiff = new Date(b.date) - new Date(a.date);
      if (dateDiff !== 0) return dateDiff;
    }
    const idA = (a._id || a.id || "").toString();
    const idB = (b._id || b.id || "").toString();
    return idB.localeCompare(idA);
  });

  const pendingAssignmentBooking = sortedUserBookings.find(
    (booking) => booking.staffStatus === "pending" || booking.staffStatus === "none"
  );

  const activeBooking =
    pendingAssignmentBooking || (sortedUserBookings.length > 0 ? sortedUserBookings[0] : null);

  const activeBookingCustomerLocation = (() => {
    if (!activeBooking) return { lat: 17.44, lng: 78.38 };

    const coords = activeBooking.customerLocation?.coordinates;
    if (Array.isArray(coords)) {
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }

    const pickupLat = Number(activeBooking.pickupLocation?.latitude);
    const pickupLng = Number(activeBooking.pickupLocation?.longitude);
    if (Number.isFinite(pickupLat) && Number.isFinite(pickupLng)) {
      return { lat: pickupLat, lng: pickupLng };
    }

    return { lat: 17.44, lng: 78.38 };
  })();

  const isAssignmentAccepted =
    activeBooking &&
    (activeBooking.staffStatus === "accepted" || activeBooking.staffStatus === "completed");

  const stages = [
    "Created",
    "Staff Assigned",
    "Staff Accepted",
    "Vehicle Picked",
    "Reached Merchant",
    "Handed Over To Merchant",
    "Waiting For Merchant",
    "Merchant Accepted",
    "Service Started",
    "In Progress",
    "Service Completed",
    "Ready For Delivery",
    "Delivered",
    "Closed",
    "Rejected"
  ];

  const stageIndexMap = stages.reduce((acc, label, index) => {
    acc[label] = index;
    return acc;
  }, {});

  const trackingStages = [
    { label: "Created", key: "Created" },
    { label: "Pickup Assigned", key: "Staff Assigned" },
    { label: "Vehicle Picked", key: "Vehicle Picked" },
    { label: "At Merchant", key: "Vehicle At Merchant" },
    { label: "Service In Progress", key: "Service In Progress" },
    { label: "Ready For Delivery", key: "Ready For Delivery" },
    { label: "Completed", key: "Closed" }
  ]
    .filter((stage) => typeof stageIndexMap[stage.key] === "number")
    .map((stage) => ({
      label: stage.label,
      index: stageIndexMap[stage.key]
    }));

  const getCurrentTrackingIndex = (booking) => {
    if (!booking || trackingStages.length === 0) return 0;
    const step =
      typeof booking.trackingStep === "number" && booking.trackingStep >= 0
        ? booking.trackingStep
        : typeof booking.status === "string" && typeof stageIndexMap[booking.status] === "number"
        ? stageIndexMap[booking.status]
        : 0;

    return trackingStages.reduce((current, stage, index) => {
      if (step >= stage.index) {
        return index;
      }
      return current;
    }, 0);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Created": return "bg-slate-500/10 text-slate-600 border-slate-300/60";
      case "Assigned": return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "Accepted": return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "Vehicle Picked": return "bg-orange-500/10 text-orange-500 border-orange-500/20";
      case "Reached Merchant": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "Vehicle At Merchant": return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "Service In Progress": return "bg-indigo-500/10 text-indigo-600 border-indigo-500/20";
      case "Completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "Handover to Merchant": return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20";
      case "WAITING_FOR_MERCHANT": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "READY_FOR_DELIVERY": return "bg-sky-500/10 text-sky-600 border-sky-500/20";
      case "Closed": return "bg-slate-800/10 text-slate-900 border-slate-800/20";
      case "REJECTED": return "bg-red-500/10 text-red-600 border-red-500/20";
      default: return "bg-slate-500/10 text-slate-600 border-slate-300/60";
    }
  };

  const handleAddCard = async (e) => {
    e.preventDefault();
    
    // Simple validation
    if (newCard.number.length < 16) {
      toast.error("Please enter a valid 16-digit card number");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(newCard.expiry)) {
      toast.error("Please enter expiry in MM/YY format");
      return;
    }
    if (newCard.cvc.length < 3) {
      toast.error("Please enter a valid 3-digit CVC");
      return;
    }

    const brand = newCard.number.startsWith('4') ? 'Visa' : newCard.number.startsWith('5') ? 'Mastercard' : 'Card';

    const res = await addPaymentMethod({
      id: "card_" + Date.now(),
      brand,
      last4: newCard.number.slice(-4),
      expiry: newCard.expiry,
      holder: newCard.holder,
      isDefault: paymentMethods.length === 0
    });

    if (res.success) {
      toast.success("Payment method added successfully!");
      setNewCard({ holder: "", number: "", expiry: "", cvc: "" });
      setShowAddCard(false);
    }
  };

  const handleAddVehicle = (e) => {
    e.preventDefault();
    addVehicle(newVehicle);
    setNewVehicle({ make: "", model: "", year: "", plate: "", mileage: "" });
    setShowAddVehicle(false);
  };

  return (
    <DashboardLayout title={activeTab === "payments" ? "Payment Methods" : `Welcome, ${user?.name.split(" ")[0]}!`} menuItems={menuItems}>
      
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === "dashboard" && (
            <>
              {/* Top Welcome Card */}
          <Card className="bg-gradient-to-r from-orange-500 to-red-600 border-none text-white shadow-lg mb-8">
            <CardContent className="p-8 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2">Ready for your next trip?</h2>
                <p className="text-white/80 mb-6 max-w-lg">
                  Keep your vehicle in top condition. Schedule your next maintenance service with us today.
                </p>
                <Button 
                  className="bg-white text-orange-600 hover:bg-slate-100 font-bold border-none"
                  onClick={() => navigate("/book-service")}
                >
                  Book New Service
                </Button>
              </div>
              <Car className="w-32 h-32 text-white/20 hidden md:block" />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Live Tracking / Status */}
              {activeBooking ? (
                !isAssignmentAccepted ? (
                  <Card className="bg-white border-slate-200 text-slate-900 p-8 text-center shadow-lg">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center animate-pulse">
                        <Clock className="w-6 h-6 text-blue-500" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">Assignment Pending</h4>
                        <p className="text-sm text-slate-500 max-w-sm mt-1">
                          Our team is assigning the best staff for your service. Live tracking will be available once they accept the job.
                        </p>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="outline" className={`h-6 ${activeBooking?.staffStatus === 'accepted' ? 'bg-green-50 text-green-600 border-green-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                          Staff: {activeBooking?.staffStatus || 'pending'}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ) : isTrackingPage ? (
                  <div className="space-y-6">
                    <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                      <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-slate-100">
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <MapPin className="w-5 h-5 text-orange-500" />
                          Live Tracking
                        </CardTitle>
                        <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20 animate-pulse">
                          Live Updates
                        </Badge>
                      </CardHeader>
                      <CardContent className="pt-4 pb-4">
                        <div className="mb-6">
                          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                            Order Journey
                          </div>
                          <div className="flex items-center justify-between gap-2 relative">
                            {trackingStages.map((stage, index) => (
                              <TrackingStage
                                key={stage.label}
                                label={stage.label}
                                active={index === getCurrentTrackingIndex(activeBooking)}
                                completed={index < getCurrentTrackingIndex(activeBooking)}
                                last={index === trackingStages.length - 1}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="mb-4">
                          <div className="flex items-center justify-between text-sm mb-4">
                            <span className="text-slate-500 font-medium">Current Status</span>
                            <span className="font-bold text-lg text-slate-900 tracking-wide">{stages[activeBooking.trackingStep]}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            {stages.map((stage, index) => {
                              const active = index === activeBooking.trackingStep;
                              const completed = index < activeBooking.trackingStep;
                              return (
                                <div key={stage} className="flex items-start gap-3">
                                  <div
                                    className={`mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                      active
                                        ? "border-orange-500 bg-orange-500"
                                        : completed
                                        ? "border-green-500 bg-green-500"
                                        : "border-slate-300 bg-white"
                                    }`}
                                  >
                                    {completed && !active && (
                                      <CheckCircle className="w-3 h-3 text-white" />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <p
                                      className={`text-sm ${
                                        active
                                          ? "font-semibold text-slate-900"
                                          : completed
                                          ? "text-slate-600"
                                          : "text-slate-400"
                                      }`}
                                    >
                                      {stage}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div className="space-y-2 text-sm text-slate-600">
                            <p>Booking ID: <span className="font-semibold">#{(activeBooking._id || activeBooking.id || "").toString().slice(-6).toUpperCase()}</span></p>
                            <p>Service: <span className="font-semibold">{activeBooking.service}</span></p>
                            <p>Date & Time: <span className="font-semibold">{activeBooking.date} at {activeBooking.slot}</span></p>
                            <p>Pickup Driver: <span className="font-semibold">{activeBooking.assignedStaffId?.name || "Assigning"}</span></p>
                            {activeBooking.assignedCenterId?.name && (
                              <p>Service Center: <span className="font-semibold">{activeBooking.assignedCenterId.name}</span></p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <div className="min-h-[500px]">
                      <ErrorBoundary 
                        fallback={
                          <Card className="bg-white border-slate-200 text-slate-900 p-8 text-center shadow-lg">
                            <div className="flex flex-col items-center gap-2">
                              <MapPin className="w-8 h-8 text-slate-300" />
                              <p className="text-slate-500">
                                Live map is temporarily unavailable. Your order status above is still updating.
                              </p>
                            </div>
                          </Card>
                        }
                      >
                        <LiveTracking 
                          bookingId={activeBooking._id || activeBooking.id}
                          customerLocation={activeBookingCustomerLocation}
                        />
                      </ErrorBoundary>
                    </div>
                  </div>
                ) : (
                  <Card className="bg-white border-slate-200 text-slate-900 p-6 shadow-lg">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                          Current Status
                        </p>
                        <p className="text-lg font-bold text-slate-900">
                          {stages[activeBooking.trackingStep]}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        className="border-orange-500 text-orange-600 hover:bg-orange-50"
                        onClick={() => navigate("/track")}
                      >
                        View Live Tracking
                      </Button>
                    </div>
                    <div className="mt-6">
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                        Order Journey
                      </div>
                      <div className="flex items-center justify-between gap-2 relative">
                        {trackingStages.map((stage, index) => (
                          <TrackingStage
                            key={stage.label}
                            label={stage.label}
                            active={index === getCurrentTrackingIndex(activeBooking)}
                            completed={index < getCurrentTrackingIndex(activeBooking)}
                            last={index === trackingStages.length - 1}
                          />
                        ))}
                      </div>
                    </div>
                  </Card>
                )
              ) : (
                <Card className="bg-white border-slate-200 text-slate-900 p-8 text-center shadow-lg">
                  <div className="flex flex-col items-center gap-2">
                    <MapPin className="w-8 h-8 text-slate-300" />
                    <p className="text-slate-500">No active bookings to track.</p>
                  </div>
                </Card>
              )}

              {/* Upcoming Booking Card */}
              {activeBooking && (
                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                  <CardHeader className="border-b border-slate-100">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Calendar className="w-5 h-5 text-orange-500" />
                      Upcoming Service
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h4 className="font-bold text-xl mb-1">{activeBooking.service}</h4>
                        <p className="text-slate-500 text-sm flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          {activeBooking.date} at {activeBooking.slot}
                        </p>
                      </div>
                      <Badge className={getStatusColor(activeBooking.status)}>
                        {activeBooking.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Assigned Store</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {activeBooking.assignedCenterId?.name || "Not assigned yet"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Pickup Driver</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {activeBooking.assignedStaffId?.name || "Not assigned yet"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Technician</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {activeBooking.assignedTechnicianId?.name || "Not assigned yet"}
                        </p>
                      </div>
                    </div>
                    
                    {activeBooking.merchantId && (
                      <div className="mt-4">
                        <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Merchant</p>
                        <p className="text-sm font-semibold text-slate-900">
                          {activeBooking.merchantId.name || "Merchant assigned"}
                        </p>
                      </div>
                    )}
                    
                    <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                          <Car className="w-6 h-6 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">
                            {activeBooking.vehicleNumber || "Vehicle details will be shared on confirmation"}
                          </p>
                          <p className="text-xs text-slate-500">
                            Booking ID #{(activeBooking._id || activeBooking.id || "").toString().slice(-6).toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        className="text-orange-500 hover:text-orange-400 hover:bg-orange-50"
                        onClick={() => navigate(`/dashboard/${user?.role || "customer"}?tab=bookings`)}
                      >
                        View Details <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column: Vehicle Overview */}
            <div className="space-y-6">
              <Card className="bg-white border-slate-200 text-slate-900 shadow-lg h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Car className="w-5 h-5 text-orange-500" />
                    My Vehicle
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center text-center p-6">
                  <div className="w-full aspect-video bg-slate-100 rounded-xl mb-6 flex items-center justify-center relative overflow-hidden group">
                    <Car className="w-20 h-20 text-slate-300 group-hover:scale-110 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                      <span className="text-sm font-medium text-white">View Garage</span>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold">Toyota Camry</h3>
                  <p className="text-slate-500 text-sm mb-6">Sedan • 2022 Model</p>
                  
                  <div className="w-full grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Last Service</p>
                      <p className="font-semibold text-sm">Oct 15, 2023</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg">
                      <p className="text-xs text-slate-500">Mileage</p>
                      <p className="font-semibold text-sm">12,500 km</p>
                    </div>
                  </div>

                  <Button 
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white"
                    onClick={() => toast.info("Vehicle history coming soon!")}
                  >
                    Vehicle History
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}

      {activeTab === "vehicles" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Car className="w-6 h-6 text-orange-500" />
              My Vehicles
            </h3>
            <Button onClick={() => setShowAddVehicle(!showAddVehicle)} className="bg-orange-500 hover:bg-orange-600 text-white">
              <Plus className="w-4 h-4 mr-2" /> Add Vehicle
            </Button>
          </div>

          {showAddVehicle && (
             <Card className="bg-white border-slate-200 text-slate-900 shadow-lg mb-6 animate-in fade-in slide-in-from-top-4">
               <CardHeader>
                 <CardTitle className="text-lg">Add New Vehicle</CardTitle>
               </CardHeader>
               <CardContent>
                 <form onSubmit={handleAddVehicle} className="space-y-4">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                       <Label htmlFor="make">Make</Label>
                       <Input 
                          id="make"
                          value={newVehicle.make}
                          onChange={e => setNewVehicle({...newVehicle, make: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="e.g. Toyota"
                          required
                       />
                     </div>
                     <div>
                       <Label htmlFor="model">Model</Label>
                       <Input 
                          id="model"
                          value={newVehicle.model}
                          onChange={e => setNewVehicle({...newVehicle, model: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="e.g. Camry"
                          required
                       />
                     </div>
                     <div>
                       <Label htmlFor="year">Year</Label>
                       <Input 
                          id="year"
                          value={newVehicle.year}
                          onChange={e => setNewVehicle({...newVehicle, year: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="e.g. 2022"
                          required
                       />
                     </div>
                     <div>
                       <Label htmlFor="plate">License Plate</Label>
                       <Input 
                          id="plate"
                          value={newVehicle.plate}
                          onChange={e => setNewVehicle({...newVehicle, plate: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="e.g. KA-01-AB-1234"
                          required
                       />
                     </div>
                   </div>
                   <div className="flex justify-end gap-3 mt-4">
                     <Button type="button" variant="ghost" onClick={() => setShowAddVehicle(false)} className="text-slate-500">Cancel</Button>
                     <Button type="submit" className="bg-orange-500 hover:bg-orange-600">Save Vehicle</Button>
                   </div>
                 </form>
               </CardContent>
             </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles?.map((vehicle) => (
              <Card key={vehicle.id} className="bg-white border-slate-200 text-slate-900 shadow-lg relative group">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Car className="w-6 h-6 text-orange-500" />
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-slate-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteVehicle(vehicle.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <h4 className="font-bold text-xl">{vehicle.make} {vehicle.model}</h4>
                  <p className="text-slate-500 text-sm mb-4">{vehicle.year} • {vehicle.plate}</p>
                  
                  <div className="bg-slate-50 p-3 rounded-lg flex items-center justify-between">
                    <span className="text-xs text-slate-500">Mileage</span>
                    <span className="font-mono text-sm">{vehicle.mileage || "N/A"}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === "bookings" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
               <Clock className="w-6 h-6 text-orange-500" />
               My Bookings History
             </h3>
             <Button onClick={() => navigate("/book-service")} className="bg-orange-500 hover:bg-orange-600 text-white">
               <Plus className="w-4 h-4 mr-2" /> New Booking
             </Button>
          </div>

          <div className="space-y-4">
            {userBookings.length === 0 ? (
               <Card className="bg-white border-slate-200 text-slate-900 p-12 text-center">
                 <div className="flex flex-col items-center justify-center">
                   <Calendar className="w-16 h-16 text-slate-300 mb-4" />
                   <h3 className="text-xl font-bold mb-2">No Bookings Found</h3>
                   <p className="text-slate-500 mb-6">You haven't booked any services yet.</p>
                   <Button onClick={() => navigate("/book-service")} className="bg-orange-500 hover:bg-orange-600">
                     Book Your First Service
                   </Button>
                 </div>
               </Card>
            ) : (
              userBookings.map((booking) => (
                <Card key={booking._id || booking.id} className="bg-white border-slate-200 text-slate-900 shadow-lg hover:border-orange-500/30 transition-all">
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-6 h-6 text-orange-500" />
                        </div>
                        <div>
                          <h4 className="font-bold text-lg">{booking.service}</h4>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {booking.date} at {booking.slot}</span>
                            <span className="w-1 h-1 rounded-full bg-slate-300 hidden md:block" />
                            <span>{booking.vehicleNumber || "Vehicle Not Specified"}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="text-right hidden md:block">
                          <p className="text-xs text-slate-500 uppercase font-semibold">Status</p>
                          <p className="font-medium text-slate-900">{booking.status}</p>
                        </div>
                        <Badge className={`${getStatusColor(booking.status)} px-3 py-1`}>
                          {booking.status}
                        </Badge>
                        <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-900">
                          <ChevronRight className="w-5 h-5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "payments" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-slate-900">Saved Payment Methods</h3>
            <Button onClick={() => setShowAddCard(!showAddCard)} className="bg-orange-500 hover:bg-orange-600 text-white">
              <Plus className="w-4 h-4 mr-2" /> Add New Card
            </Button>
          </div>

          {showAddCard && (
             <Card className="bg-white border-slate-200 text-slate-900 shadow-lg mb-6 animate-in fade-in slide-in-from-top-4">
               <CardHeader>
                 <CardTitle className="text-lg">Add New Credit Card</CardTitle>
               </CardHeader>
               <CardContent>
                 <form onSubmit={handleAddCard} className="space-y-4">
                   <div>
                     <Label htmlFor="holder">Card Holder Name</Label>
                     <Input 
                        id="holder"
                        value={newCard.holder}
                        onChange={e => setNewCard({...newCard, holder: e.target.value})}
                        className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                        placeholder="John Doe"
                        required
                     />
                   </div>
                   <div>
                     <Label htmlFor="number">Card Number</Label>
                     <Input 
                        id="number"
                        value={newCard.number}
                        onChange={e => setNewCard({...newCard, number: e.target.value})}
                        className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                        placeholder="0000 0000 0000 0000"
                        maxLength={16}
                        required
                     />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                     <div>
                       <Label htmlFor="expiry">Expiry Date</Label>
                       <Input 
                          id="expiry"
                          value={newCard.expiry}
                          onChange={e => setNewCard({...newCard, expiry: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="MM/YY"
                          required
                       />
                     </div>
                     <div>
                       <Label htmlFor="cvc">CVC</Label>
                       <Input 
                          id="cvc"
                          value={newCard.cvc}
                          onChange={e => setNewCard({...newCard, cvc: e.target.value})}
                          className="bg-slate-50 border-slate-200 text-slate-900 mt-1"
                          placeholder="123"
                          maxLength={3}
                          required
                       />
                     </div>
                   </div>
                   <div className="flex justify-end gap-3 mt-4">
                     <Button type="button" variant="ghost" onClick={() => setShowAddCard(false)} className="text-slate-500">Cancel</Button>
                     <Button type="submit" className="bg-orange-500 hover:bg-orange-600">Save Card</Button>
                   </div>
                 </form>
               </CardContent>
             </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paymentMethods?.map((method) => (
              <Card key={method.id} className={`bg-gradient-to-br ${method.isDefault ? 'from-orange-600 to-red-700 border-orange-400' : 'from-slate-800 to-slate-900 border-slate-700'} text-white shadow-lg relative group overflow-hidden transition-all duration-300 hover:shadow-xl`}>
                {method.isDefault && (
                  <div className="absolute -right-8 -top-8 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
                )}
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                      <CreditCard className={`w-8 h-8 ${method.isDefault ? 'text-white' : 'text-orange-500'}`} />
                      <span className="font-bold text-sm tracking-widest uppercase opacity-70">{method.brand || 'Card'}</span>
                    </div>
                    {method.isDefault && (
                      <Badge variant="secondary" className="bg-white/20 text-white border-none hover:bg-white/30 backdrop-blur-md">
                        <Star className="w-3 h-3 mr-1 fill-current" /> Default
                      </Badge>
                    )}
                  </div>
                  <div className="mb-6">
                    <p className="text-white/50 text-xs mb-1 uppercase tracking-tighter">Card Number</p>
                    <p className="font-mono text-xl tracking-wider">•••• •••• •••• {method.last4}</p>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-white/50 text-[10px] uppercase mb-1">Card Holder</p>
                      <p className="font-medium uppercase text-sm">{method.holder || method.cardHolder}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white/50 text-[10px] uppercase mb-1">Expires</p>
                      <p className="font-medium text-sm">{method.expiry}</p>
                    </div>
                  </div>
                  
                  {/* Actions Overlay */}
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!method.isDefault && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-white hover:bg-white/20"
                        onClick={() => setAsDefaultPaymentMethod(method.id)}
                        title="Set as Default"
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    )}
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-white hover:bg-red-500/50"
                      onClick={() => {
                        if (confirm("Are you sure you want to remove this card?")) {
                          removePaymentMethod(method.id);
                          toast.success("Card removed");
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {(!paymentMethods || paymentMethods.length === 0) && (
              <Card className="col-span-full border-dashed border-2 border-slate-200 bg-slate-50/50 p-12 text-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
                    <CreditCard className="w-8 h-8 text-slate-300" />
                  </div>
                  <h4 className="font-bold text-slate-900">No Payment Methods</h4>
                  <p className="text-slate-500 max-w-xs mx-auto">Add a credit or debit card to continue with your service booking.</p>
                  <Button onClick={() => setShowAddCard(true)} variant="outline" className="mt-2 border-orange-500 text-orange-500 hover:bg-orange-50">
                    <Plus className="w-4 h-4 mr-2" /> Add Your First Card
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {activeTab === "accessories" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
               <Package className="w-6 h-6 text-orange-500" />
               Shop Accessories
             </h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {accessories?.map((item) => (
              <Card key={item.id} className="bg-white border-slate-200 text-slate-900 shadow-lg overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
                <div className="h-48 bg-slate-100 relative">
                  {item.image ? (
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=500&q=80"; // Fallback: Car maintenance/accessory kit
                        e.target.onerror = null;
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                       <Package className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-black/60 px-2 py-1 rounded text-sm font-bold backdrop-blur-sm text-white">
                    {item.price}
                  </div>
                </div>
                <CardContent className="p-4">
                   <h4 className="font-bold text-lg mb-1">{item.name}</h4>
                   <p className="text-sm text-slate-500 line-clamp-2 mb-4">{item.description}</p>
                   <Button 
                     className="w-full bg-slate-800 hover:bg-orange-500 text-white transition-colors"
                     onClick={() => toast.success(`${item.name} added to cart!`)}
                   >
                     Add to Cart
                   </Button>
                </CardContent>
              </Card>
            ))}
            {(!accessories || accessories.length === 0) && (
              <div className="col-span-full text-center py-12 text-slate-500">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>No accessories available yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
               <FileText className="w-6 h-6 text-orange-500" />
               My Documents
             </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {/* Shared/System Documents */}
             {documents?.map((doc) => (
               <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-orange-500/50 transition-colors cursor-pointer group">
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center group-hover:bg-orange-500/10 transition-colors">
                     <FileText className="w-6 h-6 text-orange-500" />
                   </div>
                   <div>
                     <h4 className="font-bold text-slate-900">{doc.name}</h4>
                     <p className="text-xs text-slate-500">{doc.type} • {doc.date}</p>
                   </div>
                 </div>
                 <Button 
                   variant="outline" 
                   size="sm" 
                   className="border-slate-300 text-slate-500 hover:text-slate-900 hover:border-orange-500"
                   onClick={() => toast.success(`Downloading ${doc.name}...`)}
                 >
                   Download
                 </Button>
               </div>
             ))}

             {/* Mock User Documents */}
             <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-orange-500/50 transition-colors cursor-pointer group">
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center group-hover:bg-orange-500/10 transition-colors">
                     <FileText className="w-6 h-6 text-blue-500" />
                   </div>
                   <div>
                     <h4 className="font-bold text-slate-900">Vehicle Registration</h4>
                     <p className="text-xs text-slate-500">PDF • 2023-01-10</p>
                   </div>
                 </div>
                 <Button variant="outline" size="sm" className="border-slate-300 text-slate-500 hover:text-slate-900 hover:border-orange-500">
                   View
                 </Button>
               </div>
          </div>
        </div>
      )}

      {activeTab === "settings" && (
        <div className="max-w-xl mx-auto py-8">
           <div className="text-center mb-8">
             <div className="w-20 h-20 bg-orange-500 rounded-full flex items-center justify-center text-3xl font-bold text-white mx-auto mb-4 shadow-lg shadow-orange-500/20">
               {user?.name?.charAt(0)}
             </div>
             <h3 className="text-2xl font-bold text-slate-900">{user?.name}</h3>
             <p className="text-slate-500">{user?.email}</p>
             <Badge variant="outline" className="mt-2 border-slate-300 text-slate-600 capitalize">
               {user?.role} Account
             </Badge>
           </div>

           <Card className="bg-white border-slate-200 text-slate-900">
             <CardHeader>
               <CardTitle className="text-lg">Profile Settings</CardTitle>
             </CardHeader>
             <CardContent className="space-y-4">
               <div className="space-y-2">
                 <Label>Full Name</Label>
                 <Input defaultValue={user?.name} className="bg-slate-50 border-slate-200 text-slate-900" />
               </div>
               <div className="space-y-2">
                 <Label>Email Address</Label>
                 <Input defaultValue={user?.email} className="bg-slate-50 border-slate-200 text-slate-900" disabled />
               </div>
               <div className="space-y-2">
                 <Label>Phone Number</Label>
                 <Input placeholder="+1 234 567 890" className="bg-slate-50 border-slate-200 text-slate-900" />
               </div>
               <div className="pt-4">
                 <Button 
                   className="w-full bg-orange-500 hover:bg-orange-600 font-bold"
                   onClick={() => toast.success("Profile updated successfully!")}
                 >
                   Update Profile
                 </Button>
               </div>
             </CardContent>
           </Card>
        </div>)}
        </>
      )}
    </DashboardLayout>
  );
};

export default CustomerDashboard;

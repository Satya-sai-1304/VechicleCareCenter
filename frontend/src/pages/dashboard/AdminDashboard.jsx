import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LiveTracking from "@/components/LiveTracking";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { MapContainer, TileLayer, Marker, Circle, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import ErrorBoundary from "@/components/ErrorBoundary";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  Calendar, 
  UserSquare2, 
  Store, 
  UserCheck, 
  MapPin, 
  CreditCard, 
  FileText, 
  ShieldCheck, 
  Package, 
  Headphones, 
  MessageSquare, 
  Bell, 
  BarChart3,
  LogOut, 
  Check, 
  X, 
  Search,
  Menu,
  Plus,
  Phone,
  Image as ImageIcon,
  Trash2,
  MoreVertical,
  Activity,
  Eye,
  EyeOff,
  Wrench,
  Clock,
  ArrowRight,
  Loader2
} from "lucide-react";

const API = "http://localhost:5000/api";

const customerIcon = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

const merchantIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/619/619153.png",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32]
});

const staffIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/2555/2555013.png",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32]
});

const AdminDashboard = () => {
  const { 
    user, 
    users, 
    bookings,
    addStaffMember,
    logout, 
    assignBooking,
    assignBookingDetails,
    serviceCenters,
    merchants,
    addServiceCenter,
    updateServiceCenter,
    assignServiceCenter,
    accessories,
    addAccessory,
    deleteAccessory,
    documents,
    addDocument,
    deleteDocument,
    services,
    addService,
    updateService,
    deleteService,
    settings,
    updateSettings,
    updateBookingStatus,
    loading,
    vehicles = [],
    addVehicle,
    refreshAdminUsers
  } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [newCenter, setNewCenter] = useState({
    name: "",
    address: "",
    location: "",
    contact: "",
    image: "",
    latitude: null,
    longitude: null,
    merchantId: "",
    staffIds: [],
    technicianIds: []
  });
  const [newAccessory, setNewAccessory] = useState({ name: "", price: "", image: "", description: "" });
  const [newService, setNewService] = useState({ title: "", description: "", price: "", category: "Maintenance", icon: "Wrench" });
  const [newDoc, setNewDoc] = useState({ name: "", type: "PDF", url: "" });
  const [localSettings, setLocalSettings] = useState(settings);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "staff" });
  const [staffFilter, setStaffFilter] = useState("All Roles");
  const [showAddStaffForm, setShowAddStaffForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userModalType, setUserModalType] = useState("Staff");
  const [assignmentDraft, setAssignmentDraft] = useState({ centerId: "", staffId: "", technicianId: "" });
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [storeRadiusKm, setStoreRadiusKm] = useState(10);
  const [useMapForStoreLocation, setUseMapForStoreLocation] = useState(true);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeInfo, setRouteInfo] = useState({ distanceKm: null, etaMinutes: null });
  const [routeError, setRouteError] = useState("");
  const isLoading = loading;

  useEffect(() => {
    if (user?.role !== "admin") return;
    if (activeTab !== "staff") return;

    const poll = async () => {
      try {
        await refreshAdminUsers();
      } catch {
      }
    };

    poll();
    const intervalId = setInterval(poll, 10000);
    return () => clearInterval(intervalId);
  }, [user?.role, activeTab]);

  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    setIsMapReady(true);
  }, []);

  useEffect(() => {
    if (!selectedBookingId) {
      setAssignmentDraft({ centerId: "", staffId: "", technicianId: "" });
      setSelectedStoreId("");
      setRouteCoordinates([]);
      setRouteInfo({ distanceKm: null, etaMinutes: null });
      setRouteError("");
      return;
    }
    const booking = bookings.find(b => (b._id || b.id) === selectedBookingId);
    if (booking) {
      const centerId = booking.assignedCenterId || "";
      const merchantField = booking.merchantId;
      const merchantId =
        merchantField && (merchantField._id || merchantField.id || merchantField);
      setAssignmentDraft({
        centerId,
        staffId: booking.assignedStaffId || "",
        technicianId: booking.assignedTechnicianId || "",
        merchantId: merchantId || ""
      });
      setSelectedStoreId(centerId || "");
    }
  }, [selectedBookingId, bookings]);

  useEffect(() => {
    const booking = bookings.find(b => (b._id || b.id) === selectedBookingId);
    const pickupLat = booking ? toNumber(booking.pickupLocation?.latitude) : null;
    const pickupLng = booking ? toNumber(booking.pickupLocation?.longitude) : null;
    if (!booking || pickupLat === null || pickupLng === null) {
      setRouteCoordinates([]);
      setRouteInfo({ distanceKm: null, etaMinutes: null });
      setRouteError("");
      return;
    }

    const store =
      serviceCenters.find(
        (c) => (c._id || c.id) === (selectedStoreId || assignmentDraft.centerId)
      ) || null;

    const storeLat = store ? toNumber(store.latitude) : null;
    const storeLng = store ? toNumber(store.longitude) : null;

    if (!store || storeLat === null || storeLng === null) {
      setRouteCoordinates([]);
      setRouteInfo({ distanceKm: null, etaMinutes: null });
      setRouteError("");
      return;
    }

    const fetchRoute = async () => {
      try {
        setRouteError("");
        const custLat = pickupLat;
        const custLng = pickupLng;

        const url = `https://router.project-osrm.org/route/v1/driving/${storeLng},${storeLat};${custLng},${custLat}?overview=full&geometries=geojson`;

        const response = await fetch(url);
        if (!response.ok) {
          setRouteCoordinates([]);
          setRouteInfo({ distanceKm: null, etaMinutes: null });
          setRouteError("Unable to fetch route from OSRM.");
          return;
        }

        const data = await response.json();
        if (!data || data.code !== "Ok" || !data.routes || !data.routes.length) {
          setRouteCoordinates([]);
          setRouteInfo({ distanceKm: null, etaMinutes: null });
          setRouteError("No route found for selected store.");
          return;
        }

        const route = data.routes[0];
        const coords =
          route.geometry && Array.isArray(route.geometry.coordinates)
            ? route.geometry.coordinates.map((coord) => [coord[1], coord[0]])
            : [];

        const distanceKm = route.distance ? route.distance / 1000 : null;
        const etaMinutes = route.duration ? Math.round(route.duration / 60) : null;

        setRouteCoordinates(coords);
        setRouteInfo({
          distanceKm: distanceKm !== null ? distanceKm : null,
          etaMinutes: etaMinutes !== null ? etaMinutes : null
        });
      } catch (e) {
        setRouteCoordinates([]);
        setRouteInfo({ distanceKm: null, etaMinutes: null });
        setRouteError("OSRM routing failed. Please try again later.");
      }
    };

    fetchRoute();
  }, [selectedBookingId, selectedStoreId, assignmentDraft.centerId, bookings, serviceCenters]);

  // Re-add essential handlers and variables
  const handleAddUser = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      password: formData.get('password'),
      role: userModalType.toLowerCase(),
      staffRole: formData.get('role'),
      status: 'offline'
    };
    
    const result = await addStaffMember(data);
    if (result.success) {
      toast.success(result.message);
      setIsUserModalOpen(false);
    } else {
      toast.error(result.message || "Failed to add user");
    }
  };

  const handleAddCenter = async (e) => {
    e.preventDefault();
    const payload = {
      name: newCenter.name,
      address: newCenter.address || newCenter.location,
      location: newCenter.address || newCenter.location,
      contact: newCenter.contact,
      image: newCenter.image,
      latitude: typeof newCenter.latitude === "number" ? newCenter.latitude : undefined,
      longitude: typeof newCenter.longitude === "number" ? newCenter.longitude : undefined,
      merchant: newCenter.merchantId || undefined,
      staff: newCenter.staffIds,
      technicians: newCenter.technicianIds
    };
    const result = await addServiceCenter(payload);
    if (result.success) {
      setNewCenter({
        name: "",
        address: "",
        location: "",
        contact: "",
        image: "",
        latitude: null,
        longitude: null,
        merchantId: "",
        staffIds: [],
        technicianIds: []
      });
      toast.success("Store added successfully!");
    } else {
      toast.error(result.message || "Failed to add store");
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    const result = await addService(newService);
    if (result.success) {
      setNewService({ title: "", description: "", price: "", category: "Maintenance", icon: "Wrench" });
      toast.success("Service added successfully!");
    } else {
      toast.error(result.message || "Failed to add service");
    }
  };

  const handleDeleteService = async (id) => {
    if (window.confirm("Are you sure you want to delete this service?")) {
      const result = await deleteService(id);
      if (result.success) {
        toast.success("Service deleted successfully!");
      } else {
        toast.error(result.message || "Failed to delete service");
      }
    }
  };

  const handleAddAccessory = async (e) => {
    e.preventDefault();
    const result = await addAccessory(newAccessory);
    if (result.success) {
      setNewAccessory({ name: "", price: "", image: "", description: "" });
      toast.success("Accessory added successfully!");
    } else {
      toast.error(result.message || "Failed to add accessory");
    }
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    const result = await addDocument(newDoc);
    if (result.success) {
      setNewDoc({ name: "", type: "PDF", url: "" });
      toast.success("Document added successfully!");
    } else {
      toast.error(result.message || "Failed to add document");
    }
  };

  const handleDeleteDocument = async (id) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      const result = await deleteDocument(id);
      if (result.success) {
        toast.success("Document deleted successfully!");
      } else {
        toast.error(result.message || "Failed to delete document");
      }
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const result = await updateSettings(localSettings);
    if (result.success) {
      toast.success("Settings updated successfully!");
    } else {
      toast.error(result.message || "Failed to update settings");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const staffMembers = users.filter(u => u.role === "staff");
  const merchantUsers = users.filter(u => u.role === "merchant");
  const customerUsers = users.filter(u => u.role === "customer");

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
      case "Closed": return "bg-slate-800/10 text-slate-900 border-slate-800/20";
      default: return "bg-slate-500/10 text-slate-600 border-slate-300/60";
    }
  };

  const toNumber = (value) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  const haversineKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const menuItems = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "customers", icon: Users, label: "Customers" },
    { id: "bookings", icon: Calendar, label: "Bookings" },
    { id: "stores", icon: Store, label: "Stores" },
    { id: "services", icon: Wrench, label: "Services" },
    { id: "staff", icon: UserSquare2, label: "Staff" },
    { id: "merchants", icon: Store, label: "Merchants" },
    { id: "live_tracking", icon: MapPin, label: "Live Tracking" },
    { id: "payments", icon: CreditCard, label: "Payments" },
    { id: "documents", icon: FileText, label: "Documents" },
    { id: "insurance", icon: ShieldCheck, label: "Insurance" },
    { id: "accessories", icon: Package, label: "Stock" },
    { id: "support", icon: Headphones, label: "Support" },
    { id: "feedback", icon: MessageSquare, label: "Feedback" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "reports", icon: BarChart3, label: "Reports" },
    { id: "roles", icon: ShieldCheck, label: "Roles" },
  ];

  const selectedStore = serviceCenters.find(
    (c) => (c._id || c.id) === (selectedStoreId || assignmentDraft.centerId)
  );

  const storeMerchantUsers = selectedStore && selectedStore.merchant
    ? (() => {
        const m = selectedStore.merchant;
        if (typeof m === "string") {
          return merchantUsers.filter(u => (u._id || u.id) === m);
        }
        if (m._id || m.id) return [m];
        return [];
      })()
    : [];

  const storeStaffUsers = selectedStore && Array.isArray(selectedStore.staff)
    ? selectedStore.staff
        .map((s) => {
          if (typeof s === "string") {
            return staffMembers.find(u => (u._id || u.id) === s);
          }
          return s;
        })
        .filter(Boolean)
    : [];

  const storeTechnicianUsers = selectedStore && Array.isArray(selectedStore.technicians)
    ? selectedStore.technicians
        .map((t) => {
          if (typeof t === "string") {
            return staffMembers.find(u => (u._id || u.id) === t);
          }
          return t;
        })
        .filter(Boolean)
    : [];

  const SidebarItem = ({ item }) => (
    <button
      onClick={() => {
        setActiveTab(item.id);
        setIsMobileMenuOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
        activeTab === item.id
          ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <item.icon className={`w-5 h-5 ${activeTab === item.id ? "text-white" : "text-slate-400 group-hover:text-slate-900"}`} />
      <span className="font-medium">{item.label}</span>
    </button>
  );

  const selectedBooking = bookings.find(b => (b._id || b.id) === selectedBookingId);
  const selectedBookingCustomerLocation = (() => {
    const coords = selectedBooking?.customerLocation?.coordinates;
    if (Array.isArray(coords)) {
      const lng = toNumber(coords[0]);
      const lat = toNumber(coords[1]);
      if (lat !== null && lng !== null) {
        return { lat, lng };
      }
    }

    const pickupLat = toNumber(selectedBooking?.pickupLocation?.latitude);
    const pickupLng = toNumber(selectedBooking?.pickupLocation?.longitude);
    if (pickupLat !== null && pickupLng !== null) {
      return { lat: pickupLat, lng: pickupLng };
    }

    return { lat: 17.44, lng: 78.38 };
  })();

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden selection:bg-orange-500/30">
      {/* Mobile Header - Visible only on mobile */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white px-4 flex items-center justify-between z-50 border-b border-slate-200 shadow-md">
        <div className="flex items-center gap-3">
           <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-orange-500/20">D</div>
           <span className="font-bold text-lg tracking-tight">DriveFlow Admin</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="hover:bg-slate-100 text-slate-900">
          <Menu className="w-6 h-6" />
        </Button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Desktop (Flex) & Mobile (Fixed) */}
      <aside className={`
        bg-white border-r border-slate-200 flex flex-col z-50
        lg:w-64 lg:static lg:translate-x-0
        fixed inset-y-0 left-0 w-64 transform transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none
        ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        {/* Sidebar Header */}
        <div className="h-20 flex items-center gap-3 px-6 border-b border-slate-200 bg-white flex-shrink-0">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
            <span className="text-xl font-bold text-white">D</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">DriveFlow</h1>
            <p className="text-xs text-slate-500 font-medium mt-1">Admin Portal</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <SidebarItem key={item.id} item={item} />
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-white flex-shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-500 transition-all duration-200 group"
          >
            <LogOut className="w-5 h-5 group-hover:text-red-500" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 relative bg-slate-50">
        {/* Mobile Header Spacer */}
        <div className="h-16 lg:hidden flex-shrink-0" />

        {/* Header */}
        <header className="bg-white/95 backdrop-blur-sm border-b border-slate-200 p-6 md:px-8 md:py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-30 flex-shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Admin Control Panel</h2>
            <p className="text-slate-500 text-sm mt-1">Manage Users, Approvals & Platform Operations</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Search..." 
                className="bg-slate-100 border border-slate-200 rounded-full pl-10 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all w-64 placeholder:text-slate-500"
              />
            </div>
            
            <div className="flex items-center gap-3 bg-white pl-3 pr-4 py-1.5 rounded-full border border-slate-200 hover:border-slate-300 transition-colors cursor-pointer">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md shadow-orange-500/20">
                {user?.name?.charAt(0) || "A"}
              </div>
              <div className="text-xs text-right hidden sm:block">
                <p className="font-semibold text-slate-900">{user?.name}</p>
                <p className="text-slate-500 capitalize">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {isLoading ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
              </div>
            ) : (
              <>
                {/* DASHBOARD VIEW */}
                {activeTab === "dashboard" && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Main Admin Dashboard</h2>
                  <p className="text-slate-500">Overview of system performance and daily operations</p>
                </div>

                {/* Key Performance Indicators */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-slate-900">Key Performance Indicators</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {[
                      { label: "Total Customers", value: customerUsers.length, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
                      { label: "Today's Bookings", value: bookings.length || 3, icon: Calendar, color: "text-green-600", bg: "bg-green-50" },
                      { label: "Revenue Today", value: "₹0", icon: CreditCard, color: "text-emerald-600", bg: "bg-emerald-50" },
                      { label: "Active Merchants", value: merchants.length, icon: Store, color: "text-orange-600", bg: "bg-orange-50" },
                      { label: "Pending Bills", value: "3", icon: FileText, color: "text-red-600", bg: "bg-red-50" },
                    ].map((kpi, i) => (
                      <Card key={i} className="border-slate-200 shadow-sm">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <p className="text-slate-500 text-xs font-medium leading-tight">{kpi.label}</p>
                            <div className={`p-1.5 rounded-lg ${kpi.bg}`}>
                              <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                            </div>
                          </div>
                          <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Live Operations Panel */}
                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-lg font-semibold text-slate-900">Live Operations Panel</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { label: "Vehicles on Road", value: "0", icon: Car, color: "text-blue-500", bg: "bg-blue-50" },
                        { label: "Vehicles in Service", value: "0", icon: Wrench, color: "text-orange-500", bg: "bg-orange-50" },
                        { label: "Waiting for Pickup", value: "2", icon: Clock, color: "text-purple-500", bg: "bg-purple-50" },
                        { label: "Waiting Delivery", value: "0", icon: Check, color: "text-green-500", bg: "bg-green-50" },
                      ].map((op, i) => (
                        <Card key={i} className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                          <CardContent className="p-6 flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl ${op.bg} flex items-center justify-center`}>
                              <op.icon className={`w-6 h-6 ${op.color}`} />
                            </div>
                            <div>
                              <p className="text-slate-500 text-sm font-medium">{op.label}</p>
                              <p className="text-2xl font-bold text-slate-900">{op.value}</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
                    <div className="space-y-3">
                    {[
                      { label: "Create Booking", icon: Plus, color: "bg-blue-50 text-blue-600", action: () => navigate("/book-service") },
                      { label: "Assign Staff", icon: UserSquare2, color: "bg-indigo-50 text-indigo-600", action: () => setActiveTab("staff") },
                      { label: "Assign Merchant", icon: Store, color: "bg-orange-50 text-orange-600", action: () => setActiveTab("merchants") },
                      { label: "View Alerts", icon: Bell, color: "bg-red-50 text-red-600", action: () => setActiveTab("notifications") },
                    ].map((action, i) => (
                        <button 
                          key={i}
                          onClick={action.action}
                          className="w-full flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl ${action.color} flex items-center justify-center`}>
                              <action.icon className="w-5 h-5" />
                            </div>
                            <span className="font-semibold text-slate-700">{action.label}</span>
                          </div>
                          <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STAFF MANAGEMENT TAB */}
            {activeTab === "staff" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Staff Management</h3>
                    <p className="text-slate-500">Manage drivers, technicians, and support staff.</p>
                  </div>
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6"
                    onClick={() => {
                      setUserModalType("Staff");
                      setIsUserModalOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Staff
                  </Button>
                </div>

                {/* Filters */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Search staff by name, email, or phone..." 
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
                    {["All Roles", "Driver", "Technician", "Support", "Admin"].map((role) => (
                      <button
                        key={role}
                        onClick={() => setStaffFilter(role)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                          staffFilter === role 
                            ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" 
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Staff Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {staffMembers
                    .filter(s => staffFilter === "All Roles" || s.staffRole === staffFilter || (staffFilter === "Admin" && s.role === "admin"))
                    .map((staff) => (
                      <Card key={staff._id || staff.id} className="border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden group">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden ${staff.role === 'admin' ? 'bg-purple-50' : 'bg-blue-50'}`}>
                            {staff.image ? (
                              <img src={staff.image} alt={staff.name} className="w-full h-full object-cover" />
                            ) : staff.role === 'admin' ? (
                              <ShieldCheck className="w-6 h-6 text-purple-600" />
                            ) : (
                              <Car className="w-6 h-6 text-blue-600" />
                            )}
                          </div>
                          <div className="flex flex-col items-end">
                            <Badge variant="outline" className={`border-none ${staff.status === 'online' ? 'text-green-600 bg-green-50' : 'text-slate-400 bg-slate-50'}`}>
                              Active
                            </Badge>
                            <div className="flex items-center gap-1.5 mt-1">
                              <div className={`w-2 h-2 rounded-full ${staff.status === 'online' ? 'bg-green-500' : 'bg-slate-300'}`} />
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{staff.status || 'Offline'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mb-4">
                          <h4 className="text-xl font-bold text-slate-900">{staff.name}</h4>
                          <p className="text-slate-500 text-sm font-medium">{staff.staffRole || (staff.role === 'admin' ? 'Administrator' : 'Staff')}</p>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-4">
                          <div className="flex items-center gap-2 text-slate-500">
                            <FileText className="w-4 h-4" />
                            <span className="text-sm">{staff.email}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-500">
                            <Phone className="w-4 h-4" />
                            <span className="text-sm">{staff.phone || 'N/A'}</span>
                          </div>
                          {staff.liveTracking && (
                            <div className="flex items-center gap-2 text-blue-600 mt-2">
                              <MapPin className="w-4 h-4" />
                              <span className="text-xs font-bold uppercase tracking-wide">Live Tracking Available</span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* MERCHANTS TAB */}
            {activeTab === "merchants" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Merchant Management</h3>
                    <p className="text-slate-500">Manage service partners and repair shops.</p>
                  </div>
                  <Button 
                    className="bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6"
                    onClick={() => {
                      setUserModalType("Merchant");
                      setIsUserModalOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Merchant
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {merchantUsers.map((merchant) => (
                    <Card key={merchant._id || merchant.id} className="border-slate-200 shadow-sm hover:shadow-md transition-all">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center">
                            <Store className="w-6 h-6 text-orange-600" />
                          </div>
                          <Badge className="bg-green-50 text-green-600 border-none">Active</Badge>
                        </div>
                        <h4 className="text-xl font-bold text-slate-900">{merchant.name}</h4>
                        <p className="text-slate-500 text-sm mb-4">{merchant.merchantType || 'Merchant'}</p>
                        
                        <div className="space-y-2 border-t border-slate-100 pt-4">
                          <div className="flex items-center gap-2 text-slate-500 text-sm">
                            <FileText className="w-4 h-4" />
                            {merchant.email}
                          </div>
                          <div className="flex items-center gap-2 text-slate-500 text-sm">
                            <Phone className="w-4 h-4" />
                            {merchant.phone}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* CUSTOMERS TAB */}
            {activeTab === "customers" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-slate-900">Customer Directory</h3>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-900">Name</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-900">Email</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-900">Phone</th>
                        <th className="px-6 py-4 text-sm font-semibold text-slate-900">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customerUsers.map(customer => (
                        <tr key={customer._id || customer.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-slate-900">{customer.name}</td>
                          <td className="px-6 py-4 text-slate-500">{customer.email}</td>
                          <td className="px-6 py-4 text-slate-500">{customer.phone}</td>
                          <td className="px-6 py-4">
                            <Badge className="bg-blue-50 text-blue-600 border-none">Active</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* STORES TAB */}
            {activeTab === "stores" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                    <MapPin className="w-5 h-5 text-orange-500" />
                    Stores
                  </h3>
                  <Badge variant="outline" className="text-orange-500 border-orange-500/20 bg-orange-500/10 px-3 py-1">
                    {serviceCenters.length} Stores
                  </Badge>
                </div>

                {/* Add Store Form */}
                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                   <CardContent className="p-6">
                     <h4 className="font-bold mb-4">Add New Store</h4>
                     <form onSubmit={handleAddCenter} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Store Name</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. Downtown Garage"
                             value={newCenter.name}
                             onChange={e => setNewCenter({...newCenter, name: e.target.value})}
                             required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Address</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="Street, Area, City"
                             value={newCenter.address}
                             onChange={e => setNewCenter({...newCenter, address: e.target.value})}
                             required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Contact</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. +1 234 567 890"
                             value={newCenter.contact}
                             onChange={e => setNewCenter({...newCenter, contact: e.target.value})}
                          />
                        </div>
                         <div className="space-y-2">
                          <label className="text-xs text-slate-500">Image URL (Optional)</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="https://..."
                             value={newCenter.image}
                             onChange={e => setNewCenter({...newCenter, image: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Location Capture</label>
                          <div className="flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              className={`px-3 py-1 rounded-full border ${
                                useMapForStoreLocation
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : "bg-white text-slate-600 border-slate-300"
                              }`}
                              onClick={() => setUseMapForStoreLocation(true)}
                            >
                              Use Map
                            </button>
                            <button
                              type="button"
                              className={`px-3 py-1 rounded-full border ${
                                !useMapForStoreLocation
                                  ? "bg-orange-500 text-white border-orange-500"
                                  : "bg-white text-slate-600 border-slate-300"
                              }`}
                              onClick={() => setUseMapForStoreLocation(false)}
                            >
                              Manual Lat/Lng
                            </button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Latitude</label>
                          <input 
                             type="number" 
                             step="0.000001"
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. 17.3850"
                             value={newCenter.latitude ?? ""}
                             onChange={e => setNewCenter({
                               ...newCenter,
                               latitude: e.target.value === "" ? null : parseFloat(e.target.value)
                             })}
                             disabled={useMapForStoreLocation}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Longitude</label>
                          <input 
                             type="number" 
                             step="0.000001"
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. 78.4867"
                             value={newCenter.longitude ?? ""}
                             onChange={e => setNewCenter({
                               ...newCenter,
                               longitude: e.target.value === "" ? null : parseFloat(e.target.value)
                             })}
                             disabled={useMapForStoreLocation}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Merchant Owner</label>
                          <select
                            className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                            value={newCenter.merchantId}
                            onChange={e => setNewCenter({ ...newCenter, merchantId: e.target.value })}
                          >
                            <option value="">Select Merchant</option>
                            {merchantUsers.map((m) => (
                              <option key={m._id || m.id} value={m._id || m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2 lg:col-span-2">
                          <label className="text-xs text-slate-500">Staff (Drivers)</label>
                          <select
                            multiple
                            className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 h-24 focus:ring-1 focus:ring-orange-500 outline-none"
                            value={newCenter.staffIds}
                            onChange={(e) => {
                              const options = Array.from(e.target.selectedOptions).map(o => o.value);
                              setNewCenter({ ...newCenter, staffIds: options });
                            }}
                          >
                            {staffMembers
                              .filter(s => s.staffRole === "Driver")
                              .map((s) => (
                                <option key={s._id || s.id} value={s._id || s.id}>
                                  {s.name}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="space-y-2 lg:col-span-2">
                          <label className="text-xs text-slate-500">Technicians</label>
                          <select
                            multiple
                            className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 h-24 focus:ring-1 focus:ring-orange-500 outline-none"
                            value={newCenter.technicianIds}
                            onChange={(e) => {
                              const options = Array.from(e.target.selectedOptions).map(o => o.value);
                              setNewCenter({ ...newCenter, technicianIds: options });
                            }}
                          >
                            {staffMembers
                              .filter(s => s.staffRole === "Technician")
                              .map((s) => (
                                <option key={s._id || s.id} value={s._id || s.id}>
                                  {s.name}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="lg:col-span-4 h-64 md:h-72 rounded-xl overflow-hidden border border-slate-200">
                          {useMapForStoreLocation ? (
                            <ErrorBoundary
                              fallback={
                                <div className="h-full w-full flex items-center justify-center text-slate-500 text-sm">
                                  Unable to load map for store location.
                                </div>
                              }
                            >
                              <MapContainer
                                center={
                                  typeof newCenter.latitude === "number" && typeof newCenter.longitude === "number"
                                    ? [newCenter.latitude, newCenter.longitude]
                                    : [17.385, 78.4867]
                                }
                                zoom={12}
                                style={{ height: "100%", width: "100%" }}
                                className="min-h-[400px]"
                                onClick={(event) => {
                                  const lat = event.latlng?.lat;
                                  const lng = event.latlng?.lng;
                                  if (typeof lat === "number" && typeof lng === "number") {
                                    setNewCenter((prev) => ({
                                      ...prev,
                                      latitude: lat,
                                      longitude: lng
                                    }));
                                  }
                                }}
                              >
                                <TileLayer
                                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                  attribution="&copy; OpenStreetMap contributors"
                                />
                                {typeof newCenter.latitude === "number" && typeof newCenter.longitude === "number" && (
                                  <Marker position={[newCenter.latitude, newCenter.longitude]} />
                                )}
                              </MapContainer>
                            </ErrorBoundary>
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs text-slate-500 px-4 text-center">
                              Enter latitude and longitude manually above to set store location.
                            </div>
                          )}
                        </div>
                        <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold w-full lg:col-span-4">
                          <Plus className="w-4 h-4 mr-2" /> Add Store
                        </Button>
                     </form>
                   </CardContent>
                </Card>

                {/* Stores List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {serviceCenters.map(center => (
                    <Card key={center._id || center.id} className="bg-white border-slate-200 text-slate-900 shadow-lg overflow-hidden group">
                      <div className="h-32 bg-slate-100 relative">
                        {center.image ? (
                          <img 
                            src={center.image} 
                            alt={center.name} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                            crossOrigin="anonymous"
                            onError={(e) => {
                              e.target.src = "https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?w=500&q=80"; // Fallback: Auto Repair Shop / Garage
                              e.target.onerror = null; // Prevent infinite loop
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                             <ImageIcon className="w-10 h-10" />
                          </div>
                        )}
                        <div className="absolute top-2 right-2 bg-black/60 px-2 py-1 rounded text-xs backdrop-blur-sm text-white">
                          {format(new Date(center.createdAt), 'MMM yyyy')}
                        </div>
                      </div>
                      <CardContent className="p-4">
                         <h4 className="font-bold text-lg">{center.name}</h4>
                         <div className="space-y-2 mt-3">
                           <div className="flex items-center gap-2 text-sm text-slate-500">
                             <MapPin className="w-4 h-4 text-orange-500" />
                             {center.address || center.location}
                           </div>
                           <div className="flex items-center gap-2 text-sm text-slate-500">
                             <Phone className="w-4 h-4 text-orange-500" />
                             {center.contact || "No contact info"}
                           </div>
                         </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === "bookings" && !selectedBookingId && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-3xl font-bold text-slate-900">Booking Management</h3>
                  <p className="text-slate-500">Manage service requests and order flow.</p>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                  {/* Tabs and Search */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0">
                      {[
                        { label: "All Bookings", count: bookings.length },
                        { label: "New", count: bookings.filter(b => b.status === 'CREATED').length },
                        { label: "In Progress", count: 0 },
                        { label: "Completed", count: 0 },
                        { label: "Cancelled", count: 0 }
                      ].map((tab, i) => (
                        <button
                          key={tab.label}
                          className={`px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                            i === 0 
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {tab.label}
                          {tab.count > 0 && <span className={`ml-2 ${i === 0 ? "text-blue-100" : "text-slate-400"}`}>{tab.count}</span>}
                        </button>
                      ))}
                    </div>
                    <div className="relative group">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      <input 
                        type="text" 
                        placeholder="Search ID, Customer, or Vehicle..." 
                        className="bg-slate-50 border border-slate-200 rounded-full pl-10 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500 transition-all w-full lg:w-72"
                      />
                    </div>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[1000px]">
                      <thead>
                        <tr className="border-b border-slate-100">
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Booking ID</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Customer & Vehicle</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Service Info</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Date & Slot</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned To</th>
                          <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Assignment</th>
                          <th className="px-4 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</th>
                          <th className="px-4 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bookings.map((booking) => (
                          <tr key={booking._id || booking.id} className="group hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-5">
                              <span className="text-sm font-bold text-slate-400">#{(booking._id || booking.id).slice(-6).toUpperCase()}</span>
                            </td>
                            <td className="px-4 py-5">
                              <div>
                                <p className="text-sm font-bold text-slate-900">{booking.customerName}</p>
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                                  <Car className="w-3 h-3" />
                                  {booking.vehicleNumber || 'Vehicle Not Specified'}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-5">
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{booking.service}</p>
                                <div className="flex items-center gap-1.5 text-xs text-orange-500 font-bold mt-0.5">
                                  <Activity className="w-3 h-3" />
                                  Pickup Req.
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-5">
                              <div>
                                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {booking.date}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5 ml-4.5">{booking.slot || '10:00 AM'}</p>
                              </div>
                            </td>
                            <td className="px-4 py-5">
                              <div className="space-y-0.5">
                                <div className={`text-sm ${booking.assignedCenterId ? "text-slate-900 font-semibold" : "text-slate-400 italic"}`}>
                                  {booking.assignedCenterId?.name || "Store not assigned"}
                                </div>
                                <div className={`text-xs ${booking.assignedStaffId ? "text-slate-700" : "text-slate-400 italic"}`}>
                                  Driver:{" "}
                                  {booking.assignedStaffId
                                    ? staffMembers.find(s => (s._id || s.id) === (booking.assignedStaffId._id || booking.assignedStaffId.id || booking.assignedStaffId))?.name || "Assigned"
                                    : "Not assigned"}
                                </div>
                                <div className={`text-[11px] ${booking.assignedTechnicianId ? "text-slate-700" : "text-slate-400 italic"}`}>
                                  Technician:{" "}
                                  {booking.assignedTechnicianId
                                    ? staffMembers.find(s => (s._id || s.id) === (booking.assignedTechnicianId._id || booking.assignedTechnicianId.id || booking.assignedTechnicianId))?.name || "Assigned"
                                    : "Not assigned"}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-5">
                              <div className="flex items-center gap-1.5">
                                <div className={`w-1.5 h-1.5 rounded-full ${booking.staffStatus === 'accepted' ? 'bg-green-500' : 'bg-slate-300'}`} />
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Staff</span>
                              </div>
                            </td>
                            <td className="px-4 py-5">
                              <Badge className={`rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wider ${
                                booking.staffStatus === 'accepted'
                                  ? "bg-green-50 text-green-600 border-none" 
                                  : "bg-blue-50 text-blue-600 border-none"
                              }`}>
                                {booking.staffStatus === 'accepted' ? 'ACCEPTED' : 'PENDING'}
                              </Badge>
                            </td>
                            <td className="px-4 py-5">
                              <span className="text-sm font-bold text-slate-900">₹{booking.amount || '80'}</span>
                            </td>
                            <td className="px-4 py-5 text-right">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-50 rounded-full"
                                onClick={() => setSelectedBookingId(booking._id || booking.id)}
                              >
                                <FileText className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "bookings" && selectedBookingId && selectedBooking && (
              <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
                <div className="flex items-center gap-4 mb-2">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => setSelectedBookingId(null)}
                    className="hover:bg-slate-200 rounded-full"
                  >
                    <ArrowRight className="w-5 h-5 rotate-180" />
                  </Button>
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-2xl font-bold text-slate-900">Booking #{(selectedBooking._id || selectedBooking.id || "").slice(-6).toUpperCase()}</h3>
                      <Badge className={`${getStatusColor(selectedBooking.status || "Created")} border-none uppercase text-[10px] font-bold tracking-wider`}>
                        {(selectedBooking.status || "Created").toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">Created on {selectedBooking.date}, {selectedBooking.slot}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column: Details */}
                  <div className="lg:col-span-1 space-y-6">
                    {/* Customer Details */}
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-600">
                          <Users className="w-4 h-4 text-blue-500" />
                          Customer Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-5 space-y-4">
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Name</p>
                          <p className="font-semibold text-slate-900">{selectedBooking.customerName}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Email</p>
                          <p className="text-slate-600">{customerUsers.find(u => u.name === selectedBooking.customerName)?.email || "customer@example.com"}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Phone</p>
                          <p className="text-slate-600">{customerUsers.find(u => u.name === selectedBooking.customerName)?.phone || "9515694155"}</p>
                        </div>
                        <Button 
                          variant="link" 
                          className="text-blue-500 p-0 h-auto text-sm font-semibold hover:text-blue-600"
                          onClick={() => setActiveTab("customers")}
                        >
                          View Profile
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Vehicle Details */}
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-600">
                          <Car className="w-4 h-4 text-blue-500" />
                          Vehicle Details
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-5 space-y-4">
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Vehicle</p>
                          <p className="font-semibold text-slate-900">{selectedBooking.vehicleNumber ? 'Vehicle Found' : 'Honda Activa 6G'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Plate</p>
                          <p className="text-slate-600">{selectedBooking.vehicleNumber}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1">Type</p>
                          <p className="text-slate-600">{selectedBooking.vehicleNumber === 'KA-01-AB-1234' ? 'Car' : 'Two Wheeler'}</p>
                        </div>
                        <Button 
                          variant="link" 
                          className="text-blue-500 p-0 h-auto text-sm font-semibold hover:text-blue-600"
                          onClick={() => setActiveTab("vehicles")}
                        >
                          View Vehicle
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Payment Info */}
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-600">
                          <CreditCard className="w-4 h-4 text-blue-500" />
                          Payment Info
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-5">
                        <div className="flex justify-between items-center mb-4">
                          <p className="text-sm text-slate-500">Amount:</p>
                          <p className="text-lg font-bold text-slate-900">₹80</p>
                        </div>
                        <div className="flex justify-between items-center">
                          <p className="text-sm text-slate-500">Status:</p>
                          <span className="text-sm font-bold text-orange-500">Pending</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Middle Column: Service Details */}
                  <div className="lg:col-span-2 space-y-6">
                    <Card className="border-slate-200 shadow-sm overflow-hidden h-fit">
                      <CardContent className="p-0">
                        <div className="grid grid-cols-1 md:grid-cols-2">
                          <div className="p-6 border-b md:border-b-0 md:border-r border-slate-100">
                            <h4 className="text-base font-bold text-slate-800 mb-6">Service Details</h4>
                            <div className="space-y-6">
                              <div>
                                <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">SERVICES REQUESTED</p>
                                <div className="flex items-center gap-2 text-slate-700 font-medium">
                                  <Wrench className="w-4 h-4 text-slate-400" />
                                  {selectedBooking.service}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="p-6 space-y-6">
                            <div>
                              <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">SCHEDULED DATE</p>
                              <div className="flex items-center gap-2 text-slate-700 font-medium">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {selectedBooking.date}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">PICKUP REQUIRED</p>
                              <div className="flex items-center gap-2 text-orange-500 font-bold">
                                <Activity className="w-4 h-4" />
                                Yes, Pickup Requested
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">PICKUP LOCATION</p>
                              <p className="text-sm text-slate-600 leading-relaxed">
                                {selectedBooking.pickupLocation?.address || "No pickup location captured"}
                              </p>
                              <Button 
                                variant="link" 
                                className="text-blue-500 p-0 h-auto text-xs font-bold mt-2 flex items-center gap-1"
                                onClick={() => setActiveTab("live_tracking")}
                              >
                                <MapPin className="w-3 h-3" /> View on Map
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4">
                        <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-600">
                          <MapPin className="w-4 h-4 text-blue-500" />
                          Location & Nearest Matches
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        {toNumber(selectedBooking.pickupLocation?.latitude) !== null &&
                         toNumber(selectedBooking.pickupLocation?.longitude) !== null ? (
                          <div className="grid grid-cols-1 lg:grid-cols-5">
                            <div className="lg:col-span-3 h-64 lg:h-full">
                              <ErrorBoundary
                                fallback={
                                  <div className="h-full min-h-[400px] w-full flex items-center justify-center text-slate-500 text-sm">
                                    Unable to load booking map. Please refresh the page.
                                  </div>
                                }
                              >
                                {isMapReady && (
                                  <MapContainer
                                    center={[
                                      toNumber(selectedBooking.pickupLocation.latitude),
                                      toNumber(selectedBooking.pickupLocation.longitude)
                                    ]}
                                    zoom={13}
                                    style={{ height: "100%", width: "100%" }}
                                    className="min-h-[400px]"
                                  >
                                    <TileLayer
                                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                      attribution="&copy; OpenStreetMap contributors"
                                    />
                                    <Marker
                                      position={[
                                        toNumber(selectedBooking.pickupLocation.latitude),
                                        toNumber(selectedBooking.pickupLocation.longitude)
                                      ]}
                                      icon={customerIcon}
                                    >
                                      <Popup>Customer</Popup>
                                    </Marker>
                                    <Circle
                                      center={[
                                        toNumber(selectedBooking.pickupLocation.latitude),
                                        toNumber(selectedBooking.pickupLocation.longitude)
                                      ]}
                                      radius={storeRadiusKm * 1000}
                                      pathOptions={{ color: "#3b82f6", opacity: 0.2, fillOpacity: 0.05 }}
                                    />
                                    {routeCoordinates && routeCoordinates.length > 0 && (
                                      <Polyline
                                        positions={routeCoordinates}
                                        pathOptions={{ color: "#f97316", weight: 4, opacity: 0.8 }}
                                      />
                                    )}
                                    {serviceCenters
                                      .filter(c => toNumber(c.latitude) !== null && toNumber(c.longitude) !== null)
                                      .map(center => {
                                        const id = center._id || center.id;
                                        return (
                                          <Marker
                                            key={id}
                                            position={[
                                              toNumber(center.latitude),
                                              toNumber(center.longitude)
                                            ]}
                                            icon={merchantIcon}
                                            eventHandlers={{
                                              click: (event) => {
                                                event.originalEvent?.preventDefault?.();
                                                setSelectedStoreId(id);
                                                setAssignmentDraft((prev) => ({
                                                  ...prev,
                                                  centerId: id
                                                }));
                                              }
                                            }}
                                          >
                                            <Popup>{center.name}</Popup>
                                          </Marker>
                                        );
                                      })}
                                    {staffMembers
                                      .filter(s => toNumber(s.latitude) !== null && toNumber(s.longitude) !== null)
                                      .map(staff => (
                                        <Marker
                                          key={staff._id || staff.id}
                                          position={[
                                            toNumber(staff.latitude),
                                            toNumber(staff.longitude)
                                          ]}
                                          icon={staffIcon}
                                        >
                                          <Popup>{staff.name}</Popup>
                                        </Marker>
                                      ))}
                                  </MapContainer>
                                )}
                              </ErrorBoundary>
                            </div>
                            <div className="lg:col-span-2 p-4 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-100">
                              <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Suggest Nearest</p>
                              {routeInfo.distanceKm !== null && routeInfo.etaMinutes !== null && (
                                <div className="mt-2 mb-3 flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                                  <span>
                                    Route Distance:{" "}
                                    <span className="font-semibold text-slate-900">
                                      {routeInfo.distanceKm.toFixed(1)} km
                                    </span>
                                  </span>
                                  <span>
                                    ETA:{" "}
                                    <span className="font-semibold text-slate-900">
                                      {routeInfo.etaMinutes} mins
                                    </span>
                                  </span>
                                </div>
                              )}
                              {routeError && (
                                <p className="mt-1 mb-2 text-[11px] text-red-600">
                                  {routeError}
                                </p>
                              )}
                              <div className="flex items-center justify-between">
                                <p className="text-[11px] font-semibold text-slate-500">Radius Filter</p>
                                <div className="flex items-center gap-2">
                                  {[5, 10, 20].map((km) => (
                                    <button
                                      key={km}
                                      type="button"
                                      onClick={() => setStoreRadiusKm(km)}
                                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                                        storeRadiusKm === km
                                          ? "bg-blue-600 text-white border-blue-600"
                                          : "bg-white text-slate-500 border-slate-200"
                                      }`}
                                    >
                                      {km} km
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {(() => {
                                const baseLat = toNumber(selectedBooking.pickupLocation.latitude);
                                const baseLng = toNumber(selectedBooking.pickupLocation.longitude);
                                const merchantWithDistanceAll = serviceCenters
                                  .filter(c => toNumber(c.latitude) !== null && toNumber(c.longitude) !== null && baseLat !== null && baseLng !== null)
                                  .map(center => ({
                                    center,
                                    distance: haversineKm(
                                      baseLat,
                                      baseLng,
                                      toNumber(center.latitude),
                                      toNumber(center.longitude)
                                    )
                                  }));
                                const merchantWithDistance = merchantWithDistanceAll
                                  .sort((a, b) => a.distance - b.distance)
                                  .filter(item => item.distance <= storeRadiusKm)
                                  .slice(0, 3);
                                const staffWithDistance = staffMembers
                                  .filter(s => toNumber(s.latitude) !== null && toNumber(s.longitude) !== null && baseLat !== null && baseLng !== null)
                                  .map(staff => ({
                                    staff,
                                    distance: haversineKm(
                                      baseLat,
                                      baseLng,
                                      toNumber(staff.latitude),
                                      toNumber(staff.longitude)
                                    )
                                  }))
                                  .sort((a, b) => a.distance - b.distance)
                                  .slice(0, 3);
                                const nearestMerchant = merchantWithDistance[0];
                                const nearestDistance = nearestMerchant ? nearestMerchant.distance : null;
                                return (
                                  <div className="space-y-3">
                                    {merchantWithDistance.length === 0 && (
                                      <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                                        No stores found nearby.
                                      </div>
                                    )}
                                    <div className="space-y-1">
                                      <p className="text-xs font-semibold text-slate-500">Nearest Stores</p>
                                      {merchantWithDistance.length === 0 && (
                                        <p className="text-xs text-slate-400">No stores with location data in the selected radius.</p>
                                      )}
                                      {merchantWithDistance.map(({ center, distance }) => (
                                        <div key={center._id || center.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2">
                                          <div>
                                            <p className="font-semibold text-slate-800">{center.name}</p>
                                            <p className="text-slate-500">{distance.toFixed(1)} km away</p>
                                          </div>
                                          <Button
                                            size="sm"
                                            className="text-xs px-3 h-7 bg-blue-600 hover:bg-blue-700 text-white"
                                            onClick={async () => {
                                              try {
                                                const id = center._id || center.id;
                                                await assignServiceCenter(selectedBooking._id || selectedBooking.id, id);
                                                setSelectedStoreId(id);
                                                setAssignmentDraft((prev) => ({
                                                  ...prev,
                                                  centerId: id
                                                }));
                                                toast.success("Store assigned successfully.");
                                              } catch {
                                                toast.error("Failed to assign store.");
                                              }
                                            }}
                                          >
                                            Assign
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-xs font-semibold text-slate-500">Nearest Staff</p>
                                      {staffWithDistance.length === 0 && (
                                        <p className="text-xs text-slate-400">No staff with location data.</p>
                                      )}
                                      {staffWithDistance.map(({ staff, distance }) => (
                                        <div key={staff._id || staff.id} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-3 py-2">
                                          <div>
                                            <p className="font-semibold text-slate-800">{staff.name}</p>
                                            <p className="text-slate-500">{distance.toFixed(1)} km away</p>
                                          </div>
                                          <Button
                                            size="sm"
                                            className="text-xs px-3 h-7 bg-emerald-600 hover:bg-emerald-700 text-white"
                                            onClick={async () => {
                                              try {
                                                await assignBooking(selectedBooking._id || selectedBooking.id, staff._id || staff.id);
                                                toast.success("Staff assigned successfully.");
                                              } catch {
                                                toast.error("Failed to assign staff.");
                                              }
                                            }}
                                          >
                                            Assign
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="pt-2">
                                      <Button
                                        variant="outline"
                                        className="w-full text-xs font-semibold"
                                        onClick={async () => {
                                          const nearestMerchantId = nearestMerchant?.center?._id || nearestMerchant?.center?.id;
                                          if (!nearestMerchantId) {
                                            toast.error("No nearby store available in selected radius.");
                                            return;
                                          }
                                          const ok = window.confirm("Auto assign nearest store to this booking?");
                                          if (!ok) return;
                                          try {
                                            await assignServiceCenter(selectedBooking._id || selectedBooking.id, nearestMerchantId);
                                            setSelectedStoreId(nearestMerchantId);
                                            setAssignmentDraft((prev) => ({
                                              ...prev,
                                              centerId: nearestMerchantId
                                            }));
                                            toast.success("Nearest store auto-assigned.");
                                          } catch {
                                            toast.error("Failed to auto assign store.");
                                          }
                                        }}
                                      >
                                        Auto Assign Nearest Store
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        ) : (
                          <div className="p-6 text-sm text-slate-500">
                            Pickup location not available for this booking.
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Assignments & Operations */}
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
                        <CardTitle className="text-base font-bold text-slate-800">Assignments & Operations</CardTitle>
                        <Button 
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-full px-4 h-8"
                          onClick={async () => {
                            try {
                              if (!selectedBooking) {
                                toast.error("Select a booking first.");
                                return;
                              }
                              await assignBookingDetails(selectedBooking._id || selectedBooking.id, {
                                storeId: assignmentDraft.centerId || null,
                                pickupDriverId: assignmentDraft.staffId || null,
                                technicianId: assignmentDraft.technicianId || null,
                                merchantId: assignmentDraft.merchantId || null
                              });
                              toast.success("Assignments saved. Awaiting acceptance from assignees.");
                            } catch (e) {
                              toast.error("Failed to save assignments");
                            }
                          }}
                        >
                          Save Assignments
                        </Button>
                      </CardHeader>
                      <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                          <div className="space-y-2">
                            <label className="text-xs text-slate-500 font-bold flex items-center gap-2">
                              <Store className="w-3 h-3" /> Store / Workshop
                            </label>
                            <select 
                              className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                              value={assignmentDraft.centerId}
                              onChange={(e) => {
                                const value = e.target.value;
                                setAssignmentDraft(prev => ({ ...prev, centerId: value }));
                                setSelectedStoreId(value);
                              }}
                              disabled={serviceCenters.length === 0}
                            >
                              <option value="">{serviceCenters.length ? "Select Store..." : "No stores available"}</option>
                              {serviceCenters.map(center => (
                                <option key={center._id || center.id} value={center._id || center.id}>
                                  {center.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs text-slate-500 font-bold flex items-center gap-2">
                              <Users className="w-3 h-3" /> Pickup Driver
                            </label>
                            <select 
                              className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                              value={assignmentDraft.staffId}
                              onChange={(e) => setAssignmentDraft(prev => ({ ...prev, staffId: e.target.value }))}
                              disabled={!selectedStore}
                            >
                              <option value="">{selectedStore ? "Select Driver..." : "Select a store on map first"}</option>
                              {storeStaffUsers
                                .filter(s => s.staffRole === 'Driver')
                                .map(s => (
                                  <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                                ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs text-slate-500 font-bold flex items-center gap-2">
                              <Wrench className="w-3 h-3" /> Technician
                            </label>
                            <select 
                              className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                              value={assignmentDraft.technicianId}
                              onChange={(e) => setAssignmentDraft(prev => ({ ...prev, technicianId: e.target.value }))}
                              disabled={!selectedStore}
                            >
                              <option value="">{selectedStore ? "Select Technician..." : "Select a store on map first"}</option>
                              {storeTechnicianUsers.map(s => (
                                <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        {selectedStore && (
                          <div className="mt-4 space-y-1">
                            {storeStaffUsers.filter(s => s.staffRole === 'Driver').length === 0 && (
                              <p className="text-[11px] text-red-500">
                                No drivers assigned to this store yet.
                              </p>
                            )}
                            {storeTechnicianUsers.length === 0 && (
                              <p className="text-[11px] text-red-500">
                                No technicians assigned to this store yet.
                              </p>
                            )}
                          </div>
                        )}
                        <div className="mt-6 border-t border-slate-100 pt-4 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                          <div className="space-y-2 md:w-1/2">
                            <label className="text-xs text-slate-500 font-bold flex items-center gap-2">
                              <Store className="w-3 h-3" /> Merchant
                            </label>
                            <select
                              className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-lg p-2.5 focus:ring-1 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
                              value={assignmentDraft.merchantId || ""}
                              onChange={(e) => setAssignmentDraft(prev => ({ ...prev, merchantId: e.target.value }))}
                            >
                              <option value="">Select Merchant</option>
                              {merchants && merchants.map(m => (
                                <option key={m._id || m.id} value={m._id || m.id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Workflow Actions */}
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                      <CardHeader className="py-4 px-6 border-b border-slate-100">
                        <CardTitle className="text-base font-bold text-slate-800">Workflow Actions</CardTitle>
                      </CardHeader>
                      <CardContent className="p-6">
                        <div className="flex flex-wrap gap-3">
                          {[
                            { label: "Created", step: 0 },
                            { label: "Assigned", step: 1 },
                            { label: "Accepted", step: 2 },
                            { label: "Vehicle Picked", step: 3 },
                            { label: "Reached Merchant", step: 4 },
                            { label: "Vehicle At Merchant", step: 5 }
                          ].map((action, i) => (
                            <Button 
                              key={i} 
                              variant="outline"
                              disabled
                              className={`rounded-full px-5 py-2 h-auto text-xs font-semibold transition-all ${
                                selectedBooking.trackingStep === action.step 
                                  ? "bg-blue-600 text-white border-blue-600 hover:bg-blue-700" 
                                  : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {/* LIVE TRACKING TAB */}
            {activeTab === "live_tracking" && (
              <div className="space-y-6 h-[calc(100vh-200px)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <MapPin className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-slate-900">Live Operations Panel</h3>
                      <p className="text-slate-500 text-sm">Real-time tracking of staff and vehicles</p>
                    </div>
                  </div>
                </div>

                <div className="h-full pb-8">
                  <LiveTracking 
                    bookingId={selectedBookingId}
                    staffMember={staffMembers.find(s => s.status === 'online')}
                    customerLocation={selectedBookingCustomerLocation}
                  />
                </div>
              </div>
            )}
            
            {/* SERVICES TAB */}
            {activeTab === "services" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                    <Wrench className="w-5 h-5 text-orange-500" />
                    Services Management
                  </h3>
                  <Badge variant="outline" className="text-orange-500 border-orange-500/20 bg-orange-500/10 px-3 py-1">
                    {services.length} Services
                  </Badge>
                </div>

                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                  <CardContent className="p-6">
                    <h4 className="font-bold mb-4">Add New Service</h4>
                    <form onSubmit={handleAddService} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                      <div className="space-y-2 lg:col-span-2">
                        <label className="text-xs text-slate-500">Service Name</label>
                        <input
                          type="text"
                          className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                          placeholder="e.g. Engine Diagnostics"
                          value={newService.title}
                          onChange={e => setNewService({ ...newService, title: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2 lg:col-span-2">
                        <label className="text-xs text-slate-500">Description</label>
                        <input
                          type="text"
                          className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                          placeholder="Short description"
                          value={newService.description}
                          onChange={e => setNewService({ ...newService, description: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs text-slate-500">Price Label</label>
                        <input
                          type="text"
                          className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                          placeholder="e.g. From ₹89"
                          value={newService.price}
                          onChange={e => setNewService({ ...newService, price: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs text-slate-500">Category</label>
                        <select
                          className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                          value={newService.category}
                          onChange={e => setNewService({ ...newService, category: e.target.value })}
                        >
                          <option>Maintenance</option>
                          <option>Body Shop</option>
                          <option>Insurance</option>
                          <option>Battery</option>
                          <option>Tire</option>
                          <option>Car Wash</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs text-slate-500">Icon Name</label>
                        <input
                          type="text"
                          className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                          placeholder="e.g. Wrench"
                          value={newService.icon}
                          onChange={e => setNewService({ ...newService, icon: e.target.value })}
                          required
                        />
                      </div>
                      <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold lg:col-span-6">
                        <Plus className="w-4 h-4 mr-2" /> Add Service
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {services.map(svc => (
                    <Card key={svc._id || svc.id} className="bg-white border-slate-200 text-slate-900 shadow-sm overflow-hidden">
                      <CardContent className="p-5 flex items-start justify-between">
                        <div>
                          <h4 className="font-bold text-lg">{svc.title}</h4>
                          <p className="text-sm text-slate-500 mt-1">{svc.description}</p>
                          <p className="text-orange-600 font-semibold mt-2">{svc.price}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteService(svc._id || svc.id)}
                          className="text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 p-2 rounded-full"
                          title="Delete service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
            
            {/* ACCESSORIES TAB */}
            {activeTab === "accessories" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                    <Package className="w-5 h-5 text-orange-500" />
                    Accessories Management
                  </h3>
                  <Badge variant="outline" className="text-orange-500 border-orange-500/20 bg-orange-500/10 px-3 py-1">
                    {accessories.length} Items
                  </Badge>
                </div>

                {/* Add Accessory Form */}
                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                   <CardContent className="p-6">
                     <h4 className="font-bold mb-4">Add New Accessory</h4>
                     <form onSubmit={handleAddAccessory} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Name</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. Car Cover"
                             value={newAccessory.name}
                             onChange={e => setNewAccessory({...newAccessory, name: e.target.value})}
                             required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Price</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. $50"
                             value={newAccessory.price}
                             onChange={e => setNewAccessory({...newAccessory, price: e.target.value})}
                             required
                          />
                        </div>
                         <div className="space-y-2">
                          <label className="text-xs text-slate-500">Image URL</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="https://..."
                             value={newAccessory.image}
                             onChange={e => setNewAccessory({...newAccessory, image: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs text-slate-500">Description</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="Brief description"
                             value={newAccessory.description}
                             onChange={e => setNewAccessory({...newAccessory, description: e.target.value})}
                          />
                        </div>
                        <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold w-full md:col-span-2 lg:col-span-4 mt-2">
                          <Plus className="w-4 h-4 mr-2" /> Add Accessory
                        </Button>
                     </form>
                   </CardContent>
                </Card>

                {/* Accessories List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {accessories.map(item => (
                    <Card key={item._id || item.id} className="bg-white border-slate-200 text-slate-900 shadow-lg overflow-hidden group">
                      <div className="h-40 bg-slate-100 relative">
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
                             <Package className="w-10 h-10" />
                          </div>
                        )}
                        <button 
                          onClick={() => deleteAccessory(item.id)}
                          className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-600 p-1.5 rounded-full text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <CardContent className="p-4">
                         <div className="flex justify-between items-start mb-2">
                           <h4 className="font-bold text-lg leading-tight">{item.name}</h4>
                           <span className="font-bold text-orange-500">{item.price}</span>
                         </div>
                         <p className="text-sm text-slate-500 line-clamp-2">{item.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* DOCUMENTS TAB */}
            {activeTab === "documents" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2 text-slate-900">
                    <FileText className="w-5 h-5 text-orange-500" />
                    Documents Management
                  </h3>
                  <Badge variant="outline" className="text-orange-500 border-orange-500/20 bg-orange-500/10 px-3 py-1">
                    {documents.length} Files
                  </Badge>
                </div>

                {/* Add Document Form */}
                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                   <CardContent className="p-6">
                     <h4 className="font-bold mb-4">Upload New Document</h4>
                     <form onSubmit={handleAddDocument} className="flex flex-col md:flex-row gap-4 items-end">
                        <div className="space-y-2 flex-1">
                          <label className="text-xs text-slate-500">Document Name</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             placeholder="e.g. Terms of Service"
                             value={newDoc.name}
                             onChange={e => setNewDoc({...newDoc, name: e.target.value})}
                             required
                          />
                        </div>
                        <div className="space-y-2 w-full md:w-48">
                          <label className="text-xs text-slate-500">Type</label>
                          <select 
                             className="w-full bg-slate-100 border-slate-300 rounded-md p-2 text-sm text-slate-900 focus:ring-1 focus:ring-orange-500 outline-none"
                             value={newDoc.type}
                             onChange={e => setNewDoc({...newDoc, type: e.target.value})}
                          >
                            <option value="PDF">PDF</option>
                            <option value="DOCX">DOCX</option>
                            <option value="IMG">Image</option>
                          </select>
                        </div>
                        <Button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white font-bold">
                          <Plus className="w-4 h-4 mr-2" /> Add Document
                        </Button>
                     </form>
                   </CardContent>
                </Card>

                {/* Documents List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {documents.map(doc => (
                    <div key={doc._id || doc.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between group hover:border-orange-500/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                          <FileText className="w-5 h-5 text-orange-500" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{doc.name}</h4>
                          <p className="text-xs text-slate-500">{doc.type} • Added {doc.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-900 hover:bg-slate-100">
                           <ImageIcon className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                          onClick={() => deleteDocument(doc.id)}
                        >
                           <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* SETTINGS TAB */}
            {activeTab === "settings" && (
              <div className="max-w-2xl mx-auto">
                <div className="text-center mb-8">
                  <Settings className="w-12 h-12 text-orange-500 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-slate-900">Platform Settings</h3>
                  <p className="text-slate-500">Manage global system configurations</p>
                </div>
                
                <Card className="bg-white border-slate-200 text-slate-900 shadow-lg">
                  <CardContent className="p-6">
                    <form onSubmit={handleSaveSettings} className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-600">Platform Name</label>
                        <input 
                           type="text" 
                           className="w-full bg-slate-100 border-slate-300 rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                           value={localSettings?.platformName || ""}
                           onChange={e => setLocalSettings({...localSettings, platformName: e.target.value})}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-slate-600">Contact Email</label>
                          <input 
                             type="email" 
                             className="w-full bg-slate-100 border-slate-300 rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                             value={localSettings?.contactEmail || ""}
                             onChange={e => setLocalSettings({...localSettings, contactEmail: e.target.value})}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-slate-600">Support Phone</label>
                          <input 
                             type="text" 
                             className="w-full bg-slate-100 border-slate-300 rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-orange-500 outline-none transition-all"
                             value={localSettings?.supportPhone || ""}
                             onChange={e => setLocalSettings({...localSettings, supportPhone: e.target.value})}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-600">Headquarters Address</label>
                        <textarea 
                           className="w-full bg-slate-100 border-slate-300 rounded-lg p-3 text-slate-900 focus:ring-2 focus:ring-orange-500 outline-none transition-all h-24 resize-none"
                           value={localSettings?.address || ""}
                           onChange={e => setLocalSettings({...localSettings, address: e.target.value})}
                        />
                      </div>

                      <div className="pt-4 border-t border-slate-100">
                        <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-6 text-lg">
                          Save Changes
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* GENERIC PLACEHOLDER TABS */}
            {["insurance", "support", "feedback", "notifications", "reports", "roles"].includes(activeTab) && (
              <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)] text-center">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                  {activeTab === "insurance" && <ShieldCheck className="w-10 h-10 text-orange-500" />}
                  {activeTab === "support" && <Headphones className="w-10 h-10 text-orange-500" />}
                  {activeTab === "feedback" && <MessageSquare className="w-10 h-10 text-orange-500" />}
                  {activeTab === "notifications" && <Bell className="w-10 h-10 text-orange-500" />}
                  {activeTab === "reports" && <BarChart3 className="w-10 h-10 text-orange-500" />}
                  {activeTab === "roles" && <ShieldCheck className="w-10 h-10 text-orange-500" />}
                </div>
                <h3 className="text-2xl font-bold text-slate-900 capitalize">{activeTab} Panel</h3>
                <p className="text-slate-500 max-w-sm mt-2">
                  The {activeTab} management interface is currently under development. 
                  Check back soon for full functionality.
                </p>
                <Button 
                  variant="outline" 
                  className="mt-8 border-orange-500 text-orange-500 hover:bg-orange-50"
                  onClick={() => setActiveTab("dashboard")}
                >
                  Back to Dashboard
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  </main>
      <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
        <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden border-none shadow-2xl rounded-[32px]">
          <div className="bg-white p-8">
            <DialogHeader className="mb-6">
              <DialogTitle className="text-2xl font-bold text-slate-900">
                Add New {userModalType} Member
              </DialogTitle>
              <DialogDescription className="text-slate-500">
                Fill in the details below to add a new {userModalType.toLowerCase()} to the system.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleAddUser} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Full Name</label>
                <input 
                  name="name" 
                  required 
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="sai" 
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Email Address</label>
                <input 
                  name="email" 
                  type="email" 
                  required 
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="satyasainakka04@gmail.com" 
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Phone Number</label>
                <input 
                  name="phone" 
                  required 
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="1296627752" 
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Role</label>
                <select 
                  name="role" 
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer"
                >
                  {userModalType === "Staff" ? (
                    <>
                      <option value="Manager">Manager</option>
                      <option value="Driver">Driver</option>
                      <option value="Technician">Technician</option>
                      <option value="Support">Support</option>
                    </>
                  ) : (
                    <>
                      <option value="Workshop">Workshop</option>
                      <option value="Dealer">Dealer</option>
                      <option value="Agent">Agent</option>
                    </>
                  )}
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <input 
                    name="password" 
                    type={showPassword ? "text" : "password"} 
                    required 
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    placeholder="••••••••••••" 
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              
              <div className="flex gap-4 pt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsUserModalOpen(false)}
                  className="flex-1 py-6 border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1 py-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/20"
                >
                  Create {userModalType}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;

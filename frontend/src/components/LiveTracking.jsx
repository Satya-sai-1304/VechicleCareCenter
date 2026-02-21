import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import * as turf from "@turf/turf";
import { io } from "socket.io-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation, Clock, MapPin, Phone, User, Car } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Fix Leaflet marker icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const driverIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/2555/2555013.png", // Car/Driver icon
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20],
});

const merchantIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/619/619153.png", // Shop/Merchant icon
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35],
});

// Helper component to auto-center map
const ChangeView = ({ center, zoom }) => {
  const map = useMap();
  map.setView(center, zoom);
  return null;
};

const LiveTracking = ({ bookingId, staffMember, merchant, customerLocation }) => {
  const [driverLocation, setDriverLocation] = useState(null);
  const [route, setRoute] = useState([]);
  const [eta, setEta] = useState(null);
  const [distance, setDistance] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const socketRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  // Default center if no driver location yet
  const defaultCenter = [17.3850, 78.4867]; // Hyderabad

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Initialize Socket connection
    socketRef.current = io(SOCKET_URL);

    socketRef.current.on("connect", () => {
      setConnectionStatus("connected");
      if (bookingId) {
        socketRef.current.emit("join-tracking", bookingId);
      }
    });

    socketRef.current.on("connect_error", () => {
      setConnectionStatus("error");
    });

    socketRef.current.on("location-updated", (data) => {
      setDriverLocation({ lat: data.lat, lng: data.lng, rotation: data.rotation });
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [bookingId]);

  // Fetch route from OSRM
  useEffect(() => {
    if (driverLocation && customerLocation) {
      const fetchRoute = async () => {
        try {
          const response = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${driverLocation.lng},${driverLocation.lat};${customerLocation.lng},${customerLocation.lat}?overview=full&geometries=geojson`
          );
          const data = await response.json();
          if (data.routes && data.routes.length > 0) {
            const coordinates = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
            setRoute(coordinates);
            
            // Use Turf.js for precise distance calculation
            const from = turf.point([driverLocation.lng, driverLocation.lat]);
            const to = turf.point([customerLocation.lng, customerLocation.lat]);
            const preciseDistance = turf.distance(from, to, { units: 'kilometers' });
            
            setEta(Math.round(data.routes[0].duration / 60)); // ETA in minutes from OSRM
            setDistance(preciseDistance.toFixed(1)); // Distance in km from Turf.js
          }
        } catch (error) {
          console.error("OSRM Route Error:", error);
        }
      };
      fetchRoute();
    }
  }, [driverLocation, customerLocation]);

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full min-h-[600px]">
        <Card className="lg:col-span-2 overflow-hidden border-slate-200 shadow-xl relative">
          <div className="h-full min-h-[600px] w-full flex items-center justify-center text-slate-500">
            Loading map…
          </div>
        </Card>
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-lg">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100">
              <CardTitle className="text-lg font-bold">Tracking Details</CardTitle>
            </CardHeader>
            <CardContent className="p-6">Preparing live tracking…</CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full min-h-[600px]">
      {/* Map View */}
      <Card className="lg:col-span-2 overflow-hidden border-slate-200 shadow-xl relative">
        <MapContainer 
          center={driverLocation ? [driverLocation.lat, driverLocation.lng] : defaultCenter} 
          zoom={13} 
          style={{ height: "100%", width: "100%", zIndex: 0 }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          {driverLocation && <ChangeView center={[driverLocation.lat, driverLocation.lng]} zoom={15} />}

          {/* Driver Marker */}
          {driverLocation && (
            <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon}>
              <Popup>
                <div className="text-center font-bold">
                  {staffMember?.name || "Driver"}
                  <div className="text-xs font-normal text-slate-500">Active & On Route</div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Customer/Destination Marker */}
          {customerLocation && (
            <Marker position={[customerLocation.lat, customerLocation.lng]}>
              <Popup>Your Location</Popup>
            </Marker>
          )}

          {/* Merchant Marker */}
          {merchant && (
            <Marker position={[merchant.lat, merchant.lng]} icon={merchantIcon}>
              <Popup>{merchant.name}</Popup>
            </Marker>
          )}

          {/* Route Line */}
          {route.length > 0 && (
            <Polyline positions={route} color="#f97316" weight={5} opacity={0.7} />
          )}
        </MapContainer>

        {/* Floating ETA Badge */}
        <AnimatePresence>
          {eta && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-6 left-6 z-[1000]"
            >
              <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-orange-600 animate-pulse" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Arriving In</div>
                  <div className="text-2xl font-black text-slate-900">{eta} MINS</div>
                </div>
                <div className="h-10 w-px bg-slate-200 mx-2" />
                <div>
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Distance</div>
                  <div className="text-2xl font-black text-slate-900">{distance} KM</div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Info Sidebar */}
      <div className="space-y-6">
        <Card className="border-slate-200 shadow-lg">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Car className="w-5 h-5 text-orange-500" />
              Tracking Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm">
                <img src={staffMember?.image || "https://i.pravatar.cc/150?u=driver"} alt="Driver" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-slate-900">{staffMember?.name || "Assigning Driver..."}</div>
                <div className="text-xs text-slate-500">Service Professional</div>
              </div>
              <Badge className={`border-none ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' : connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'error' ? 'Offline' : 'Connecting'}
              </Badge>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-tight">Status</div>
                  <div className="text-sm text-slate-700 font-medium">Driver is heading to your location</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-tight">Destination</div>
                  <div className="text-sm text-slate-700 font-medium">Pickup Point A, Hyderabad</div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 flex gap-3">
              <button className="flex-1 bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-3 font-bold flex items-center justify-center gap-2 transition-all">
                <Phone className="w-4 h-4" />
                Call Driver
              </button>
              <button className="w-12 h-12 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl flex items-center justify-center transition-all">
                <User className="w-5 h-5" />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Live Status Updates */}
        <Card className="border-slate-200 shadow-lg">
          <CardHeader className="py-4 border-b border-slate-100">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-slate-400">Activity Log</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {[
                { time: "Just now", msg: "Driver reached main road" },
                { time: "2 mins ago", msg: "Route optimized via OSRM" },
                { time: "5 mins ago", msg: "Pickup confirmed by system" }
              ].map((log, i) => (
                <div key={i} className="px-6 py-4 flex justify-between items-center hover:bg-slate-50 transition-colors">
                  <span className="text-sm text-slate-600">{log.msg}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{log.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LiveTracking;

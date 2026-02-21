import { createContext, useContext, useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";

const AuthContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const API_BASE = `${API_URL}/api`;
const SOCKET_URL = API_URL;

const decodeToken = (token) => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = atob(base64);
    return JSON.parse(payload);
  } catch (e) {
    console.error("Failed to decode token", e);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user") || localStorage.getItem("authUser");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (e) {
      console.error("Failed to parse user from local storage", e);
      localStorage.removeItem("user");
      localStorage.removeItem("authUser");
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  
  // State for data from backend
  const [pendingUsers, setPendingUsers] = useState(() => {
    try {
      const stored = localStorage.getItem("pendingUsers");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Failed to parse pending users from local storage", e);
      localStorage.removeItem("pendingUsers");
      return [];
    }
  });
  const [users, setUsers] = useState(() => {
    try {
      const stored = localStorage.getItem("approvedUsers");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Failed to parse approved users from local storage", e);
      localStorage.removeItem("approvedUsers");
      return [];
    }
  });
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState(() => {
    try {
      const stored = localStorage.getItem("bookings");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Failed to parse bookings from local storage", e);
      localStorage.removeItem("bookings");
      return [];
    }
  });
  const [serviceCenters, setServiceCenters] = useState([]);
  const [merchants, setMerchants] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState(() => {
    try {
      const saved = localStorage.getItem("paymentMethods");
      if (saved) return JSON.parse(saved);
      
      // Default mock card if none exist
      const defaultCard = [{
        id: "card_default",
        cardHolder: "Mock User",
        brand: "Visa",
        last4: "4242",
        expiry: "12/28",
        isDefault: true
      }];
      localStorage.setItem("paymentMethods", JSON.stringify(defaultCard));
      return defaultCard;
    } catch (e) {
      console.error("Failed to parse payment methods", e);
      return [];
    }
  });

  // Persist payment methods to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("paymentMethods", JSON.stringify(paymentMethods));
  }, [paymentMethods]);
  const [accessories, setAccessories] = useState([
    {
      id: "acc_1",
      name: "Premium Car Cover",
      price: "₹1,299",
      description: "All-weather protection for your vehicle. Water-resistant and UV protected.",
      image: "https://images.unsplash.com/photo-1507136566006-bb71ef886c54?w=500&q=80"
    },
    {
      id: "acc_2",
      name: "Car Window Glass Kit",
      price: "₹2,499",
      description: "Durable and clear window glass replacements for various models.",
      image: "https://images.unsplash.com/photo-1605515298946-d062f2e9da53?w=500&q=80"
    },
    {
      id: "acc_3",
      name: "High-Performance Grease",
      price: "₹450",
      description: "Premium synthetic grease for smooth operation of mechanical parts.",
      image: "https://images.unsplash.com/photo-1635848600716-57447ca9145d?w=500&q=80"
    },
    {
      id: "acc_4",
      name: "Microfiber Cleaning Cloth",
      price: "₹199",
      description: "Ultra-soft cloth for scratch-free cleaning and polishing.",
      image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500&q=80"
    }
  ]);
  const [vehicles, setVehicles] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [settings, setSettings] = useState({
    notifications: true,
    emailAlerts: true,
    autoApproveStaff: false
  });
  const [uploadedImages, setUploadedImages] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const decoded = decodeToken(token);
    if (!decoded) return;
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      setUser(null);
      localStorage.removeItem("token");
      return;
    }
    if (!user) {
      try {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
        }
      } catch (e) {
        console.error("Failed to restore user from local storage", e);
      }
    }
  }, []);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    if (socketRef.current) {
      return;
    }

    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("bookingStatusUpdated", (updated) => {
      if (!updated) return;
      const updatedId = (updated._id || updated.id || "").toString();
      if (!updatedId) return;

      setBookings((prev) => {
        if (!Array.isArray(prev) || prev.length === 0) {
          return prev;
        }
        let found = false;
        const next = prev.map((b) => {
          const currentId = (b._id || b.id || "").toString();
          if (currentId === updatedId) {
            found = true;
            return { ...b, ...updated };
          }
          return b;
        });
        return found ? next : prev;
      });
    });

    socket.on("merchantBookingAssigned", () => {
      fetchData();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const addVehicle = (vehicle) => {
    const newVehicle = {
      id: Math.random().toString(36).substr(2, 9),
      ...vehicle
    };
    setVehicles(prev => [...prev, newVehicle]);
  };

  const deleteVehicle = (id) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  // Sync user to localStorage to handle refresh
  useEffect(() => {
    if (user) {
      console.log("AuthContext detected user on change or refresh:", {
        id: user.id,
        role: user.role
      });
      localStorage.setItem("user", JSON.stringify(user));
      if (user.role) {
        localStorage.setItem("userRole", user.role);
      }
      localStorage.removeItem("authUser");
      fetchData();
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("authUser");
      localStorage.removeItem("userRole");
    }
  }, [user]);

  const persistBookingsToLocalStorage = (items) => {
    try {
        const safe = items.map((b) => {
        const id = b._id || b.id;
        return {
          id,
          customerName: b.customerName,
          vehicleNumber: b.vehicleNumber,
          service: b.service,
          status: b.status,
          date: b.date,
          slot: b.slot,
          trackingStep: b.trackingStep,
          assignedStaffId: b.assignedStaffId,
          assignedCenterId: b.assignedCenterId,
          staffStatus: b.staffStatus,
          merchantStatus: b.merchantStatus,
          workflowStage: b.workflowStage,
        };
      });
      const json = JSON.stringify(safe);
      if (json.length < 4000000) {
        localStorage.setItem("bookings", json);
      }
    } catch (e) {
      console.error("Failed to persist bookings to local storage", e);
    }
  };

  // Persist core collections to localStorage when they change
  useEffect(() => {
    persistBookingsToLocalStorage(bookings);
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem("approvedUsers", JSON.stringify(users));
    } catch (e) {
      console.error("Failed to persist approved users to local storage", e);
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem("pendingUsers", JSON.stringify(pendingUsers));
    } catch (e) {
      console.error("Failed to persist pending users to local storage", e);
    }
  }, [pendingUsers]);

  const updateOnlineStatus = async (isOnline) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        return { success: false, message: "Not authenticated." };
      }
      const response = await fetch(`${API_BASE}/users/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isOnline })
      });
      const data = await response.json();
      if (data.success && data.user) {
        setUser((prev) => {
          if (!prev) return prev;
          if (prev.id && data.user.id && prev.id !== data.user.id) return prev;
          return { ...prev, status: data.user.status, isOnline: data.user.isOnline };
        });
        return { success: true, user: data.user };
      }
      return data;
    } catch (err) {
      console.error("Failed to update online status:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      const headers = { 'Authorization': `Bearer ${token}` };

      let bookingsEndpoint = `${API_URL}/api/bookings`;
      if (user?.role === 'merchant') {
        bookingsEndpoint = `${API_URL}/api/merchant/orders`;
      }

      const bookingsRes = await fetch(bookingsEndpoint, { headers });
      if (bookingsRes.ok) {
        const bookingsData = await bookingsRes.json();
        if (bookingsData.success) setBookings(bookingsData.data);
      }

      // Fetch services
      const servicesRes = await fetch(`${API_URL}/api/services`);
      if (servicesRes.ok) {
        const servicesData = await servicesRes.json();
        if (servicesData.success) setServices(servicesData.data);
      }

      // Fetch payment methods - DISABLED for mock implementation
      // const paymentRes = await fetch(`${API_BASE}/payment-methods`, { headers });
      // const paymentData = await paymentRes.json();
      // if (paymentData.success) setPaymentMethods(paymentData.data);

      // Fetch users if admin
      if (user?.role === 'admin') {
        const usersRes = await fetch(`${API_URL}/api/admin/users`, { headers });
        if (usersRes.ok) {
          const usersData = await usersRes.json();
          if (usersData.success) {
            const allUsers = usersData.data;
            setUsers(allUsers.filter(u => u.approved));
            setPendingUsers(allUsers.filter(u => !u.approved));
          }
        }

        const centersRes = await fetch(`${API_URL}/api/admin/service-centers`, { headers });
        if (centersRes.ok) {
          const centersData = await centersRes.json();
          if (centersData.success) setServiceCenters(centersData.data);
        }

        const merchantsRes = await fetch(`${API_URL}/api/merchants`, { headers });
        if (merchantsRes.ok) {
          const merchantsData = await merchantsRes.json();
          if (merchantsData.success && Array.isArray(merchantsData.data)) {
            setMerchants(merchantsData.data);
          }
        }
      }
    } catch (err) {
      // Swallow network errors to avoid noisy logs when backend is temporarily unavailable
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        if (!data.user.approved) {
          return { success: false, message: "Your account is waiting for admin approval." };
        }
        localStorage.setItem("token", data.token);
        setUser(data.user);
        // fetchData is called by the useEffect on user change
        return { success: true, role: data.user.role };
      } else {
        return { success: false, message: data.message || "Invalid credentials" };
      }
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, message: "Server error during login" };
    }
  };

  const signup = async (userData) => {
    // Security Rule: Prevent admin signup
    if (userData.role === "admin") {
      return { success: false, message: "Cannot sign up as admin." };
    }

    try {
      const response = await fetch(`${API_BASE}/register`, {
        method: 'POST', 
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (data.success) {
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message || "Signup failed" };
      }
    } catch (error) {
      console.error("Signup error:", error);
      return { success: false, message: "Server error during signup" };
    }
  };

  const addStaffMember = async (staffData) => {
    try {
      const response = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...staffData, approved: true })
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, message: "User added and credentials sent to email." };
      }
      return data;
    } catch (err) {
      console.error("Failed to add user:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    // sessionStorage removal handled by useEffect
  };

  const requestOTP = async (email) => {
    try {
      const response = await fetch(`${API_BASE}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Failed to send OTP:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const verifyOTPAndResetPassword = async (email, otp, newPassword) => {
    try {
      const response = await fetch(`${API_BASE}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, newPassword })
      });
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Failed to verify OTP:", err);
      return { success: false, message: "Failed to verify OTP." };
    }
  };

  const refreshAdminUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        return { success: false, message: "Not authenticated." };
      }
      const headers = { 'Authorization': `Bearer ${token}` };
      const usersRes = await fetch(`${API_URL}/api/admin/users`, { headers });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (usersData.success) {
          const allUsers = usersData.data;
          setUsers(allUsers.filter(u => u.approved));
          setPendingUsers(allUsers.filter(u => !u.approved));
          return { success: true };
        }
      }
      return { success: false, message: "Failed to fetch users." };
    } catch (err) {
      console.error("Failed to refresh admin users:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const addBooking = async (bookingData) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/bookings`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      });
      const data = await response.json();
      if (response.status === 201 && data) {
        const newBooking = data.data || data.booking || data;
        setBookings((prev) => [...prev, newBooking]);
        return { success: true, data: newBooking };
      }
      return { success: false, message: data?.message || "Failed to add booking" };
    } catch (err) {
      console.error("Failed to add booking:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const updateBookingStatus = async (bookingId, status, trackingStep) => {
    try {
      const token = localStorage.getItem("token");
      const payload = { status };
      if (typeof trackingStep === "number") {
        payload.trackingStep = trackingStep;
      }
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      console.log("updateBookingStatus response:", data);
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        console.log("updateBookingStatus updated booking:", updated);
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to update booking status:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const merchantAcceptBooking = async (bookingId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/merchant/bookings/${bookingId}/accept`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to accept merchant booking:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const merchantStartBooking = async (bookingId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/merchant/bookings/${bookingId}/start`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to start merchant booking:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const merchantUpdateBooking = async (bookingId, payload) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/merchant/bookings/${bookingId}/update`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to update merchant booking:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const merchantMarkReadyForDelivery = async (bookingId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/merchant/bookings/${bookingId}/ready`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to mark booking ready for delivery:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const merchantCompleteBooking = async (bookingId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/merchant/bookings/${bookingId}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to complete merchant booking:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const staffCompleteBooking = async (bookingId, merchantId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/staff/bookings/${bookingId}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ merchantId })
      });
      const data = await response.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to complete booking as staff:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const refreshUserBookings = async (userId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/bookings/user/${userId}`, {
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log("refreshUserBookings response:", data);
      if (data.success && Array.isArray(data.data)) {
        setBookings(data.data);
        return { success: true, data: data.data };
      }
      return data;
    } catch (err) {
      console.error("Failed to refresh user bookings:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const assignBookingDetails = async (bookingId, details) => {
    try {
      const token = localStorage.getItem("token");
      const payload = {};
      if (details.storeId !== undefined) payload.storeId = details.storeId;
      if (details.pickupDriverId !== undefined) payload.pickupDriverId = details.pickupDriverId;
      if (details.technicianId !== undefined) payload.technicianId = details.technicianId;
      if (details.merchantId !== undefined) payload.merchantId = details.merchantId;
      console.log("assignBookingDetails payload:", {
        bookingId,
        payload
      });
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/assign`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      console.log("assignBookingDetails response:", data);
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to assign booking details:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const assignBooking = async (bookingId, staffId) => {
    try {
      const token = localStorage.getItem("token");
      const payload = { pickupDriverId: staffId };
      console.log("assignBooking payload:", {
        bookingId,
        payload
      });
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/assign`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      console.log("assignBooking response:", data);
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to assign staff:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const assignServiceCenter = async (bookingId, centerId) => {
    try {
      const token = localStorage.getItem("token");
      const payload = { storeId: centerId };
      console.log("assignServiceCenter payload:", {
        bookingId,
        payload
      });
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/assign`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      console.log("assignServiceCenter response:", data);
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true, data: updated };
      }
      return data;
    } catch (err) {
      console.error("Failed to assign service center:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const getMerchantOrders = async (filters = {}) => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (filters.merchantStatus) {
        params.append("merchantStatus", filters.merchantStatus);
      }
      const queryString = params.toString();
      const url = `${API_URL}/api/merchant/orders${queryString ? `?${queryString}` : ""}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        return { success: true, data: data.data };
      }
      return data;
    } catch (err) {
      console.error("Failed to fetch merchant orders:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const respondToAssignment = async (bookingId, role, response) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/bookings/${bookingId}/respond`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role, response })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const updated = data.data;
        setBookings((prev) =>
          prev.map((b) => {
            const currentId = b._id || b.id;
            const updatedId = updated._id || updated.id;
            return currentId === updatedId ? updated : b;
          })
        );
        return { success: true };
      }
      return data;
    } catch (err) {
      console.error("Failed to respond to assignment:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const addServiceCenter = async (centerData) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/service-centers`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(centerData)
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, data: data.data };
      }
      return data;
    } catch (err) {
      console.error("Failed to add service center:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const updateServiceCenter = async (id, centerData) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/service-centers/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(centerData)
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, data: data.data };
      }
      return data;
    } catch (err) {
      console.error("Failed to update service center:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const addPaymentMethod = async (method) => {
    const newMethod = {
      ...method,
      id: method.id || "card_" + Date.now(),
      isDefault: paymentMethods.length === 0 || method.isDefault
    };

    // If the new method is set as default, update others
    let updatedMethods;
    if (newMethod.isDefault) {
      updatedMethods = paymentMethods.map(m => ({ ...m, isDefault: false }));
      updatedMethods.push(newMethod);
    } else {
      updatedMethods = [...paymentMethods, newMethod];
    }

    setPaymentMethods(updatedMethods);
    return { success: true, data: updatedMethods };
  };

  const setAsDefaultPaymentMethod = (id) => {
    const updatedMethods = paymentMethods.map(m => ({
      ...m,
      isDefault: m.id === id
    }));
    setPaymentMethods(updatedMethods);
    return { success: true };
  };

  const removePaymentMethod = async (id) => {
    const updatedMethods = paymentMethods.filter(m => m.id !== id);
    // If we removed the default card, make the first one default if available
    if (paymentMethods.find(m => m.id === id)?.isDefault && updatedMethods.length > 0) {
      updatedMethods[0].isDefault = true;
    }
    setPaymentMethods(updatedMethods);
    return { success: true };
  };

  const addAccessory = async (accessory) => {
    // This should be a backend call
    return { success: false, message: "Endpoint not implemented yet." };
  };

  const deleteAccessory = async (id) => {
    // This should be a backend call
    return { success: false, message: "Endpoint not implemented yet." };
  };

  const addDocument = async (doc) => {
    // This should be a backend call
    return { success: false, message: "Endpoint not implemented yet." };
  };

  const deleteDocument = async (id) => {
    // This should be a backend call
    return { success: false, message: "Endpoint not implemented yet." };
  };

  const updateSettings = async (newSettings) => {
    // This should be a backend call
    setSettings(prev => ({ ...prev, ...newSettings }));
    return { success: true };
  };

  const addService = async (serviceData) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/services`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(serviceData)
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, message: "Service added successfully." };
      }
      return data;
    } catch (err) {
      console.error("Failed to add service:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const updateService = async (id, serviceData) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/services/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(serviceData)
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, message: "Service updated successfully." };
      }
      return data;
    } catch (err) {
      console.error("Failed to update service:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const deleteService = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/services/${id}`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
        return { success: true, message: "Service deleted successfully." };
      }
      return data;
    } catch (err) {
      console.error("Failed to delete service:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  const updateBookingImage = async (bookingId, type, imageUrl) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/bookings/${bookingId}/images`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ type, image: imageUrl })
      });
      const data = await response.json();
      if (data.success) {
        setBookings((prev) =>
          prev.map((b) => {
            const id = b._id || b.id;
            if (id !== bookingId) return b;
            const images = b.images || {};
            const updatedImages = { ...images, [type]: imageUrl };
            return { ...b, images: updatedImages };
          })
        );
        setUploadedImages((prev) => [...prev, { bookingId, type, imageUrl }]);
        return { success: true };
      }
      return data;
    } catch (err) {
      console.error("Failed to update booking image:", err);
      return { success: false, message: "Failed to connect to the server." };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading,
      login, 
      signup, 
      logout, 
      requestOTP,
      verifyOTPAndResetPassword,
      users,
      addStaffMember,
      services,
      addService,
      updateService,
      deleteService,
      bookings,
      refreshUserBookings,
      addBooking,
      updateBookingStatus,
      merchantAcceptBooking,
      merchantStartBooking,
      merchantUpdateBooking,
      merchantMarkReadyForDelivery,
      merchantCompleteBooking,
      staffCompleteBooking,
      assignBooking,
      assignBookingDetails,
      serviceCenters,
      merchants,
      addServiceCenter,
      updateServiceCenter,
      assignServiceCenter,
      getMerchantOrders,
      respondToAssignment,
      updateBookingImage,
      uploadedImages,
      paymentMethods,
      addPaymentMethod,
      setAsDefaultPaymentMethod,
      removePaymentMethod,
      accessories,
      addAccessory,
      deleteAccessory,
      vehicles,
      addVehicle,
      deleteVehicle,
      documents,
      addDocument,
      deleteDocument,
      settings,
      updateSettings,
      updateOnlineStatus,
      refreshAdminUsers
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

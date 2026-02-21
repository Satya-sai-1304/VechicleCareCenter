import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CheckCircle, ArrowRight, ArrowLeft, CreditCard, MapPin, Loader2 } from "lucide-react";
import { services as defaultServices } from "@/data/services";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import ErrorBoundary from "@/components/ErrorBoundary";

const steps = ["Select Service", "Select Date", "Select Time", "Pickup Location", "Payment", "Confirm"];

const BookService = () => {
  const { addBooking, user, paymentMethods, services } = useAuth();
  const navigate = useNavigate();
  const availableServices = (services && services.length > 0) ? services : defaultServices;
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    service: "",
    vehicleNumber: "",
    date: new Date(),
    slot: "",
    paymentMethodId: "",
    pickupAddress: "",
    pickupLatitude: null,
    pickupLongitude: null,
    locationSource: ""
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const defaultCenter = [17.385, 78.4867];

  useEffect(() => {
    // Force re-read from localStorage on mount/focus to ensure latest cards
    const syncPaymentMethods = () => {
      const saved = localStorage.getItem("paymentMethods");
      if (saved) {
        const methods = JSON.parse(saved);
        if (methods.length > 0 && !formData.paymentMethodId) {
          const defaultMethod = methods.find(p => p.isDefault) || methods[0];
          setFormData(prev => ({ ...prev, paymentMethodId: defaultMethod.id }));
        }
      }
    };
    
    syncPaymentMethods();
    window.addEventListener('focus', syncPaymentMethods);
    return () => window.removeEventListener('focus', syncPaymentMethods);
  }, [paymentMethods, formData.paymentMethodId]);

  const handleUseLiveLocation = async () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported on this device. Please enter address manually.");
      setFormData(prev => ({ ...prev, locationSource: "manual" }));
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let address = "";
        try {
          const params = new URLSearchParams({
            format: "json",
            lat: String(latitude),
            lon: String(longitude),
          });
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}&zoom=18&addressdetails=1`, {
            headers: {
              "Accept": "application/json",
            },
          });
          if (res.ok) {
            const data = await res.json();
            address = data.display_name || "";
          }
        } catch {
        }
        setFormData(prev => ({
          ...prev,
          pickupAddress: address,
          pickupLatitude: latitude,
          pickupLongitude: longitude,
          locationSource: "live"
        }));
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError("Location permission denied. Please enter your address manually.");
        } else {
          setLocationError("Unable to fetch your location. Please try again or enter address manually.");
        }
        setFormData(prev => ({ ...prev, locationSource: "manual" }));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const handleManualAddressChange = (value) => {
    setLocationError("");
    setFormData(prev => ({
      ...prev,
      pickupAddress: value,
      locationSource: prev.locationSource || "manual"
    }));
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleConfirm();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleConfirm = async () => {
    try {
      const selectedService = availableServices.find(s => s.title === formData.service);
      const amount = selectedService ? parseFloat(selectedService.price.replace(/[^0-9.]/g, '')) : 0;

      const hasCoords =
        typeof formData.pickupLatitude === "number" &&
        typeof formData.pickupLongitude === "number";

      const payload = {
        customerName: user?.name || "Guest",
        service: formData.service,
        vehicleNumber: formData.vehicleNumber,
        amount: amount,
        date: format(formData.date, "yyyy-MM-dd"),
        slot: formData.slot,
        paymentMethodId: formData.paymentMethodId,
        pickupLocation: {
          address: formData.pickupAddress,
          latitude: formData.pickupLatitude,
          longitude: formData.pickupLongitude
        },
        status: "Pickup Confirmed",
        trackingStep: 0
      };

      if (hasCoords) {
        payload.customerLocation = {
          type: "Point",
          coordinates: [formData.pickupLongitude, formData.pickupLatitude]
        };
      }

      const result = await addBooking(payload);
      
      if (result.success) {
        navigate(`/dashboard/${user?.role || "customer"}`);
      } else {
        alert(result.message || "Failed to create booking. Please try again.");
      }
    } catch (error) {
      console.error("Booking error:", error);
      alert("An error occurred while creating your booking.");
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 0: return !!formData.service && !!formData.vehicleNumber;
      case 1: return !!formData.date;
      case 2: return !!formData.slot;
      case 3: return !!formData.pickupAddress;
      case 4: return !!formData.paymentMethodId;
      default: return true;
    }
  };

  const selectedPaymentMethod = paymentMethods?.find(p => p.id === formData.paymentMethodId);

  return (
    <DashboardLayout title="Book a Service">
      <div className="max-w-3xl mx-auto">
        {/* Progress Steps */}
        <div className="flex justify-between mb-8 relative">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-200 -z-10 transform -translate-y-1/2" />
          {steps.map((step, index) => (
            <div key={step} className="flex flex-col items-center bg-slate-50 px-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                index <= currentStep 
                  ? "bg-orange-500 border-orange-500 text-white" 
                  : "bg-white border-slate-300 text-slate-400"
              }`}>
                {index < currentStep ? <CheckCircle className="w-6 h-6" /> : index + 1}
              </div>
              <span className={`text-[10px] md:text-xs mt-2 font-medium ${
                index <= currentStep ? "text-orange-500" : "text-slate-500"
              }`}>
                {step}
              </span>
            </div>
          ))}
        </div>

        <Card className="bg-white border-slate-200 text-slate-900 min-h-[400px] flex flex-col shadow-lg">
          <CardHeader>
            <CardTitle>{steps[currentStep]}</CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            {currentStep === 0 && (
              <div className="space-y-6">
                <div>
                  <Label className="text-slate-700 mb-2 block">Vehicle Number</Label>
                  <Input 
                    placeholder="e.g. KA-01-AB-1234" 
                    value={formData.vehicleNumber}
                    onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value.toUpperCase() })}
                    className="bg-white border-slate-200 text-slate-900"
                  />
                </div>
                <div>
                  <Label className="text-slate-700 mb-2 block">Select Service</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {availableServices.map((service) => (
                      <div 
                        key={service.title}
                        onClick={() => setFormData({ ...formData, service: service.title })}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          formData.service === service.title 
                            ? "border-orange-500 bg-orange-50" 
                            : "border-slate-200 hover:border-slate-400"
                        }`}
                      >
                        <h3 className="font-bold mb-1">{service.title}</h3>
                        <p className="text-sm text-slate-500">{service.price}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="flex justify-center">
                <Calendar
                  mode="single"
                  selected={formData.date}
                  onSelect={(date) => setFormData({ ...formData, date })}
                  className="rounded-md border border-slate-200 bg-white text-slate-900 shadow-sm"
                  disabled={(date) => date < new Date()}
                />
              </div>
            )}

            {currentStep === 2 && (
              <RadioGroup 
                value={formData.slot} 
                onValueChange={(val) => setFormData({ ...formData, slot: val })}
                className="grid grid-cols-2 md:grid-cols-3 gap-4"
              >
                {["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM", "5:00 PM"].map((slot) => (
                  <div key={slot}>
                    <RadioGroupItem value={slot} id={slot} className="peer sr-only" />
                    <Label
                      htmlFor={slot}
                      className="flex flex-col items-center justify-between rounded-md border-2 border-slate-200 bg-white p-4 hover:bg-slate-50 hover:text-slate-900 peer-data-[state=checked]:border-orange-500 peer-data-[state=checked]:text-orange-500 cursor-pointer text-slate-700"
                    >
                      {slot}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={formData.locationSource === "live" ? "default" : "outline"}
                    className="w-full justify-start gap-2"
                    onClick={handleUseLiveLocation}
                    disabled={isLocating}
                  >
                    {isLocating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <MapPin className="w-4 h-4" />
                    )}
                    Use My Live Location
                  </Button>
                  <Button
                    type="button"
                    variant={formData.locationSource === "manual" ? "default" : "outline"}
                    className="w-full justify-start gap-2"
                    onClick={() => setFormData(prev => ({ ...prev, locationSource: "manual" }))}
                    disabled={isLocating}
                  >
                    <MapPin className="w-4 h-4" />
                    Enter Address Manually
                  </Button>
                </div>
                {locationError && (
                  <p className="text-sm text-red-600">{locationError}</p>
                )}
                <div className="space-y-2">
                  <Label className="text-slate-700 mb-1 block">Pickup Address</Label>
                  <Input
                    placeholder="House no, Street, Area, City"
                    value={formData.pickupAddress}
                    onChange={(e) => handleManualAddressChange(e.target.value)}
                    className="bg-white border-slate-200 text-slate-900"
                  />
                  <p className="text-xs text-slate-500">
                    This will be used for pickup and smart assignment.
                  </p>
                </div>
                <div className="mt-4 h-64 rounded-xl overflow-hidden border border-slate-200">
                  <ErrorBoundary
                    fallback={
                      <div className="h-full w-full flex items-center justify-center text-slate-500 text-sm">
                        Unable to load map. Please try again later.
                      </div>
                    }
                  >
                    <MapContainer
                      center={
                        typeof formData.pickupLatitude === "number" &&
                        typeof formData.pickupLongitude === "number"
                          ? [formData.pickupLatitude, formData.pickupLongitude]
                          : defaultCenter
                      }
                      zoom={15}
                      style={{ height: "100%", width: "100%" }}
                      className="min-h-[256px]"
                      whenReady={(map) => {
                        const instance = map.target;
                        setTimeout(() => {
                          instance.invalidateSize();
                        }, 0);
                      }}
                      eventHandlers={{
                        click: (event) => {
                          const lat = event.latlng?.lat;
                          const lng = event.latlng?.lng;
                          if (typeof lat === "number" && typeof lng === "number") {
                            setFormData((prev) => ({
                              ...prev,
                              pickupLatitude: lat,
                              pickupLongitude: lng,
                              locationSource: prev.locationSource || "manual"
                            }));
                          }
                        }
                      }}
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution="&copy; OpenStreetMap contributors"
                      />
                      {typeof formData.pickupLatitude === "number" &&
                        typeof formData.pickupLongitude === "number" && (
                          <Marker position={[formData.pickupLatitude, formData.pickupLongitude]} />
                        )}
                    </MapContainer>
                  </ErrorBoundary>
                </div>
                {typeof formData.pickupLatitude === "number" &&
                  typeof formData.pickupLongitude === "number" && (
                    <p className="text-xs text-slate-500">
                      Selected Coordinates: {formData.pickupLatitude.toFixed(5)},{" "}
                      {formData.pickupLongitude.toFixed(5)}
                    </p>
                  )}
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-4">
                <p className="text-slate-500 mb-4">Select a payment method for this service.</p>
                <div className="grid grid-cols-1 gap-4">
                  {paymentMethods?.map((method) => (
                    <div 
                      key={method.id}
                      onClick={() => setFormData({ ...formData, paymentMethodId: method.id })}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        formData.paymentMethodId === method.id
                          ? "border-orange-500 bg-orange-50" 
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <CreditCard className={`w-8 h-8 ${formData.paymentMethodId === method.id ? "text-orange-500" : "text-slate-400"}`} />
                        <div>
                          <p className="font-bold text-slate-900">•••• •••• •••• {method.last4}</p>
                          <p className="text-xs text-slate-500">Expires {method.expiry}</p>
                        </div>
                      </div>
                      {method.isDefault && (
                        <Badge variant="outline" className="text-green-500 border-green-500/20 bg-green-500/10">Default</Badge>
                      )}
                    </div>
                  ))}
                </div>
                {(!paymentMethods || paymentMethods.length === 0) && (
                  <div className="text-center p-6 border border-dashed border-slate-300 rounded-xl">
                    <p className="text-slate-500">No payment methods found.</p>
                    <Button
                      variant="link"
                      className="text-orange-500"
                      onClick={() => navigate(`/dashboard/${user?.role || "customer"}?tab=payments`)}
                    >
                      Add a payment method
                    </Button>
                  </div>
                )}
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-xl space-y-4 border border-slate-200">
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Service</span>
                    <span className="font-medium text-slate-900">{formData.service}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Vehicle Number</span>
                    <span className="font-medium text-slate-900">{formData.vehicleNumber}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Date</span>
                    <span className="font-medium text-slate-900">{format(formData.date, "MMMM do, yyyy")}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Time Slot</span>
                    <span className="font-medium text-slate-900">{formData.slot}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Payment Method</span>
                    <span className="font-medium flex items-center gap-2 text-slate-900">
                      <CreditCard className="w-4 h-4" />
                      •••• {selectedPaymentMethod?.last4 || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                     <span className="text-slate-500">Total</span>
                     <span className="font-bold text-xl text-orange-500">
                       {availableServices.find(s => s.title === formData.service)?.price || "$0"}
                     </span>
                  </div>
                </div>
                <p className="text-center text-slate-500 text-sm">
                  By clicking Confirm, you agree to our terms of service.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-between border-t border-slate-200 pt-6">
            <Button 
              variant="outline" 
              onClick={handleBack} 
              disabled={currentStep === 0}
              className="border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <Button 
              onClick={handleNext} 
              disabled={!isStepValid()}
              className="bg-orange-500 hover:bg-orange-600 text-white"
            >
              {currentStep === steps.length - 1 ? "Confirm Booking" : "Next Step"}
              {currentStep !== steps.length - 1 && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default BookService;

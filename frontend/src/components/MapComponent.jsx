import React, { useEffect, useRef, useMemo, memo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap,
  Polyline,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  FaMapMarkerAlt,
  FaCircle,
  FaWater,
  FaThermometerHalf,
  FaCalendarAlt,
  FaArrowUp,
  FaArrowDown,
  FaInfoCircle,
  FaEye,
  FaSearch,
  FaExpand,
  FaCompass,
  FaAnchor,
  FaChartLine,
} from "react-icons/fa";

// Enhanced icon creation using react-icons
const createReactIcon = (status, isSelected = false, iconType = "marker") => {
  let color, bgColor, size;

  if (isSelected) {
    color = "#fbbf24"; // amber-400
    bgColor = "#fef3c7"; // amber-100
    size = isSelected ? 28 : 20;
  } else {
    color = status === "active" ? "#10b981" : "#ef4444"; // emerald-500 or red-500
    bgColor = status === "active" ? "#d1fae5" : "#fee2e2"; // emerald-100 or red-100
    size = 20;
  }

  const iconHtml = `
    <div style="
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: ${size + 8}px;
      height: ${size + 8}px;
      background-color: ${bgColor};
      border: 2px solid ${color};
      border-radius: 50%;
      box-shadow: 0 4px 8px rgba(0,0,0,0.2);
      cursor: pointer;
      transition: all 0.2s ease;
    " onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'">
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}">
        ${
          iconType === "circle"
            ? '<circle cx="12" cy="12" r="8" />'
            : '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>'
        }
      </svg>
      ${
        isSelected
          ? `
        <div style="
          position: absolute;
          top: -4px;
          right: -4px;
          width: 12px;
          height: 12px;
          background-color: #f59e0b;
          border: 1px solid white;
          border-radius: 50%;
          animation: pulse 2s infinite;
        "></div>
      `
          : ""
      }
    </div>
  `;

  return L.divIcon({
    className: "custom-react-marker",
    html: iconHtml,
    iconSize: [size + 8, size + 8],
    iconAnchor: [(size + 8) / 2, (size + 8) / 2],
    popupAnchor: [0, -(size + 8) / 2],
  });
};

// Animated pulse marker for selected items
const createPulseIcon = (status, isSelected = false) => {
  const color = isSelected
    ? "#fbbf24"
    : status === "active"
    ? "#10b981"
    : "#ef4444";
  const size = isSelected ? 32 : 24;

  const pulseHtml = `
    <div style="position: relative;">
      <div style="
        width: ${size}px;
        height: ${size}px;
        background-color: ${color};
        border-radius: 50%;
        position: relative;
        box-shadow: 0 0 0 0 ${color};
        animation: pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <svg width="${size * 0.6}" height="${
    size * 0.6
  }" viewBox="0 0 24 24" fill="white">
          <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 17H11V15H13V17ZM13 13H11V7H13V13Z"/>
        </svg>
      </div>
      <style>
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 ${color}80; }
          70% { box-shadow: 0 0 0 10px ${color}00; }
          100% { box-shadow: 0 0 0 0 ${color}00; }
        }
      </style>
    </div>
  `;

  return L.divIcon({
    className: "pulse-marker",
    html: pulseHtml,
    iconSize: [size + 20, size + 20],
    iconAnchor: [(size + 20) / 2, (size + 20) / 2],
    popupAnchor: [0, -(size + 20) / 2],
  });
};

// Map controls component
const MapControls = memo(
  ({ onZoomToFit, onToggleHeatmap, floatCount, selectedProfile }) => {
    return (
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
        {/* Zoom to fit button */}
        <button
          onClick={onZoomToFit}
          className="bg-white hover:bg-gray-50 text-gray-700 p-2 rounded-lg shadow-md transition-all duration-200 hover:scale-105"
          title="Zoom to fit all markers"
        >
          <FaExpand className="w-4 h-4" />
        </button>

        {/* Float counter */}
        <div className="bg-white text-gray-700 px-3 py-2 rounded-lg shadow-md text-sm">
          <div className="flex items-center gap-2">
            <FaWater className="w-3 h-3 text-blue-500" />
            <span className="font-medium">{floatCount}</span>
          </div>
          <div className="text-xs text-gray-500">Active Floats</div>
        </div>

        {/* Selected profile indicator */}
        {selectedProfile && (
          <div className="bg-amber-100 text-amber-800 px-3 py-2 rounded-lg shadow-md text-sm border border-amber-200">
            <div className="flex items-center gap-2">
              <FaEye className="w-3 h-3" />
              <span className="font-medium">Selected</span>
            </div>
            <div className="text-xs">
              Float {selectedProfile.platform_number}
            </div>
          </div>
        )}
      </div>
    );
  }
);

// Enhanced popup component
const EnhancedPopup = memo(({ float, onSelect, isSelected }) => {
  return (
    <div className="min-w-[280px] max-w-[320px]">
      {/* Header */}
      <div
        className={`flex items-center gap-3 p-3 rounded-t-lg ${
          isSelected ? "bg-amber-50" : "bg-blue-50"
        }`}
      >
        <div
          className={`p-2 rounded-full ${
            isSelected ? "bg-amber-100" : "bg-blue-100"
          }`}
        >
          <FaWater
            className={`w-4 h-4 ${
              isSelected ? "text-amber-600" : "text-blue-600"
            }`}
          />
        </div>
        <div>
          <h3 className="font-bold text-lg text-gray-800">
            Float {float.platform_number || float.id}
          </h3>
          {isSelected && (
            <span className="text-xs text-amber-600 font-medium">
              SELECTED PROFILE
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-3">
        {/* Status */}
        <div className="flex items-center gap-2">
          <FaCircle
            className={`w-3 h-3 ${
              float.status === "active" ? "text-green-500" : "text-red-500"
            }`}
          />
          <span className="text-sm text-gray-600">Status:</span>
          <span
            className={`font-semibold text-sm ${
              float.status === "active" ? "text-green-600" : "text-red-600"
            }`}
          >
            {float.status?.toUpperCase() || "UNKNOWN"}
          </span>
        </div>

        {/* Position */}
        <div className="flex items-center gap-2">
          <FaCompass className="w-3 h-3 text-gray-500" />
          <span className="text-sm text-gray-600">Position:</span>
          <span className="text-sm font-mono">
            {float.latitude.toFixed(4)}°, {float.longitude.toFixed(4)}°
          </span>
        </div>

        {/* Temperature */}
        {float.temp && (
          <div className="flex items-center gap-2">
            <FaThermometerHalf className="w-3 h-3 text-red-500" />
            <span className="text-sm text-gray-600">Avg Temperature:</span>
            <span className="text-sm font-semibold text-red-600">
              {float.temp}°C
            </span>
          </div>
        )}

        {/* Date */}
        {float.date && (
          <div className="flex items-center gap-2">
            <FaCalendarAlt className="w-3 h-3 text-gray-500" />
            <span className="text-sm text-gray-600">Last Update:</span>
            <span className="text-sm">
              {new Date(float.date).toLocaleDateString()}
            </span>
          </div>
        )}

        {/* Cycle and Direction */}
        <div className="flex items-center justify-between">
          {float.cycle_number && (
            <div className="text-sm">
              <span className="text-gray-600">Cycle:</span>
              <span className="ml-1 font-semibold">{float.cycle_number}</span>
            </div>
          )}
          {float.direction && (
            <div className="flex items-center gap-1 text-sm">
              {float.direction === "A" ? (
                <FaArrowUp className="w-3 h-3 text-green-500" />
              ) : (
                <FaArrowDown className="w-3 h-3 text-blue-500" />
              )}
              <span className="text-gray-600">
                {float.direction === "A" ? "Ascending" : "Descending"}
              </span>
            </div>
          )}
        </div>

        {/* Action button */}
        {!isSelected && (
          <div className="pt-2 border-t border-gray-200">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white text-sm py-2 px-4 rounded-md transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <FaEye className="w-3 h-3" />
              Select This Profile
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

// Map actions component
const MapActions = memo(({ center, zoom, onMapReady }) => {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 300);
    if (onMapReady) onMapReady(map);
  }, [map, onMapReady]);

  return null;
});

// Cursor coordinates component
function CursorCoordinates({ darkMode }) {
  const [coords, setCoords] = React.useState({ lat: "--", lng: "--" });
  const map = useMap();

  useEffect(() => {
    const moveHandler = (e) => setCoords(e.latlng);
    const outHandler = () => setCoords({ lat: "--", lng: "--" });

    map.on("mousemove", moveHandler);
    map.on("mouseout", outHandler);

    return () => {
      map.off("mousemove", moveHandler);
      map.off("mouseout", outHandler);
    };
  }, [map]);

  return (
    <div
      className={`absolute bottom-2 left-2 px-3 py-2 rounded-md text-sm z-[9999] shadow-md font-mono ${
        darkMode
          ? "bg-gray-800 text-gray-300 border border-gray-600"
          : "bg-white text-gray-700 border border-gray-200"
      }`}
    >
      <div className="flex items-center gap-2">
        <FaCompass className="w-3 h-3 opacity-60" />
        <span>
          Lat: {coords.lat !== "--" ? coords.lat.toFixed(6) : "--"} | Lng:{" "}
          {coords.lng !== "--" ? coords.lng.toFixed(6) : "--"}
        </span>
      </div>
    </div>
  );
}

// Main Map Component
const MapView = memo(
  ({
    data = [],
    selectedBuoys = [],
    darkMode,
    mapData,
    selectedProfile,
    setSelectedProfile,
  }) => {
    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const [center, setCenter] = useState([0, 0]);
    const [mapReady, setMapReady] = useState(false);

    // Process API data to extract float information
    const floatData = useMemo(() => {
      console.log("MapComponent received mapData:", mapData);
      console.log(
        "MapComponent mapData structure:",
        JSON.stringify(mapData, null, 2)
      );

      let profilesData = [];

      // Handle existing mapData.profiles structure (specific float/compare queries)
      if (
        mapData &&
        mapData.profiles &&
        Array.isArray(mapData.profiles) &&
        mapData.profiles.length > 0
      ) {
        console.log("Using mapData.profiles:", mapData.profiles);
        profilesData = mapData.profiles;
      }
      // Handle location query response structure
      else if (
        mapData &&
        mapData.data &&
        mapData.data.data &&
        Array.isArray(mapData.data.data) &&
        mapData.data.data.length > 0
      ) {
        console.log("Using mapData.data.data:", mapData.data.data);
        // Convert location query data to profiles format
        profilesData = mapData.data.data.map((item) => ({
          platform_number: item.platform_number,
          latitude: item.latitude,
          longitude: item.longitude,
          cycle_number: item.cycle_number,
          date: item.juld,
          project_name: item.project_name,
          pi_name: item.pi_name,
          distance_km: item.distance_km,
          // Add default values for missing fields
          direction: null,
          measurements: null,
        }));
      }
      // Additional debug checks
      else {
        console.log("MapComponent: Data structure check failed");
        console.log("mapData exists:", !!mapData);
        console.log("mapData.profiles exists:", !!mapData?.profiles);
        console.log("mapData.profiles length:", mapData?.profiles?.length);
        console.log("mapData.data exists:", !!mapData?.data);
        console.log("mapData.data.data exists:", !!mapData?.data?.data);
        console.log("mapData.data.data length:", mapData?.data?.data?.length);
      }

      console.log("Processed profilesData:", profilesData);

      if (profilesData.length === 0) {
        console.log("No profiles data found, returning empty array");
        return [];
      }

      // Group profiles by platform_number to show trajectory
      const platformGroups = profilesData.reduce((acc, profile) => {
        const key = profile.platform_number;
        if (!acc[key]) acc[key] = [];
        acc[key].push(profile);
        return acc;
      }, {});

      console.log("Platform groups:", platformGroups);

      // Process each platform's profiles
      const result = Object.entries(platformGroups).flatMap(
        ([platformNumber, profiles]) => {
          // Sort profiles by cycle number or date
          const sortedProfiles = profiles.sort((a, b) => {
            if (a.cycle_number && b.cycle_number) {
              return a.cycle_number - b.cycle_number;
            }
            return new Date(a.date || a.juld) - new Date(b.date || b.juld);
          });

          return sortedProfiles.map((profile, index) => ({
            id: `${profile.platform_number}-${profile.cycle_number}`,
            platform_number: profile.platform_number,
            latitude: profile.latitude,
            longitude: profile.longitude,
            status: "active",
            date: profile.date || profile.juld,
            cycle_number: profile.cycle_number,
            direction: profile.direction,
            temp: profile.measurements?.temperature?.values
              ? (
                  profile.measurements.temperature.values.reduce(
                    (sum, val) => sum + val,
                    0
                  ) / profile.measurements.temperature.values.length
                ).toFixed(1)
              : null,
            type: "float",
            isSelected: selectedProfile
              ? profile.platform_number === selectedProfile.platform_number &&
                profile.cycle_number === selectedProfile.cycle_number
              : false,
            isLatest: index === sortedProfiles.length - 1,
            trajectoryPoints: sortedProfiles.map((p) => [
              p.latitude,
              p.longitude,
            ]),
            profileData: profile,
            // Add location-specific data if available
            project_name: profile.project_name,
            pi_name: profile.pi_name,
            distance_km: profile.distance_km,
          }));
        }
      );

      console.log("Final floatData result:", result);
      return result;
    }, [mapData, selectedProfile]);

    // Create trajectory lines for each platform
    const trajectoryLines = useMemo(() => {
      let profilesData = [];

      // Handle both data structures - fixed same issue here
      if (mapData?.profiles && mapData.profiles.length > 0) {
        profilesData = mapData.profiles;
      } else if (mapData?.data?.data && mapData.data.data.length > 0) {
        profilesData = mapData.data.data.map((item) => ({
          platform_number: item.platform_number,
          latitude: item.latitude,
          longitude: item.longitude,
          cycle_number: item.cycle_number,
          date: item.juld,
        }));
      }

      if (profilesData.length === 0) return [];

      const platformGroups = profilesData.reduce((acc, profile) => {
        const key = profile.platform_number;
        if (!acc[key]) acc[key] = [];
        acc[key].push(profile);
        return acc;
      }, {});

      return Object.entries(platformGroups).map(
        ([platformNumber, profiles]) => {
          const sortedProfiles = profiles.sort((a, b) => {
            if (a.cycle_number && b.cycle_number) {
              return a.cycle_number - b.cycle_number;
            }
            return new Date(a.date || a.juld) - new Date(b.date || b.juld);
          });

          const points = sortedProfiles.map((p) => [p.latitude, p.longitude]);
          const isSelected =
            selectedProfile &&
            profiles.some(
              (p) => p.platform_number === selectedProfile.platform_number
            );

          return {
            key: `trajectory-${platformNumber}`,
            positions: points,
            color: isSelected ? "#fbbf24" : "#3b82f6",
            weight: isSelected ? 3 : 2,
            opacity: isSelected ? 1 : 0.6,
          };
        }
      );
    }, [mapData, selectedProfile]);

    // Process float markers with enhanced styling
    const floatMarkers = useMemo(() => {
      return floatData.map((float) => {
        const icon = float.isSelected
          ? createPulseIcon(float.status, true)
          : createReactIcon(
              float.status,
              false,
              float.isLatest ? "marker" : "circle"
            );

        const handleMarkerClick = () => {
          // Handle both data structures when finding full profile
          let fullProfile = null;

          if (mapData.profiles) {
            fullProfile = mapData.profiles.find(
              (profile) =>
                profile.platform_number === float.platform_number &&
                profile.cycle_number === float.cycle_number
            );
          } else if (mapData.data?.data) {
            fullProfile = mapData.data.data.find(
              (profile) =>
                profile.platform_number === float.platform_number &&
                profile.cycle_number === float.cycle_number
            );
          }

          if (fullProfile && setSelectedProfile) {
            setSelectedProfile(fullProfile);
          }
        };

        return (
          <Marker
            key={`float-${float.id}`}
            position={[float.latitude, float.longitude]}
            icon={icon}
            eventHandlers={{
              click: handleMarkerClick,
            }}
          >
            <Popup maxWidth={350} className="custom-popup">
              <EnhancedPopup
                float={float}
                onSelect={handleMarkerClick}
                isSelected={float.isSelected}
              />
            </Popup>
          </Marker>
        );
      });
    }, [floatData, mapData, setSelectedProfile]);

    // Handle map data from API responses
    useEffect(() => {
      let profilesData = [];

      // Handle both data structures - fixed same issue here
      if (mapData && mapData.profiles && mapData.profiles.length > 0) {
        profilesData = mapData.profiles;
      } else if (
        mapData &&
        mapData.data &&
        mapData.data.data &&
        mapData.data.data.length > 0
      ) {
        profilesData = mapData.data.data;
      }

      if (profilesData.length > 0) {
        const firstProfile = profilesData[0];
        if (firstProfile.latitude && firstProfile.longitude) {
          setCenter([firstProfile.latitude, firstProfile.longitude]);
        }
      }
    }, [mapData]);

    // Zoom to fit all markers
    const handleZoomToFit = () => {
      if (mapInstanceRef.current && floatData.length > 0) {
        const group = new L.featureGroup(
          floatData.map((float) => L.marker([float.latitude, float.longitude]))
        );
        mapInstanceRef.current.fitBounds(group.getBounds().pad(0.1));
      }
    };

    const handleMapReady = (map) => {
      mapInstanceRef.current = map;
      setMapReady(true);
    };

    // No data state
    if (floatData.length === 0) {
      console.log(
        "MapComponent: No floatData, showing empty state. mapData was:",
        mapData
      );
      return (
        <div style={{ height: "100%", width: "100%", position: "relative" }}>
          <MapContainer
            ref={mapRef}
            center={center}
            zoom={2}
            style={{ height: "100%", width: "100%" }}
            zoomControl={false}
            preferCanvas={true}
            attributionControl={false}
          >
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="© Esri, Maxar, Earthstar Geographics"
              maxZoom={18}
            />
            <MapActions center={center} zoom={2} onMapReady={handleMapReady} />
            <CursorCoordinates darkMode={darkMode} />
          </MapContainer>

          {/* Enhanced No Data Overlay */}
          <div className="absolute inset-0 flex items-center justify-center z-[1000]">
            <div
              className={`p-8 rounded-xl text-center shadow-2xl max-w-md mx-4 ${
                darkMode
                  ? "bg-gray-800 text-gray-300 border border-gray-600"
                  : "bg-white text-gray-700 border border-gray-200"
              }`}
            >
              <div className="mb-4">
                <FaSearch className="w-12 h-12 mx-auto text-gray-400" />
              </div>
              <h3 className="text-xl font-bold mb-3">
                No Float Data Available
              </h3>
              <p className="text-sm opacity-75 mb-4">
                Request ARGO float data through the chat interface to visualize
                oceanographic measurements and float trajectories on this
                interactive map.
              </p>
              {/* Add debug info in development */}
              {process.env.NODE_ENV === "development" && (
                <div className="text-xs text-red-500 mt-2">
                  Debug: mapData = {JSON.stringify(mapData, null, 2)}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Main map render
    return (
      <div style={{ height: "100%", width: "100%", position: "relative" }}>
        <MapContainer
          ref={mapRef}
          center={center}
          zoom={6}
          style={{ height: "100%", width: "100%" }}
          zoomControl={false}
          preferCanvas={true}
          attributionControl={false}
        >
          {/* Base satellite imagery */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="© Esri, Maxar, Earthstar Geographics"
            maxZoom={18}
          />

          {/* Labels overlay */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            attribution="© Esri"
            maxZoom={18}
            opacity={0.8}
          />

          {/* Trajectory lines */}
          {trajectoryLines.map((line) => (
            <Polyline
              key={line.key}
              positions={line.positions}
              color={line.color}
              weight={line.weight}
              opacity={line.opacity}
              dashArray={line.color === "#fbbf24" ? "5, 5" : undefined}
            />
          ))}

          {/* Float markers */}
          {floatMarkers}

          <MapActions center={center} zoom={6} onMapReady={handleMapReady} />
          <CursorCoordinates darkMode={darkMode} />
        </MapContainer>

        {/* Map Controls */}
        <MapControls
          onZoomToFit={handleZoomToFit}
          floatCount={floatData.length}
          selectedProfile={selectedProfile}
        />

        {/* Enhanced Info Panel - Moved to top left */}
        <div
          className={`absolute top-4 left-4 p-4 rounded-xl text-sm z-[1000] shadow-xl max-w-sm ${
            darkMode
              ? "bg-gray-800 text-gray-300 border border-gray-600"
              : "bg-white text-gray-700 border border-gray-200"
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-100 rounded-full">
              <FaWater className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-base">ARGO Float Network</h3>
              <p className="text-xs opacity-75">Real-time oceanographic data</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Profiles:</span>
              <span className="font-bold text-green-600">
                {floatData.length}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Platforms:</span>
              <span className="font-semibold">
                {new Set(floatData.map((f) => f.platform_number)).size}
              </span>
            </div>

            {selectedProfile && (
              <div className="pt-2 border-t border-gray-200">
                <div className="flex items-center gap-2">
                  <FaEye className="w-3 h-3 text-amber-500" />
                  <span className="text-xs font-medium">
                    Selected: Float {selectedProfile.platform_number}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-gray-200">
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Trajectory</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                <span>Selected</span>
              </div>
            </div>
          </div>
        </div>

        {/* Custom CSS for animations */}
        <style jsx>{`
          .custom-popup .leaflet-popup-content-wrapper {
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
          }

          .custom-popup .leaflet-popup-tip {
            background: white;
          }

          @keyframes pulse {
            0%,
            100% {
              opacity: 1;
            }
            50% {
              opacity: 0.5;
            }
          }
        `}</style>
      </div>
    );
  }
);

MapView.displayName = "MapView";
export default MapView;

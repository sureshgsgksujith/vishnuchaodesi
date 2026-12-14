import { useCallback, useEffect, useState } from "react";
import { useCurrentLocationLabel } from "./useCurrentLocationLabel";
import { isCountryInRegion } from "../../../app/config/region";

const homeLocationStorageKey = "chaodesi.home.selectedCity";
const homeLocationDetailsStorageKey = "chaodesi.home.selectedLocation";
const homeLocationSelectedAtStorageKey = "chaodesi.home.selectedLocationAt";
const homeLocationChangedEvent = "chaodesi:home-location-change";
const homeLocationSelectionMaxAgeMs = 30 * 60 * 1000;

export type HomeSelectedLocation = {
  countryName?: string;
  stateName?: string;
  cityName?: string;
};

export function getCityFromLocationLabel(label?: string | null) {
  return label?.split(",")[0]?.trim() || "";
}

function cleanLocationDetails(location?: HomeSelectedLocation | null): HomeSelectedLocation {
  return {
    countryName: location?.countryName?.trim() || "",
    stateName: location?.stateName?.trim() || "",
    cityName: location?.cityName?.trim() || "",
  };
}

function getLocationLabel(location: HomeSelectedLocation) {
  return [location.cityName, location.stateName, location.countryName]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(", ");
}

function readStoredHomeLocation(): HomeSelectedLocation {
  if (typeof window === "undefined") {
    return {};
  }

  const selectedAt = Number(window.localStorage.getItem(homeLocationSelectedAtStorageKey));
  const selectionIsCurrent =
    Number.isFinite(selectedAt) && selectedAt > 0 && Date.now() - selectedAt < homeLocationSelectionMaxAgeMs;

  if (!selectionIsCurrent) {
    window.localStorage.removeItem(homeLocationDetailsStorageKey);
    window.localStorage.removeItem(homeLocationStorageKey);
    window.localStorage.removeItem(homeLocationSelectedAtStorageKey);
    return {};
  }

  const storedLocation = window.localStorage.getItem(homeLocationDetailsStorageKey);

  if (storedLocation) {
    try {
      const location = cleanLocationDetails(JSON.parse(storedLocation) as HomeSelectedLocation);
      // A pick from another country does not belong on a regional site (in. / us.chaodesi.com).
      if (location.countryName && !isCountryInRegion(location.countryName)) {
        window.localStorage.removeItem(homeLocationDetailsStorageKey);
        window.localStorage.removeItem(homeLocationStorageKey);
        window.localStorage.removeItem(homeLocationSelectedAtStorageKey);
        return {};
      }
      return location;
    } catch {
      window.localStorage.removeItem(homeLocationDetailsStorageKey);
    }
  }

  return { cityName: window.localStorage.getItem(homeLocationStorageKey)?.trim() || "" };
}

function writeStoredHomeLocation(location: HomeSelectedLocation) {
  if (typeof window === "undefined") {
    return;
  }

  const cleanLocation = cleanLocationDetails(location);

  if (cleanLocation.cityName || cleanLocation.stateName || cleanLocation.countryName) {
    window.localStorage.setItem(homeLocationDetailsStorageKey, JSON.stringify(cleanLocation));
    window.localStorage.setItem(homeLocationStorageKey, cleanLocation.cityName || "");
    window.localStorage.setItem(homeLocationSelectedAtStorageKey, String(Date.now()));
  } else {
    window.localStorage.removeItem(homeLocationDetailsStorageKey);
    window.localStorage.removeItem(homeLocationStorageKey);
    window.localStorage.removeItem(homeLocationSelectedAtStorageKey);
  }

  window.dispatchEvent(new CustomEvent(homeLocationChangedEvent, { detail: cleanLocation }));
}

export function clearHomeSelectedLocation() {
  writeStoredHomeLocation({});
}

export function useHomeSelectedLocation() {
  const currentLocation = useCurrentLocationLabel();
  const [selectedLocation, setSelectedLocation] = useState(readStoredHomeLocation);
  const [locationRevision, setLocationRevision] = useState(0);
  const currentCity = currentLocation.city || getCityFromLocationLabel(currentLocation.label);
  const selectedCity = selectedLocation.cityName || "";
  const activeCity = selectedCity || currentCity;
  const selectedLocationLabel = getLocationLabel(selectedLocation);
  const activeLocationLabel = selectedLocationLabel || currentLocation.label || currentCity;
  const hasSelectedLocation = Boolean(selectedLocation.cityName || selectedLocation.stateName || selectedLocation.countryName);
  const activeLocation: HomeSelectedLocation = hasSelectedLocation
    ? selectedLocation
    : { cityName: currentCity, stateName: currentLocation.state || "", countryName: currentLocation.country || "" };

  useEffect(() => {
    function syncSelectedLocation(event?: Event) {
      const nextLocation =
        event instanceof CustomEvent
          ? typeof event.detail === "string"
            ? { cityName: event.detail.trim() }
            : cleanLocationDetails(event.detail as HomeSelectedLocation)
          : readStoredHomeLocation();

      setSelectedLocation(nextLocation);
      setLocationRevision((value) => value + 1);
    }

    window.addEventListener(homeLocationChangedEvent, syncSelectedLocation);
    window.addEventListener("storage", syncSelectedLocation);

    return () => {
      window.removeEventListener(homeLocationChangedEvent, syncSelectedLocation);
      window.removeEventListener("storage", syncSelectedLocation);
    };
  }, []);

  const setHomeSelectedCity = useCallback((city: string) => {
    writeStoredHomeLocation({ cityName: city });
  }, []);

  const setHomeSelectedLocation = useCallback((location: HomeSelectedLocation) => {
    writeStoredHomeLocation(location);
  }, []);

  return {
    currentLocation,
    currentCity,
    selectedLocation,
    selectedCity,
    activeCity,
    activeLocation,
    activeLocationLabel,
    locationRevision,
    setHomeSelectedCity,
    setHomeSelectedLocation,
  };
}

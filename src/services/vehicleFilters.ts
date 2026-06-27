import { Vehicle, VehicleType } from "../models/vehicle";

export type VehicleSelectFilters = Record<string, string>;

export interface VehicleRangeFilter {
  min?: number;
  max?: number;
}

export type VehicleRangeFilters = Record<string, VehicleRangeFilter>;

export interface VehicleFilters {
  select: VehicleSelectFilters;
  range: VehicleRangeFilters;
}

const selectFilterFields: Record<VehicleType, readonly string[]> = {
  car: ["make", "seats"],
  bike: ["type", "brand", "gears", "wheel_size"],
  spaceship: ["manufacturer", "max_crew"]
};

const rangeFilterFields: Record<VehicleType, readonly string[]> = {
  car: ["year", "horsepower", "top_speed", "engine_size"],
  bike: ["year"],
  spaceship: ["top_speed", "year"]
};

export function getInvalidSelectFilterField(
  vehicleType: VehicleType,
  filters: VehicleSelectFilters
): string | undefined {
  const allowedFields = selectFilterFields[vehicleType];

  return Object.keys(filters).find((field) => !allowedFields.includes(field));
}

export function getInvalidRangeFilterField(
  vehicleType: VehicleType,
  filters: VehicleRangeFilters
): string | undefined {
  const allowedFields = rangeFilterFields[vehicleType];

  return Object.keys(filters).find((field) => !allowedFields.includes(field));
}

function applySelectFilters(
  vehicles: Vehicle[],
  filters: VehicleSelectFilters
): Vehicle[] {
  return vehicles.filter((vehicle) =>
    Object.entries(filters).every(([field, expectedValue]) => {
      const actualValue = vehicle[field as keyof Vehicle];

      return String(actualValue).toLowerCase() === expectedValue.toLowerCase();
    })
  );
}

function applyRangeFilters(
  vehicles: Vehicle[],
  filters: VehicleRangeFilters
): Vehicle[] {
  return vehicles.filter((vehicle) =>
    Object.entries(filters).every(([field, filter]) => {
      const actualValue = Number(vehicle[field as keyof Vehicle]);

      if (Number.isNaN(actualValue)) {
        return false;
      }

      if (filter.min !== undefined && actualValue < filter.min) {
        return false;
      }

      if (filter.max !== undefined && actualValue > filter.max) {
        return false;
      }

      return true;
    })
  );
}

export function applyVehicleFilters(
  vehicles: Vehicle[],
  filters: VehicleFilters
): Vehicle[] {
  const selectFilteredVehicles = applySelectFilters(vehicles, filters.select);

  return applyRangeFilters(selectFilteredVehicles, filters.range);
}

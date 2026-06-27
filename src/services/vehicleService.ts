import { getBikes, getCars, getSpaceships } from "../data/vehicleDataSource";
import { Vehicle, VehicleSort, VehicleType } from "../models/vehicle";
import { applyVehicleFilters, VehicleFilters } from "./vehicleFilters";

interface VehicleQuery {
  vehicleType?: VehicleType;
  search?: string;
  sort?: VehicleSort;
  page?: number;
  pageSize?: number;
  filters?: VehicleFilters;
}

const vehicleLoaders: Record<VehicleType, () => Vehicle[]> = {
  car: getCars,
  bike: getBikes,
  spaceship: getSpaceships
};

function vehicleMatchesSearch(vehicle: Vehicle, search: string): boolean {
  const normalizedSearch = search.toLowerCase();

  return Object.values(vehicle).some((value) =>
    String(value).toLowerCase().includes(normalizedSearch)
  );
}

function sortVehicles(vehicles: Vehicle[], sort: VehicleSort): Vehicle[] {
  return [...vehicles].sort((firstVehicle, secondVehicle) => {
    if (sort === "model-asc") {
      return firstVehicle.model.localeCompare(secondVehicle.model);
    }

    const yearDifference = firstVehicle.year - secondVehicle.year;

    return sort === "year-asc" ? yearDifference : -yearDifference;
  });
}

function paginateVehicles(vehicles: Vehicle[], page: number, pageSize: number) {
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  return vehicles.slice(startIndex, endIndex);
}

export function getVehicleList(query: VehicleQuery = {}) {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 10;

  const vehicles = query.vehicleType
    ? vehicleLoaders[query.vehicleType]()
    : [...getCars(), ...getBikes(), ...getSpaceships()];

  const customFilteredVehicles = query.filters
    ? applyVehicleFilters(vehicles, query.filters)
    : vehicles;

  const filteredVehicles = query.search
    ? customFilteredVehicles.filter((vehicle) =>
        vehicleMatchesSearch(vehicle, query.search!)
      )
    : customFilteredVehicles;

  const sortedVehicles = query.sort
    ? sortVehicles(filteredVehicles, query.sort)
    : filteredVehicles;

  const paginatedVehicles = paginateVehicles(sortedVehicles, page, pageSize);
  const totalItems = sortedVehicles.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  return {
    data: paginatedVehicles,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages
    },
    appliedQuery: {
      ...(query.vehicleType ? { vehicleType: query.vehicleType } : {}),
      ...(query.search ? { search: query.search } : {}),
      ...(query.sort ? { sort: query.sort } : {}),
      ...(query.filters?.select ?? {}),
      ...Object.fromEntries(
        Object.entries(query.filters?.range ?? {}).flatMap(([field, filter]) => [
          ...(filter.min !== undefined ? [[`${field}Min`, filter.min]] : []),
          ...(filter.max !== undefined ? [[`${field}Max`, filter.max]] : [])
        ])
      )
    }
  };
}

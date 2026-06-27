import { Request, Response } from "express";
import { getVehicleList } from "../services/vehicleService";
import { VehicleSort, VehicleType } from "../models/vehicle";
import {
  getInvalidRangeFilterField,
  getInvalidSelectFilterField,
  VehicleFilters
} from "../services/vehicleFilters";

const validVehicleTypes: VehicleType[] = ["car", "bike", "spaceship"];
const validVehicleSorts: VehicleSort[] = ["year-asc", "year-desc", "model-asc"];
const defaultPage = 1;
const defaultPageSize = 10;
const maxPageSize = 50;
const generalQueryParams = new Set([
  "vehicleType",
  "search",
  "sort",
  "page",
  "pageSize"
]);

function isVehicleType(value: string): value is VehicleType {
  return validVehicleTypes.includes(value as VehicleType);
}

function isVehicleSort(value: string): value is VehicleSort {
  return validVehicleSorts.includes(value as VehicleSort);
}

function parsePositiveInteger(value: string): number | undefined {
  if (!/^\d+$/.test(value)) {
    return undefined;
  }

  const parsedValue = Number(value);

  return parsedValue > 0 ? parsedValue : undefined;
}

function parseFilterParamName(paramName: string) {
  if (paramName.endsWith("Min")) {
    return {
      field: paramName.slice(0, -3),
      kind: "min" as const
    };
  }

  if (paramName.endsWith("Max")) {
    return {
      field: paramName.slice(0, -3),
      kind: "max" as const
    };
  }

  return {
    field: paramName,
    kind: "select" as const
  };
}

function getVehicleFilters(req: Request): VehicleFilters {
  const filters: VehicleFilters = {
    select: {},
    range: {}
  };

  for (const [key, value] of Object.entries(req.query)) {
    if (!generalQueryParams.has(key)) {
      const filterParam = parseFilterParamName(key);

      if (filterParam.kind === "select") {
        filters.select[filterParam.field] = value as string;
      } else {
        filters.range[filterParam.field] = {
          ...filters.range[filterParam.field],
          [filterParam.kind]: Number(value)
        };
      }
    }
  }

  return filters;
}

function hasVehicleFilters(filters: VehicleFilters): boolean {
  return (
    Object.keys(filters.select).length > 0 ||
    Object.keys(filters.range).length > 0
  );
}

export function getVehicles(req: Request, res: Response) {
  const vehicleType = req.query.vehicleType;
  const search = req.query.search;
  const sort = req.query.sort;
  const pageQuery = req.query.page;
  const pageSizeQuery = req.query.pageSize;

  if (vehicleType !== undefined && typeof vehicleType !== "string") {
    return res.status(400).json({
      error: "Invalid vehicleType query parameter",
      details: "vehicleType must be a single value: car, bike, or spaceship"
    });
  }

  if (vehicleType !== undefined && !isVehicleType(vehicleType)) {
    return res.status(400).json({
      error: "Invalid vehicleType query parameter",
      details: "vehicleType must be one of: car, bike, spaceship"
    });
  }

  if (search !== undefined && typeof search !== "string") {
    return res.status(400).json({
      error: "Invalid search query parameter",
      details: "search must be a single non-empty value"
    });
  }

  const trimmedSearch = search?.trim();

  if (search !== undefined && !trimmedSearch) {
    return res.status(400).json({
      error: "Invalid search query parameter",
      details: "search must not be empty"
    });
  }

  if (sort !== undefined && typeof sort !== "string") {
    return res.status(400).json({
      error: "Invalid sort query parameter",
      details: "sort must be a single value: year-asc, year-desc, or model-asc"
    });
  }

  if (sort !== undefined && !isVehicleSort(sort)) {
    return res.status(400).json({
      error: "Invalid sort query parameter",
      details: "sort must be one of: year-asc, year-desc, model-asc"
    });
  }

  if (pageQuery !== undefined && typeof pageQuery !== "string") {
    return res.status(400).json({
      error: "Invalid page query parameter",
      details: "page must be a single positive integer"
    });
  }

  const page = pageQuery ? parsePositiveInteger(pageQuery) : defaultPage;

  if (page === undefined) {
    return res.status(400).json({
      error: "Invalid page query parameter",
      details: "page must be a positive integer"
    });
  }

  if (pageSizeQuery !== undefined && typeof pageSizeQuery !== "string") {
    return res.status(400).json({
      error: "Invalid pageSize query parameter",
      details: "pageSize must be a single positive integer"
    });
  }

  const pageSize = pageSizeQuery
    ? parsePositiveInteger(pageSizeQuery)
    : defaultPageSize;

  if (pageSize === undefined) {
    return res.status(400).json({
      error: "Invalid pageSize query parameter",
      details: "pageSize must be a positive integer"
    });
  }

  if (pageSize > maxPageSize) {
    return res.status(400).json({
      error: "Invalid pageSize query parameter",
      details: `pageSize must be less than or equal to ${maxPageSize}`
    });
  }

  const filters = getVehicleFilters(req);

  for (const [field, value] of Object.entries(filters.select)) {
    if (typeof req.query[field] !== "string") {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${field} must be a single non-empty value`
      });
    }

    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${field} must not be empty`
      });
    }

    filters.select[field] = trimmedValue;
  }

  for (const [field, filter] of Object.entries(filters.range)) {
    const minParam = `${field}Min`;
    const maxParam = `${field}Max`;

    if (
      req.query[minParam] !== undefined &&
      typeof req.query[minParam] !== "string"
    ) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${minParam} must be a single numeric value`
      });
    }

    if (
      req.query[maxParam] !== undefined &&
      typeof req.query[maxParam] !== "string"
    ) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${maxParam} must be a single numeric value`
      });
    }

    if (filter.min !== undefined && Number.isNaN(filter.min)) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${minParam} must be a number`
      });
    }

    if (filter.max !== undefined && Number.isNaN(filter.max)) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${maxParam} must be a number`
      });
    }

    if (
      filter.min !== undefined &&
      filter.max !== undefined &&
      filter.min > filter.max
    ) {
      return res.status(400).json({
        error: "Invalid filter query parameter",
        details: `${minParam} must be less than or equal to ${maxParam}`
      });
    }
  }

  if (hasVehicleFilters(filters) && vehicleType === undefined) {
    return res.status(400).json({
      error: "Invalid filter query parameter",
      details: "type-specific filters require vehicleType"
    });
  }

  const invalidSelectFilterField = vehicleType
    ? getInvalidSelectFilterField(vehicleType, filters.select)
    : undefined;

  if (invalidSelectFilterField) {
    return res.status(400).json({
      error: "Invalid filter query parameter",
      details: `${invalidSelectFilterField} is not a valid select filter for ${vehicleType}`
    });
  }

  const invalidRangeFilterField = vehicleType
    ? getInvalidRangeFilterField(vehicleType, filters.range)
    : undefined;

  if (invalidRangeFilterField) {
    return res.status(400).json({
      error: "Invalid filter query parameter",
      details: `${invalidRangeFilterField} is not a valid range filter for ${vehicleType}`
    });
  }

  res.json(
    getVehicleList({
      vehicleType,
      search: trimmedSearch,
      sort,
      page,
      pageSize,
      filters: hasVehicleFilters(filters) ? filters : undefined
    })
  );
}

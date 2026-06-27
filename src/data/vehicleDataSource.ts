import fs from "node:fs";
import path from "node:path";
import { Bike, Car, Spaceship } from "../models/vehicle";

interface BikeJsonRecord {
  brand: string;
  gears: number;
  model: string;
  type: string;
  wheel_size: number;
  year: number;
}

function readJsonFile<T>(fileName: string): T[] {
  const filePath = path.join(process.cwd(), "data", fileName);
  const contents = fs.readFileSync(filePath, "utf-8");

  return JSON.parse(contents) as T[];
}

function removeDescriptionRow<T>(records: T[]): T[] {
  return records.slice(1);
}

function slugify(value: string): string {
  return value.toLowerCase().replaceAll(" ", "-");
}

function createVehicleId(maker: string, model: string): string {
  return `${slugify(maker)}-${slugify(model)}`;
}

export function getCars(): Car[] {
  return removeDescriptionRow(
    readJsonFile<Omit<Car, "id" | "vehicle_type">>("cars.json")
  ).map(
    (car): Car => ({
      id: createVehicleId(car.make, car.model),
      vehicle_type: "car",
      ...car
    })
  );
}

export function getBikes(): Bike[] {
  return removeDescriptionRow(readJsonFile<BikeJsonRecord>("bikes.json")).map(
    (bike): Bike => ({
      id: createVehicleId(bike.brand, bike.model),
      vehicle_type: "bike",
      brand: bike.brand,
      gears: bike.gears,
      model: bike.model,
      type: bike.type,
      wheel_size: bike.wheel_size,
      year: bike.year
    })
  );
}

export function getSpaceships(): Spaceship[] {
  return removeDescriptionRow(
    readJsonFile<Omit<Spaceship, "id" | "vehicle_type">>("spaceships.json")
  ).map((spaceship): Spaceship => ({
    id: createVehicleId(spaceship.manufacturer, spaceship.model),
    vehicle_type: "spaceship",
    ...spaceship
  }));
}

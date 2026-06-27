export type VehicleType = "car" | "bike" | "spaceship";
export type VehicleSort = "year-asc" | "year-desc" | "model-asc";

export interface Car {
  id: string;
  vehicle_type: "car";
  colour: string;
  engine_size: number;
  horsepower: number;
  make: string;
  model: string;
  seats: number;
  top_speed: number;
  year: number;
}

export interface Bike {
  id: string;
  vehicle_type: "bike";
  brand: string;
  gears: number;
  model: string;
  type: string;
  wheel_size: number;
  year: number;
}

export interface Spaceship {
  id: string;
  vehicle_type: "spaceship";
  manufacturer: string;
  max_crew: number;
  model: string;
  top_speed: number;
  year: number;
}

export type Vehicle = Car | Bike | Spaceship;

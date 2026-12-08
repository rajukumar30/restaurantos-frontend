import {pickupRequest} from "@/lib/pickup";

export type RestaurantServiceType = "TABLE_SERVICE" | "SELF_SERVICE_DINE_IN";
export const restaurantServiceTypes = [
  {value: "TABLE_SERVICE", label: "Table Service", description: "Guests order at a table and staff deliver the food."},
  {value: "SELF_SERVICE_DINE_IN", label: "Self-Service Dine-In", description: "Guests pay online, find their own seats and collect food by order number."},
] as const;

export async function readRestaurantServiceType(path: string, options: RequestInit): Promise<RestaurantServiceType> {
  const result = await pickupRequest<{serviceType: RestaurantServiceType}>(path, options);
  if (!restaurantServiceTypes.some(option => option.value === result.serviceType)) throw new Error("Restaurant service type is unavailable.");
  return result.serviceType;
}

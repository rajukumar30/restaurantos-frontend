"use client";

import {createContext} from "react";
import type {RestaurantServiceType} from "./restaurant-service-type";

export const OwnerServiceContext = createContext<RestaurantServiceType | null>(null);

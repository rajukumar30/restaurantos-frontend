"use client";
import {createContext,useContext} from "react";
export type StaffAccess={roles:string[];permissions:string[];canRecordManualPayment?:boolean};
export type StaffBootstrap={
 token:string;tenantId:string;branches:{id:string;name:string}[];
 access:StaffAccess;
};
export const StaffBootstrapContext=createContext<StaffBootstrap|null>(null);
export function useStaffBootstrap(){return useContext(StaffBootstrapContext);}

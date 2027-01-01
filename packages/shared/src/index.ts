// Shared constants, types, schemas and helpers for api, worker and demo target.

export const SERVICE_NAME = 'webhook-relay-api';

export const EVENT_STATUS = {
  RECEIVED: 'received',
  QUEUED: 'queued',
  UNROUTED: 'unrouted',   
  DELIVERING: 'delivering',
  DELIVERED: 'delivered',
  RETRYING: 'retrying',  
  DEAD: 'dead',         
} as const;

export type EventStatus = (typeof EVENT_STATUS)[keyof typeof EVENT_STATUS];

export * from './schemas';
export * from './queue';
export * from './signing';